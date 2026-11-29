<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DetailPesanan;
use App\Models\Pesanan;
use App\Services\MidtransService;
use App\Services\PromoService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Support\Header;

class PesananController extends Controller
{
    public function index(Request $request)
    {
        // Sinkronkan otomatis pesanan QRIS yang telah melewati batas expiry time
        Pesanan::sinkronkanPesananExpired();

        // Tampilkan semua pesanan (online & kasir), filter status + pencarian opsional
        $status = is_string($request->query('status')) ? $request->query('status') : null;
        $q = is_string($request->query('q')) ? trim($request->query('q')) : '';
        $detailId = $request->integer('detail') ?: null;

        $pesanan = Pesanan::with(['cabang', 'admin', 'detailPesanan.komponenSalad', 'promo', 'rating'])
            ->when(in_array($status, ['diproses', 'siap', 'selesai', 'batal'], true),
                fn ($query) => $query->where('status_pesanan', $status))
            ->when($q !== '', fn ($query) => $query->where(fn ($sub) => $sub
                ->where('kode_pesanan', 'like', "%{$q}%")
                ->orWhere('nama_pelanggan', 'like', "%{$q}%")
                ->orWhere('no_whatsapp', 'like', "%{$q}%")))
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Pesanan $item): array => $this->formatPesanan($item));

        return Inertia::render('admin/daftar_pesanan', [
            'pesanan' => $pesanan,
            'status' => $status,
            'q' => $q,
            'detail_id' => $detailId,
        ]);
    }

    public function show($id)
    {
        // Detail 1 pesanan (JSON terstruktur)
        $pesanan = Pesanan::with(['cabang', 'admin', 'detailPesanan.komponenSalad', 'promo', 'rating'])
            ->findOrFail($id);

        $pesanan->batalkanJikaExpired();

        return response()->json([
            'ok' => true,
            'pesanan' => $this->formatPesanan($pesanan),
        ]);
    }

    public function konfirmasiOngkir(Request $request, $id)
    {
        // Validasi tarif ongkir yang dikonfirmasi admin (ongkir sudah dikoreksi manual via WA)
        $data = $request->validate([
            'ongkir' => ['required', 'numeric', 'min:0'],
        ]);

        $pesanan = Pesanan::findOrFail($id);

        // Ongkir hanya relevan untuk pesanan delivery
        if ($pesanan->metode_ambil !== 'delivery') {
            return $this->responAksi($request, $pesanan, 'Ongkir hanya bisa dikonfirmasi untuk pesanan delivery.', 'error');
        }

        // Simpan ongkir + tandai sudah terkonfirmasi, lalu hitung ulang total tagihan
        $pesanan->update([
            'ongkir' => $data['ongkir'],
            'status_ongkir' => 'terkonfirmasi',
        ]);

        // Hitung ulang diskon & total bayar (subtotal - diskon + ongkir).
        app(PromoService::class)->terapkanUlang($pesanan);
        $pesanan->refresh();

        // ALUR DELIVERY MIDTRANS: jika metode_bayar='qris' atau 'midtrans', panggil chargeQris setelah total_bayar final dihitung ulang
        if (in_array($pesanan->metode_bayar, ['qris', 'midtrans'])) {
            try {
                $midtransOrderId = $pesanan->kode_pesanan.'-'.time();
                $charge = app(MidtransService::class)->chargeQris($midtransOrderId, (int) round($pesanan->total_bayar));

                $pesanan->update([
                    'metode_bayar' => 'midtrans',
                    'midtrans_order_id' => $midtransOrderId,
                    'midtrans_response' => $charge,
                    'status_pembayaran' => 'pending',
                ]);
            } catch (\Throwable $e) {
                Log::error('Midtrans delivery charge failed: '.$e->getMessage(), [
                    'kode_pesanan' => $pesanan->kode_pesanan,
                ]);

                $pesanan->update([
                    'metode_bayar' => 'qris_statis',
                    'status_pembayaran' => 'menunggu_verifikasi',
                ]);
            }
        }

        return $this->responAksi($request, $pesanan, 'Ongkir pesanan '.$pesanan->kode_pesanan.' berhasil dikonfirmasi.');
    }

    public function updateStatus(Request $request, $id)
    {
        // Validasi status baru, hanya boleh salah satu dari status alur pesanan
        $data = $request->validate([
            'status_pesanan' => ['required', Rule::in(['diproses', 'siap', 'selesai', 'batal'])],
        ]);

        $pesanan = Pesanan::findOrFail($id);
        $pesanan->update([
            'status_pesanan' => $data['status_pesanan'],
        ]);

        return $this->responAksi($request, $pesanan, 'Status pesanan '.$pesanan->kode_pesanan.' diubah menjadi '.$data['status_pesanan'].'.');
    }

    public function updatePembayaran(Request $request, $id)
    {
        $data = $request->validate([
            'status_pembayaran' => ['required', Rule::in(['menunggu_verifikasi', 'terverifikasi', 'ditolak', 'pending', 'settlement', 'expired', 'gagal'])],
        ]);

        $pesanan = Pesanan::findOrFail($id);
        $pesanan->update([
            'status_pembayaran' => $data['status_pembayaran'],
        ]);

        return $this->responAksi($request, $pesanan, 'Status pembayaran pesanan '.$pesanan->kode_pesanan.' diubah menjadi '.$data['status_pembayaran'].'.');
    }

    public function batalkanItem(Request $request, $id_detail)
    {
        // Ambil 1 baris detail item pesanan yang mau dibatalkan
        $detail = DetailPesanan::findOrFail($id_detail);
        $pesanan = $detail->pesanan;

        if ($detail->status_item === 'dibatalkan') {
            $flash = 'error';
            $pesan = 'Item "'.$detail->nama_item.'" pada pesanan '.$pesanan->kode_pesanan.' sudah dibatalkan sebelumnya.';
        } else {
            $detail->update([
                'status_item' => 'dibatalkan',
            ]);

            $subtotalBaru = $pesanan->detailPesanan()->where('status_item', '!=', 'dibatalkan')->sum('subtotal_item');
            app(PromoService::class)->terapkanUlang($pesanan, (float) $subtotalBaru);

            $flash = 'success';
            $pesan = 'Item "'.$detail->nama_item.'" pada pesanan '.$pesanan->kode_pesanan.' dibatalkan.';
        }

        return $this->responAksi($request, $pesanan, $pesan, $flash);
    }

    private function responAksi(Request $request, Pesanan $pesanan, string $pesan, string $flash = 'success')
    {
        if ($request->header(Header::INERTIA)) {
            return back()->with($flash, $pesan);
        }

        if ($request->ajax() || $request->expectsJson()) {
            $pesanan->load(['cabang', 'admin', 'detailPesanan.komponenSalad', 'promo', 'rating']);

            return response()->json([
                'ok' => $flash !== 'error',
                'message' => $pesan,
                'pesanan' => $this->formatPesanan($pesanan),
            ]);
        }

        return redirect()->route('admin.daftar_pesanan')->with($flash, $pesan);
    }

    /** @return array<string, mixed> */
    private function formatPesanan(Pesanan $pesanan): array
    {
        return [
            'id_pesanan' => $pesanan->id_pesanan,
            'kode_pesanan' => $pesanan->kode_pesanan,
            'jenis' => $pesanan->jenis,
            'nama_pelanggan' => $pesanan->nama_pelanggan ?: 'Walk-in',
            'no_whatsapp' => $pesanan->no_whatsapp,
            'metode_ambil' => $pesanan->metode_ambil,
            'alamat_delivery' => $pesanan->alamat_delivery,
            'ongkir' => $pesanan->ongkir !== null ? (float) $pesanan->ongkir : null,
            'status_ongkir' => $pesanan->status_ongkir,
            'subtotal' => (float) $pesanan->subtotal,
            'total_diskon' => (float) $pesanan->total_diskon,
            'total_bayar' => (float) $pesanan->total_bayar,
            'metode_bayar' => $pesanan->metode_bayar,
            'midtrans_order_id' => $pesanan->midtrans_order_id,
            'bukti_bayar_url' => $pesanan->bukti_bayar ? asset('storage/'.$pesanan->bukti_bayar) : null,
            'status_pembayaran' => $pesanan->status_pembayaran,
            'status_pesanan' => $pesanan->status_pesanan,
            'cabang_nama' => $pesanan->cabang?->nama_cabang,
            'tracking_url' => route('customer.status_pesanan', $pesanan->kode_pesanan),
            'created_at_formatted' => $pesanan->created_at?->format('d M Y, H:i'),
            'detail_pesanan' => $pesanan->detailPesanan->map(fn (DetailPesanan $d): array => [
                'id_detail' => $d->id_detail,
                'nama_item' => $d->nama_item,
                'jumlah' => (int) $d->jumlah,
                'harga_satuan' => (float) $d->harga_satuan,
                'subtotal_item' => (float) $d->subtotal_item,
                'catatan' => $d->catatan,
                'status_item' => $d->status_item,
                'komponen' => $d->komponenSalad->pluck('nama_komponen')->values()->all(),
            ])->values()->all(),
            'promo' => $pesanan->promo->map(fn ($promo): array => [
                'id_promo' => $promo->id_promo,
                'nama_promo' => $promo->nama_promo,
                'nilai_potongan' => (float) $promo->pivot->nilai_potongan,
            ])->values()->all(),
            'rating' => $pesanan->rating ? [
                'bintang' => (int) $pesanan->rating->bintang,
                'ulasan' => $pesanan->rating->ulasan,
                'created_at' => $pesanan->rating->created_at?->format('d M Y, H:i'),
            ] : null,
        ];
    }
}
