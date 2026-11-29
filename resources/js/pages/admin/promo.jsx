import { Head, Link, router, useForm } from '@inertiajs/react';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../../admin/components/confirm_dialog';
import Modal from '../../admin/components/modal';
import AdminLayout from '../../admin/layouts/admin_layout';
import { formatRupiah } from '../../admin/utils/formatters';

function formatRingkasanPromo(item) {
    if (item.tipe_potongan === 'persen') {
        return `Diskon ${Number(item.nilai_potongan)}%`;
    }
    if (item.tipe_potongan === 'gratis_ongkir') {
        return 'Gratis ongkir';
    }
    return `Potongan ${formatRupiah(item.nilai_potongan)}`;
}

export default function Promo({ promo = [], q = '' }) {
    const [searchText, setSearchText] = useState(q || '');
    const isFirstRender = useRef(true);

    const [modalState, setModalState] = useState({ open: false, mode: 'create', item: null });
    const [deleteItem, setDeleteItem] = useState(null);
    const [busyDelete, setBusyDelete] = useState(false);

    const form = useForm({
        nama_promo: '',
        deskripsi: '',
        tipe_potongan: 'nominal',
        nilai_potongan: '',
        syarat_min_porsi: '',
        batas_penggunaan: '',
        tanggal_mulai: '',
        tanggal_selesai: '',
        status_aktif: true,
    });

    useEffect(() => {
        setSearchText(q || '');
    }, [q]);

    const visitSearch = (nextQ) => {
        const params = nextQ && nextQ.trim() !== '' ? { q: nextQ.trim() } : {};
        router.get('/admin/promo', params, {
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
                visitSearch(searchText);
            }
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchText]);

    const openCreate = () => {
        form.clearErrors();
        form.setData({
            nama_promo: '',
            deskripsi: '',
            tipe_potongan: 'nominal',
            nilai_potongan: '',
            syarat_min_porsi: '',
            batas_penggunaan: '',
            tanggal_mulai: '',
            tanggal_selesai: '',
            status_aktif: true,
        });
        setModalState({ open: true, mode: 'create', item: null });
    };

    const openEdit = (item) => {
        form.clearErrors();
        form.setData({
            nama_promo: item.nama_promo || '',
            deskripsi: item.deskripsi || '',
            tipe_potongan: item.tipe_potongan || 'nominal',
            nilai_potongan:
                item.nilai_potongan !== null && item.nilai_potongan !== undefined ? String(item.nilai_potongan) : '',
            syarat_min_porsi:
                item.syarat_min_porsi !== null && item.syarat_min_porsi !== undefined
                    ? String(item.syarat_min_porsi)
                    : '',
            batas_penggunaan: item.batas_penggunaan ? String(item.batas_penggunaan) : '',
            tanggal_mulai: item.tanggal_mulai || '',
            tanggal_selesai: item.tanggal_selesai || '',
            status_aktif: Boolean(item.status_aktif),
        });
        setModalState({ open: true, mode: 'edit', item });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            nilai_potongan: data.tipe_potongan === 'gratis_ongkir' ? null : data.nilai_potongan,
            syarat_min_porsi: data.syarat_min_porsi === '' ? null : data.syarat_min_porsi,
            tanggal_mulai: data.tanggal_mulai === '' ? null : data.tanggal_mulai,
            tanggal_selesai: data.tanggal_selesai === '' ? null : data.tanggal_selesai,
            status_aktif: data.status_aktif ? 1 : 0,
        }));

        if (modalState.mode === 'create') {
            form.post('/admin/promo', {
                preserveScroll: true,
                onSuccess: () => setModalState({ open: false, mode: 'create', item: null }),
            });
        } else if (modalState.item) {
            form.put(`/admin/promo/${modalState.item.id_promo}`, {
                preserveScroll: true,
                onSuccess: () => setModalState({ open: false, mode: 'create', item: null }),
            });
        }
    };

    const handleDelete = () => {
        if (!deleteItem || busyDelete) return;
        setBusyDelete(true);
        router.delete(`/admin/promo/${deleteItem.id_promo}`, {
            preserveScroll: true,
            onFinish: () => {
                setBusyDelete(false);
                setDeleteItem(null);
            },
        });
    };

    const isGratisOngkir = form.data.tipe_potongan === 'gratis_ongkir';
    const formErrorList = Object.values(form.errors).flat();

    return (
        <>
            <Head title="Promo" />

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-stone-100 mb-6 flex items-center justify-end">
                <div className="flex items-center gap-3.5 w-full md:w-auto justify-end">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            visitSearch(searchText);
                        }}
                        className="relative w-full md:w-64"
                    >
                        <input
                            type="text"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder="Cari Promo"
                            aria-label="Cari promo"
                            className="w-full bg-white border border-stone-300 rounded-xl pl-4 pr-10 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                        <button
                            type="submit"
                            aria-label="Cari promo"
                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center cursor-pointer"
                        >
                            <Search className="w-4 h-4 text-hamta-gray" />
                        </button>
                    </form>

                    <button
                        type="button"
                        onClick={openCreate}
                        className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm transition shrink-0 cursor-pointer"
                    >
                        Tambah Promo
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#E5E5E5] text-hamta-black text-sm font-bold">
                                <th className="py-4 px-6">Promo</th>
                                <th className="py-4 px-6 text-center w-40">Kuota</th>
                                <th className="py-4 px-6 w-52">Periode</th>
                                <th className="py-4 px-6 text-center w-36">Status</th>
                                <th className="py-4 px-6 text-center w-32">Aksi</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-stone-200 text-sm">
                            {promo.length > 0 ? (
                                promo.map((item) => (
                                    <tr
                                        key={item.id_promo}
                                        className={`hover:bg-stone-50/50 transition ${
                                            item.status_aktif ? '' : 'opacity-60'
                                        }`}
                                    >
                                        <td className="py-5 px-6">
                                            <p className="font-bold text-hamta-black text-base">{item.nama_promo}</p>
                                            {item.deskripsi && (
                                                <p className="text-hamta-gray text-xs mt-0.5">{item.deskripsi}</p>
                                            )}
                                            <p className="text-hamta-gray text-xs mt-1">
                                                {formatRingkasanPromo(item)}
                                                {item.syarat_min_porsi ? ` · min. ${item.syarat_min_porsi} porsi` : ''}
                                            </p>
                                        </td>
                                        <td className="py-5 px-6 text-center">
                                            <span className="font-semibold text-hamta-black">
                                                {item.jumlah_terpakai}/{item.batas_penggunaan}
                                            </span>
                                        </td>
                                        <td className="py-5 px-6 text-hamta-black">
                                            {item.tanggal_mulai_label && item.tanggal_selesai_label ? (
                                                `${item.tanggal_mulai_label} – ${item.tanggal_selesai_label}`
                                            ) : item.tanggal_mulai_label ? (
                                                `Mulai ${item.tanggal_mulai_label}`
                                            ) : item.tanggal_selesai_label ? (
                                                `Sampai ${item.tanggal_selesai_label}`
                                            ) : (
                                                <span className="text-hamta-gray">Selalu aktif</span>
                                            )}
                                        </td>
                                        <td className="py-5 px-6 text-center">
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={item.status_aktif}
                                                aria-label={`Status promo ${item.nama_promo}`}
                                                onClick={() =>
                                                    router.patch(
                                                        `/admin/promo/${item.id_promo}/status`,
                                                        { status_aktif: !item.status_aktif ? 1 : 0 },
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
                                                    {item.status_aktif ? 'Aktif' : 'Nonaktif'}
                                                </span>
                                                <span
                                                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                                                        item.status_aktif ? 'translate-x-6' : 'translate-x-1'
                                                    }`}
                                                />
                                            </button>
                                        </td>
                                        <td className="py-5 px-6">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(item)}
                                                    aria-label={`Edit promo ${item.nama_promo}`}
                                                    className="w-9 h-9 rounded-lg bg-[#E08A3C] hover:bg-[#d07b30] text-white flex items-center justify-center transition cursor-pointer"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteItem(item)}
                                                    aria-label={`Hapus promo ${item.nama_promo}`}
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
                                        {q ? (
                                            <>
                                                <p className="mb-3">
                                                    Tidak ada promo yang cocok dengan pencarian &ldquo;{q}&rdquo;.
                                                </p>
                                                <Link
                                                    href="/admin/promo"
                                                    className="inline-block bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-xl transition"
                                                >
                                                    Reset pencarian
                                                </Link>
                                            </>
                                        ) : (
                                            'Belum ada promo. Klik "Tambah Promo" untuk menambahkan.'
                                        )}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Tambah / Edit Promo */}
            <Modal
                open={modalState.open}
                onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
                labelledBy="judul-modal-promo"
                maxWidthClass="max-w-[440px]"
            >
                <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 id="judul-modal-promo" className="text-lg font-bold text-hamta-black">
                        {modalState.mode === 'create' ? 'Tambah Promo Baru' : 'Edit Promo'}
                    </h3>
                    <button
                        type="button"
                        onClick={() => setModalState((prev) => ({ ...prev, open: false }))}
                        className="p-1.5 rounded-lg hover:bg-stone-100 text-hamta-gray cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {formErrorList.length > 0 && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl px-4 py-3 mb-4">
                        <p className="mb-1">Ada data yang belum valid:</p>
                        <ul className="list-disc list-inside font-normal">
                            {formErrorList.map((pesan, i) => (
                                <li key={i}>{pesan}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="promo-nama" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Nama Promo
                        </label>
                        <input
                            id="promo-nama"
                            type="text"
                            value={form.data.nama_promo}
                            onChange={(e) => form.setData('nama_promo', e.target.value)}
                            placeholder="Diskon Akhir Pekan"
                            required
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                    </div>

                    <div>
                        <label htmlFor="promo-deskripsi" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Deskripsi <span className="text-hamta-gray font-normal">(opsional)</span>
                        </label>
                        <textarea
                            id="promo-deskripsi"
                            rows={2}
                            value={form.data.deskripsi}
                            onChange={(e) => form.setData('deskripsi', e.target.value)}
                            placeholder="Potongan harga khusus hari Sabtu dan Minggu"
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="promo-tipe" className="block text-sm font-semibold text-hamta-black mb-1.5">
                                Tipe Potongan
                            </label>
                            <select
                                id="promo-tipe"
                                value={form.data.tipe_potongan}
                                onChange={(e) => form.setData('tipe_potongan', e.target.value)}
                                required
                                className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                            >
                                <option value="nominal">Nominal (Rp)</option>
                                <option value="persen">Persen (%)</option>
                                <option value="gratis_ongkir">Gratis Ongkir</option>
                            </select>
                        </div>

                        {!isGratisOngkir && (
                            <div>
                                <label
                                    htmlFor="promo-nilai"
                                    className="block text-sm font-semibold text-hamta-black mb-1.5"
                                >
                                    Nilai Potongan
                                </label>
                                <div className="flex items-center bg-white border border-stone-300 rounded-xl focus-within:border-hamta-green focus-within:ring-1 focus-within:ring-hamta-green">
                                    <span className="pl-4 pr-1.5 py-2.5 text-sm font-semibold text-hamta-gray select-none">
                                        {form.data.tipe_potongan === 'persen' ? '%' : 'Rp.'}
                                    </span>
                                    <input
                                        id="promo-nilai"
                                        type="number"
                                        min="0"
                                        step="1"
                                        required={!isGratisOngkir}
                                        value={form.data.nilai_potongan}
                                        onChange={(e) => form.setData('nilai_potongan', e.target.value)}
                                        placeholder={form.data.tipe_potongan === 'persen' ? '10' : '5000'}
                                        className="w-full bg-transparent rounded-r-xl px-1 py-2.5 pr-4 text-sm text-hamta-black placeholder-hamta-gray outline-none"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="promo-min-porsi"
                                className="block text-sm font-semibold text-hamta-black mb-1.5"
                            >
                                Syarat Min. Porsi <span className="text-hamta-gray font-normal">(opsional)</span>
                            </label>
                            <input
                                id="promo-min-porsi"
                                type="number"
                                min="1"
                                step="1"
                                value={form.data.syarat_min_porsi}
                                onChange={(e) => form.setData('syarat_min_porsi', e.target.value)}
                                placeholder="2"
                                className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="promo-batas"
                                className="block text-sm font-semibold text-hamta-black mb-1.5"
                            >
                                Batas Penggunaan
                            </label>
                            <input
                                id="promo-batas"
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={form.data.batas_penggunaan}
                                onChange={(e) => form.setData('batas_penggunaan', e.target.value)}
                                placeholder="50"
                                className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black placeholder-hamta-gray outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label
                                htmlFor="promo-mulai"
                                className="block text-sm font-semibold text-hamta-black mb-1.5"
                            >
                                Tanggal Mulai <span className="text-hamta-gray font-normal">(opsional)</span>
                            </label>
                            <input
                                id="promo-mulai"
                                type="date"
                                value={form.data.tanggal_mulai}
                                onChange={(e) => form.setData('tanggal_mulai', e.target.value)}
                                className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="promo-selesai"
                                className="block text-sm font-semibold text-hamta-black mb-1.5"
                            >
                                Tanggal Selesai <span className="text-hamta-gray font-normal">(opsional)</span>
                            </label>
                            <input
                                id="promo-selesai"
                                type="date"
                                value={form.data.tanggal_selesai}
                                onChange={(e) => form.setData('tanggal_selesai', e.target.value)}
                                className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                            />
                        </div>
                    </div>

                    <label className="flex items-start gap-3 border border-stone-200 rounded-xl px-4 py-3 cursor-pointer hover:bg-stone-50 transition">
                        <input
                            type="checkbox"
                            checked={form.data.status_aktif}
                            onChange={(e) => form.setData('status_aktif', e.target.checked)}
                            className="w-4 h-4 mt-0.5 shrink-0 accent-hamta-green"
                        />
                        <span>
                            <span className="block text-sm font-semibold text-hamta-black">Promo aktif</span>
                            <span className="block text-xs text-hamta-gray mt-0.5">
                                Promo aktif langsung berlaku di kasir &amp; checkout.
                            </span>
                        </span>
                    </label>

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={() => setModalState((prev) => ({ ...prev, open: false }))}
                            className="bg-[#E5E5E5] hover:bg-[#d9d9d9] text-hamta-black font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer disabled:opacity-50"
                        >
                            {modalState.mode === 'create' ? 'Simpan' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleteItem)}
                onClose={() => setDeleteItem(null)}
                onConfirm={handleDelete}
                title="Hapus Promo"
                message={`Yakin untuk menghapus promo "${deleteItem?.nama_promo}"?`}
                confirmLabel="Yakin, Hapus"
                processing={busyDelete}
            />
        </>
    );
}

Promo.layout = (page) => <AdminLayout title="Promo">{page}</AdminLayout>;
