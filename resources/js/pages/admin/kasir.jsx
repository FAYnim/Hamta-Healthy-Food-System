import { Head, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    Image as ImageIcon,
    MapPin,
    Minus,
    PauseCircle,
    Plus,
    QrCode,
    Search,
    ShoppingCart,
    Tag,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import KasirCustomModal from '../../admin/components/kasir_custom_modal';
import { useKasir } from '../../admin/context/kasir_context';
import AdminLayout from '../../admin/layouts/admin_layout';
import { formatRupiah, getCsrfToken, hitungEstimasiPromo } from '../../admin/utils/formatters';

const KATEGORI_PILLS = [
    { nilai: '', label: 'Semua' },
    { nilai: 'Salad', label: 'Salad' },
    { nilai: 'Sandwich', label: 'Sandwich' },
    { nilai: 'Juice', label: 'Juice' },
];

export default function Kasir({ produk = [], sayuran = [], protein = [], cabang_merr = null, promo_aktif = [] }) {
    const { props } = usePage();
    const {
        cart,
        holdOrders,
        customerForm,
        setCustomerForm,
        ajaxAlert,
        setAjaxAlert,
        addProduk,
        addCustom,
        updateQty,
        removeItem,
        clearCartAndCustomer,
        holdCurrentOrder,
        resumeHoldOrder,
        removeHoldOrder,
        openQrisModal,
    } = useKasir();

    const [search, setSearch] = useState('');
    const [kategori, setKategori] = useState('');
    const [customOpen, setCustomOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [pressedId, setPressedId] = useState(null);

    const searchRef = useRef(null);

    useEffect(() => {
        const handleSlashShortcut = (e) => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            e.preventDefault();
            searchRef.current?.focus();
        };

        document.addEventListener('keydown', handleSlashShortcut);
        return () => document.removeEventListener('keydown', handleSlashShortcut);
    }, []);

    const filteredProduk = useMemo(() => {
        const q = search.trim().toLowerCase();
        return produk.filter((item) => {
            const matchName = !q || item.nama_produk.toLowerCase().includes(q);
            const matchKat = !kategori || item.kategori === kategori;
            return matchName && matchKat;
        });
    }, [produk, search, kategori]);

    const saladDasar = useMemo(() => produk.filter((item) => item.bisa_dikustom), [produk]);
    const promoPreview = useMemo(() => hitungEstimasiPromo(cart, promo_aktif), [cart, promo_aktif]);

    const handleCardClick = (item) => {
        setPressedId(item.id_produk);
        window.setTimeout(() => setPressedId((curr) => (curr === item.id_produk ? null : curr)), 180);
        addProduk(item);
    };

    const buildCartPayload = () =>
        cart.map((item) => ({
            tipe: item.tipe,
            id_produk: item.id_produk,
            jumlah: item.jumlah,
            id_komponen: item.komponen.map((k) => k.id_komponen),
        }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (cart.length === 0 || submitting) return;

        setAjaxAlert(null);

        const payload = {
            nama_pelanggan: customerForm.nama_pelanggan.trim() || null,
            no_whatsapp: customerForm.no_whatsapp.trim() || null,
            id_cabang: cabang_merr?.id_cabang || null,
            metode_bayar: customerForm.metode_bayar,
            cart: buildCartPayload(),
        };

        if (customerForm.metode_bayar !== 'qris') {
            setSubmitting(true);
            router.post('/admin/kasir', payload, {
                preserveScroll: true,
                onSuccess: () => {
                    clearCartAndCustomer();
                },
                onError: (errors) => {
                    const firstMsg = Object.values(errors).flat()[0] || 'Transaksi belum bisa disimpan.';
                    setAjaxAlert({ type: 'error', message: firstMsg });
                },
                onFinish: () => setSubmitting(false),
            });
            return;
        }

        // Alur Pop-up QRIS Kasir (JSON API)
        setSubmitting(true);
        try {
            const res = await fetch('/admin/kasir', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok || !data.ok) {
                const firstError = data.errors
                    ? Object.values(data.errors).flat()[0]
                    : data.message || 'Gagal memproses pembayaran QRIS.';
                setAjaxAlert({ type: 'error', message: firstError });
                return;
            }

            openQrisModal(data);
        } catch {
            setAjaxAlert({
                type: 'error',
                message: 'Terjadi gangguan jaringan saat membuat QRIS. Silakan coba lagi.',
            });
        } finally {
            setSubmitting(false);
        }
    };

    const formErrors = props.errors || {};
    const errorMessages = Object.values(formErrors).flat();

    return (
        <>
            <Head title="Kasir" />

            {errorMessages.length > 0 && (
                <div className="bg-hamta-red/15 border border-hamta-red/40 text-[#a13c3c] text-sm rounded-xl px-4 py-3 mb-4">
                    <p className="font-bold mb-1">Transaksi belum bisa disimpan:</p>
                    <ul className="list-disc list-inside space-y-0.5">
                        {errorMessages.map((pesan, i) => (
                            <li key={i}>{pesan}</li>
                        ))}
                    </ul>
                </div>
            )}

            {ajaxAlert && (
                <div
                    role="status"
                    className={`flex items-center justify-between gap-3 text-sm font-semibold rounded-xl px-4 py-3 mb-4 ${
                        ajaxAlert.type === 'success'
                            ? 'bg-hamta-green/15 border border-hamta-green/40 text-[#2f6b2a]'
                            : 'bg-hamta-red/15 border border-hamta-red/40 text-[#a13c3c]'
                    }`}
                >
                    <span>{ajaxAlert.message}</span>
                    <button
                        type="button"
                        onClick={() => setAjaxAlert(null)}
                        className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                        aria-label="Tutup pesan"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Hold Orders Bar */}
            {holdOrders.length > 0 && (
                <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-stone-100 mb-5 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-hamta-gray uppercase tracking-wider mr-1">
                        Antrean Diparkir:
                    </span>
                    {holdOrders.map((held) => (
                        <div
                            key={held.id}
                            className="inline-flex items-center gap-1.5 bg-hamta-cream border border-stone-200 rounded-xl pl-3 pr-1.5 py-1.5 text-xs"
                        >
                            <button
                                type="button"
                                onClick={() => resumeHoldOrder(held.id)}
                                className="font-bold text-hamta-dark hover:underline cursor-pointer"
                                title="Lanjutkan keranjang ini"
                            >
                                {held.label} ({held.cart.reduce((s, i) => s + i.jumlah, 0)} item &middot; {held.savedAt})
                            </button>
                            <button
                                type="button"
                                onClick={() => removeHoldOrder(held.id)}
                                className="p-1 text-stone-400 hover:text-hamta-red rounded-md cursor-pointer"
                                aria-label={`Hapus antrean ${held.label}`}
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Catalog */}
                <div className="lg:col-span-7 space-y-6">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="w-5 h-5 text-hamta-gray" />
                        </div>
                        <input
                            ref={searchRef}
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari Item (tekan / untuk fokus)"
                            autoComplete="off"
                            className="w-full bg-white border border-stone-300 rounded-xl pl-12 pr-10 py-3 text-base text-hamta-black placeholder-hamta-gray shadow-sm outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-hamta-gray hover:text-hamta-black cursor-pointer"
                                aria-label="Bersihkan pencarian"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto pb-2 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        {KATEGORI_PILLS.map((pill) => {
                            const aktif = kategori === pill.nilai;
                            return (
                                <button
                                    key={pill.label}
                                    type="button"
                                    aria-pressed={aktif}
                                    onClick={() => setKategori(pill.nilai)}
                                    className={`px-4 sm:px-5 py-2 rounded-full font-semibold text-xs sm:text-sm shrink-0 transition cursor-pointer ${
                                        aktif
                                            ? 'bg-hamta-green text-white border border-hamta-green shadow-sm'
                                            : 'border border-hamta-black bg-white text-hamta-black hover:bg-stone-100'
                                    }`}
                                >
                                    {pill.label}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            onClick={() => setCustomOpen(true)}
                            className="px-4 sm:px-5 py-2 rounded-full border border-hamta-dark bg-white text-hamta-dark hover:bg-[#CDE9C7] font-semibold text-xs sm:text-sm transition shrink-0 cursor-pointer"
                        >
                            Kreasikan
                        </button>
                    </div>

                    {produk.length === 0 ? (
                        <div className="bg-white rounded-2xl p-10 text-center text-hamta-gray border border-stone-100">
                            Belum ada menu yang tersedia.
                        </div>
                    ) : filteredProduk.length === 0 ? (
                        <div className="bg-white rounded-2xl p-10 text-center text-hamta-gray border border-stone-100">
                            Tidak ada menu yang cocok dengan pencarian / kategori ini.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                            {filteredProduk.map((item) => (
                                <button
                                    key={item.id_produk}
                                    type="button"
                                    onClick={() => handleCardClick(item)}
                                    className={`bg-white rounded-2xl p-3 sm:p-4 shadow-sm border border-stone-100 hover:shadow-md hover:border-hamta-green/50 transition-all duration-150 cursor-pointer text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-hamta-green select-none ${
                                        pressedId === item.id_produk ? 'opacity-40 scale-[0.98]' : ''
                                    }`}
                                >
                                    <div className="w-full aspect-square bg-[#D9D9D9] rounded-xl mb-3 flex items-center justify-center overflow-hidden">
                                        {item.foto_url ? (
                                            <img
                                                src={item.foto_url}
                                                alt={item.nama_produk}
                                                className="w-full h-full object-contain"
                                                loading="lazy"
                                            />
                                        ) : (
                                            <ImageIcon className="w-8 h-8 text-stone-400" />
                                        )}
                                    </div>
                                    <h4 className="font-bold text-hamta-black text-sm sm:text-base truncate">
                                        {item.nama_produk}
                                    </h4>
                                    <p className="font-bold text-hamta-black text-sm sm:text-base mt-1">
                                        {formatRupiah(item.harga_offline)}
                                    </p>
                                </button>
                            ))}
                        </div>
                    )}

                    {promo_aktif.length > 0 && (
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-stone-100">
                            <div className="flex items-center gap-2.5 mb-3">
                                <Tag className="w-5 h-5 text-hamta-green" />
                                <h3 className="text-base font-bold text-hamta-black">Promo Berjalan</h3>
                            </div>

                            <ul className="space-y-2">
                                {promo_aktif.map((item) => (
                                    <li key={item.id_promo} className="flex items-start justify-between gap-3 text-sm">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-hamta-black truncate">{item.nama_promo}</p>
                                            <p className="text-xs text-hamta-gray mt-0.5">
                                                {item.tipe_potongan === 'persen'
                                                    ? `Diskon ${Number(item.nilai_potongan)}%`
                                                    : item.tipe_potongan === 'gratis_ongkir'
                                                    ? 'Gratis ongkir'
                                                    : `Potongan ${formatRupiah(item.nilai_potongan)}`}
                                                {item.syarat_min_porsi ? ` · min. ${item.syarat_min_porsi} porsi` : ''}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-xs font-semibold text-hamta-gray bg-stone-100 rounded-lg px-2 py-1">
                                            sisa {item.batas_penggunaan - item.jumlah_terpakai}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            <p className="text-xs text-hamta-gray mt-3 pt-3 border-t border-stone-100">
                                Promo otomatis terpakai saat transaksi disimpan, sesuai syarat &amp; kuota.
                            </p>
                        </div>
                    )}
                </div>

                {/* Right Column: Cart */}
                <div className="lg:col-span-5 bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-stone-100 lg:sticky lg:top-6">
                    <form onSubmit={handleSubmit} className="flex flex-col">
                        <div className="flex items-center justify-between gap-2 mb-6">
                            <div className="flex items-center gap-2.5">
                                <ShoppingCart className="w-6 h-6 text-hamta-black" />
                                <h3 className="text-xl font-bold text-hamta-black">Keranjang</h3>
                            </div>

                            {cart.length > 0 && (
                                <button
                                    type="button"
                                    onClick={holdCurrentOrder}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-hamta-dark bg-hamta-cream hover:bg-stone-200/70 px-3 py-1.5 rounded-lg transition cursor-pointer"
                                    title="Simpan sementara keranjang ini untuk melayani pembeli lain"
                                >
                                    <PauseCircle className="w-3.5 h-3.5" />
                                    <span>Parkir</span>
                                </button>
                            )}
                        </div>

                        {cart.length === 0 ? (
                            <div className="py-10 text-center text-hamta-gray text-sm">
                                Belum ada item di keranjang.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {cart.map((item, index) => (
                                    <div key={item.key} className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-14 h-14 bg-[#D9D9D9] rounded-xl shrink-0 flex items-center justify-center overflow-hidden">
                                                {item.foto_url ? (
                                                    <img
                                                        src={item.foto_url}
                                                        alt={item.nama}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <ImageIcon className="w-5 h-5 text-stone-400" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="font-bold text-hamta-black text-sm truncate" title={item.nama}>
                                                    {item.nama}
                                                </h4>
                                                <p className="text-xs text-hamta-gray font-medium mt-0.5">
                                                    {formatRupiah(item.harga)}
                                                </p>
                                                {item.tipe === 'custom' && item.komponen.length > 0 && (
                                                    <p className="text-[11px] text-hamta-gray mt-0.5 leading-snug">
                                                        {item.komponen.map((k) => k.nama_komponen).join(', ')}
                                                    </p>
                                                )}
                                                <div className="flex items-center gap-1.5 mt-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQty(index, -1)}
                                                        aria-label={`Kurangi jumlah ${item.nama}`}
                                                        className="w-6 h-6 rounded-md bg-hamta-green hover:bg-[#58a851] text-white flex items-center justify-center transition cursor-pointer"
                                                    >
                                                        <Minus className="w-3.5 h-3.5" />
                                                    </button>
                                                    <span className="text-xs font-bold px-1.5 text-hamta-black">
                                                        {item.jumlah}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQty(index, 1)}
                                                        aria-label={`Tambah jumlah ${item.nama}`}
                                                        className="w-6 h-6 rounded-md bg-hamta-green hover:bg-[#58a851] text-white flex items-center justify-center transition cursor-pointer"
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <span className="font-bold text-sm text-hamta-black block">
                                                {formatRupiah(item.harga * item.jumlah)}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeItem(index)}
                                                aria-label={`Hapus ${item.nama} dari keranjang`}
                                                className="text-[11px] font-semibold text-hamta-red hover:underline mt-1 cursor-pointer"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="mt-6 pt-4 border-t border-stone-200 space-y-2.5">
                            <div className="flex justify-between text-sm text-hamta-black">
                                <span>Sub-total</span>
                                <span className="font-semibold">{formatRupiah(promoPreview.subtotal)}</span>
                            </div>

                            {promoPreview.totalDiskon > 0 && (
                                <div className="space-y-1">
                                    <div className="flex justify-between text-sm text-hamta-green font-semibold">
                                        <span>Estimasi Diskon Promo</span>
                                        <span>-{formatRupiah(promoPreview.totalDiskon)}</span>
                                    </div>
                                    {promoPreview.appliedPromos.map((p) => (
                                        <div key={p.id_promo} className="flex justify-between text-xs text-hamta-gray">
                                            <span>• {p.nama_promo}</span>
                                            <span>-{formatRupiah(p.potongan)}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="border-t border-stone-200 pt-3 flex justify-between text-base font-bold text-hamta-black">
                                <span>Total</span>
                                <span>{formatRupiah(promoPreview.totalBayar)}</span>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-stone-200 space-y-3">
                            <div>
                                <label htmlFor="nama_pelanggan" className="block text-xs font-semibold text-hamta-black mb-1.5">
                                    Nama Pelanggan <span className="font-normal text-hamta-gray">(opsional)</span>
                                </label>
                                <input
                                    type="text"
                                    id="nama_pelanggan"
                                    value={customerForm.nama_pelanggan}
                                    onChange={(e) =>
                                        setCustomerForm((prev) => ({ ...prev, nama_pelanggan: e.target.value }))
                                    }
                                    placeholder="Walk-in"
                                    maxLength={100}
                                    className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                                />
                            </div>

                            <div>
                                <label htmlFor="no_whatsapp" className="block text-xs font-semibold text-hamta-black mb-1.5">
                                    No. WhatsApp <span className="font-normal text-hamta-gray">(opsional)</span>
                                </label>
                                <input
                                    type="text"
                                    id="no_whatsapp"
                                    value={customerForm.no_whatsapp}
                                    onChange={(e) =>
                                        setCustomerForm((prev) => ({ ...prev, no_whatsapp: e.target.value }))
                                    }
                                    placeholder="08xxxxxxxxxx"
                                    maxLength={20}
                                    inputMode="tel"
                                    className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                                />
                            </div>

                            <div>
                                <span className="block text-xs font-semibold text-hamta-black mb-1.5">Cabang Outlet</span>
                                <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <MapPin className="w-4 h-4 text-hamta-green shrink-0" />
                                        <span className="text-sm font-semibold text-hamta-black truncate">
                                            {cabang_merr?.nama_cabang || 'MERR (Apartemen Bale Hinggil)'}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-bold text-stone-500 bg-stone-200/80 px-2 py-0.5 rounded-full shrink-0">
                                        Outlet Offline
                                    </span>
                                </div>
                            </div>

                            <div>
                                <span className="block text-xs font-semibold text-hamta-black mb-1.5">Metode Bayar</span>
                                <div className="grid grid-cols-2 gap-2.5 items-stretch">
                                    {[
                                        { value: 'tunai', title: 'Tunai (Cash)', sub: 'Uang Tunai', Icon: Banknote },
                                        { value: 'qris', title: 'QRIS (Cashless)', sub: 'Scan QRIS / EDC', Icon: QrCode },
                                    ].map(({ value, title, sub, Icon }) => {
                                        const active = customerForm.metode_bayar === value;
                                        return (
                                            <label key={value} className="cursor-pointer block h-full">
                                                <input
                                                    type="radio"
                                                    name="metode_bayar"
                                                    value={value}
                                                    checked={active}
                                                    onChange={() =>
                                                        setCustomerForm((prev) => ({ ...prev, metode_bayar: value }))
                                                    }
                                                    className="sr-only"
                                                />
                                                <div
                                                    className={`h-full flex items-center justify-between gap-2 p-3 rounded-xl border-2 transition select-none ${
                                                        active
                                                            ? 'border-hamta-green bg-hamta-green/10 shadow-xs'
                                                            : 'border-stone-200 bg-white hover:border-stone-300'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                        <div
                                                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                                                                active
                                                                    ? 'bg-hamta-green text-white'
                                                                    : 'bg-stone-100 text-stone-600'
                                                            }`}
                                                        >
                                                            <Icon className="w-4 h-4" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <span className="block text-xs font-bold text-hamta-black truncate">
                                                                {title}
                                                            </span>
                                                            <span className="block text-[11px] text-stone-500 truncate">
                                                                {sub}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div
                                                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                                                            active
                                                                ? 'border-hamta-green bg-hamta-green'
                                                                : 'border-stone-300 bg-white'
                                                        }`}
                                                    >
                                                        <div
                                                            className={`w-1.5 h-1.5 rounded-full transition ${
                                                                active ? 'bg-white' : 'bg-transparent'
                                                            }`}
                                                        />
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={cart.length === 0 || submitting}
                            className="w-full bg-hamta-green hover:bg-[#58a851] disabled:hover:bg-hamta-green text-white font-bold text-base rounded-xl py-3.5 shadow-sm transition mt-5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {submitting ? 'Memproses...' : 'Tambah Pesanan'}
                        </button>
                    </form>
                </div>
            </div>

            <KasirCustomModal
                open={customOpen}
                onClose={() => setCustomOpen(false)}
                saladDasar={saladDasar}
                sayuran={sayuran}
                protein={protein}
                onAdd={addCustom}
            />
        </>
    );
}

Kasir.layout = (page) => (
    <AdminLayout title="Kasir" maxWidthClass="">
        {page}
    </AdminLayout>
);
