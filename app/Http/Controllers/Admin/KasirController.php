<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Cabang;
use App\Models\DetailPesanan;
use App\Models\KomponenSalad;
use App\Models\Pengaturan;
use App\Models\Pesanan;
use App\Models\Produk;
use App\Models\Promo;
use App\Services\MidtransService;
use App\Services\PromoService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class KasirController extends Controller
{
    public function index(): Response
    {
        // Produk aktif saja yang bisa dipilih kasir (produk sold-out disembunyikan)
        $produk = Produk::where('status_aktif', true)
            ->orderBy('nama_produk')
            ->get()
            ->map(fn (Produk $item): array => [
                'id_produk' => $item->id_produk,
                'nama_produk' => $item->nama_produk,
                'kategori' => $item->kategori,
                'harga_offline' => (float) $item->harga_offline,
                'bisa_dikustom' => (bool) $item->bisa_dikustom,
                'foto_url' => $item->foto ? asset('storage/'.$item->foto) : null,
            ])
            ->values();

        // Komponen salad aktif, dipisah per jenis (sayuran & protein) buat section di form kasir
        $komponen = KomponenSalad::where('status_aktif', true)
            ->orderBy('nama_komponen')
            ->get();

        $mapKomponen = fn (KomponenSalad $k): array => [
            'id_komponen' => $k->id_komponen,
            'nama_komponen' => $k->nama_komponen,
            'jenis' => $k->jenis,
            'harga_tambahan' => (float) $k->harga_tambahan,
        ];

        $sayuran = $komponen->where('jenis', 'sayuran')->map($mapKomponen)->values();
        $protein = $komponen->where('jenis', 'protein')->map($mapKomponen)->values();

        // Cabang MERR sebagai satu-satunya outlet kasir offline
        $cabangMerr = Cabang::where('nama_cabang', 'like', '%merr%')->first() ?? Cabang::first();

        // Promo yang sedang berlaku, biar kasir tahu promo mana yang bisa dipakai customer.
        // Promo tetap diterapkan otomatis oleh PromoService, ini cuma informasi & live preview.
        $promoAktif = Promo::where('status_aktif', true)
            ->whereColumn('jumlah_terpakai', '<', 'batas_penggunaan')
            ->orderBy('nama_promo')
            ->get()
            ->map(fn (Promo $p): array => [
                'id_promo' => $p->id_promo,
                'nama_promo' => $p->nama_promo,
                'tipe_potongan' => $p->tipe_potongan,
                'nilai_potongan' => $p->nilai_potongan !== null ? (float) $p->nilai_potongan : null,
                'syarat_min_porsi' => $p->syarat_min_porsi !== null ? (int) $p->syarat_min_porsi : null,
                'batas_penggunaan' => (int) $p->batas_penggunaan,
                'jumlah_terpakai' => (int) $p->jumlah_terpakai,
                'tanggal_mulai' => $p->tanggal_mulai?->format('Y-m-d'),
                'tanggal_selesai' => $p->tanggal_selesai?->format('Y-m-d'),
            ])
            ->values();

        return Inertia::render('admin/kasir', [
            'produk' => $produk,
            'sayuran' => $sayuran,
            'protein' => $protein,
            'cabang_merr' => $cabangMerr ? [
                'id_cabang' => $cabangMerr->id_cabang,
                'nama_cabang' => $cabangMerr->nama_cabang,
            ] : null,
            'promo_aktif' => $promoAktif,
        ]);
    }

    public function store(Request $request)
    {
        // Validasi input transaksi kasir (nama pelanggan boleh kosong untuk walk-in, cabang otomatis Merr)
        $data = $request->validate([
            'nama_pelanggan' => ['nullable', 'string', 'max:100'],
            'no_whatsapp' => ['nullable', 'string', 'max:20'],
            'id_cabang' => ['nullable', 'integer', 'exists:cabang,id_cabang'],
            'metode_bayar' => ['required', Rule::in(['qris', 'tunai'])],
            'cart' => ['required', 'array', 'min:1'],
            'cart.*.tipe' => ['required', Rule::in(['produk', 'custom'])],
            'cart.*.id_produk' => ['required', 'integer'],
            'cart.*.id_komponen' => ['nullable', 'array'],
            'cart.*.jumlah' => ['required', 'integer', 'min:1'],
            'cart.*.catatan' => ['nullable', 'string', 'max:255'],
        ]);

        $idCabang = $data['id_cabang'] ?? null;
        if (! $idCabang) {
            $cabangMerr = Cabang::where('nama_cabang', 'like', '%merr%')->first() ?? Cabang::first();
            $idCabang = $cabangMerr?->id_cabang;
        }

        if (! $idCabang) {
            throw ValidationException::withMessages([
                'cart' => 'Cabang MERR tidak ditemukan di database.',
            ]);
        }

        // Id admin diambil dari session login, tanpa itu transaksi tidak bisa disimpan
        $id_admin = session('admin_id');

        if (! $id_admin) {
            throw ValidationException::withMessages([
                'cart' => 'Sesi admin habis, silakan login ulang.',
            ]);
        }

        // Bungkus proses simpan pesanan + detail dalam 1 transaksi DB (sama seperti checkout customer)
        $isAjaxQris = $request->expectsJson() && $data['metode_bayar'] === 'qris';

        $pesanan = DB::transaction(function () use ($data, $id_admin, $idCabang, $isAjaxQris) {
            // --- HITUNG ULANG HARGA DI BACKEND (sama seperti PesananController customer) ---
            // Kumpulkan id produk & id komponen dari keranjang supaya master cukup di-query 1x
            $produkIds = collect($data['cart'])->pluck('id_produk')->unique()->values();
            $komponenIds = collect($data['cart'])->pluck('id_komponen')->flatten()->unique()->values();

            // Ambil master produk & master komponen dari database
            $produkMap = Produk::whereIn('id_produk', $produkIds)
                ->where('status_aktif', true)
                ->get()
                ->keyBy('id_produk');

            $komponenMap = KomponenSalad::whereIn('id_komponen', $komponenIds)
                ->where('status_aktif', true)
                ->get()
                ->keyBy('id_komponen');

            $subtotal = 0;
            $items = [];

            foreach ($data['cart'] as $item) {
                // Harga SELALU diambil dari master produk di DB, bukan dari nilai harga kiriman frontend
                $produk = $produkMap->get((int) $item['id_produk']);

                if (! $produk) {
                    throw ValidationException::withMessages([
                        'cart' => 'Ada produk yang sudah tidak tersedia, silakan perbarui keranjang.',
                    ]);
                }

                $komponenTerpilih = collect();

                if ($item['tipe'] === 'custom') {
                    // Salad custom wajib memilih minimal satu komponen (sayuran/protein)
                    $idKomponen = array_values(array_unique($item['id_komponen'] ?? []));

                    if (count($idKomponen) === 0) {
                        throw ValidationException::withMessages([
                            'cart' => 'Salad custom wajib memilih minimal satu komponen.',
                        ]);
                    }

                    // Harga komponen juga diambil dari DB, lalu dijumlahkan dengan harga dasar produk
                    $komponenTerpilih = collect($idKomponen)->map(fn ($id) => $komponenMap->get((int) $id));

                    if ($komponenTerpilih->contains(null)) {
                        throw ValidationException::withMessages([
                            'cart' => 'Ada komponen salad yang tidak tersedia, silakan perbarui keranjang.',
                        ]);
                    }

                    // BEDA dengan kasir: pakai harga_offline (bukan harga_online seperti checkout customer),
                    // karena transaksi di kasir tidak pakai harga channel online
                    $hargaSatuan = (float) $produk->harga_offline + (float) $komponenTerpilih->sum('harga_tambahan');
                    $namaItem = 'Kreasikan Salad Sendiri';
                    // id_produk disimpan NULL karena item ini bukan produk reguler (sesuai schema.sql)
                    $idProdukDetail = null;
                } else {
                    // Produk reguler: harga satuan memakai harga_offline dari master produk
                    $hargaSatuan = (float) $produk->harga_offline;
                    $namaItem = $produk->nama_produk;
                    $idProdukDetail = $produk->id_produk;
                }

                $subtotalItem = round($hargaSatuan * $item['jumlah'], 2);
                $subtotal += $subtotalItem;

                $items[] = [
                    'id_produk' => $idProdukDetail,
                    'nama_item' => $namaItem,
                    'jumlah' => (int) $item['jumlah'],
                    'harga_satuan' => $hargaSatuan,
                    'subtotal_item' => $subtotalItem,
                    'catatan' => ! empty($item['catatan']) ? trim((string) $item['catatan']) : null,
                    'komponen' => $komponenTerpilih,
                ];
            }

            // Simpan 1 baris header pesanan Offline (jenis = kasir)
            $pesanan = Pesanan::create([
                'kode_pesanan' => $this->generateKodePesanan(),
                'jenis' => 'kasir',
                // BEDA dengan customer: nama pelanggan boleh NULL untuk transaksi walk-in
                'nama_pelanggan' => $data['nama_pelanggan'] ?? null,
                'no_whatsapp' => $data['no_whatsapp'] ?? null,
                // Transaksi kasir diasumsikan customer ambil di tempat, jadi tidak ada ongkir
                'metode_ambil' => 'pickup',
                'id_cabang' => $idCabang,
                'alamat_delivery' => null,
                'ongkir' => 0,
                'status_ongkir' => 'tidak_perlu',
                'subtotal' => round($subtotal, 2),
                'total_diskon' => 0,
                'total_bayar' => round($subtotal, 2),
                'metode_bayar' => $isAjaxQris ? 'midtrans' : $data['metode_bayar'],
                'bukti_bayar' => null,
                // Pembayaran tunai / non-AJAX langsung terverifikasi; QRIS pop-up menunggu scan customer
                'status_pembayaran' => $isAjaxQris ? 'pending' : 'terverifikasi',
                'status_pesanan' => 'diproses',
                'id_admin' => $id_admin,
            ]);

            // Simpan item-item pesanan ke tabel detail_pesanan
            foreach ($items as $item) {
                $detail = DetailPesanan::create([
                    'id_pesanan' => $pesanan->id_pesanan,
                    'id_produk' => $item['id_produk'],
                    'nama_item' => $item['nama_item'],
                    'jumlah' => $item['jumlah'],
                    'harga_satuan' => $item['harga_satuan'],
                    'subtotal_item' => $item['subtotal_item'],
                    'catatan' => $item['catatan'] ?? null,
                    'status_item' => 'aktif',
                ]);

                // Simpan pilihan komponen salad custom + snapshot harga_tambahan saat transaksi
                $pivot = $item['komponen']->mapWithKeys(fn ($komponen) => [
                    $komponen->id_komponen => ['harga_tambahan' => $komponen->harga_tambahan],
                ])->toArray();

                if (count($pivot) > 0) {
                    $detail->komponenSalad()->attach($pivot);
                }
            }

            // Terapkan promo otomatis (boleh stacking) sesuai kondisi pesanan kasir.
            // totalPorsi = jumlah total porsi (quantity) semua item detail.
            // Service ini menghitung ulang total_diskon & total_bayar di dalam transaksi DB yang sama.
            $totalPorsi = collect($items)->sum('jumlah');
            app(PromoService::class)->terapkanKePesanan($pesanan, (int) $totalPorsi);

            return $pesanan;
        });

        $pesanan->refresh();
        $namaPromo = $pesanan->promo->pluck('nama_promo')->join(', ');

        // Alur Pop-up QRIS Kasir (AJAX): buat QR dinamis Midtrans, atau fallback ke QRIS Statis
        if ($isAjaxQris) {
            return $this->siapkanResponQris($pesanan, $namaPromo);
        }

        // Kembali ke halaman kasir dengan pesan sukses (Inertia mengikuti redirect via XHR)
        return redirect()->route('admin.kasir')
            ->with('success', 'Transaksi kasir tersimpan dengan kode pesanan '.$pesanan->kode_pesanan.'.'
                .($namaPromo !== '' ? ' Promo terpakai: '.$namaPromo.'.' : ''))
            ->with('last_kasir_order', [
                'kode_pesanan' => $pesanan->kode_pesanan,
                'subtotal' => (float) $pesanan->subtotal,
                'total_diskon' => (float) $pesanan->total_diskon,
                'total_bayar' => (float) $pesanan->total_bayar,
                'nama_promo' => $namaPromo,
            ]);
    }

    /**
     * Cek status pembayaran pesanan kasir (untuk polling pop-up QRIS).
     */
    public function cekStatus(string $kode): JsonResponse
    {
        $pesanan = Pesanan::where('jenis', 'kasir')
            ->where('kode_pesanan', trim($kode))
            ->firstOrFail();

        $isExpired = $pesanan->batalkanJikaExpired();

        return response()->json([
            'ok' => true,
            'kode_pesanan' => $pesanan->kode_pesanan,
            'status_pembayaran' => $pesanan->status_pembayaran,
            'status_pesanan' => $pesanan->status_pesanan,
            'metode_bayar' => $pesanan->metode_bayar,
            'total_bayar' => (float) $pesanan->total_bayar,
            'qr_url' => $this->extractQrUrl($pesanan->midtrans_response ?? []),
            'expiry_time' => ! empty($pesanan->midtrans_response['expiry_time'])
                ? Carbon::parse($pesanan->midtrans_response['expiry_time'], 'UTC')->timezone('Asia/Jakarta')->toIso8601String()
                : null,
            'is_expired' => $isExpired || $pesanan->status_pembayaran === 'expired',
        ]);
    }

    /**
     * Konfirmasi pembayaran QRIS kasir secara manual (fallback statis / verifikasi kasir).
     */
    public function konfirmasiManual(string $kode): JsonResponse
    {
        $pesanan = Pesanan::where('jenis', 'kasir')
            ->where('kode_pesanan', trim($kode))
            ->firstOrFail();

        $pesanan->update([
            'status_pembayaran' => 'terverifikasi',
            'status_pesanan' => $pesanan->status_pesanan === 'selesai' ? 'selesai' : 'diproses',
        ]);

        return response()->json([
            'ok' => true,
            'kode_pesanan' => $pesanan->kode_pesanan,
            'status_pembayaran' => 'terverifikasi',
            'status_pesanan' => $pesanan->status_pesanan,
        ]);
    }

    /**
     * Buat ulang QRIS Midtrans untuk pesanan kasir yang pending atau expired.
     */
    public function regenerateQris(string $kode): JsonResponse
    {
        $pesanan = Pesanan::where('jenis', 'kasir')
            ->where('kode_pesanan', trim($kode))
            ->firstOrFail();

        if ($pesanan->status_pembayaran === 'terverifikasi') {
            return response()->json([
                'ok' => true,
                'already_paid' => true,
                'kode_pesanan' => $pesanan->kode_pesanan,
                'status_pembayaran' => 'terverifikasi',
            ]);
        }

        $namaPromo = $pesanan->promo->pluck('nama_promo')->join(', ');

        return $this->siapkanResponQris($pesanan, $namaPromo);
    }

    /**
     * Batalkan pesanan kasir yang masih menunggu pembayaran QRIS.
     */
    public function batalkanPesanan(string $kode): JsonResponse
    {
        $pesanan = Pesanan::where('jenis', 'kasir')
            ->where('kode_pesanan', trim($kode))
            ->firstOrFail();

        if ($pesanan->status_pembayaran === 'terverifikasi') {
            return response()->json([
                'ok' => false,
                'message' => 'Pesanan sudah lunas dan tidak dapat dibatalkan dari pop-up.',
            ], 422);
        }

        $pesanan->update([
            'status_pembayaran' => 'ditolak',
            'status_pesanan' => 'batal',
        ]);

        return response()->json([
            'ok' => true,
            'kode_pesanan' => $pesanan->kode_pesanan,
            'status_pembayaran' => 'ditolak',
            'status_pesanan' => 'batal',
        ]);
    }

    /**
     * Panggil Midtrans Core API QRIS untuk pesanan kasir, dengan fallback ke QRIS Statis.
     */
    private function siapkanResponQris(Pesanan $pesanan, string $namaPromo = ''): JsonResponse
    {
        if (! Pengaturan::isMidtransAktif()) {
            return $this->responQrisStatis(
                $pesanan,
                $namaPromo,
                'Mode QRIS statis aktif. Tunjukkan QR ke customer lalu klik Konfirmasi Lunas setelah dibayar.'
            );
        }

        $grossAmount = (int) round((float) $pesanan->total_bayar);

        try {
            $midtransOrderId = $pesanan->kode_pesanan.'-'.time();
            $charge = app(MidtransService::class)->chargeQris($midtransOrderId, $grossAmount);

            $pesanan->update([
                'metode_bayar' => 'midtrans',
                'midtrans_order_id' => $midtransOrderId,
                'midtrans_response' => $charge,
                'status_pembayaran' => 'pending',
                'status_pesanan' => 'diproses',
            ]);

            return response()->json([
                'ok' => true,
                'mode' => 'midtrans',
                'kode_pesanan' => $pesanan->kode_pesanan,
                'subtotal' => (float) $pesanan->subtotal,
                'total_diskon' => (float) $pesanan->total_diskon,
                'total_bayar' => (float) $pesanan->total_bayar,
                'nama_promo' => $namaPromo,
                'qr_url' => $this->extractQrUrl($charge),
                'expiry_time' => ! empty($charge['expiry_time'])
                    ? Carbon::parse($charge['expiry_time'], 'UTC')->timezone('Asia/Jakarta')->toIso8601String()
                    : null,
                'status_pembayaran' => 'pending',
            ]);
        } catch (\Throwable $e) {
            Log::warning('Midtrans QRIS kasir fallback ke QRIS statis: '.$e->getMessage(), [
                'kode_pesanan' => $pesanan->kode_pesanan,
            ]);

            return $this->responQrisStatis(
                $pesanan,
                $namaPromo,
                'QRIS dinamis tidak dapat dijangkau. Menampilkan QRIS statis toko — klik Konfirmasi Lunas setelah customer membayar.'
            );
        }
    }

    /**
     * Alihkan pesanan kasir ke QRIS statis toko dengan verifikasi manual.
     */
    private function responQrisStatis(Pesanan $pesanan, string $namaPromo, string $message): JsonResponse
    {
        $pesanan->update([
            'metode_bayar' => 'qris_statis',
            'status_pembayaran' => 'menunggu_verifikasi',
            'status_pesanan' => 'diproses',
        ]);

        $qrisStatis = Pengaturan::getQrisStatis();

        return response()->json([
            'ok' => true,
            'mode' => 'qris_statis',
            'kode_pesanan' => $pesanan->kode_pesanan,
            'subtotal' => (float) $pesanan->subtotal,
            'total_diskon' => (float) $pesanan->total_diskon,
            'total_bayar' => (float) $pesanan->total_bayar,
            'nama_promo' => $namaPromo,
            'qris_statis_img' => $qrisStatis ? asset('storage/'.$qrisStatis) : null,
            'status_pembayaran' => 'menunggu_verifikasi',
            'fallback_message' => $message,
        ]);
    }

    private function extractQrUrl(array $response): ?string
    {
        if (! empty($response['qr_url'])) {
            return $response['qr_url'];
        }

        if (! empty($response['actions']) && is_array($response['actions'])) {
            foreach ($response['actions'] as $action) {
                if (($action['name'] ?? '') === 'generate-qr-code' && ! empty($action['url'])) {
                    return $action['url'];
                }
            }
        }

        return null;
    }

    // Generate kode pesanan unik untuk transaksi kasir (format sama dengan pesanan online)
    private function generateKodePesanan()
    {
        do {
            $kode = 'HMT-'.now()->format('ymd').'-'.strtoupper(Str::random(5));
        } while (Pesanan::where('kode_pesanan', $kode)->exists());

        return $kode;
    }
}
