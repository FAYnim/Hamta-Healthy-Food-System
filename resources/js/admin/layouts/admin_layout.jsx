import { Link, usePage } from '@inertiajs/react';
import { QrCode } from 'lucide-react';
import { useEffect, useState } from 'react';
import FlashAlert from '../components/flash_alert';
import KasirQrisModal from '../components/kasir_qris_modal';
import Sidebar from '../components/sidebar';
import { KasirProvider, useKasir } from '../context/kasir_context';

function FloatingQrisIndicator() {
    const { qris, reopenQrisModal } = useKasir();

    if (!qris.minimized || !qris.data) return null;

    const isPaid = qris.status === 'paid';
    const isExpired = qris.status === 'expired';

    let pillColor = 'bg-amber-500 text-white';
    let statusText = 'Menunggu QRIS';
    if (isPaid) {
        pillColor = 'bg-hamta-green text-white';
        statusText = 'QRIS Lunas!';
    } else if (isExpired) {
        pillColor = 'bg-hamta-red text-white';
        statusText = 'QRIS Kedaluwarsa';
    }

    return (
        <button
            type="button"
            onClick={reopenQrisModal}
            className={`fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl font-bold text-xs sm:text-sm transition hover:scale-[1.02] cursor-pointer ${pillColor}`}
        >
            <QrCode className="w-4 h-4 shrink-0" />
            <span>
                {statusText} &middot; {qris.data.kode_pesanan}
            </span>
        </button>
    );
}

function AdminShell({ title, maxWidthClass = 'max-w-7xl', children }) {
    const { props } = usePage();
    const { ajaxAlert, setAjaxAlert } = useKasir();
    const adminNama = props.auth?.admin?.nama || 'Admin';

    const [orderBadges, setOrderBadges] = useState(
        () => props.order_badges || { diproses: 0, menunggu_verifikasi: 0 }
    );
    const [dismissedFlash, setDismissedFlash] = useState({ success: null, error: null });

    useEffect(() => {
        if (props.order_badges) {
            setOrderBadges(props.order_badges);
        }
    }, [props.order_badges]);

    useEffect(() => {
        setDismissedFlash({ success: null, error: null });
    }, [props.flash]);

    useEffect(() => {
        let stopped = false;

        const fetchBadges = async () => {
            if (document.hidden || stopped) return;
            try {
                const res = await fetch('/admin/notifications/summary', {
                    headers: { Accept: 'application/json' },
                });
                if (res.status === 401) {
                    stopped = true;
                    return;
                }
                if (!res.ok) return;
                const data = await res.json();
                if (data.ok) {
                    setOrderBadges({
                        diproses: data.diproses || 0,
                        menunggu_verifikasi: data.menunggu_verifikasi || 0,
                    });
                }
            } catch {
                // Abaikan error jaringan sementara saat polling background
            }
        };

        const timer = window.setInterval(fetchBadges, 15000);
        return () => {
            stopped = true;
            window.clearInterval(timer);
        };
    }, []);

    const visibleFlash = {
        success: props.flash?.success && props.flash.success !== dismissedFlash.success ? props.flash.success : null,
        error: props.flash?.error && props.flash.error !== dismissedFlash.error ? props.flash.error : null,
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row">
            <Sidebar orderBadges={orderBadges} />

            <main className={`flex-1 p-4 sm:p-6 md:p-8 lg:p-10 ${maxWidthClass} min-w-0`}>
                <header className="flex items-center justify-between mb-6 md:mb-8">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-hamta-black tracking-tight">{title}</h2>
                    </div>

                    <div className="hidden lg:flex items-center">
                        <Link
                            href="/admin/pengaturan"
                            className="bg-white hover:bg-stone-50 border border-stone-200/60 rounded-xl px-7 py-2.5 font-bold text-hamta-black text-base shadow-sm transition"
                        >
                            {adminNama}
                        </Link>
                    </div>
                </header>

                <FlashAlert
                    flash={visibleFlash}
                    ajaxAlert={ajaxAlert}
                    onDismissSuccess={() => setDismissedFlash((prev) => ({ ...prev, success: props.flash?.success }))}
                    onDismissError={() => setDismissedFlash((prev) => ({ ...prev, error: props.flash?.error }))}
                    onDismissAjax={() => setAjaxAlert(null)}
                />

                {children}
            </main>

            <KasirQrisModal />
            <FloatingQrisIndicator />
        </div>
    );
}

export default function AdminLayout({ title, maxWidthClass = 'max-w-7xl', children }) {
    const { props } = usePage();
    const adminId = props.auth?.admin?.id;

    return (
        <KasirProvider adminId={adminId}>
            <AdminShell title={title} maxWidthClass={maxWidthClass}>
                {children}
            </AdminShell>
        </KasirProvider>
    );
}
