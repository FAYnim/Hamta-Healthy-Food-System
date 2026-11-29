import { Head, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ClipboardPen,
    Clock,
    Eye,
    FileSearch,
    Search,
    TimerOff,
    XCircle,
} from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import Pagination from '../../admin/components/pagination';
import PesananDetailDrawer from '../../admin/components/pesanan_detail_drawer';
import AdminLayout from '../../admin/layouts/admin_layout';
import { formatRupiah } from '../../admin/utils/formatters';

const STATUS_TABS = [
    { nilai: '', label: 'Semua' },
    { nilai: 'diproses', label: 'Diproses' },
    { nilai: 'siap', label: 'Siap' },
    { nilai: 'selesai', label: 'Selesai' },
    { nilai: 'batal', label: 'Batal' },
];

function StatusBadge({ statusPesanan, statusPembayaran }) {
    const isBatal = statusPesanan === 'batal';
    const isPendingPay = ['pending', 'menunggu_verifikasi'].includes(statusPembayaran);

    let badgeClass = 'bg-[#BEE3B6] text-hamta-dark';
    if (isBatal) {
        badgeClass = 'bg-red-100 text-red-700';
    } else if (statusPesanan === 'diproses' && isPendingPay) {
        badgeClass = 'bg-amber-100 text-amber-800 border border-amber-300/80';
    }

    return (
        <span className={`inline-block px-3 py-1 rounded-full font-semibold text-xs capitalize ${badgeClass}`}>
            {statusPesanan}
        </span>
    );
}

function PayBadge({ statusPembayaran }) {
    if (['terverifikasi', 'settlement'].includes(statusPembayaran)) {
        return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Lunas</span>
            </span>
        );
    }
    if (statusPembayaran === 'pending') {
        return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Menunggu Bayar</span>
            </span>
        );
    }
    if (statusPembayaran === 'menunggu_verifikasi') {
        return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                <FileSearch className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Verifikasi TF</span>
            </span>
        );
    }
    if (statusPembayaran === 'expired') {
        return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600">
                <TimerOff className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span>QR Kedaluwarsa</span>
            </span>
        );
    }
    if (['ditolak', 'gagal'].includes(statusPembayaran)) {
        return (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600">
                <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span>Bayar Gagal</span>
            </span>
        );
    }
    return null;
}

