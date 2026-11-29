<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DetailPesanan;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LaporanController extends Controller
{
    public function index(Request $request): Response
    {
        // Validasi filter periode dari form laporan (boleh kosong, nanti default bulan berjalan)
        $data = $request->validate([
            'tanggal_mulai' => ['nullable', 'date'],
            'tanggal_selesai' => ['nullable', 'date', 'after_or_equal:tanggal_mulai'],
        ]);

        // Default filter = bulan berjalan (tanggal 1 sampai hari terakhir bulan ini)
        $tanggal_mulai = $data['tanggal_mulai'] ?? now()->startOfMonth()->toDateString();
        $tanggal_selesai = $data['tanggal_selesai'] ?? now()->endOfMonth()->toDateString();

        // Laporan diambil dari tabel detail_pesanan (satu baris per item),
        // lalu dikelompokkan per nama_item: total porsi terjual & total pendapatan per item.
        $laporan = DetailPesanan::query()
            ->selectRaw('nama_item, SUM(jumlah) as total_terjual, SUM(subtotal_item) as total_pendapatan')
            ->whereHas('pesanan', function ($query) use ($tanggal_mulai, $tanggal_selesai) {
                $query->whereDate('created_at', '>=', $tanggal_mulai)
                    ->whereDate('created_at', '<=', $tanggal_selesai)
                    ->where('status_pembayaran', 'terverifikasi');
            })
            ->where('status_item', 'aktif')
            ->groupBy('nama_item')
            ->orderByDesc('total_terjual')
            ->get()
            ->map(fn ($item): array => [
                'nama_item' => $item->nama_item,
                'total_terjual' => (int) $item->total_terjual,
                'total_pendapatan' => (float) $item->total_pendapatan,
            ])
            ->values();

        $total_pendapatan = (float) $laporan->sum('total_pendapatan');

        return Inertia::render('admin/laporan', [
            'laporan' => $laporan,
            'total_pendapatan' => $total_pendapatan,
            'tanggal_mulai' => $tanggal_mulai,
            'tanggal_selesai' => $tanggal_selesai,
            'periode_label' => Carbon::parse($tanggal_mulai)->translatedFormat('d M Y')
                .' – '
                .Carbon::parse($tanggal_selesai)->translatedFormat('d M Y'),
        ]);
    }
}
