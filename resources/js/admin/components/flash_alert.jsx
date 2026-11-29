import { X } from 'lucide-react';

export default function FlashAlert({ flash, onDismissSuccess, onDismissError }) {
    if (!flash?.success && !flash?.error) return null;

    return (
        <div className="space-y-2 mb-5">
            {flash.success && (
                <div
                    role="status"
                    className="flex items-center justify-between gap-3 bg-hamta-green/15 border border-hamta-green/40 text-[#2f6b2a] text-sm font-semibold rounded-xl px-4 py-3"
                >
                    <span>{flash.success}</span>
                    {onDismissSuccess && (
                        <button
                            type="button"
                            onClick={onDismissSuccess}
                            className="p-1 rounded-lg hover:bg-hamta-green/20 transition shrink-0 cursor-pointer"
                            aria-label="Tutup notifikasi"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            )}

            {flash.error && (
                <div
                    role="alert"
                    className="flex items-center justify-between gap-3 bg-hamta-red/15 border border-hamta-red/40 text-[#a13c3c] text-sm font-semibold rounded-xl px-4 py-3"
                >
                    <span>{flash.error}</span>
                    {onDismissError && (
                        <button
                            type="button"
                            onClick={onDismissError}
                            className="p-1 rounded-lg hover:bg-hamta-red/20 transition shrink-0 cursor-pointer"
                            aria-label="Tutup peringatan"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
