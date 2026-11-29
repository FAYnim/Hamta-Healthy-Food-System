import { Head, Link } from '@inertiajs/react';
import {
    CategoryScale,
    Chart,
    LineController,
    LineElement,
    LinearScale,
    PointElement,
    Tooltip,
} from 'chart.js';
import { ChartColumnIncreasing, Check, Clock, ShoppingBag } from 'lucide-react';
import { useEffect, useRef } from 'react';
import AdminLayout from '../../admin/layouts/admin_layout';
import { formatRupiah } from '../../admin/utils/formatters';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip);

export default function Dashboard({
    jumlah_pesanan_hari_ini = 0,
    pendapatan_hari_ini = 0,
    jumlah_menunggu_deposit = 0,
    jumlah_pesanan_selesai = 0,
    grafik_penjualan = [],
    notifikasi_terbaru = [],
    jumlah_produk_sold_out = 0,
}) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const labels = grafik_penjualan.map((item) => item.label);
        const values = grafik_penjualan.map((item) => Number(item.total) || 0);

        const chart = new Chart(canvas, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Penjualan',
                        data: values,
                        borderColor: '#65BD5E',
                        backgroundColor: '#65BD5E',
                        borderWidth: 2,
                        pointRadius: 4,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#FFFFFF',
                        pointBorderWidth: 2,
                        tension: 0.25,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => formatRupiah(context.parsed.y),
                        },
                    },
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: '#8A8A8A', maxRotation: 0 },
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#8A8A8A',
                            maxTicksLimit: 5,
                            callback: (value) => formatRupiah(value),
                        },
                    },
                },
            },
        });

        return () => chart.destroy();
    }, [grafik_penjualan]);

    return (
        <>
            <Head title="Dashboard Admin" />

            {jumlah_produk_sold_out > 0 && (
                <Link
                    href="/admin/kelola-menu"
                    className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-800 hover:bg-red-100/70 transition"
                    role="alert"
                >
                    <span>{jumlah_produk_sold_out} produk sedang sold-out dan tidak tersedia untuk dipesan.</span>
                    <span className="shrink-0 underline">Kelola Menu</span>
                </Link>
            )}

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100 flex flex-col justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-hamta-dark text-white flex items-center justify-center shrink-0">
                            <ShoppingBag className="w-5 h-5" />
                        </div>
                        <span className="text-hamta-black font-semibold text-base">Total Pesanan</span>
                    </div>
                    <div className="mt-6 mb-2 text-center">
                        <span className="text-4xl font-extrabold text-hamta-black tracking-tight">
                            {jumlah_pesanan_hari_ini}
                        </span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100 flex flex-col justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-hamta-dark text-white flex items-center justify-center shrink-0">
                            <ChartColumnIncreasing className="w-5 h-5" />
                        </div>
                        <span className="text-hamta-black font-semibold text-base">Penjualan</span>
                    </div>
                    <div className="mt-6 mb-2 text-center">
                        <span className="text-3xl lg:text-[28px] xl:text-3xl font-extrabold text-hamta-black tracking-tight">
                            {formatRupiah(pendapatan_hari_ini)}
                        </span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100 flex flex-col justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-hamta-dark text-white flex items-center justify-center shrink-0">
                            <Clock className="w-5 h-5" />
                        </div>
                        <span className="text-hamta-black font-semibold text-base leading-tight">
                            Menunggu
                            <br className="hidden sm:inline" /> Deposit
                        </span>
                    </div>
                    <div className="mt-6 mb-2 text-center">
                        <span className="text-4xl font-extrabold text-hamta-black tracking-tight">
                            {jumlah_menunggu_deposit}
                        </span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100 flex flex-col justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-full bg-hamta-dark text-white flex items-center justify-center shrink-0">
                            <Check className="w-5 h-5" />
                        </div>
                        <span className="text-hamta-black font-semibold text-base leading-tight">
                            Pesanan
                            <br className="hidden sm:inline" /> Selesai
                        </span>
                    </div>
                    <div className="mt-6 mb-2 text-center">
                        <span className="text-4xl font-extrabold text-hamta-black tracking-tight">
                            {jumlah_pesanan_selesai}
                        </span>
                    </div>
                </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <div className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100 flex flex-col">
                    <h3 className="text-xl font-bold text-hamta-black mb-6 tracking-tight">
                        Grafik Penjualan 7 Hari Terakhir
                    </h3>
                    <div className="relative h-72 w-full">
                        <canvas ref={canvasRef} aria-label="Grafik penjualan 7 hari terakhir" role="img" />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100 flex flex-col">
                    <h3 className="text-xl font-bold text-hamta-black mb-2 tracking-tight">Notifikasi Terbaru</h3>

                    <div className="flex-1 flex flex-col divide-y divide-hamta-gray/25">
                        {notifikasi_terbaru.length > 0 ? (
                            notifikasi_terbaru.map((pesanan) => (
                                <Link
                                    key={pesanan.id_pesanan}
                                    href={`/admin/daftar-pesanan?detail=${pesanan.id_pesanan}`}
                                    className="py-3.5 first:pt-2 block hover:bg-stone-50/70 rounded-lg px-2 -mx-2 transition"
                                >
                                    <div className="flex items-baseline justify-between gap-4">
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-hamta-black text-base leading-snug truncate">
                                                {pesanan.nama_pelanggan}
                                            </h4>
                                            <p className="text-sm text-hamta-gray font-normal mt-0.5 truncate">
                                                {pesanan.ringkasan_item}
                                            </p>
                                        </div>
                                        <span className="text-xs font-semibold text-hamta-black shrink-0">
                                            {pesanan.jam}
                                        </span>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <p className="py-6 text-sm text-hamta-gray">Belum ada pesanan.</p>
                        )}
                    </div>
                </div>
            </section>
        </>
    );
}

Dashboard.layout = (page) => <AdminLayout title="Dashboard">{page}</AdminLayout>;
