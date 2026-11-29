import { Link } from '@inertiajs/react';

function decodeLabel(label) {
    return String(label)
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/&hellip;/g, '…')
        .replace(/<[^>]*>/g, '');
}

export default function Pagination({ links = [] }) {
    if (!Array.isArray(links) || links.length <= 3) return null;

    return (
        <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center justify-end gap-1.5">
            {links.map((link, idx) => {
                const text = decodeLabel(link.label);

                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-400 bg-stone-100 select-none"
                        >
                            {text}
                        </span>
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll
                        preserveState
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                            link.active
                                ? 'bg-hamta-green text-white shadow-xs'
                                : 'bg-white border border-stone-200 text-hamta-black hover:bg-stone-100'
                        }`}
                    >
                        {text}
                    </Link>
                );
            })}
        </nav>
    );
}
