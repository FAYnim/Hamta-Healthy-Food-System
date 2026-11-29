import { AlertTriangle } from 'lucide-react';
import Modal from './modal';

export default function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title = 'Konfirmasi Tindakan',
    message = 'Apakah Anda yakin ingin melanjutkan?',
    confirmLabel = 'Yakin, Lanjutkan',
    cancelLabel = 'Batal',
    tone = 'danger',
    processing = false,
}) {
    const confirmClass =
        tone === 'danger'
            ? 'bg-hamta-red hover:bg-[#d04b4b] text-white'
            : 'bg-hamta-green hover:bg-[#58a851] text-white';

    const iconBgClass = tone === 'danger' ? 'bg-hamta-red/15 text-hamta-red' : 'bg-hamta-green/15 text-hamta-green';

    return (
        <Modal open={open} onClose={processing ? undefined : onClose} labelledBy="confirm-dialog-title" maxWidthClass="max-w-[400px]">
            <div className="text-center py-2">
                <div className={`mx-auto w-14 h-14 rounded-full ${iconBgClass} flex items-center justify-center mb-4`}>
                    <AlertTriangle className="w-7 h-7" />
                </div>
                <h3 id="confirm-dialog-title" className="text-base font-bold text-hamta-black mb-2">
                    {title}
                </h3>
                <p className="text-sm text-hamta-gray mb-6 leading-relaxed">{message}</p>
                <div className="flex items-center justify-center gap-3">
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onClose}
                        className="bg-white border border-stone-300 hover:bg-stone-50 text-hamta-black font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onConfirm}
                        className={`${confirmClass} font-bold text-sm px-5 py-2 rounded-lg transition cursor-pointer disabled:opacity-50`}
                    >
                        {processing ? 'Memproses...' : confirmLabel}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
