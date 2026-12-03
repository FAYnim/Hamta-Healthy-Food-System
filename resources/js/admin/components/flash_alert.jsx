import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const AUTO_DISMISS_MS = 4500;

function ToastItem({ type, message, onDismiss }) {
    const isSuccess = type === 'success';
    const [shrinking, setShrinking] = useState(false);

    useEffect(() => {
        const raf = window.requestAnimationFrame(() => {
            setShrinking(true);
        });
        return () => window.cancelAnimationFrame(raf);
    }, []);

    return (
        <div
            role={isSuccess ? 'status' : 'alert'}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl border bg-white shadow-lg transition-all ${
                isSuccess
                    ? 'border-hamta-green/40 text-hamta-black'
                    : 'border-hamta-red/40 text-hamta-black'
            }`}
        >
            <div className="flex items-start gap-3 px-4 py-3">
                {isSuccess ? (
                    <CheckCircle2 className="w-5 h-5 text-hamta-green shrink-0 mt-0.5" />
                ) : (
                    <AlertCircle className="w-5 h-5 text-hamta-red shrink-0 mt-0.5" />
                )}
                <p className="text-sm font-semibold leading-snug flex-1">{message}</p>
                {onDismiss && (
                    <button
                        type="button"
                        onClick={onDismiss}
                        className="p-1 -mr-1 -mt-0.5 rounded-lg text-stone-400 hover:text-hamta-black hover:bg-stone-100 transition shrink-0 cursor-pointer"
                        aria-label={isSuccess ? 'Tutup notifikasi' : 'Tutup peringatan'}
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            <div className="h-1 w-full bg-stone-100">
                <div
                    style={{ transitionDuration: `${AUTO_DISMISS_MS}ms` }}
                    className={`h-full transition-[width] ease-linear ${
                        isSuccess ? 'bg-hamta-green' : 'bg-hamta-red'
                    } ${shrinking ? 'w-0' : 'w-full'}`}
                />
            </div>
        </div>
    );
}

export default function FlashAlert({ flash, ajaxAlert, onDismissSuccess, onDismissError, onDismissAjax }) {
    useEffect(() => {
        if (!flash?.success || !onDismissSuccess) return;
        const timer = window.setTimeout(onDismissSuccess, AUTO_DISMISS_MS);
        return () => window.clearTimeout(timer);
    }, [flash?.success, onDismissSuccess]);

    useEffect(() => {
        if (!flash?.error || !onDismissError) return;
        const timer = window.setTimeout(onDismissError, AUTO_DISMISS_MS);
        return () => window.clearTimeout(timer);
    }, [flash?.error, onDismissError]);

    useEffect(() => {
        if (!ajaxAlert?.message || !onDismissAjax) return;
        const timer = window.setTimeout(onDismissAjax, AUTO_DISMISS_MS);
        return () => window.clearTimeout(timer);
    }, [ajaxAlert, onDismissAjax]);

    if (!flash?.success && !flash?.error && !ajaxAlert?.message) return null;

    return (
        <div className="fixed top-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm space-y-2.5 pointer-events-none">
            {flash?.success && (
                <ToastItem
                    key={`success-${flash.success}`}
                    type="success"
                    message={flash.success}
                    onDismiss={onDismissSuccess}
                />
            )}
            {flash?.error && (
                <ToastItem
                    key={`error-${flash.error}`}
                    type="error"
                    message={flash.error}
                    onDismiss={onDismissError}
                />
            )}
            {ajaxAlert?.message && (
                <ToastItem
                    key={`ajax-${ajaxAlert.type}-${ajaxAlert.message}`}
                    type={ajaxAlert.type === 'success' ? 'success' : 'error'}
                    message={ajaxAlert.message}
                    onDismiss={onDismissAjax}
                />
            )}
        </div>
    );
}
