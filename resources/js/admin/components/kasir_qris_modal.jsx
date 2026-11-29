import { Check, Minimize2 } from 'lucide-react';
import { useKasir } from '../context/kasir_context';
import { formatRupiah } from '../utils/formatters';
import Modal from './modal';

function formatCountdown(seconds) {
    if (seconds === null || seconds === undefined) return '';
    const m = String(Math.floor(seconds / 60)).padStart(2, '0');
    const s = String(seconds % 60).padStart(2, '0');
    return `${m}:${s}`;
}

export default function KasirQrisModal() {
    const {
        qris,
        minimizeQrisModal,
        closeQrisModal,
        confirmQrisManual,
        regenerateQris,
        cancelQrisOrder,
    } = useKasir();

    const data = qris.data;
    if (!data) return null;

    const qrSrc = data.qr_url || data.qris_statis_img || '';

    let badgeLabel = 'Menunggu Pembayaran';
    let badgeClass = 'bg-amber-100 text-amber-800';
    if (qris.status === 'paid') {
        badgeLabel = 'Lunas';
        badgeClass = 'bg-hamta-green/20 text-[#2f6b2a]';
    } else if (qris.status === 'expired') {
        badgeLabel = 'Kedaluwarsa';
        badgeClass = 'bg-hamta-red/15 text-[#a13c3c]';
    }

    return (
        <Modal
            open={qris.open}
            onClose={qris.status === 'paid' ? closeQrisModal : minimizeQrisModal}
            labelledBy="judul-kasir-qris"
            maxWidthClass="max-w-[440px]"
        >
            <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                    <h3 id="judul-kasir-qris" className="text-lg font-bold text-hamta-black">
                        Pembayaran QRIS
                    </h3>
                    <p className="text-xs text-hamta-gray mt-0.5">
                        Kode Pesanan: <span className="font-bold text-hamta-black">{data.kode_pesanan}</span>
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${badgeClass}`}>
                        {badgeLabel}
                    </span>
                    {qris.status !== 'paid' && (
                        <button
                            type="button"
                            onClick={minimizeQrisModal}
                            title="Perkecil sementara (polling tetap berjalan)"
                            aria-label="Perkecil modal QRIS"
                            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 transition cursor-pointer"
                        >
                            <Minimize2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            <div className="rounded-xl bg-hamta-cream/70 border border-stone-200 px-4 py-3 text-center mb-4">
                <p className="text-xs font-semibold text-hamta-gray uppercase tracking-wide">Total Tagihan</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-hamta-black mt-0.5">
                    {formatRupiah(data.total_bayar || 0)}
                </p>
                {data.nama_promo && (
                    <p className="text-xs font-semibold text-hamta-green mt-1">
                        Promo: {data.nama_promo} (-{formatRupiah(data.total_diskon || 0)})
                    </p>
                )}
            </div>

            {data.fallback_message && qris.status !== 'paid' && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl px-3.5 py-2.5 mb-4">
                    {data.fallback_message}
                </div>
            )}

            {qris.status === 'pending' && (
                <div className="flex flex-col items-center justify-center bg-white border-2 border-hamta-green rounded-2xl p-4 mb-4">
                    {qrSrc ? (
                        <img
                            src={qrSrc}
                            alt="QR Code Pembayaran QRIS"
                            className="w-60 h-60 object-contain rounded-lg"
                        />
                    ) : (
                        <p className="text-xs text-hamta-gray py-12">Gambar QRIS belum tersedia.</p>
                    )}
                    <p className="text-xs text-hamta-gray mt-2 text-center">
                        Tunjukkan QR ini ke customer untuk di-scan via e-wallet / m-banking.
                    </p>
                    {data.mode === 'midtrans' && qris.secondsLeft !== null && (
                        <p className="text-xs font-semibold text-hamta-black mt-1.5">
                            Berlaku selama <span className="text-hamta-red font-bold">{formatCountdown(qris.secondsLeft)}</span>
                        </p>
                    )}
                </div>
            )}

            {qris.status === 'expired' && (
                <div className="rounded-2xl border-2 border-dashed border-hamta-red/60 bg-hamta-red/5 p-5 text-center mb-4">
                    <p className="text-sm font-bold text-[#a13c3c]">QRIS Kedaluwarsa</p>
                    <p className="text-xs text-hamta-gray mt-1 mb-3">
                        Batas waktu pembayaran telah habis. Buat ulang QRIS untuk melanjutkan.
                    </p>
                    <button
                        type="button"
                        disabled={qris.busy}
                        onClick={regenerateQris}
                        className="bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                        {qris.busy ? 'Membuat Ulang...' : 'Buat Ulang QRIS'}
                    </button>
                </div>
            )}

            {qris.status === 'paid' && (
                <div className="rounded-2xl border-2 border-hamta-green bg-hamta-green/10 p-5 text-center mb-4">
                    <div className="w-12 h-12 rounded-full bg-hamta-green text-white flex items-center justify-center mx-auto mb-2.5">
                        <Check className="w-6 h-6" />
                    </div>
                    <p className="text-base font-bold text-[#2f6b2a]">Pembayaran Berhasil!</p>
                    <p className="text-xs text-hamta-gray mt-1 mb-4">
                        Transaksi kasir sudah terverifikasi dan masuk daftar pesanan.
                    </p>
                    <button
                        type="button"
                        onClick={closeQrisModal}
                        className="w-full bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-5 py-3 rounded-xl transition cursor-pointer"
                    >
                        Selesai &amp; Transaksi Baru
                    </button>
                </div>
            )}

            {qris.status !== 'paid' && (
                <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-stone-200">
                    <button
                        type="button"
                        disabled={qris.busy}
                        onClick={cancelQrisOrder}
                        className="sm:w-1/2 bg-[#E5E5E5] hover:bg-[#d9d9d9] text-hamta-black font-bold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                        Batalkan Pesanan
                    </button>
                    <button
                        type="button"
                        disabled={qris.busy}
                        onClick={confirmQrisManual}
                        className="sm:w-1/2 bg-hamta-green hover:bg-[#58a851] text-white font-bold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                        Konfirmasi Lunas
                    </button>
                </div>
            )}
        </Modal>
    );
}
