import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AdminLayout from '../../admin/layouts/admin_layout';
import { formatRupiah } from '../../admin/utils/formatters';

export default function Laporan({
    laporan = [],
    total_pendapatan = 0,
    tanggal_mulai = '',
    tanggal_selesai = '',
    periode_label = '',
}) {
    const { props } = usePage();
    const [mulai, setMulai] = useState(tanggal_mulai);
    const [selesai, setSelesai] = useState(tanggal_selesai);

    useEffect(() => {
        setMulai(tanggal_mulai);
        setSelesai(tanggal_selesai);
    }, [tanggal_mulai, tanggal_selesai]);

    const handleFilter = (e) => {
        e.preventDefault();
        router.get(
            '/admin/laporan',
            { tanggal_mulai: mulai, tanggal_selesai: selesai },
            { preserveState: true, preserveScroll: true }
        );
    };

    const errors = props.errors || {};

    return (
        <>
            <Head title="Laporan Penjualan" />

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-6">
                <form onSubmit={handleFilter} className="flex flex-col md:flex-row items-end gap-4">
                    <div className="flex-1 min-w-0 w-full">
                        <label htmlFor="tanggal_mulai" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Dari Tanggal
                        </label>
                        <input
                            type="date"
                            id="tanggal_mulai"
                            value={mulai}
                            onChange={(e) => setMulai(e.target.value)}
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                    </div>

                    <div className="flex-1 min-w-0 w-full">
                        <label htmlFor="tanggal_selesai" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Sampai Tanggal
                        </label>
                        <input
                            type="date"
                            id="tanggal_selesai"
                            value={selesai}
                            onChange={(e) => setSelesai(e.target.value)}
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                    </div>

                    <div className="shrink-0">
                        <button
                            type="submit"
                            className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                        >
                            Tampilkan
                        </button>
                    </div>
                </form>

                {errors.tanggal_selesai && (
                    <p className="mt-2 text-xs font-semibold text-red-600">{errors.tanggal_selesai}</p>
                )}

                <p className="mt-3 text-xs text-hamta-gray">
                    Periode: <span className="font-semibold text-hamta-black">{periode_label}</span> &middot; hanya
                    transaksi dengan pembayaran <span className="font-semibold">terverifikasi</span>, item{' '}
                    <span className="font-semibold">aktif</span>
                </p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#E5E5E5] text-hamta-black text-sm font-bold">
                                <th className="py-4 px-6">#</th>
                                <th className="py-4 px-6">Nama Item</th>
                                <th className="py-4 px-6 text-center w-40">Jumlah Terjual</th>
                                <th className="py-4 px-6 text-right w-52">Total Pendapatan</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-stone-200 text-sm">
                            {laporan.length > 0 ? (
                                laporan.map((item, i) => (
                                    <tr key={`${item.nama_item}-${i}`} className="hover:bg-stone-50/50 transition">
                                        <td className="py-5 px-6 text-hamta-gray font-medium">{i + 1}</td>
                                        <td className="py-5 px-6 font-bold text-hamta-black text-base">
                                            {item.nama_item}
                                        </td>
                                        <td className="py-5 px-6 text-center font-semibold text-hamta-black">
                                            {new Intl.NumberFormat('id-ID').format(item.total_terjual)} porsi
                                        </td>
                                        <td className="py-5 px-6 text-right font-bold text-hamta-dark">
                                            {formatRupiah(item.total_pendapatan)}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className="py-14 px-6 text-center text-hamta-gray">
                                        <p className="font-semibold text-hamta-black mb-1">Tidak ada data penjualan</p>
                                        <p className="text-sm">
                                            Belum ada transaksi terverifikasi di periode {periode_label}.
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>

                        {laporan.length > 0 && (
                            <tfoot>
                                <tr className="bg-hamta-cream border-t-2 border-stone-200">
                                    <td colSpan={3} className="py-4 px-6 text-sm font-bold text-right text-hamta-black">
                                        Total Pendapatan Periode Ini
                                    </td>
                                    <td className="py-4 px-6 text-right font-bold text-lg text-hamta-dark">
                                        {formatRupiah(total_pendapatan)}
                                    </td>
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </div>
        </>
    );
}

Laporan.layout = (page) => <AdminLayout title="Laporan Penjualan">{page}</AdminLayout>;
