import { router } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    ClipboardPen,
    Clock,
    FileSearch,
    RotateCcw,
    Star,
    TimerOff,
    Trash2,
    X,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { formatRupiah } from '../utils/formatters';
import ConfirmDialog from './confirm_dialog';

function buildWaLink(pesanan) {
    if (!pesanan.no_whatsapp) return null;
    let c = String(pesanan.no_whatsapp).replace(/[^0-9]/g, '');
    if (c.startsWith('0')) {
        c = '62' + c.slice(1);
    } else if (!c.startsWith('62') && c.startsWith('8')) {
        c = '62' + c;
    }
    if (!c) return null;

    const namaCust = pesanan.nama_pelanggan || 'Pelanggan';
    const url = pesanan.tracking_url;
    const pengambilan = pesanan.metode_ambil === 'delivery' ? 'Delivery' : 'Pickup';

    let text = '';
    if (pesanan.status_pesanan === 'siap') {
        const keterangan =
            pesanan.metode_ambil === 'delivery'
                ? '(sedang bersiap diantar kurir)'
                : '(sudah bisa diambil di outlet kami)';
        text = `Halo kak ${namaCust}! ✨\nKabar gembira, pesanan Anda *#${pesanan.kode_pesanan}* di *Hamta Healthy Food* sekarang sudah *SIAP* ${keterangan}!\n\nLihat status pesanan live:\n${url}\n\nSelamat menikmati makanan sehat dari Hamta! 🥗`;
    } else if (pesanan.status_pesanan === 'selesai') {
        text = `Halo kak ${namaCust}! 🎉\nPesanan *#${pesanan.kode_pesanan}* telah *SELESAI*. Terima kasih banyak telah memesan di *Hamta Healthy Food*!\n\nSemoga harimu menyenangkan & menu kami menyegarkan! Pantau riwayat dan beri ulasan di sini:\n${url}`;
    } else if (pesanan.status_pesanan === 'batal') {
        text = `Halo kak ${namaCust},\nMohon maaf pesanan *#${pesanan.kode_pesanan}* di *Hamta Healthy Food* tidak dapat diproses / dibatalkan.\n\nJika ada pertanyaan atau konfirmasi pengembalian dana, silakan balas pesan ini. Terima kasih 🙏`;
    } else {
        text = `Halo kak ${namaCust}! 🥗\nPesanan Anda di *Hamta Healthy Food* dengan nomor *#${pesanan.kode_pesanan}* telah kami terima dan *SEDANG DIPROSES* di dapur kami.\n\n• Total: ${formatRupiah(pesanan.total_bayar)}\n• Pengambilan: ${pengambilan}\n\nPantau status pesanan Anda secara live di tautan berikut:\n${url}\n\nTerima kasih telah memilih hidup sehat bersama Hamta! 🥬`;
    }

    return `https://wa.me/${c}?text=${encodeURIComponent(text)}`;
}

