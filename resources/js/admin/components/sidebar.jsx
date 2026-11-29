import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart2,
    Calculator,
    ClipboardList,
    ConciergeBell,
    Home,
    LogOut,
    Store,
    Tag,
} from 'lucide-react';
import { useKasir } from '../context/kasir_context';

const MENU_ADMIN = [
    { href: '/admin/dashboard', label: 'Dashboard', icon: Home },
    { href: '/admin/kasir', label: 'Kasir', icon: Calculator },
    { href: '/admin/daftar-pesanan', label: 'Daftar Pesanan', icon: ClipboardList, showBadge: true },
    { href: '/admin/kelola-menu', label: 'Kelola Menu', icon: ConciergeBell },
    { href: '/admin/promo', label: 'Promo', icon: Tag },
    { href: '/admin/laporan', label: 'Laporan', icon: BarChart2 },
    { href: '/admin/pengaturan', label: 'Pengaturan', icon: Store },
];

export default function Sidebar({ orderBadges }) {
    const { url, props } = usePage();
    const { cart, clearAllStorage } = useKasir();

    const logoUrl = props.store?.logo_url;
    const adminNama = props.auth?.admin?.nama || 'Admin';
    const currentPath = url.split('?')[0];
    const activeOrdersCount = Number(orderBadges?.diproses || 0);

    const handleLogout = (e) => {
        e.preventDefault();
        clearAllStorage();
        router.post('/admin/logout');
    };

    return (
        <aside className="w-full lg:w-72 bg-hamta-dark text-white flex flex-col shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
            <div className="px-4 sm:px-6 py-3.5 lg:px-7 lg:pt-8 lg:pb-8 flex items-center justify-between gap-4">
                {logoUrl ? (
                    <img
                        src={logoUrl}
                        alt="Logo Hamta"
                        className="max-h-9 sm:max-h-11 lg:max-h-12 max-w-36 sm:max-w-40 object-contain"
                    />
                ) : (
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">Hamta Panel</h1>
                )}

                <div className="lg:hidden bg-white text-hamta-black text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm">
                    {adminNama}
                </div>
            </div>

            <nav className="flex-1 px-3 sm:px-4 pb-3.5 lg:pb-6 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-1.5 sm:gap-2 lg:gap-0 lg:space-y-1.5 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                {MENU_ADMIN.map((item) => {
                    const Icon = item.icon;
                    const active = currentPath === item.href || currentPath.startsWith(`${item.href}/`);
                    const isKasir = item.href === '/admin/kasir';
                    const cartCount = isKasir ? cart.reduce((sum, c) => sum + c.jumlah, 0) : 0;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-2.5 lg:py-3 rounded-xl whitespace-nowrap text-xs sm:text-sm lg:text-base transition ${
                                active
                                    ? 'bg-hamta-green text-white font-semibold shadow-sm'
                                    : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
                            }`}
                        >
                            <span className="flex items-center gap-2 sm:gap-3.5">
                                <Icon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                                <span>{item.label}</span>
                            </span>

                            {item.showBadge && activeOrdersCount > 0 && (
                                <span
                                    title={`${activeOrdersCount} pesanan sedang diproses`}
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                        active ? 'bg-white text-hamta-dark' : 'bg-hamta-green text-white'
                                    }`}
                                >
                                    {activeOrdersCount}
                                </span>
                            )}

                            {isKasir && cartCount > 0 && (
                                <span
                                    title={`${cartCount} item di keranjang kasir`}
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full leading-tight ${
                                        active ? 'bg-white text-hamta-dark' : 'bg-amber-400 text-hamta-black'
                                    }`}
                                >
                                    {cartCount}
                                </span>
                            )}
                        </Link>
                    );
                })}

                <form onSubmit={handleLogout} className="inline-flex lg:block">
                    <button
                        type="submit"
                        className="w-full flex items-center gap-2 sm:gap-3.5 px-3 sm:px-4 py-2 sm:py-2.5 lg:py-3 rounded-xl text-white/80 hover:text-white hover:bg-white/10 font-medium transition whitespace-nowrap text-xs sm:text-sm lg:text-base cursor-pointer"
                    >
                        <LogOut className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        <span>Keluar</span>
                    </button>
                </form>
            </nav>
        </aside>
    );
}
