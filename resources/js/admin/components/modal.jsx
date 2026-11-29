import { useEffect } from 'react';

export default function Modal({ open, onClose, labelledBy, maxWidthClass = 'max-w-[440px]', children }) {
    useEffect(() => {
        if (!open) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose?.();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
        >
            <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px]" onClick={onClose} />
            <div
                className={`relative w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl p-6 max-h-[calc(100vh-2rem)] overflow-y-auto`}
            >
                {children}
            </div>
        </div>
    );
}