export default function PesananDetailDrawer({ pesanan }) {
    const [busy, setBusy] = useState(false);
    const [confirmState, setConfirmState] = useState(null);

    const catatanKhusus = pesanan.detail_pesanan.filter((d) => d.catatan && d.catatan.trim() !== '');
    const waLink = buildWaLink(pesanan);

    const runPatch = (url, data = {}) => {
        if (busy) return;
        setBusy(true);
        router.patch(url, data, {
            preserveScroll: true,
            preserveState: true,
            onFinish: () => {
                setBusy(false);
                setConfirmState(null);
            },
        });
    };

    const isMidtrans =
        pesanan.metode_bayar === 'midtrans' ||
        (Boolean(pesanan.midtrans_order_id) && pesanan.metode_bayar === 'qris');
    const isQrisStatis = ['qris_statis', 'qris'].includes(pesanan.metode_bayar) && !isMidtrans;

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-5">
                {/* Kolom Kiri */}
                <div className="space-y-4">
                    <div className="bg-[#BEE3B6] rounded-2xl p-5">
                        <p className="text-base font-bold text-hamta-black mb-3">Daftar Pesanan</p>

                        <ul className="text-sm text-hamta-black">
                            {pesanan.detail_pesanan.map((item) => (
                                <li key={item.id_detail}>
                                    <div
                                        className={`flex items-center gap-2 py-1 ${
                                            item.status_item === 'dibatalkan' ? 'opacity-60 line-through' : ''
                                        }`}
                                    >
                                        <span className="shrink-0">&bull;</span>
                                        <span className="font-semibold shrink-0">{item.nama_item}</span>
                                        <span className="shrink-0">
                                            {item.jumlah}x {formatRupiah(item.harga_satuan)}
                                        </span>
                                        <span className="flex-1 border-b border-hamta-black/25" />
                                        <span className="font-semibold shrink-0">
                                            {formatRupiah(item.subtotal_item)}
                                        </span>
                                        {item.status_item !== 'dibatalkan' && (
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() =>
                                                    setConfirmState({
                                                        title: 'Batalkan Item Pesanan',
                                                        message: `Batalkan item "${item.nama_item}" dari pesanan ${pesanan.kode_pesanan}? Subtotal akan dihitung ulang.`,
                                                        confirmLabel: 'Batalkan Item',
                                                        url: `/admin/daftar-pesanan/item/${item.id_detail}/batal`,
                                                        data: {},
                                                    })
                                                }
                                                className="p-1 rounded-lg text-red-600 hover:bg-red-200/60 transition inline-flex items-center justify-center shrink-0 cursor-pointer"
                                                title={`Batalkan item ${item.nama_item}`}
                                                aria-label={`Batalkan item ${item.nama_item}`}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    {item.komponen?.length > 0 && (
                                        <div className="pl-6 text-xs text-hamta-black/70 pb-1">
                                            {item.komponen.join(', ')}
                                        </div>
                                    )}
                                    {item.catatan && (
                                        <div className="pl-6 text-xs text-emerald-800 pb-1 italic">
                                            <span className="font-bold not-italic">Catatan:</span> {item.catatan}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>

                        <div className="mt-2 pt-2 border-t border-hamta-black/25 text-sm space-y-1">
                            <div className="flex items-baseline gap-2">
                                <span className="font-semibold text-hamta-black">Subtotal</span>
                                <span className="flex-1" />
                                <span className="font-semibold text-hamta-black">{formatRupiah(pesanan.subtotal)}</span>
                            </div>

                            {pesanan.total_diskon > 0 && (
                                <>
                                    <div className="flex items-baseline gap-2">
                                        <span className="font-semibold text-hamta-black">Diskon</span>
                                        <span className="flex-1" />
                                        <span className="font-semibold text-hamta-black">
                                            -{formatRupiah(pesanan.total_diskon)}
                                        </span>
                                    </div>
                                    {pesanan.promo.map((p) => (
                                        <div key={p.id_promo} className="flex items-baseline gap-2 text-xs text-stone-700">
                                            <span className="shrink-0">&bull; {p.nama_promo}</span>
                                            <span className="flex-1" />
                                            <span className="shrink-0">-{formatRupiah(p.nilai_potongan)}</span>
                                        </div>
                                    ))}
                                </>
                            )}

                            {pesanan.metode_ambil === 'delivery' && pesanan.ongkir !== null && (
                                <div className="flex items-baseline gap-2">
                                    <span className="font-semibold text-hamta-black">Ongkir</span>
                                    <span className="flex-1" />
                                    <span className="font-semibold text-hamta-black">
                                        {formatRupiah(pesanan.ongkir)}
                                    </span>
                                </div>
                            )}

                            <div className="flex items-baseline gap-2">
                                <span className="font-semibold text-hamta-black">Total</span>
                                <span className="flex-1" />
                                <span className="font-bold text-hamta-black">{formatRupiah(pesanan.total_bayar)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Catatan Pembeli */}
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                        <div className="flex items-center gap-2 text-amber-900 font-bold text-sm mb-2.5">
                            <ClipboardPen className="w-4 h-4 text-amber-700 shrink-0" />
                            <span>Catatan dari Pembeli (Checkout)</span>
                        </div>
                        {catatanKhusus.length > 0 ? (
                            <div className="space-y-2">
                                {catatanKhusus.map((itemCatatan) => (
                                    <div
                                        key={itemCatatan.id_detail}
                                        className="bg-white rounded-xl p-3 border border-amber-200/70 shadow-xs"
                                    >
                                        <div className="flex items-center justify-between text-xs font-bold text-hamta-black mb-1">
                                            <span>
                                                {itemCatatan.nama_item}{' '}
                                                <span className="text-stone-500 font-normal">({itemCatatan.jumlah}x)</span>
                                            </span>
                                            <span className="text-[10px] text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-full font-semibold">
                                                Catatan Khusus
                                            </span>
                                        </div>
                                        <div className="bg-stone-50 rounded-lg p-2.5 border border-stone-200 text-xs text-stone-800 italic">
                                            &ldquo;{itemCatatan.catatan}&rdquo;
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-stone-500 italic bg-white/60 rounded-xl p-3 border border-amber-100">
                                Tidak ada catatan khusus yang ditinggalkan pembeli untuk pesanan ini.
                            </p>
                        )}
                    </div>

                    {/* Rating & Ulasan */}
                    <div className="bg-white border border-emerald-200/80 rounded-2xl p-4">
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-2 text-hamta-dark font-bold text-sm">
                                <Star className="w-4 h-4 text-amber-400 fill-current shrink-0" />
                                <span>Rating &amp; Ulasan Pelanggan</span>
                            </div>
                            {pesanan.rating && (
                                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                    {pesanan.rating.bintang} / 5 Bintang
                                </span>
                            )}
                        </div>

                        {pesanan.rating ? (
                            <>
                                <div className="flex items-center gap-1 mb-2">
                                    {[1, 2, 3, 4, 5].map((i) => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${
                                                i <= pesanan.rating.bintang
                                                    ? 'text-amber-400 fill-current'
                                                    : 'text-stone-300'
                                            }`}
                                        />
                                    ))}
                                    {pesanan.rating.created_at && (
                                        <span className="text-[11px] text-stone-400 ml-2">
                                            {pesanan.rating.created_at}
                                        </span>
                                    )}
                                </div>
                                {pesanan.rating.ulasan ? (
                                    <div className="bg-stone-50 rounded-xl p-3 border border-stone-200 text-xs text-stone-800 italic">
                                        &ldquo;{pesanan.rating.ulasan}&rdquo;
                                    </div>
                                ) : (
                                    <p className="text-xs text-stone-500 italic">
                                        Pelanggan memberikan rating bintang tanpa ulasan tertulis.
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="text-xs text-stone-500 italic bg-stone-50 rounded-xl p-3 border border-stone-200/80">
                                Pelanggan belum memberikan rating atau ulasan untuk pesanan ini.
                            </p>
                        )}
                    </div>
                </div>

                {/* Kolom Kanan */}
                <div className="text-sm text-hamta-black space-y-4 py-1">
                    <p>
                        <span className="font-bold">Metode Pembayaran:</span>{' '}
                        {String(pesanan.metode_bayar || '').toUpperCase()}
                    </p>

                    {pesanan.midtrans_order_id && (
                        <p>
                            <span className="font-bold">Midtrans Order ID:</span>{' '}
                            <code className="text-xs bg-stone-100 px-2 py-0.5 rounded text-emerald-800">
                                {pesanan.midtrans_order_id}
                            </code>
                        </p>
                    )}

                    {pesanan.bukti_bayar_url && (
                        <div className="flex items-center gap-2">
                            <span className="font-bold">Bukti Transfer:</span>
                            <a
                                href={pesanan.bukti_bayar_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-bold text-hamta-dark underline hover:text-hamta-green"
                            >
                                Lihat Foto Bukti Bayar &#8599;
                            </a>
                        </div>
                    )}

                    <p>
                        <span className="font-bold">No WhatsApp:</span> {pesanan.no_whatsapp || '-'}
                    </p>

                    {pesanan.metode_ambil === 'delivery' ? (
                        <>
                            <p>
                                <span className="font-bold">Alamat Pengiriman:</span>{' '}
                                {pesanan.alamat_delivery || '-'}
                            </p>
                            <p>
                                <span className="font-bold">Ongkir:</span> {formatRupiah(pesanan.ongkir || 0)}{' '}
                                <span className="text-xs text-emerald-700 font-bold ml-1">✓ Terkonfirmasi</span>
                            </p>
                        </>
                    ) : (
                        <p>
                            <span className="font-bold">Cabang:</span> {pesanan.cabang_nama || '-'}
                        </p>
                    )}

                    {/* Status Pembayaran */}
                    <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-xs uppercase tracking-wider text-stone-500">
                                Status Pembayaran
                            </span>
                            <span className="text-xs font-semibold text-stone-500">
                                Metode: {String(pesanan.metode_bayar || '').toUpperCase()}
                            </span>
                        </div>

                        {isMidtrans ? (
                            ['terverifikasi', 'settlement'].includes(pesanan.status_pembayaran) ? (
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>Lunas (Otomatis Midtrans)</span>
                                </div>
                            ) : pesanan.status_pembayaran === 'pending' ? (
                                <div className="space-y-2">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-bold">
                                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                                        <span>Menunggu Pembayaran Pelanggan (QRIS Dinamis)</span>
                                    </div>
                                    <p className="text-[11px] text-stone-500">
                                        QRIS tampil di layar pelanggan. Terverifikasi otomatis begitu dibayar.
                                    </p>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            setConfirmState({
                                                title: 'Tandai Lunas Manual',
                                                message:
                                                    'Tandai pesanan ini sudah Lunas secara manual (misal pelanggan bayar tunai di kasir)?',
                                                confirmLabel: 'Tandai Lunas',
                                                tone: 'primary',
                                                url: `/admin/daftar-pesanan/${pesanan.id_pesanan}/pembayaran`,
                                                data: { status_pembayaran: 'terverifikasi' },
                                            })
                                        }
                                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
                                    >
                                        Tandai Lunas Manual (Jika Bayar di Toko)
                                    </button>
                                </div>
                            ) : pesanan.status_pembayaran === 'expired' ? (
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                                    <TimerOff className="w-4 h-4 text-red-500 shrink-0" />
                                    <span>QRIS Kedaluwarsa (Waktu Habis)</span>
                                </div>
                            ) : (
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                                    <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                                    <span>Pembayaran Ditolak / Gagal</span>
                                </div>
                            )
                        ) : isQrisStatis ? (
                            pesanan.status_pembayaran === 'menunggu_verifikasi' ? (
                                <div className="space-y-2">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-100 text-blue-800 text-xs font-bold">
                                        <FileSearch className="w-4 h-4 text-blue-600 shrink-0" />
                                        <span>Menunggu Verifikasi Bukti Transfer</span>
                                    </div>
                                    <div className="flex items-center gap-2 pt-1">
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() =>
                                                runPatch(`/admin/daftar-pesanan/${pesanan.id_pesanan}/pembayaran`, {
                                                    status_pembayaran: 'terverifikasi',
                                                })
                                            }
                                            className="px-3.5 py-1.5 bg-hamta-green hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Konfirmasi Lunas</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() =>
                                                setConfirmState({
                                                    title: 'Tolak Bukti Transfer',
                                                    message: 'Tolak bukti transfer pesanan ini?',
                                                    confirmLabel: 'Tolak Bukti',
                                                    url: `/admin/daftar-pesanan/${pesanan.id_pesanan}/pembayaran`,
                                                    data: { status_pembayaran: 'ditolak' },
                                                })
                                            }
                                            className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-xl border border-red-200 transition inline-flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                            <span>Tolak Bukti</span>
                                        </button>
                                    </div>
                                </div>
                            ) : ['terverifikasi', 'settlement'].includes(pesanan.status_pembayaran) ? (
                                <div className="flex items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                        <span>Lunas (Transfer Terverifikasi)</span>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            setConfirmState({
                                                title: 'Batalkan Verifikasi Pembayaran',
                                                message: 'Batalkan verifikasi pembayaran ini?',
                                                confirmLabel: 'Ya, Batalkan',
                                                url: `/admin/daftar-pesanan/${pesanan.id_pesanan}/pembayaran`,
                                                data: { status_pembayaran: 'ditolak' },
                                            })
                                        }
                                        className="text-xs text-stone-500 hover:text-red-600 underline cursor-pointer"
                                    >
                                        Batalkan Verifikasi
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                                        <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                                        <span>Bukti Transfer Ditolak</span>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            runPatch(`/admin/daftar-pesanan/${pesanan.id_pesanan}/pembayaran`, {
                                                status_pembayaran: 'terverifikasi',
                                            })
                                        }
                                        className="text-xs text-emerald-700 hover:underline font-semibold cursor-pointer"
                                    >
                                        Ubah Jadi Lunas
                                    </button>
                                </div>
                            )
                        ) : (
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>Lunas (Bayar Tunai di Kasir)</span>
                            </div>
                        )}
                    </div>

                    {/* Status Pengerjaan Dapur */}
                    <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-xs uppercase tracking-wider text-stone-500">
                                Status Pengerjaan Dapur:
                            </span>
                            <span className="text-xs font-bold text-stone-800">
                                {pesanan.status_pesanan === 'diproses'
                                    ? 'Diproses (Sedang Disiapkan)'
                                    : pesanan.status_pesanan === 'siap'
                                    ? 'Siap (Ambil / Antar)'
                                    : pesanan.status_pesanan === 'selesai'
                                    ? 'Selesai'
                                    : 'Dibatalkan'}
                            </span>
                        </div>

                        <div className="pt-1">
                            {(pesanan.status_pesanan === 'diproses' || pesanan.status_pesanan === 'siap') && (
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            runPatch(`/admin/daftar-pesanan/${pesanan.id_pesanan}/status`, {
                                                status_pesanan: 'selesai',
                                            })
                                        }
                                        className="px-4 py-2.5 bg-hamta-green hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                                    >
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>Tandai Selesai</span>
                                    </button>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            setConfirmState({
                                                title: 'Batalkan Pesanan',
                                                message: `Apakah Anda yakin ingin membatalkan pesanan ${pesanan.kode_pesanan}?`,
                                                confirmLabel: 'Batalkan Pesanan',
                                                url: `/admin/daftar-pesanan/${pesanan.id_pesanan}/status`,
                                                data: { status_pesanan: 'batal' },
                                            })
                                        }
                                        className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 font-bold text-xs rounded-xl border border-red-200 transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                                    >
                                        <XCircle className="w-4 h-4" />
                                        <span>Batalkan Pesanan</span>
                                    </button>

                                    {pesanan.status_pesanan === 'siap' && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() =>
                                                runPatch(`/admin/daftar-pesanan/${pesanan.id_pesanan}/status`, {
                                                    status_pesanan: 'diproses',
                                                })
                                            }
                                            className="px-3 py-2 text-xs font-semibold text-stone-500 hover:text-stone-700 transition inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            <span>Kembalikan ke Diproses</span>
                                        </button>
                                    )}
                                </div>
                            )}

                            {pesanan.status_pesanan === 'selesai' && (
                                <div className="flex items-center justify-between gap-2 text-xs text-stone-500 font-medium">
                                    <span className="inline-flex items-center gap-1.5 text-stone-600">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                        Pesanan telah selesai diserahkan ke pelanggan.
                                    </span>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            runPatch(`/admin/daftar-pesanan/${pesanan.id_pesanan}/status`, {
                                                status_pesanan: 'diproses',
                                            })
                                        }
                                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1 shrink-0"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Kembalikan ke Diproses</span>
                                    </button>
                                </div>
                            )}

                            {pesanan.status_pesanan === 'batal' && (
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="text-stone-600 font-medium inline-flex items-center gap-1.5">
                                        <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                                        Pesanan ini telah dibatalkan.
                                    </span>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                            runPatch(`/admin/daftar-pesanan/${pesanan.id_pesanan}/status`, {
                                                status_pesanan: 'diproses',
                                            })
                                        }
                                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1 shrink-0"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Pulihkan Pesanan (Proses Ulang)</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {waLink && (
                        <div className="pt-3 border-t border-stone-200">
                            <p className="font-bold text-xs text-stone-500 uppercase tracking-wider mb-2">
                                Koneksi &amp; Notifikasi Pelanggan:
                            </p>
                            <a
                                href={waLink}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs rounded-xl shadow-sm transition"
                            >
                                <span>Beri Tahu Pelanggan via WhatsApp</span>
                            </a>
                        </div>
                    )}
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(confirmState)}
                onClose={() => setConfirmState(null)}
                onConfirm={() => confirmState && runPatch(confirmState.url, confirmState.data)}
                title={confirmState?.title}
                message={confirmState?.message}
                confirmLabel={confirmState?.confirmLabel}
                tone={confirmState?.tone || 'danger'}
                processing={busy}
            />
        </>
    );
}