export default function DaftarPesanan({ pesanan, status = '', q = '', detail_id = null }) {
    const [searchText, setSearchText] = useState(q || '');
    const [expandedId, setExpandedId] = useState(detail_id || null);
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (detail_id) {
            setExpandedId(detail_id);
        }
    }, [detail_id]);

    useEffect(() => {
        setSearchText(q || '');
    }, [q]);

    const visitFilter = (nextStatus, nextQ) => {
        const params = {};
        if (nextStatus) params.status = nextStatus;
        if (nextQ && nextQ.trim() !== '') params.q = nextQ.trim();
        router.get('/admin/daftar-pesanan', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return undefined;
        }
        const timer = window.setTimeout(() => {
            if (searchText.trim() !== (q || '').trim()) {
                visitFilter(status || '', searchText);
            }
        }, 300);

        return () => window.clearTimeout(timer);
    }, [searchText]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        visitFilter(status || '', searchText);
    };

    const items = pesanan?.data || [];

    return (
        <>
            <Head title="Daftar Pesanan" />

            <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm border border-stone-100 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 md:gap-4">
                <div className="flex items-center gap-2 sm:gap-3 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {STATUS_TABS.map((tab) => {
                        const aktif = (status || '') === tab.nilai;
                        return (
                            <button
                                key={tab.label}
                                type="button"
                                aria-current={aktif ? 'page' : undefined}
                                onClick={() => visitFilter(tab.nilai, searchText)}
                                className={`px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm shrink-0 transition cursor-pointer ${
                                    aktif
                                        ? 'bg-hamta-green text-white font-bold shadow-sm'
                                        : 'text-hamta-black hover:bg-stone-100 font-semibold'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={handleSearchSubmit} className="flex items-center gap-3.5 w-full md:w-auto justify-end">
                    <div className="relative w-full md:w-64">
                        <input
                            type="text"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder="Cari Pesanan"
                            className="w-full bg-white border border-stone-300 rounded-xl pl-4 pr-10 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green"
                        />
                        <button
                            type="submit"
                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center cursor-pointer"
                            aria-label="Cari"
                        >
                            <Search className="w-4 h-4 text-hamta-gray" />
                        </button>
                    </div>
                </form>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#E5E5E5] text-hamta-black text-sm font-bold">
                                <th className="py-4 px-6">No. Pesanan</th>
                                <th className="py-4 px-6">Customer</th>
                                <th className="py-4 px-6">Cabang</th>
                                <th className="py-4 px-6">Total</th>
                                <th className="py-4 px-6">Catatan Pembeli</th>
                                <th className="py-4 px-6">Status</th>
                                <th className="py-4 px-6 text-center w-36">Aksi</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-stone-200 text-sm">
                            {items.length > 0 ? (
                                items.map((item) => {
                                    const isOpen = expandedId === item.id_pesanan;
                                    const catatanItems = item.detail_pesanan.filter(
                                        (d) => d.catatan && d.catatan.trim() !== ''
                                    );

                                    return (
                                        <Fragment key={item.id_pesanan}>
                                            <tr className="hover:bg-stone-50/50 transition">
                                                <td className="py-5 px-6 font-semibold text-hamta-black">
                                                    {item.kode_pesanan}
                                                </td>
                                                <td className="py-5 px-6 font-bold text-hamta-black text-base">
                                                    {item.nama_pelanggan || 'Walk-in'}
                                                </td>
                                                <td className="py-5 px-6 font-medium text-hamta-black">
                                                    {item.cabang_nama || '-'}
                                                </td>
                                                <td className="py-5 px-6 font-bold text-hamta-black text-base">
                                                    {formatRupiah(item.total_bayar)}
                                                </td>
                                                <td className="py-5 px-6 max-w-xs">
                                                    {catatanItems.length > 0 ? (
                                                        <div className="space-y-1.5">
                                                            {catatanItems.map((catItem) => (
                                                                <div
                                                                    key={catItem.id_detail}
                                                                    className="inline-flex items-start gap-1.5 bg-amber-50/90 border border-amber-200/80 text-amber-900 rounded-lg px-2.5 py-1 text-xs"
                                                                >
                                                                    <ClipboardPen className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                                                                    <span className="break-words">
                                                                        <strong className="font-semibold text-stone-700">
                                                                            {catItem.nama_item}:
                                                                        </strong>{' '}
                                                                        {catItem.catatan}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-stone-400 italic">
                                                            - Tidak ada -
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-5 px-6">
                                                    <div className="flex flex-col items-start gap-1">
                                                        <StatusBadge
                                                            statusPesanan={item.status_pesanan}
                                                            statusPembayaran={item.status_pembayaran}
                                                        />
                                                        <PayBadge statusPembayaran={item.status_pembayaran} />
                                                    </div>
                                                </td>
                                                <td className="py-5 px-6 text-center">
                                                    <button
                                                        type="button"
                                                        aria-expanded={isOpen}
                                                        onClick={() =>
                                                            setExpandedId((curr) =>
                                                                curr === item.id_pesanan ? null : item.id_pesanan
                                                            )
                                                        }
                                                        className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-hamta-black font-semibold text-xs transition cursor-pointer ${
                                                            isOpen
                                                                ? 'bg-hamta-black text-white'
                                                                : 'text-hamta-black hover:bg-stone-100'
                                                        }`}
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                        <span>Detail</span>
                                                    </button>
                                                </td>
                                            </tr>

                                            {isOpen && (
                                                <tr>
                                                    <td colSpan={7} className="p-0 border-0">
                                                        <div className="bg-white border-y border-stone-200 px-4 sm:px-6 py-4">
                                                            <PesananDetailDrawer pesanan={item} />
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={7} className="py-14 px-6 text-center text-hamta-gray font-medium">
                                        Belum ada pesanan{q ? ' yang cocok dengan pencarian.' : '.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {pesanan?.last_page > 1 && (
                    <div className="px-6 py-4 border-t border-stone-200">
                        <Pagination links={pesanan.links} />
                    </div>
                )}
            </div>
        </>
    );
}

DaftarPesanan.layout = (page) => <AdminLayout title="Daftar Pesanan">{page}</AdminLayout>;
