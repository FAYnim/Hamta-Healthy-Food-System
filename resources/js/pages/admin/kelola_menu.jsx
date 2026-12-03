import { Head, Link, router, useForm } from '@inertiajs/react';
import { CloudUpload, Image as ImageIcon, Pencil, Search, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../../admin/components/confirm_dialog';
import Modal from '../../admin/components/modal';
import Pagination from '../../admin/components/pagination';
import AdminLayout from '../../admin/layouts/admin_layout';
import { formatAngkaRibuan, formatRupiah, stripNonDigits } from '../../admin/utils/formatters';

const KATEGORI_TABS = [
    { nilai: null, label: 'Semua' },
    { nilai: 'Salad', label: 'Salad' },
    { nilai: 'Sandwich', label: 'Sandwich' },
    { nilai: 'Wrap', label: 'Wrap' },
    { nilai: 'Juice', label: 'Juice' },
];

export default function KelolaMenu({
    produk,
    kategori = null,
    cari = null,
    tab = 'produk',
    komponen = [],
    salad_dasar = [],
    bahan = [],
    tab_counts = { produk: 0, komponen: 0, bahan: 0 },
}) {
    const [searchText, setSearchText] = useState(cari || '');
    const [komponenJenisFilter, setKomponenJenisFilter] = useState('semua');
    const [komponenSearch, setKomponenSearch] = useState('');
    const isFirstRender = useRef(true);

    // Modals state
    const [menuModal, setMenuModal] = useState({ open: false, mode: 'create', item: null, previewUrl: '' });
    const [komponenModal, setKomponenModal] = useState({ open: false, mode: 'create', item: null, previewUrl: '' });
    const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'produk' | 'komponen', item }
    const [busyDelete, setBusyDelete] = useState(false);

    const menuForm = useForm({
        nama_produk: '',
        deskripsi: '',
        kategori: 'Salad',
        harga: '',
        bisa_dikustom: false,
        foto: null,
    });

    const komponenForm = useForm({
        nama_komponen: '',
        jenis: 'sayuran',
        harga_tambahan: '0',
        status_aktif: true,
        foto: null,
    });

    useEffect(() => {
        setSearchText(cari || '');
    }, [cari]);

    const visitProdukFilter = (nextKategori, nextCari) => {
        const params = { tab: 'produk' };
        if (nextKategori) params.kategori = nextKategori;
        if (nextCari && nextCari.trim() !== '') params.cari = nextCari.trim();
        router.get('/admin/kelola-menu', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    useEffect(() => {
        if (tab !== 'produk') return undefined;
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return undefined;
        }
        const timer = window.setTimeout(() => {
            if (searchText.trim() !== (cari || '').trim()) {
                visitProdukFilter(kategori, searchText);
            }
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchText, tab]);

    const switchTab = (nextTab) => {
        router.get(
            '/admin/kelola-menu',
            { tab: nextTab },
            { preserveState: true, preserveScroll: true }
        );
    };

    const openCreateMenu = () => {
        menuForm.reset();
        menuForm.clearErrors();
        menuForm.setData({
            nama_produk: '',
            deskripsi: '',
            kategori: 'Salad',
            harga: '',
            bisa_dikustom: false,
            foto: null,
        });
        setMenuModal({ open: true, mode: 'create', item: null, previewUrl: '' });
    };

    const openEditMenu = (item) => {
        menuForm.clearErrors();
        menuForm.setData({
            nama_produk: item.nama_produk || '',
            deskripsi: item.deskripsi || '',
            kategori: item.kategori || 'Salad',
            harga: item.harga_offline ? formatAngkaRibuan(Math.round(item.harga_offline)) : '',
            bisa_dikustom: Boolean(item.bisa_dikustom),
            foto: null,
        });
        setMenuModal({
            open: true,
            mode: 'edit',
            item,
            previewUrl: item.foto_url || '',
        });
    };

    const handleMenuFotoChange = (e) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;
        menuForm.setData('foto', file);
        const reader = new FileReader();
        reader.onload = (ev) => {
            setMenuModal((prev) => ({ ...prev, previewUrl: String(ev.target?.result || '') }));
        };
        reader.readAsDataURL(file);
    };

    const submitMenu = (e) => {
        e.preventDefault();
        const rawHarga = stripNonDigits(menuForm.data.harga);

        if (menuModal.mode === 'create') {
            menuForm.transform((data) => ({
                ...data,
                harga: rawHarga,
                bisa_dikustom: data.bisa_dikustom ? '1' : '0',
            }));
            menuForm.post('/admin/kelola-menu', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setMenuModal({ open: false, mode: 'create', item: null, previewUrl: '' }),
            });
        } else if (menuModal.item) {
            menuForm.transform((data) => ({
                ...data,
                _method: 'PATCH',
                harga: rawHarga,
                bisa_dikustom: data.bisa_dikustom ? '1' : '0',
            }));
            menuForm.post(`/admin/kelola-menu/${menuModal.item.id_produk}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setMenuModal({ open: false, mode: 'create', item: null, previewUrl: '' }),
            });
        }
    };

    const openCreateKomponen = () => {
        komponenForm.clearErrors();
        komponenForm.setData({
            nama_komponen: '',
            jenis: 'sayuran',
            harga_tambahan: '0',
            status_aktif: true,
            foto: null,
        });
        setKomponenModal({ open: true, mode: 'create', item: null, previewUrl: '' });
    };

    const openEditKomponen = (item) => {
        komponenForm.clearErrors();
        komponenForm.setData({
            nama_komponen: item.nama_komponen || '',
            jenis: item.jenis || 'sayuran',
            harga_tambahan: String(Math.round(item.harga_tambahan || 0)),
            status_aktif: Boolean(item.status_aktif),
            foto: null,
        });
        setKomponenModal({ open: true, mode: 'edit', item, previewUrl: item.foto_url || '' });
    };

    const handleKomponenFotoChange = (e) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;
        komponenForm.setData('foto', file);
        const reader = new FileReader();
        reader.onload = (ev) => {
            setKomponenModal((prev) => ({ ...prev, previewUrl: String(ev.target?.result || '') }));
        };
        reader.readAsDataURL(file);
    };

    const submitKomponen = (e) => {
        e.preventDefault();
        if (komponenModal.mode === 'create') {
            komponenForm.transform((data) => ({
                ...data,
                status_aktif: data.status_aktif ? '1' : '0',
            }));
            komponenForm.post('/admin/kelola-menu/komponen', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setKomponenModal({ open: false, mode: 'create', item: null, previewUrl: '' }),
            });
        } else if (komponenModal.item) {
            komponenForm.transform((data) => ({
                ...data,
                _method: 'PATCH',
                status_aktif: data.status_aktif ? '1' : '0',
            }));
            komponenForm.post(`/admin/kelola-menu/komponen/${komponenModal.item.id_komponen}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => setKomponenModal({ open: false, mode: 'create', item: null, previewUrl: '' }),
            });
        }
    };

    const confirmDelete = () => {
        if (!deleteTarget || busyDelete) return;
        setBusyDelete(true);
        const url =
            deleteTarget.type === 'produk'
                ? `/admin/kelola-menu/${deleteTarget.item.id_produk}`
                : `/admin/kelola-menu/komponen/${deleteTarget.item.id_komponen}`;

        router.delete(url, {
            preserveScroll: true,
            onFinish: () => {
                setBusyDelete(false);
                setDeleteTarget(null);
            },
        });
    };

    const produkItems = produk?.data || [];
    const filteredKomponen = komponen.filter((item) => {
        if (komponenJenisFilter !== 'semua' && item.jenis !== komponenJenisFilter) return false;
        if (komponenSearch.trim() !== '') {
            return item.nama_komponen.toLowerCase().includes(komponenSearch.trim().toLowerCase());
        }
        return true;
    });
    const activeSaladDasarCount = salad_dasar.filter((b) => b.status_aktif).length;

    return (
        <>
            <Head title="Kelola Menu" />

            {/* Primary Navigation Tabs */}
            <div className="flex items-center gap-2 mb-6 border-b border-stone-200/80 pb-2 overflow-x-auto">
                {[
                    { key: 'produk', label: `Menu Reguler (${tab_counts.produk ?? produk?.total ?? 0})` },
                    { key: 'komponen', label: `Komponen Kreasikan Salad (${tab_counts.komponen ?? komponen.length})` },
                    // { key: 'bahan', label: `Daftar Bahan & Alergen (${tab_counts.bahan ?? bahan.length})` },
                ].map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => switchTab(t.key)}
                        className={`px-5 py-2.5 rounded-xl font-bold text-sm transition shrink-0 cursor-pointer ${
                            tab === t.key
                                ? 'bg-hamta-green text-white shadow-sm'
                                : 'text-hamta-black hover:bg-white bg-white/60'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === 'produk' && (
                <>
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto">
                            {KATEGORI_TABS.map((t) => {
                                const aktif = kategori === t.nilai;
                                return (
                                    <button
                                        key={t.label}
                                        type="button"
                                        aria-current={aktif ? 'page' : undefined}
                                        onClick={() => visitProdukFilter(t.nilai, searchText)}
                                        className={`px-5 py-2 rounded-xl text-sm shrink-0 transition cursor-pointer ${
                                            aktif
                                                ? 'bg-hamta-green text-white font-bold shadow-sm'
                                                : 'text-hamta-black hover:bg-stone-100 font-semibold'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-3.5 w-full md:w-auto justify-end">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    visitProdukFilter(kategori, searchText);
                                }}
                                className="relative w-full md:w-64"
                            >
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Cari Menu"
                                    aria-label="Cari menu"
                                    className="w-full bg-white border border-stone-300 rounded-xl pl-4 pr-10 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                                />
                                <button
                                    type="submit"
                                    aria-label="Cari menu"
                                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center cursor-pointer"
                                >
                                    <Search className="w-4 h-4 text-hamta-gray" />
                                </button>
                            </form>

                            <button
                                type="button"
                                onClick={openCreateMenu}
                                className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition shrink-0 cursor-pointer"
                            >
                                Tambah Menu
                            </button>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#E5E5E5] text-hamta-black text-sm font-bold">
                                        <th className="py-4 px-6 w-32">Foto</th>
                                        <th className="py-4 px-6">Menu</th>
                                        <th className="py-4 px-6">Kategori</th>
                                        <th className="py-4 px-6 text-center w-32">Status</th>
                                        <th className="py-4 px-6">Harga</th>
                                        <th className="py-4 px-6 text-center w-28">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-200 text-sm">
                                    {produkItems.length > 0 ? (
                                        produkItems.map((item) => (
                                            <tr
                                                key={item.id_produk}
                                                className={`hover:bg-stone-50/50 transition ${
                                                    item.status_aktif ? '' : 'opacity-60'
                                                }`}
                                            >
                                                <td className="py-4 px-6">
                                                    <div className="w-20 h-14 bg-[#D9D9D9] rounded-xl flex items-center justify-center overflow-hidden">
                                                        {item.foto_url ? (
                                                            <img
                                                                src={item.foto_url}
                                                                alt={item.nama_produk}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <ImageIcon className="w-6 h-6 text-stone-500" />
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6 font-bold text-hamta-black text-base">
                                                    {item.nama_produk}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span className="inline-block bg-hamta-green text-white font-semibold text-xs px-4 py-1 rounded-full">
                                                        {item.kategori}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <button
                                                        type="button"
                                                        role="switch"
                                                        aria-checked={item.status_aktif}
                                                        aria-label={`Status ketersediaan ${item.nama_produk}`}
                                                        title={
                                                            item.status_aktif
                                                                ? 'Klik untuk menandai sold-out'
                                                                : 'Klik untuk mengaktifkan kembali'
                                                        }
                                                        onClick={() =>
                                                            router.patch(
                                                                `/admin/kelola-menu/${item.id_produk}/status`,
                                                                {},
                                                                { preserveScroll: true, preserveState: true }
                                                            )
                                                        }
                                                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                                            item.status_aktif
                                                                ? 'bg-hamta-green hover:bg-[#58a851]'
                                                                : 'bg-stone-300 hover:bg-stone-400'
                                                        }`}
                                                    >
                                                        <span className="sr-only">
                                                            {item.status_aktif ? 'Tersedia' : 'Sold-out'}
                                                        </span>
                                                        <span
                                                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                                                                item.status_aktif ? 'translate-x-6' : 'translate-x-1'
                                                            }`}
                                                        />
                                                    </button>
                                                </td>
                                                <td className="py-4 px-6 font-bold text-hamta-black text-base">
                                                    {formatRupiah(item.harga_offline)}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditMenu(item)}
                                                            aria-label={`Edit ${item.nama_produk}`}
                                                            className="w-9 h-9 rounded-lg bg-[#E08A3C] hover:bg-[#d07b30] text-white flex items-center justify-center transition cursor-pointer"
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget({ type: 'produk', item })}
                                                            aria-label={`Hapus ${item.nama_produk}`}
                                                            className="w-9 h-9 rounded-lg bg-hamta-red hover:bg-[#d04b4b] text-white flex items-center justify-center transition cursor-pointer"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="py-10 px-6 text-center text-hamta-gray">
                                                {produk?.total > 0 ? (
                                                    <>
                                                        <p className="mb-3">Halaman ini tidak memiliki menu.</p>
                                                        <Link
                                                            href="/admin/kelola-menu"
                                                            className="inline-block bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-xl transition"
                                                        >
                                                            Ke halaman pertama
                                                        </Link>
                                                    </>
                                                ) : kategori !== null || cari !== null ? (
                                                    <>
                                                        <p className="mb-3">Tidak ada menu yang cocok dengan filter.</p>
                                                        <Link
                                                            href="/admin/kelola-menu"
                                                            className="inline-block bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-xl transition"
                                                        >
                                                            Reset filter
                                                        </Link>
                                                    </>
                                                ) : (
                                                    'Belum ada menu. Klik "Tambah Menu" untuk menambahkan.'
                                                )}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {produk?.last_page > 1 && (
                            <div className="px-6 py-4 border-t border-stone-100">
                                <Pagination links={produk.links} />
                            </div>
                        )}
                    </div>
                </>
            )}

            {tab === 'komponen' && (
                <>
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex flex-col gap-2">
                            <h3 className="text-lg font-bold text-hamta-black">Komponen Kreasikan Salad Sendiri</h3>
                            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl w-fit">
                                {[
                                    { key: 'semua', label: 'Semua' },
                                    { key: 'sayuran', label: 'Sayuran' },
                                    { key: 'protein', label: 'Protein' },
                                ].map((f) => (
                                    <button
                                        key={f.key}
                                        type="button"
                                        onClick={() => setKomponenJenisFilter(f.key)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                                            komponenJenisFilter === f.key
                                                ? 'bg-white text-hamta-green shadow-sm'
                                                : 'text-stone-600 hover:text-hamta-black'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="relative w-full sm:w-56">
                                <input
                                    type="text"
                                    value={komponenSearch}
                                    onChange={(e) => setKomponenSearch(e.target.value)}
                                    placeholder="Cari komponen..."
                                    aria-label="Cari komponen"
                                    className="w-full bg-white border border-stone-300 rounded-xl pl-3.5 pr-9 py-2 text-xs font-medium text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green"
                                />
                                <Search className="w-3.5 h-3.5 text-hamta-gray absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                            <button
                                type="button"
                                onClick={openCreateKomponen}
                                className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition shrink-0 cursor-pointer"
                            >
                                + Tambah Komponen
                            </button>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-hamta-black">Salad Dasar (Base Kreasikan Salad)</h4>
                                <span
                                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                        activeSaladDasarCount > 0
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-100 text-amber-800'
                                    }`}
                                >
                                    {activeSaladDasarCount} aktif
                                </span>
                            </div>
                            {salad_dasar.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                    {salad_dasar.map((base) => (
                                        <span
                                            key={base.id_produk}
                                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${
                                                base.status_aktif
                                                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                                    : 'bg-stone-100 border-stone-200 text-stone-500 line-through'
                                            }`}
                                        >
                                            <span>{base.nama_produk}</span>
                                            <span className="text-[11px] font-bold opacity-80">
                                                {formatRupiah(base.harga_online)}
                                            </span>
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-amber-700 mt-1">
                                    Belum ada produk yang ditandai &ldquo;Bisa dikustom&rdquo;. Halaman publik tidak bisa dipesan sebelum ada minimal 1 salad dasar aktif.
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => visitProdukFilter('Salad', '')}
                            className="text-xs font-bold text-hamta-green hover:text-[#3d7a37] bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 rounded-xl transition shrink-0 cursor-pointer self-start lg:self-center"
                        >
                            Atur Base di Menu Reguler &rarr;
                        </button>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#E5E5E5] text-hamta-black text-sm font-bold">
                                        <th className="py-4 px-6">Nama Komponen</th>
                                        <th className="py-4 px-6 w-36">Jenis</th>
                                        <th className="py-4 px-6 text-center w-32">Status</th>
                                        <th className="py-4 px-6">Harga Tambahan</th>
                                        <th className="py-4 px-6 text-center w-28">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-200 text-sm">
                                    {filteredKomponen.length > 0 ? (
                                        filteredKomponen.map((item) => (
                                            <tr
                                                key={item.id_komponen}
                                                className={`hover:bg-stone-50/50 transition ${
                                                    item.status_aktif ? '' : 'opacity-60'
                                                }`}
                                            >
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-3">
                                                        {item.foto_url ? (
                                                            <div className="w-11 h-11 rounded-full bg-stone-50 border border-stone-200 flex items-center justify-center p-1.5 shrink-0">
                                                                <img
                                                                    src={item.foto_url}
                                                                    alt={item.nama_komponen}
                                                                    className="w-full h-full object-contain"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="w-11 h-11 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
                                                                <ImageIcon className="w-4 h-4 text-stone-400" />
                                                            </div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <span className="block font-bold text-hamta-black text-base">
                                                                {item.nama_komponen}
                                                            </span>
                                                            <span className="block text-[11px] font-medium text-stone-500">
                                                                {item.foto_sumber === 'custom'
                                                                    ? 'Foto custom admin'
                                                                    : item.foto_sumber === 'default'
                                                                      ? 'Aset PNG bawaan'
                                                                      : 'Belum ada foto'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-6">
                                                    <span
                                                        className={`inline-block font-semibold text-xs px-3.5 py-1 rounded-full ${
                                                            item.jenis === 'sayuran'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-amber-100 text-amber-800'
                                                        }`}
                                                    >
                                                        {item.jenis === 'sayuran' ? 'Sayuran' : 'Protein'}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <button
                                                        type="button"
                                                        role="switch"
                                                        aria-checked={item.status_aktif}
                                                        aria-label={`Status ${item.nama_komponen}`}
                                                        onClick={() =>
                                                            router.patch(
                                                                `/admin/kelola-menu/komponen/${item.id_komponen}/status`,
                                                                {},
                                                                { preserveScroll: true, preserveState: true }
                                                            )
                                                        }
                                                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                                            item.status_aktif
                                                                ? 'bg-hamta-green hover:bg-[#58a851]'
                                                                : 'bg-stone-300 hover:bg-stone-400'
                                                        }`}
                                                    >
                                                        <span className="sr-only">
                                                            {item.status_aktif ? 'Tersedia' : 'Sold-out'}
                                                        </span>
                                                        <span
                                                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                                                                item.status_aktif ? 'translate-x-6' : 'translate-x-1'
                                                            }`}
                                                        />
                                                    </button>
                                                </td>
                                                <td className="py-4 px-6 font-bold text-hamta-black text-base">
                                                    {item.harga_tambahan > 0 ? (
                                                        `+${formatRupiah(item.harga_tambahan)}`
                                                    ) : (
                                                        <span className="text-xs text-stone-500 font-normal">
                                                            Gratis (+Rp 0)
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditKomponen(item)}
                                                            className="w-9 h-9 rounded-lg bg-[#E08A3C] hover:bg-[#d07b30] text-white flex items-center justify-center transition cursor-pointer"
                                                            aria-label={`Edit ${item.nama_komponen}`}
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget({ type: 'komponen', item })}
                                                            className="w-9 h-9 rounded-lg bg-hamta-red hover:bg-[#d04b4b] text-white flex items-center justify-center transition cursor-pointer"
                                                            aria-label={`Hapus ${item.nama_komponen}`}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="py-10 px-6 text-center text-hamta-gray">
                                                Belum ada komponen salad kustom terdaftar.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {tab === 'bahan' && (
                <>
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-6">
                        <h3 className="text-lg font-bold text-hamta-black">Master Bahan Baku &amp; Info Alergen</h3>
                        <p className="text-xs text-hamta-gray mt-0.5">
                            Informasi alergen dan komposisi menu (info komposisi alergen tanpa tracking kuantitas stok).
                        </p>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#E5E5E5] text-hamta-black text-sm font-bold">
                                        <th className="py-4 px-6 w-16">#</th>
                                        <th className="py-4 px-6">Nama Bahan</th>
                                        <th className="py-4 px-6">Info Alergen / Keterangan</th>
                                        <th className="py-4 px-6">Dipakai Pada Produk</th>
                                        <th className="py-4 px-6">Dipakai Pada Komponen</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-200 text-sm">
                                    {bahan.length > 0 ? (
                                        bahan.map((b, idx) => (
                                            <tr key={b.id_bahan} className="hover:bg-stone-50/50 transition">
                                                <td className="py-4 px-6 text-stone-500 font-semibold">{idx + 1}</td>
                                                <td className="py-4 px-6 font-bold text-hamta-black text-base">
                                                    {b.nama_bahan}
                                                </td>
                                                <td className="py-4 px-6">
                                                    {b.keterangan ? (
                                                        <span className="inline-block bg-rose-50 text-rose-700 border border-rose-200/60 font-medium text-xs px-3 py-1 rounded-lg">
                                                            ⚠️ {b.keterangan}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-stone-400">
                                                            Tidak ada info alergen
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 text-xs text-stone-600">
                                                    {b.produk_names?.length > 0 ? b.produk_names.join(', ') : '-'}
                                                </td>
                                                <td className="py-4 px-6 text-xs text-stone-600">
                                                    {b.komponen_names?.length > 0 ? b.komponen_names.join(', ') : '-'}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="py-10 px-6 text-center text-hamta-gray">
                                                Belum ada data bahan baku.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Modal Tambah / Edit Menu */}
            <Modal
                open={menuModal.open}
                onClose={() => setMenuModal((prev) => ({ ...prev, open: false }))}
                labelledBy="judul-modal-menu"
                maxWidthClass="max-w-[440px]"
            >
                <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 id="judul-modal-menu" className="text-lg font-bold text-hamta-black">
                        {menuModal.mode === 'create' ? 'Tambah Menu Baru' : 'Edit Menu'}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setMenuModal((prev) => ({ ...prev, open: false }))}
                        className="p-1.5 rounded-lg hover:bg-stone-100 text-hamta-gray cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={submitMenu} className="space-y-4">
                    <div>
                        <label
                            htmlFor="menu-foto-input"
                            className="flex flex-col items-center justify-center gap-1 bg-[#CDE9C7] hover:bg-[#c2e3bb] rounded-xl py-8 cursor-pointer transition"
                        >
                            {menuModal.previewUrl ? (
                                <>
                                    <img
                                        src={menuModal.previewUrl}
                                        alt="Preview menu"
                                        className="max-h-40 rounded-lg object-contain"
                                    />
                                    <span className="text-xs font-semibold text-[#3d7a37] mt-1">
                                        Klik untuk upload gambar baru
                                    </span>
                                </>
                            ) : (
                                <div className="flex flex-col items-center gap-1">
                                    <CloudUpload className="w-8 h-8 text-[#58a851]" />
                                    <span className="text-sm font-semibold text-[#3d7a37]">Upload Gambar</span>
                                </div>
                            )}
                        </label>
                        <input
                            type="file"
                            id="menu-foto-input"
                            accept="image/*"
                            onChange={handleMenuFotoChange}
                            className="hidden"
                        />
                        {menuForm.errors.foto && <p className="text-xs text-red-600 mt-1">{menuForm.errors.foto}</p>}
                    </div>

                    <div>
                        <label htmlFor="menu-nama" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Nama Menu
                        </label>
                        <input
                            type="text"
                            id="menu-nama"
                            value={menuForm.data.nama_produk}
                            onChange={(e) => menuForm.setData('nama_produk', e.target.value)}
                            placeholder="Salad Sayur"
                            required
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                        {menuForm.errors.nama_produk && (
                            <p className="text-xs text-red-600 mt-1">{menuForm.errors.nama_produk}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="menu-deskripsi" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Deskripsi
                        </label>
                        <input
                            type="text"
                            id="menu-deskripsi"
                            value={menuForm.data.deskripsi}
                            onChange={(e) => menuForm.setData('deskripsi', e.target.value)}
                            placeholder="Salad sayur yang enak"
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                        {menuForm.errors.deskripsi && (
                            <p className="text-xs text-red-600 mt-1">{menuForm.errors.deskripsi}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="menu-kategori" className="block text-sm font-semibold text-hamta-black mb-1.5">
                                Kategori
                            </label>
                            <select
                                id="menu-kategori"
                                value={menuForm.data.kategori}
                                onChange={(e) => menuForm.setData('kategori', e.target.value)}
                                required
                                className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                            >
                                <option value="Salad">Salad</option>
                                <option value="Sandwich">Sandwich</option>
                                <option value="Wrap">Wrap</option>
                                <option value="Juice">Juice</option>
                            </select>
                            {menuForm.errors.kategori && (
                                <p className="text-xs text-red-600 mt-1">{menuForm.errors.kategori}</p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="menu-harga" className="block text-sm font-semibold text-hamta-black mb-1.5">
                                Harga
                            </label>
                            <div className="flex items-center bg-white border border-stone-300 rounded-xl focus-within:border-hamta-green focus-within:ring-1 focus-within:ring-hamta-green">
                                <span className="pl-4 pr-1.5 py-2.5 text-sm font-semibold text-hamta-gray select-none">
                                    Rp.
                                </span>
                                <input
                                    type="text"
                                    id="menu-harga"
                                    value={menuForm.data.harga}
                                    onChange={(e) => menuForm.setData('harga', formatAngkaRibuan(e.target.value))}
                                    placeholder="15.000"
                                    inputMode="numeric"
                                    required
                                    className="w-full bg-transparent rounded-r-xl px-1 py-2.5 pr-4 text-sm text-hamta-black placeholder-hamta-gray outline-none"
                                />
                            </div>
                            {menuForm.errors.harga && (
                                <p className="text-xs text-red-600 mt-1">{menuForm.errors.harga}</p>
                            )}
                        </div>
                    </div>

                    <label className="flex items-start gap-3 border border-stone-200 rounded-xl px-4 py-3 cursor-pointer hover:bg-stone-50 transition">
                        <input
                            type="checkbox"
                            checked={menuForm.data.bisa_dikustom}
                            onChange={(e) => menuForm.setData('bisa_dikustom', e.target.checked)}
                            className="w-4 h-4 mt-0.5 shrink-0 accent-hamta-green"
                        />
                        <span>
                            <span className="block text-sm font-semibold text-hamta-black">Bisa dikreasikan</span>
                            <span className="block text-xs text-hamta-gray mt-0.5">
                                Muncul sebagai salad dasar di menu &ldquo;Kreasikan Salad Sendiri&rdquo; pada kasir.
                            </span>
                        </span>
                    </label>

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={() => setMenuModal((prev) => ({ ...prev, open: false }))}
                            className="bg-[#E5E5E5] hover:bg-[#d9d9d9] text-hamta-black font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={menuForm.processing}
                            className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer disabled:opacity-50"
                        >
                            {menuForm.processing ? 'Menyimpan...' : 'Simpan'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Modal Tambah / Edit Komponen Salad */}
            <Modal
                open={komponenModal.open}
                onClose={() => setKomponenModal((prev) => ({ ...prev, open: false }))}
                labelledBy="judul-modal-komponen"
                maxWidthClass="max-w-[420px]"
            >
                <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 id="judul-modal-komponen" className="text-lg font-bold text-hamta-black">
                        {komponenModal.mode === 'create' ? 'Tambah Komponen Salad Baru' : 'Edit Komponen Salad'}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setKomponenModal((prev) => ({ ...prev, open: false }))}
                        className="p-1.5 rounded-lg hover:bg-stone-100 text-hamta-gray cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={submitKomponen} className="space-y-4">
                    <div>
                        <label
                            htmlFor="komponen-foto-input"
                            className="flex flex-col items-center justify-center gap-2 bg-[#CDE9C7]/70 hover:bg-[#c2e3bb] border border-dashed border-[#58a851]/50 rounded-xl py-5 px-4 cursor-pointer transition"
                        >
                            {komponenModal.previewUrl ? (
                                <>
                                    <div className="w-24 h-24 rounded-full bg-white border-2 border-[#e2ddcf] shadow-sm flex items-center justify-center p-3">
                                        <img
                                            src={komponenModal.previewUrl}
                                            alt="Preview komponen"
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                    <span className="text-xs font-semibold text-[#3d7a37]">
                                        Klik untuk ganti gambar (PNG transparan)
                                    </span>
                                </>
                            ) : (
                                <div className="flex flex-col items-center gap-1">
                                    <CloudUpload className="w-8 h-8 text-[#58a851]" />
                                    <span className="text-sm font-semibold text-[#3d7a37]">Upload PNG Transparan</span>
                                </div>
                            )}
                        </label>
                        <p className="text-[11px] text-hamta-gray mt-1.5">
                            Disarankan file <strong>PNG transparan</strong> tanpa background agar animasi potongan di mangkuk halaman publik terlihat rapi.
                        </p>
                        <input
                            type="file"
                            id="komponen-foto-input"
                            accept="image/png,image/webp,image/*"
                            onChange={handleKomponenFotoChange}
                            className="hidden"
                        />
                        {komponenForm.errors.foto && (
                            <p className="text-xs text-red-600 mt-1">{komponenForm.errors.foto}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="komponen-nama" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Nama Komponen
                        </label>
                        <input
                            id="komponen-nama"
                            type="text"
                            value={komponenForm.data.nama_komponen}
                            onChange={(e) => komponenForm.setData('nama_komponen', e.target.value)}
                            placeholder="Contoh: Jagung Manis"
                            required
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green"
                        />
                        {komponenForm.errors.nama_komponen && (
                            <p className="text-xs text-red-600 mt-1">{komponenForm.errors.nama_komponen}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="komponen-jenis" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Jenis
                        </label>
                        <select
                            id="komponen-jenis"
                            value={komponenForm.data.jenis}
                            onChange={(e) => komponenForm.setData('jenis', e.target.value)}
                            required
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green"
                        >
                            <option value="sayuran">Sayuran</option>
                            <option value="protein">Protein</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="komponen-harga" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Harga Tambahan
                        </label>
                        <div className="flex items-center bg-white border border-stone-300 rounded-xl focus-within:border-hamta-green">
                            <span className="pl-4 pr-1.5 py-2.5 text-sm font-semibold text-hamta-gray select-none">
                                Rp.
                            </span>
                            <input
                                id="komponen-harga"
                                type="number"
                                min="0"
                                step="500"
                                value={komponenForm.data.harga_tambahan}
                                onChange={(e) => komponenForm.setData('harga_tambahan', e.target.value)}
                                required
                                className="w-full bg-transparent rounded-r-xl px-1 py-2.5 pr-4 text-sm text-hamta-black outline-none"
                            />
                        </div>
                        {komponenForm.errors.harga_tambahan && (
                            <p className="text-xs text-red-600 mt-1">{komponenForm.errors.harga_tambahan}</p>
                        )}
                    </div>

                    {komponenModal.mode === 'edit' && (
                        <label className="flex items-center gap-2.5 border border-stone-200 rounded-xl px-4 py-2.5 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={komponenForm.data.status_aktif}
                                onChange={(e) => komponenForm.setData('status_aktif', e.target.checked)}
                                className="w-4 h-4 accent-hamta-green"
                            />
                            <span className="text-sm font-semibold text-hamta-black">Tersedia (Aktif)</span>
                        </label>
                    )}

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={() => setKomponenModal((prev) => ({ ...prev, open: false }))}
                            className="bg-[#E5E5E5] hover:bg-[#d9d9d9] text-hamta-black font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={komponenForm.processing}
                            className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer disabled:opacity-50"
                        >
                            {komponenModal.mode === 'create' ? 'Simpan Komponen' : 'Perbarui'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                title={deleteTarget?.type === 'produk' ? 'Hapus Menu' : 'Hapus Komponen Salad'}
                message={
                    deleteTarget?.type === 'produk'
                        ? `Yakin untuk menghapus menu "${deleteTarget.item.nama_produk}"?`
                        : `Yakin ingin menghapus komponen "${deleteTarget?.item?.nama_komponen}"?`
                }
                confirmLabel="Yakin, Hapus"
                processing={busyDelete}
            />
        </>
    );
}

KelolaMenu.layout = (page) => <AdminLayout title="Kelola Menu">{page}</AdminLayout>;
