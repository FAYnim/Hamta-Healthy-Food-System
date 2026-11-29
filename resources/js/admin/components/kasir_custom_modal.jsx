import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatRupiah } from '../utils/formatters';
import Modal from './modal';

export default function KasirCustomModal({ open, onClose, saladDasar = [], sayuran = [], protein = [], onAdd }) {
    const [baseId, setBaseId] = useState('');
    const [selectedKomponenIds, setSelectedKomponenIds] = useState([]);

    useEffect(() => {
        if (!open) {
            setBaseId('');
            setSelectedKomponenIds([]);
        }
    }, [open]);

    const selectedBase = saladDasar.find((p) => String(p.id_produk) === String(baseId)) || null;
    const allKomponen = [...sayuran, ...protein];
    const selectedKomponen = allKomponen.filter((k) => selectedKomponenIds.includes(k.id_komponen));

    const totalHarga =
        (selectedBase ? Number(selectedBase.harga_offline) : 0) +
        selectedKomponen.reduce((sum, k) => sum + Number(k.harga_tambahan || 0), 0);

    const valid = Boolean(selectedBase) && selectedKomponen.length > 0;

    const toggleKomponen = (id) => {
        setSelectedKomponenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleAdd = () => {
        if (!valid) return;
        onAdd(selectedBase, selectedKomponen);
        onClose();
    };

    return (
        <Modal open={open} onClose={onClose} labelledBy="judul-kasir-custom" maxWidthClass="max-w-[560px]">
            <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                    <h3 id="judul-kasir-custom" className="text-lg font-bold text-hamta-black">
                        Kreasikan Salad Sendiri
                    </h3>
                    <p className="text-xs text-hamta-gray mt-0.5">
                        Pilih salad dasar, lalu tambahkan sayuran &amp; protein.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-hamta-gray transition cursor-pointer"
                    aria-label="Tutup"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {saladDasar.length === 0 ? (
                <p className="text-sm text-hamta-gray py-6 text-center">Belum ada salad yang bisa dikustom.</p>
            ) : (
                <>
                    <div className="mb-4">
                        <label htmlFor="kasir-custom-base" className="block text-sm font-semibold text-hamta-black mb-1.5">
                            Salad Dasar
                        </label>
                        <select
                            id="kasir-custom-base"
                            value={baseId}
                            onChange={(e) => setBaseId(e.target.value)}
                            className="w-full bg-white border border-stone-300 rounded-xl px-4 py-2.5 text-sm text-hamta-black outline-none focus:border-hamta-green focus:ring-1 focus:ring-hamta-green"
                        >
                            <option value="">Pilih salad dasar</option>
                            {saladDasar.map((item) => (
                                <option key={item.id_produk} value={item.id_produk}>
                                    {item.nama_produk} — {formatRupiah(item.harga_offline)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mb-4">
                        <p className="text-sm font-semibold text-hamta-black mb-2">Sayuran</p>
                        {sayuran.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {sayuran.map((item) => (
                                    <label
                                        key={item.id_komponen}
                                        className="flex items-center justify-between gap-2 border border-stone-200 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-stone-50 transition"
                                    >
                                        <span className="flex items-center gap-2 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={selectedKomponenIds.includes(item.id_komponen)}
                                                onChange={() => toggleKomponen(item.id_komponen)}
                                                className="w-4 h-4 shrink-0 accent-hamta-green"
                                            />
                                            <span className="text-sm text-hamta-black truncate">{item.nama_komponen}</span>
                                        </span>
                                        <span className="text-xs font-semibold text-hamta-gray shrink-0">
                                            + {formatRupiah(item.harga_tambahan)}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-hamta-gray">Belum ada sayuran.</p>
                        )}
                    </div>

                    <div className="mb-4">
                        <p className="text-sm font-semibold text-hamta-black mb-2">Protein</p>
                        {protein.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {protein.map((item) => (
                                    <label
                                        key={item.id_komponen}
                                        className="flex items-center justify-between gap-2 border border-stone-200 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-stone-50 transition"
                                    >
                                        <span className="flex items-center gap-2 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={selectedKomponenIds.includes(item.id_komponen)}
                                                onChange={() => toggleKomponen(item.id_komponen)}
                                                className="w-4 h-4 shrink-0 accent-hamta-green"
                                            />
                                            <span className="text-sm text-hamta-black truncate">{item.nama_komponen}</span>
                                        </span>
                                        <span className="text-xs font-semibold text-hamta-gray shrink-0">
                                            + {formatRupiah(item.harga_tambahan)}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-hamta-gray">Belum ada protein.</p>
                        )}
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-4 border-t border-stone-200">
                        <div>
                            <p className="text-xs text-hamta-gray font-medium">Harga</p>
                            <p className="text-lg font-bold text-hamta-black">{formatRupiah(totalHarga)}</p>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={onClose}
                                className="bg-[#E5E5E5] hover:bg-[#d9d9d9] text-hamta-black font-bold text-sm px-5 py-2.5 rounded-lg transition cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={!valid}
                                onClick={handleAdd}
                                className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                Tambah ke Keranjang
                            </button>
                        </div>
                    </div>
                    <p className="text-xs text-hamta-gray mt-2 text-right">
                        {valid ? 'Siap ditambahkan ke keranjang.' : 'Pilih salad dasar dan minimal satu komponen.'}
                    </p>
                </>
            )}
        </Modal>
    );
}
