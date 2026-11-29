<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Pesanan;
use App\Models\Produk;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $hariIni = today();
        $awalPeriode = $hariIni->copy()->subDays(6)->startOfDay();
        $akhirPeriode = $hariIni->copy()->endOfDay();

        $pesananTerverifikasi = Pesanan::query()
            ->where('status_pembayaran', 'terverifikasi')
            ->where('status_pesanan', '!=', 'batal');

        $pendapatanGrafik = (clone $pesananTerverifikasi)
            ->whereBetween('created_at', [$awalPeriode, $akhirPeriode])
            ->selectRaw('DATE(created_at) as tanggal, SUM(total_bayar) as total')
            ->groupBy('tanggal')
            ->pluck('total', 'tanggal');

        $grafikPenjualan = collect(range(0, 6))->map(function (int $offset) use ($hariIni, $pendapatanGrafik): array {
            $tanggal = $hariIni->copy()->subDays(6 - $offset);
            $tanggalKey = $tanggal->toDateString();

            return [
                'tanggal' => $tanggalKey,
                'label' => $tanggal->format('d/m'),
                'total' => (float) ($pendapatanGrafik[$tanggalKey] ?? 0),
            ];
        })->values();

        $notifikasiTerbaru = Pesanan::query()
            ->with(['detailPesanan' => fn ($query) => $query->where('status_item', 'aktif')])
            ->latest('created_at')
            ->limit(5)
            ->get()
            ->map(fn (Pesanan $pesanan): array => [
                'id_pesanan' => $pesanan->id_pesanan,
                'kode_pesanan' => $pesanan->kode_pesanan,
                'nama_pelanggan' => $pesanan->nama_pelanggan ?: 'Walk-in',
                'ringkasan_item' => $pesanan->detailPesanan
                    ->map(fn ($item) => $item->jumlah.'x '.$item->nama_item)
                    ->implode(' + ') ?: 'Tidak ada item aktif',
                'jam' => $pesanan->created_at?->format('H:i') ?? '-',
            ])
            ->values();

        return Inertia::render('admin/dashboard', [
            'jumlah_pesanan_hari_ini' => Pesanan::whereDate('created_at', $hariIni)->count(),
            'pendapatan_hari_ini' => (float) (clone $pesananTerverifikasi)
                ->whereDate('created_at', $hariIni)
                ->sum('total_bayar'),
            'jumlah_menunggu_deposit' => Pesanan::where('status_pembayaran', 'menunggu_verifikasi')->count(),
            'jumlah_pesanan_selesai' => Pesanan::where('status_pesanan', 'selesai')->count(),
            'grafik_penjualan' => $grafikPenjualan,
            'notifikasi_terbaru' => $notifikasiTerbaru,
            'jumlah_produk_sold_out' => Produk::where('status_aktif', false)->count(),
        ]);
    }

    public function notificationsSummary(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'diproses' => Pesanan::where('status_pesanan', 'diproses')->count(),
            'menunggu_verifikasi' => Pesanan::where('status_pembayaran', 'menunggu_verifikasi')->count(),
            'latest_id' => Pesanan::max('id_pesanan'),
        ]);
    }
}
