import { Head, router, useForm } from '@inertiajs/react';
import { Image as ImageIcon, Pencil, QrCode, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../../admin/components/confirm_dialog';
import Modal from '../../admin/components/modal';
import AdminLayout from '../../admin/layouts/admin_layout';

export default function Pengaturan({ pengaturan, cabang = [] }) {
    const logoInputRef = useRef(null);
    const qrisInputRef = useRef(null);

    const [logoPreview, setLogoPreview] = useState(pengaturan?.logo_url || '');
    const [qrisPreview, setQrisPreview] = useState(pengaturan?.qris_statis_url || '');
    const [confirmAction, setConfirmAction] = useState(null);
    const [busyAction, setBusyAction] = useState(false);

    const logoForm = useForm({ logo: null });
    const qrisForm = useForm({ qris_statis: null });
    const modePembayaranForm = useForm({
        pakai_midtrans: pengaturan?.pakai_midtrans ?? true,
    });
    const kontakForm = useForm({
        whatsapp: pengaturan?.whatsapp || '',
        instagram: pengaturan?.instagram || '',
    });
    const pengirimanForm = useForm({
        tarif_ongkir: String(Math.round(pengaturan?.tarif_ongkir ?? 2000)),
    });

    const [cabangModal, setCabangModal] = useState({ open: false, mode: 'create', item: null });
    const cabangForm = useForm({
        nama_cabang: '',
        alamat: '',
        jam_buka: '',
        jam_tutup: '',
        jam_buka_weekend: '',
        jam_tutup_weekend: '',
        layani_pickup: true,
        layani_dinein: false,
    });

    useEffect(() => {
        setLogoPreview(pengaturan?.logo_url || '');
    }, [pengaturan?.logo_url]);

    useEffect(() => {
        setQrisPreview(pengaturan?.qris_statis_url || '');
    }, [pengaturan?.qris_statis_url]);

    useEffect(() => {
        modePembayaranForm.setData('pakai_midtrans', pengaturan?.pakai_midtrans ?? true);
    }, [pengaturan?.pakai_midtrans]);

    useEffect(() => {
        kontakForm.setData({
            whatsapp: pengaturan?.whatsapp || '',
            instagram: pengaturan?.instagram || '',
        });
    }, [pengaturan?.whatsapp, pengaturan?.instagram]);

    useEffect(() => {
        pengirimanForm.setData('tarif_ongkir', String(Math.round(pengaturan?.tarif_ongkir ?? 2000)));
    }, [pengaturan?.tarif_ongkir]);

    const handleLogoChange = (e) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;
        logoForm.setData('logo', file);
        setLogoPreview(URL.createObjectURL(file));
    };

    const resetLogo = () => {
        logoForm.reset();
        if (logoInputRef.current) logoInputRef.current.value = '';
        setLogoPreview(pengaturan?.logo_url || '');
    };

    const submitLogo = (e) => {
        e.preventDefault();
        logoForm.post('/admin/pengaturan/identitas', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                logoForm.reset();
                if (logoInputRef.current) logoInputRef.current.value = '';
            },
        });
    };

    const handleQrisChange = (e) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;
        qrisForm.setData('qris_statis', file);
        setQrisPreview(URL.createObjectURL(file));
    };

    const resetQris = () => {
        qrisForm.reset();
        if (qrisInputRef.current) qrisInputRef.current.value = '';
        setQrisPreview(pengaturan?.qris_statis_url || '');
    };

    const toggleModePembayaran = (nextPakaiMidtrans) => {
        modePembayaranForm.setData('pakai_midtrans', nextPakaiMidtrans);
        router.post(
            '/admin/pengaturan/mode-pembayaran',
            { pakai_midtrans: nextPakaiMidtrans ? 1 : 0 },
            {
                preserveScroll: true,
                onError: (errors) => {
                    modePembayaranForm.setData('pakai_midtrans', pengaturan?.pakai_midtrans ?? true);
                    if (errors?.pakai_midtrans) {
                        modePembayaranForm.setError('pakai_midtrans', errors.pakai_midtrans);
                    }
                },
                onSuccess: () => {
                    modePembayaranForm.clearErrors();
                },
            },
        );
    };

    const submitQris = (e) => {
        e.preventDefault();
        qrisForm.post('/admin/pengaturan/qris', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                qrisForm.reset();
                if (qrisInputRef.current) qrisInputRef.current.value = '';
            },
        });
    };

    const openCreateCabang = () => {
        cabangForm.clearErrors();
        cabangForm.setData({
            nama_cabang: '',
            alamat: '',
            jam_buka: '',
            jam_tutup: '',
            jam_buka_weekend: '',
            jam_tutup_weekend: '',
            layani_pickup: true,
            layani_dinein: false,
        });
        setCabangModal({ open: true, mode: 'create', item: null });
    };

    const openEditCabang = (item) => {
        cabangForm.clearErrors();
        cabangForm.setData({
            nama_cabang: item.nama_cabang || '',
            alamat: item.alamat || '',
            jam_buka: item.jam_buka || '',
            jam_tutup: item.jam_tutup || '',
            jam_buka_weekend: item.jam_buka_weekend || '',
            jam_tutup_weekend: item.jam_tutup_weekend || '',
            layani_pickup: Boolean(item.layani_pickup),
            layani_dinein: Boolean(item.layani_dinein),
        });
        setCabangModal({ open: true, mode: 'edit', item });
    };

    const submitCabang = (e) => {
        e.preventDefault();
        cabangForm.transform((data) => ({
            ...data,
            jam_buka_weekend: data.jam_buka_weekend || null,
            jam_tutup_weekend: data.jam_tutup_weekend || null,
            layani_pickup: data.layani_pickup ? 1 : 0,
            layani_dinein: data.layani_dinein ? 1 : 0,
        }));

        if (cabangModal.mode === 'create') {
            cabangForm.post('/admin/pengaturan/cabang', {
                preserveScroll: true,
                onSuccess: () => setCabangModal({ open: false, mode: 'create', item: null }),
            });
        } else if (cabangModal.item) {
            cabangForm.patch(`/admin/pengaturan/cabang/${cabangModal.item.id_cabang}`, {
                preserveScroll: true,
                onSuccess: () => setCabangModal({ open: false, mode: 'create', item: null }),
            });
        }
    };

    const executeConfirmedAction = () => {
        if (!confirmAction || busyAction) return;
        setBusyAction(true);

        if (confirmAction.method === 'delete') {
            router.delete(confirmAction.url, {
                preserveScroll: true,
                onFinish: () => {
                    setBusyAction(false);
                    setConfirmAction(null);
                },
            });
        } else {
            router.post(confirmAction.url, confirmAction.data, {
                preserveScroll: true,
                onFinish: () => {
                    setBusyAction(false);
                    setConfirmAction(null);
                },
            });
        }
    };

    return (
        <>
            <Head title="Pengaturan" />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Logo Usaha */}
                <section className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100 flex flex-col">
                    <h3 className="text-lg font-bold mb-5">Logo Usaha</h3>
                    {logoForm.errors.logo && <p className="text-sm text-red-600 mb-3">{logoForm.errors.logo}</p>}

                    <form onSubmit={submitLogo} className="flex-1 flex flex-col justify-between">
                        <div>
                            <div className="w-36 h-36 bg-[#E5E5E5] rounded-2xl flex items-center justify-center overflow-hidden border border-stone-200">
                                {logoPreview ? (
                                    <img
                                        src={logoPreview}
                                        alt="Pratinjau logo usaha"
                                        className="w-full h-full object-contain p-2 bg-white"
                                    />
                                ) : (
                                    <ImageIcon className="w-16 h-16 text-stone-500" aria-hidden="true" />
                                )}
                            </div>
                            <div className="mt-5">
                                <label htmlFor="logo" className="block text-sm font-semibold mb-1.5">
                                    Pilih logo{' '}
                                    <span className="font-normal text-hamta-gray">(PNG, JPG, WebP · maks. 2 MB)</span>
                                </label>
                                <input
                                    ref={logoInputRef}
                                    id="logo"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleLogoChange}
                                    className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E5E5E5] file:px-3 file:py-2 file:font-semibold"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-6 pt-2">
                            {pengaturan?.logo_url ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setConfirmAction({
                                            title: 'Hapus Logo Usaha',
                                            message: 'Hapus logo usaha yang sedang terpasang?',
                                            confirmLabel: 'Hapus Logo',
                                            method: 'post',
                                            url: '/admin/pengaturan/identitas',
                                            data: { hapus_logo: 1 },
                                        })
                                    }
                                    className="text-sm font-semibold text-red-700 hover:underline cursor-pointer"
                                >
                                    Hapus logo
                                </button>
                            ) : (
                                <span />
                            )}

                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={resetLogo}
                                    className="bg-hamta-gray hover:bg-stone-500 text-white font-semibold text-sm px-5 py-2 rounded-xl transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={logoForm.processing}
                                    className="bg-hamta-green hover:bg-[#58a851] text-white font-semibold text-sm px-5 py-2 rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
                                >
                                    Simpan
                                </button>
                            </div>
                        </div>
                    </form>
                </section>

                {/* QRIS Statis */}
                <section className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100 flex flex-col">
                    <div className="flex items-center gap-2 mb-5">
                        <h3 className="text-lg font-bold">QRIS Statis (Fallback)</h3>
                        <div
                            className="relative group cursor-pointer inline-flex items-center"
                            tabIndex={0}
                            role="button"
                            aria-label="Penjelasan QRIS Statis"
                        >
                            <span className="w-4 h-4 rounded-full bg-stone-200/80 hover:bg-stone-300 text-stone-600 text-[11px] font-bold inline-flex items-center justify-center transition select-none">
                                ?
                            </span>
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block group-focus:block w-64 p-2.5 bg-stone-800 text-white text-xs rounded-xl shadow-lg z-20 pointer-events-none text-center leading-relaxed font-normal">
                                Barcode QRIS yang ditampilkan kepada pelanggan jika koneksi Midtrans otomatis sedang bermasalah.
                            </div>
                        </div>
                    </div>

                    {qrisForm.errors.qris_statis && (
                        <p className="text-sm text-red-600 mb-3">{qrisForm.errors.qris_statis}</p>
                    )}

                    {/* Toggle Mode Pembayaran QRIS */}
                    <div className="mb-5 p-4 rounded-xl bg-stone-50 border border-stone-200">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-sm font-bold text-hamta-black">
                                    Mode Pembayaran QRIS
                                </p>
                                <p className="text-xs text-hamta-gray mt-0.5 leading-relaxed">
                                    {modePembayaranForm.data.pakai_midtrans
                                        ? 'Aktif: Payment Gateway Otomatis (Midtrans). Otomatis fallback ke QRIS statis jika gangguan.'
                                        : 'Aktif: QRIS Statis Saja. Semua transaksi QRIS (Online & Kasir) langsung memakai QRIS statis.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={Boolean(modePembayaranForm.data.pakai_midtrans)}
                                aria-label="Toggle Payment Gateway Midtrans"
                                disabled={modePembayaranForm.processing}
                                onClick={() => toggleModePembayaran(!modePembayaranForm.data.pakai_midtrans)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                    modePembayaranForm.data.pakai_midtrans ? 'bg-hamta-green' : 'bg-amber-500'
                                } disabled:opacity-50`}
                            >
                                <span
                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                                        modePembayaranForm.data.pakai_midtrans ? 'translate-x-5' : 'translate-x-0'
                                    }`}
                                />
                            </button>
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold">
                            <span
                                className={`px-2 py-0.5 rounded-full ${
                                    modePembayaranForm.data.pakai_midtrans
                                        ? 'bg-hamta-green/15 text-[#2f6b2a]'
                                        : 'bg-amber-100 text-amber-800'
                                }`}
                            >
                                {modePembayaranForm.data.pakai_midtrans ? 'Midtrans Otomatis' : 'QRIS Statis Saja'}
                            </span>
                            {!pengaturan?.qris_statis_url && modePembayaranForm.data.pakai_midtrans && (
                                <span className="text-stone-500">
                                    Unggah QRIS statis dulu untuk mengaktifkan mode manual.
                                </span>
                            )}
                        </div>
                        {modePembayaranForm.errors.pakai_midtrans && (
                            <p className="text-xs text-red-600 mt-2">{modePembayaranForm.errors.pakai_midtrans}</p>
                        )}
                    </div>

                    <form onSubmit={submitQris} className="flex-1 flex flex-col justify-between">
                        <div>
                            <div className="w-36 h-36 bg-[#E5E5E5] rounded-2xl flex items-center justify-center overflow-hidden border border-stone-200">
                                {qrisPreview ? (
                                    <img
                                        src={qrisPreview}
                                        alt="Pratinjau QRIS statis"
                                        className="w-full h-full object-contain p-1 bg-white"
                                    />
                                ) : (
                                    <QrCode className="w-20 h-20 text-stone-500" aria-hidden="true" />
                                )}
                            </div>
                            <div className="mt-5">
                                <label htmlFor="qris_statis" className="block text-sm font-semibold mb-1.5">
                                    Pilih gambar QRIS{' '}
                                    <span className="font-normal text-hamta-gray">(PNG, JPG, WebP · maks. 2 MB)</span>
                                </label>
                                <input
                                    ref={qrisInputRef}
                                    id="qris_statis"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleQrisChange}
                                    className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#E5E5E5] file:px-3 file:py-2 file:font-semibold"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-6 pt-2">
                            {pengaturan?.qris_statis_url ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setConfirmAction({
                                            title: 'Hapus QRIS Statis',
                                            message: 'Hapus gambar QRIS statis yang sedang tersimpan?',
                                            confirmLabel: 'Hapus QRIS',
                                            method: 'post',
                                            url: '/admin/pengaturan/qris',
                                            data: { hapus_qris: 1 },
                                        })
                                    }
                                    className="text-sm font-semibold text-red-700 hover:underline cursor-pointer"
                                >
                                    Hapus QRIS
                                </button>
                            ) : (
                                <span />
                            )}

                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={resetQris}
                                    className="bg-hamta-gray hover:bg-stone-500 text-white font-semibold text-sm px-5 py-2 rounded-xl transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={qrisForm.processing}
                                    className="bg-hamta-green hover:bg-[#58a851] text-white font-semibold text-sm px-5 py-2 rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
                                >
                                    Simpan QRIS
                                </button>
                            </div>
                        </div>
                    </form>
                </section>

                {/* Kontak dan Media Sosial */}
                <section className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100">
                    <h3 className="text-lg font-bold mb-4">Kontak dan Media Sosial</h3>
                    {(kontakForm.errors.whatsapp || kontakForm.errors.instagram) && (
                        <div role="alert" className="text-sm text-red-600 mb-3">
                            {kontakForm.errors.whatsapp || kontakForm.errors.instagram}
                        </div>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            kontakForm.post('/admin/pengaturan/kontak', { preserveScroll: true });
                        }}
                    >
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="whatsapp" className="block text-sm font-semibold mb-1.5">
                                    WhatsApp
                                </label>
                                <input
                                    id="whatsapp"
                                    type="text"
                                    maxLength={20}
                                    value={kontakForm.data.whatsapp}
                                    onChange={(e) => kontakForm.setData('whatsapp', e.target.value)}
                                    className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                                />
                            </div>
                            <div>
                                <label htmlFor="instagram" className="block text-sm font-semibold mb-1.5">
                                    Instagram
                                </label>
                                <input
                                    id="instagram"
                                    type="text"
                                    maxLength={50}
                                    value={kontakForm.data.instagram}
                                    onChange={(e) => kontakForm.setData('instagram', e.target.value)}
                                    className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 mt-6">
                            <button
                                type="button"
                                onClick={() =>
                                    kontakForm.setData({
                                        whatsapp: pengaturan?.whatsapp || '',
                                        instagram: pengaturan?.instagram || '',
                                    })
                                }
                                className="bg-hamta-gray hover:bg-stone-500 text-white font-semibold text-sm px-5 py-2 rounded-xl transition cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={kontakForm.processing}
                                className="bg-hamta-green hover:bg-[#58a851] text-white font-semibold text-sm px-5 py-2 rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
                            >
                                Simpan
                            </button>
                        </div>
                    </form>
                </section>

                {/* Tarif Pengiriman */}
                <section className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100 lg:col-span-2">
                    <h3 className="text-lg font-bold mb-1">Tarif Pengiriman (Delivery)</h3>
                    <p className="text-xs text-hamta-gray mb-4">
                        Tentukan tarif flat ongkos kirim standar untuk semua pesanan delivery di website.
                    </p>
                    {pengirimanForm.errors.tarif_ongkir && (
                        <div role="alert" className="text-sm text-red-600 mb-3">
                            {pengirimanForm.errors.tarif_ongkir}
                        </div>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            pengirimanForm.post('/admin/pengaturan/pengiriman', { preserveScroll: true });
                        }}
                    >
                        <div className="max-w-md">
                            <label htmlFor="tarif_ongkir" className="block text-sm font-semibold mb-1.5">
                                Tarif Ongkos Kirim (Rp)
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-stone-500">
                                    Rp
                                </span>
                                <input
                                    id="tarif_ongkir"
                                    type="number"
                                    step="500"
                                    min="0"
                                    value={pengirimanForm.data.tarif_ongkir}
                                    onChange={(e) => pengirimanForm.setData('tarif_ongkir', e.target.value)}
                                    className="w-full bg-white border border-stone-300 rounded-xl pl-12 pr-4 py-2.5 text-sm font-bold outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                                />
                            </div>
                            <span className="block text-xs text-stone-500 mt-1.5">
                                Default: Rp 2.000. Pelanggan delivery akan langsung dikenakan biaya ini saat checkout tanpa menunggu konfirmasi manual.
                            </span>
                        </div>
                        <div className="flex items-center justify-end gap-3 mt-6">
                            <button
                                type="submit"
                                disabled={pengirimanForm.processing}
                                className="bg-hamta-green hover:bg-[#58a851] text-white font-semibold text-sm px-5 py-2 rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
                            >
                                Simpan Tarif
                            </button>
                        </div>
                    </form>
                </section>
            </div>

            {/* Cabang */}
            <section className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-stone-100">
                <div className="flex items-center justify-between gap-4 mb-6">
                    <h3 className="text-xl font-bold">Cabang</h3>
                    <button
                        type="button"
                        onClick={openCreateCabang}
                        className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition shrink-0 cursor-pointer"
                    >
                        Tambah Cabang
                    </button>
                </div>

                {cabang.length > 0 ? (
                    cabang.map((item) => (
                        <article
                            key={item.id_cabang}
                            className="border border-stone-300 rounded-2xl p-5 md:p-6 mb-5 last:mb-0"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <h4 className="text-lg font-bold">{item.nama_cabang}</h4>
                                    <p className="text-sm text-hamta-gray font-medium mt-1">{item.alamat}</p>
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        {item.layani_pickup && (
                                            <span className="bg-hamta-green/15 text-hamta-dark text-xs font-bold px-2.5 py-1 rounded-full">
                                                Pickup
                                            </span>
                                        )}
                                        {item.layani_dinein && (
                                            <span className="bg-hamta-green/15 text-hamta-dark text-xs font-bold px-2.5 py-1 rounded-full">
                                                Dine-in
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex shrink-0 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openEditCabang(item)}
                                        aria-label={`Edit ${item.nama_cabang}`}
                                        className="rounded-lg p-2 hover:bg-stone-100 cursor-pointer"
                                    >
                                        <Pencil className="w-5 h-5" aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setConfirmAction({
                                                title: 'Hapus Cabang',
                                                message: `Hapus cabang "${item.nama_cabang}"?`,
                                                confirmLabel: 'Hapus Cabang',
                                                method: 'delete',
                                                url: `/admin/pengaturan/cabang/${item.id_cabang}`,
                                                data: {},
                                            })
                                        }
                                        aria-label={`Hapus ${item.nama_cabang}`}
                                        className="rounded-lg p-2 text-red-700 hover:bg-red-50 cursor-pointer"
                                    >
                                        <Trash2 className="w-5 h-5" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>

                            <div className="mt-4">
                                <h5 className="text-sm font-bold mb-2.5">Jam Operasional</h5>
                                <div className="bg-[#E5E5E5] rounded-xl p-4 space-y-2 text-sm">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="font-semibold">Senin - Jumat</span>
                                        <span>
                                            {item.jam_buka} - {item.jam_tutup}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="font-semibold">Sabtu - Minggu</span>
                                        <span>
                                            {item.jam_buka_weekend && item.jam_tutup_weekend
                                                ? `${item.jam_buka_weekend} - ${item.jam_tutup_weekend}`
                                                : 'Tutup'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))
                ) : (
                    <div className="border border-dashed border-stone-300 rounded-2xl px-6 py-12 text-center">
                        <p className="font-semibold">Belum ada cabang.</p>
                        <p className="text-sm text-hamta-gray mt-1">
                            Pilih Tambah Cabang untuk menambahkan lokasi pertama.
                        </p>
                    </div>
                )}
            </section>

            {/* Modal Tambah / Edit Cabang */}
            <Modal
                open={cabangModal.open}
                onClose={() => setCabangModal((prev) => ({ ...prev, open: false }))}
                labelledBy="judul-modal-cabang"
                maxWidthClass="max-w-2xl"
            >
                <div className="flex items-center justify-between gap-2 mb-5">
                    <h3 id="judul-modal-cabang" className="text-lg font-bold">
                        {cabangModal.mode === 'create' ? 'Tambah Cabang' : 'Edit Cabang'}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setCabangModal((prev) => ({ ...prev, open: false }))}
                        className="p-1.5 rounded-lg hover:bg-stone-100 text-hamta-gray cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {Object.keys(cabangForm.errors).length > 0 && (
                    <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3 mb-5">
                        <p className="font-semibold mb-1">Periksa kembali data cabang:</p>
                        <ul className="list-disc list-inside">
                            {Object.values(cabangForm.errors)
                                .flat()
                                .map((pesan, i) => (
                                    <li key={i}>{pesan}</li>
                                ))}
                        </ul>
                    </div>
                )}

                <form onSubmit={submitCabang} className="space-y-4">
                    <div>
                        <label htmlFor="nama_cabang" className="block text-sm font-semibold mb-1.5">
                            Nama cabang
                        </label>
                        <input
                            id="nama_cabang"
                            type="text"
                            required
                            maxLength={100}
                            value={cabangForm.data.nama_cabang}
                            onChange={(e) => cabangForm.setData('nama_cabang', e.target.value)}
                            className="w-full border border-stone-300 rounded-xl px-4 py-2.5 text-sm focus:border-hamta-green focus:ring-1 focus:ring-hamta-green outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="alamat_cabang" className="block text-sm font-semibold mb-1.5">
                            Alamat
                        </label>
                        <textarea
                            id="alamat_cabang"
                            required
                            maxLength={255}
                            rows={2}
                            value={cabangForm.data.alamat}
                            onChange={(e) => cabangForm.setData('alamat', e.target.value)}
                            className="w-full border border-stone-300 rounded-xl px-4 py-2.5 text-sm focus:border-hamta-green focus:ring-1 focus:ring-hamta-green outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold mb-1.5">Jam Senin - Jumat</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="time"
                                    required
                                    value={cabangForm.data.jam_buka}
                                    onChange={(e) => cabangForm.setData('jam_buka', e.target.value)}
                                    className="min-w-0 flex-1 border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                                />
                                <span>-</span>
                                <input
                                    type="time"
                                    required
                                    value={cabangForm.data.jam_tutup}
                                    onChange={(e) => cabangForm.setData('jam_tutup', e.target.value)}
                                    className="min-w-0 flex-1 border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold mb-1.5">Jam Sabtu - Minggu</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="time"
                                    value={cabangForm.data.jam_buka_weekend}
                                    onChange={(e) => cabangForm.setData('jam_buka_weekend', e.target.value)}
                                    className="min-w-0 flex-1 border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                                />
                                <span>-</span>
                                <input
                                    type="time"
                                    value={cabangForm.data.jam_tutup_weekend}
                                    onChange={(e) => cabangForm.setData('jam_tutup_weekend', e.target.value)}
                                    className="min-w-0 flex-1 border border-stone-300 rounded-xl px-3 py-2.5 text-sm"
                                />
                            </div>
                            <div className="flex items-center justify-between gap-3 mt-2">
                                <p className="text-xs text-hamta-gray">Kosongkan keduanya jika tutup.</p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        cabangForm.setData((prev) => ({
                                            ...prev,
                                            jam_buka_weekend: prev.jam_buka,
                                            jam_tutup_weekend: prev.jam_tutup,
                                        }))
                                    }
                                    className="text-xs font-semibold text-hamta-dark hover:underline cursor-pointer"
                                >
                                    Samakan dengan hari kerja
                                </button>
                            </div>
                        </div>
                    </div>

                    <fieldset>
                        <legend className="text-sm font-semibold mb-2">Layanan (pilih minimal satu)</legend>
                        <div className="flex flex-wrap gap-4">
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={cabangForm.data.layani_pickup}
                                    onChange={(e) => cabangForm.setData('layani_pickup', e.target.checked)}
                                    className="accent-hamta-green"
                                />
                                Pickup
                            </label>
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={cabangForm.data.layani_dinein}
                                    onChange={(e) => cabangForm.setData('layani_dinein', e.target.checked)}
                                    className="accent-hamta-green"
                                />
                                Dine-in
                            </label>
                        </div>
                    </fieldset>

                    <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setCabangModal((prev) => ({ ...prev, open: false }))}
                            className="bg-[#E5E5E5] hover:bg-[#d9d9d9] font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={cabangForm.processing}
                            className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer disabled:opacity-50"
                        >
                            Simpan Cabang
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmAction)}
                onClose={() => setConfirmAction(null)}
                onConfirm={executeConfirmedAction}
                title={confirmAction?.title}
                message={confirmAction?.message}
                confirmLabel={confirmAction?.confirmLabel}
                processing={busyAction}
            />
        </>
    );
}

Pengaturan.layout = (page) => <AdminLayout title="Pengaturan">{page}</AdminLayout>;
