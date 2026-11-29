@php
    $rp = fn($nilai) => 'Rp ' . number_format((float) $nilai, 0, ',', '.');

    // Format nomor WhatsApp internasional pelanggan
    $cleanWa = null;
    if ($pesanan->no_whatsapp) {
        $c = preg_replace('/[^0-9]/', '', $pesanan->no_whatsapp);
        if (str_starts_with($c, '0')) {
            $cleanWa = '62' . substr($c, 1);
        } elseif (!str_starts_with($c, '62') && str_starts_with($c, '8')) {
            $cleanWa = '62' . $c;
        } else {
            $cleanWa = $c;
        }
    }

    $customerTrackingUrl = route('customer.status_pesanan', $pesanan->kode_pesanan);
    $namaCust = $pesanan->nama_pelanggan ?: 'Pelanggan';

    // Template pesan WhatsApp berdasarkan status
    if ($pesanan->status_pesanan === 'siap') {
        $waText = "Halo kak {$namaCust}! ✨\nKabar gembira, pesanan Anda *#{$pesanan->kode_pesanan}* di *Hamta Healthy Food* sekarang sudah *SIAP* " . ($pesanan->metode_ambil === 'delivery' ? '(sedang bersiap diantar kurir)' : '(sudah bisa diambil di outlet kami)') . "!\n\nLihat status pesanan live:\n{$customerTrackingUrl}\n\nSelamat menikmati makanan sehat dari Hamta! 🥗";
    } elseif ($pesanan->status_pesanan === 'selesai') {
        $waText = "Halo kak {$namaCust}! 🎉\nPesanan *#{$pesanan->kode_pesanan}* telah *SELESAI*. Terima kasih banyak telah memesan di *Hamta Healthy Food*!\n\nSemoga harimu menyenangkan & menu kami menyegarkan! Pantau riwayat dan beri ulasan di sini:\n{$customerTrackingUrl}";
    } elseif ($pesanan->status_pesanan === 'batal') {
        $waText = "Halo kak {$namaCust},\nMohon maaf pesanan *#{$pesanan->kode_pesanan}* di *Hamta Healthy Food* tidak dapat diproses / dibatalkan.\n\nJika ada pertanyaan atau konfirmasi pengembalian dana, silakan balas pesan ini. Terima kasih 🙏";
    } else {
        $waText = "Halo kak {$namaCust}! 🥗\nPesanan Anda di *Hamta Healthy Food* dengan nomor *#{$pesanan->kode_pesanan}* telah kami terima dan *SEDANG DIPROSES* di dapur kami.\n\n• Total: {$rp($pesanan->total_bayar)}\n• Pengambilan: " . ($pesanan->metode_ambil === 'delivery' ? 'Delivery' : 'Pickup') . "\n\nPantau status pesanan Anda secara live di tautan berikut:\n{$customerTrackingUrl}\n\nTerima kasih telah memilih hidup sehat bersama Hamta! 🥬";
    }

    $waLink = $cleanWa ? 'https://wa.me/' . $cleanWa . '?text=' . rawurlencode($waText) : null;
@endphp

<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 py-5" data-status="{{ $pesanan->status_pesanan }}" data-pembayaran="{{ $pesanan->status_pembayaran }}" data-total="{{ $pesanan->total_bayar }}">

    <!-- Kolom Kiri: Daftar item + total & Form Catatan Pembeli -->
    <div class="space-y-4">
        <div class="bg-[#BEE3B6] rounded-2xl p-5">
            <p class="text-base font-bold text-hamta-black mb-3">Daftar Pesanan</p>

            <ul class="text-sm text-hamta-black">
                @foreach ($pesanan->detailPesanan as $item)
                    <li class="flex items-center gap-2 py-1 {{ $item->status_item === 'dibatalkan' ? 'opacity-60 line-through' : '' }}">
                        <span class="shrink-0">•</span>
                        <span class="font-semibold shrink-0">{{ $item->nama_item }}</span>
                        <span class="shrink-0">{{ $item->jumlah }}x {{ $rp($item->harga_satuan) }}</span>
                        <span class="flex-1 border-b border-hamta-black/25"></span>
                        <span class="font-semibold shrink-0">{{ $rp($item->subtotal_item) }}</span>
                        @if ($item->status_item !== 'dibatalkan')
                            <form method="POST" action="{{ route('admin.daftar_pesanan.item.batal', $item->id_detail) }}" class="loker-form inline" onsubmit="return confirm('Batalkan item {{ $item->nama_item }}?')">
                                @csrf
                                @method('PATCH')
                                <button type="submit" class="p-1 rounded-lg text-red-600 hover:bg-red-200/60 transition inline-flex items-center justify-center shrink-0" title="Batalkan item {{ $item->nama_item }}" aria-label="Batalkan item {{ $item->nama_item }}">
                                    <x-lucide-trash-2 class="w-3.5 h-3.5" />
                                </button>
                            </form>
                        @endif
                    </li>

                    @if ($item->komponenSalad->isNotEmpty())
                        <li class="pl-6 text-xs text-hamta-black/70 pb-1">
                            {{ $item->komponenSalad->pluck('nama_komponen')->implode(', ') }}
                        </li>
                    @endif

                    @if (!empty($item->catatan))
                        <li class="pl-6 text-xs text-emerald-800 pb-1 italic">
                            <span class="font-bold not-italic">Catatan:</span> {{ $item->catatan }}
                        </li>
                    @endif
                @endforeach
            </ul>

            <div class="mt-2 pt-1 border-t border-hamta-black/25 text-sm space-y-1">
                <div class="flex items-baseline gap-2">
                    <span class="font-semibold text-hamta-black">Subtotal</span>
                    <span class="flex-1"></span>
                    <span class="font-semibold text-hamta-black">{{ $rp($pesanan->subtotal) }}</span>
                </div>
                @if ($pesanan->total_diskon > 0)
                    <div class="flex items-baseline gap-2">
                        <span class="font-semibold text-hamta-black">Diskon</span>
                        <span class="flex-1"></span>
                        <span class="font-semibold text-hamta-black">-{{ $rp($pesanan->total_diskon) }}</span>
                    </div>
                    {{-- Promo yang terpakai, biar admin tahu diskonnya datang dari promo mana --}}
                    @foreach ($pesanan->promo as $promoTerpakai)
                        <div class="flex items-baseline gap-2 text-xs text-hamta-gray">
                            <span class="shrink-0">• {{ $promoTerpakai->nama_promo }}</span>
                            <span class="flex-1"></span>
                            <span class="shrink-0">-{{ $rp($promoTerpakai->pivot->nilai_potongan) }}</span>
                        </div>
                    @endforeach
                @endif
                @if ($pesanan->metode_ambil === 'delivery' && $pesanan->ongkir != null)
                    <div class="flex items-baseline gap-2">
                        <span class="font-semibold text-hamta-black">Ongkir</span>
                        <span class="flex-1"></span>
                        <span class="font-semibold text-hamta-black">{{ $rp($pesanan->ongkir) }}</span>
                    </div>
                @endif
                <div class="flex items-baseline gap-2">
                    <span class="font-semibold text-hamta-black">Total</span>
                    <span class="flex-1"></span>
                    <span class="font-bold text-hamta-black" data-total-display="{{ $pesanan->total_bayar }}">{{ $rp($pesanan->total_bayar) }}</span>
                </div>
            </div>
        </div>

        @php
            $catatanKhusus = $pesanan->detailPesanan->filter(fn ($d) => !empty(trim($d->catatan ?? '')));
        @endphp

        <!-- Form / Kotak Catatan Pembeli dari Checkout -->
        <div class="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <div class="flex items-center gap-2 text-amber-900 font-bold text-sm mb-2.5">
                <x-lucide-clipboard-pen class="w-4 h-4 text-amber-700 shrink-0" />
                <span>Catatan dari Pembeli (Checkout)</span>
            </div>

            @if ($catatanKhusus->isNotEmpty())
                <div class="space-y-2">
                    @foreach ($catatanKhusus as $itemCatatan)
                        <div class="bg-white rounded-xl p-3 border border-amber-200/70 shadow-xs">
                            <div class="flex items-center justify-between text-xs font-bold text-hamta-black mb-1">
                                <span>{{ $itemCatatan->nama_item }} <span class="text-stone-500 font-normal">({{ $itemCatatan->jumlah }}x)</span></span>
                                <span class="text-[10px] text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded-full font-semibold">Catatan Khusus</span>
                            </div>
                            <div class="bg-stone-50 rounded-lg p-2.5 border border-stone-200 text-xs text-stone-800 italic">
                                "{{ $itemCatatan->catatan }}"
                            </div>
                        </div>
                    @endforeach
                </div>
            @else
                <p class="text-xs text-stone-500 italic bg-white/60 rounded-xl p-3 border border-amber-100">
                    Tidak ada catatan khusus yang ditinggalkan pembeli untuk pesanan ini.
                </p>
            @endif
        </div>

        <!-- Rating & Ulasan Pelanggan -->
        <div class="bg-white border border-emerald-200/80 rounded-2xl p-4">
            <div class="flex items-center justify-between gap-2 mb-2.5">
                <div class="flex items-center gap-2 text-[#0B412B] font-bold text-sm">
                    <x-lucide-star class="w-4 h-4 text-amber-400 fill-current shrink-0" />
                    <span>Rating &amp; Ulasan Pelanggan</span>
                </div>
                @if ($pesanan->rating)
                    <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        {{ $pesanan->rating->bintang }} / 5 Bintang
                    </span>
                @endif
            </div>

            @if ($pesanan->rating)
                <div class="flex items-center gap-1 mb-2">
                    @for ($i = 1; $i <= 5; $i++)
                        <x-lucide-star class="w-4 h-4 {{ $i <= $pesanan->rating->bintang ? 'text-amber-400 fill-current' : 'text-stone-300' }}" />
                    @endfor
                    @if ($pesanan->rating->created_at)
                        <span class="text-[11px] text-stone-400 ml-2">{{ $pesanan->rating->created_at->format('d M Y, H:i') }}</span>
                    @endif
                </div>

                @if (!empty($pesanan->rating->ulasan))
                    <div class="bg-stone-50 rounded-xl p-3 border border-stone-200 text-xs text-stone-800 italic">
                        "{{ $pesanan->rating->ulasan }}"
                    </div>
                @else
                    <p class="text-xs text-stone-500 italic">
                        Pelanggan memberikan rating bintang tanpa ulasan tertulis.
                    </p>
                @endif
            @else
                <p class="text-xs text-stone-500 italic bg-stone-50 rounded-xl p-3 border border-stone-200/80">
                    Pelanggan belum memberikan rating atau ulasan untuk pesanan ini.
                </p>
            @endif
        </div>
    </div>

    <!-- Kolom Kanan: Info pembayaran & status -->
    <div class="text-sm text-hamta-black space-y-4 py-1">
        <p><span class="font-bold">Metode Pembayaran:</span> {{ strtoupper($pesanan->metode_bayar) }}</p>

        @if ($pesanan->midtrans_order_id)
            <p><span class="font-bold">Midtrans Order ID:</span> <code class="text-xs bg-stone-100 px-2 py-0.5 rounded text-emerald-800">{{ $pesanan->midtrans_order_id }}</code></p>
        @endif

        @if ($pesanan->bukti_bayar)
            <div class="flex items-center gap-2">
                <span class="font-bold">Bukti Transfer:</span>
                <a href="{{ asset('storage/' . $pesanan->bukti_bayar) }}" target="_blank" class="text-xs font-bold text-[#0B412B] underline hover:text-hamta-green">
                    Lihat Foto Bukti Bayar ↗
                </a>
            </div>
        @endif

        <p><span class="font-bold">No WhatsApp:</span> {{ $pesanan->no_whatsapp ?: '-' }}</p>

        @if ($pesanan->metode_ambil === 'delivery')
            <p><span class="font-bold">Alamat Pengiriman:</span> {{ $pesanan->alamat_delivery ?: '-' }}</p>
        @else
            <p><span class="font-bold">Cabang:</span> {{ $pesanan->cabang?->nama_cabang ?? '-' }}</p>
        @endif

        @if ($pesanan->metode_ambil === 'delivery')
            <p><span class="font-bold">Ongkir:</span> {{ $rp($pesanan->ongkir) }} <span class="text-xs text-emerald-700 font-bold ml-1">✓ Terkonfirmasi</span></p>
        @endif

        <!-- KOTAK STATUS PEMBAYARAN (KASUS A, B, C) -->
        <div class="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-2.5">
            <div class="flex items-center justify-between">
                <span class="font-bold text-xs uppercase tracking-wider text-stone-500">Status Pembayaran</span>
                <span class="text-xs font-semibold text-stone-500">Metode: {{ strtoupper($pesanan->metode_bayar) }}</span>
            </div>

            {{-- KASUS A: MIDTRANS / QRIS OTOMATIS --}}
            @if ($pesanan->metode_bayar === 'midtrans' || (!empty($pesanan->midtrans_order_id) && $pesanan->metode_bayar === 'qris'))
                @if (in_array($pesanan->status_pembayaran, ['terverifikasi', 'settlement'], true))
                    <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                        <x-lucide-check-circle-2 class="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Lunas (Otomatis Midtrans)</span>
                    </div>
                @elseif ($pesanan->status_pembayaran === 'pending')
                    <div class="space-y-2">
                        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-bold">
                            <x-lucide-clock class="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Menunggu Pembayaran Pelanggan (QRIS Dinamis)</span>
                        </div>
                        <p class="text-[11px] text-stone-500">
                            QRIS tampil di layar pelanggan. Terverifikasi otomatis begitu dibayar.
                        </p>
                        <form method="POST" action="{{ route('admin.daftar_pesanan.pembayaran', $pesanan->id_pesanan) }}" class="loker-form inline-block">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pembayaran" value="terverifikasi">
                            <button type="submit" onclick="return confirm('Tandai pesanan ini sudah Lunas secara manual (misal pelanggan bayar tunai di kasir)?')" class="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline">
                                Tandai Lunas Manual (Jika Bayar di Toko)
                            </button>
                        </form>
                    </div>
                @elseif ($pesanan->status_pembayaran === 'expired')
                    <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                        <x-lucide-timer-off class="w-4 h-4 text-red-500 shrink-0" />
                        <span>QRIS Kedaluwarsa (Waktu Habis)</span>
                    </div>
                @else
                    <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                        <x-lucide-x-circle class="w-4 h-4 text-red-500 shrink-0" />
                        <span>Pembayaran Ditolak / Gagal</span>
                    </div>
                @endif

            {{-- KASUS B: QRIS STATIS / TRANSFER MANUAL --}}
            @elseif (in_array($pesanan->metode_bayar, ['qris_statis', 'qris'], true))
                @if ($pesanan->status_pembayaran === 'menunggu_verifikasi')
                    <div class="space-y-2">
                        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-100 text-blue-800 text-xs font-bold">
                            <x-lucide-file-search class="w-4 h-4 text-blue-600 shrink-0" />
                            <span>Menunggu Verifikasi Bukti Transfer</span>
                        </div>

                        <div class="flex items-center gap-2 pt-1">
                            <form method="POST" action="{{ route('admin.daftar_pesanan.pembayaran', $pesanan->id_pesanan) }}" class="loker-form inline">
                                @csrf
                                @method('PATCH')
                                <input type="hidden" name="status_pembayaran" value="terverifikasi">
                                <button type="submit" class="px-3.5 py-1.5 bg-hamta-green hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-1.5">
                                    <x-lucide-check class="w-3.5 h-3.5" />
                                    <span>Konfirmasi Lunas</span>
                                </button>
                            </form>
                            <form method="POST" action="{{ route('admin.daftar_pesanan.pembayaran', $pesanan->id_pesanan) }}" class="loker-form inline">
                                @csrf
                                @method('PATCH')
                                <input type="hidden" name="status_pembayaran" value="ditolak">
                                <button type="submit" onclick="return confirm('Tolak bukti transfer pesanan ini?')" class="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-xl border border-red-200 transition inline-flex items-center gap-1.5">
                                    <x-lucide-x class="w-3.5 h-3.5" />
                                    <span>Tolak Bukti</span>
                                </button>
                            </form>
                        </div>
                    </div>
                @elseif (in_array($pesanan->status_pembayaran, ['terverifikasi', 'settlement'], true))
                    <div class="flex items-center justify-between">
                        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                            <x-lucide-check-circle-2 class="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Lunas (Transfer Terverifikasi)</span>
                        </div>
                        <form method="POST" action="{{ route('admin.daftar_pesanan.pembayaran', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pembayaran" value="ditolak">
                            <button type="submit" onclick="return confirm('Batalkan verifikasi pembayaran ini?')" class="text-xs text-stone-500 hover:text-red-600 underline">
                                Batalkan Verifikasi
                            </button>
                        </form>
                    </div>
                @else
                    <div class="flex items-center justify-between">
                        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-100 text-red-700 text-xs font-bold">
                            <x-lucide-x-circle class="w-4 h-4 text-red-500 shrink-0" />
                            <span>Bukti Transfer Ditolak</span>
                        </div>
                        <form method="POST" action="{{ route('admin.daftar_pesanan.pembayaran', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pembayaran" value="terverifikasi">
                            <button type="submit" class="text-xs text-emerald-700 hover:underline font-semibold">
                                Ubah Jadi Lunas
                            </button>
                        </form>
                    </div>
                @endif

            {{-- KASUS C: TUNAI (KASIR WALK-IN) --}}
            @else
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <x-lucide-check-circle-2 class="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Lunas (Bayar Tunai di Kasir)</span>
                </div>
            @endif
        </div>

        <!-- KOTAK ALUR PESANAN (OPERASIONAL DAPUR) -->
        <div class="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between">
                <span class="font-bold text-xs uppercase tracking-wider text-stone-500">Status Pengerjaan Dapur:</span>
                <span class="text-xs font-bold text-stone-800">
                    @if ($pesanan->status_pesanan === 'diproses')
                        Diproses (Sedang Disiapkan)
                    @elseif ($pesanan->status_pesanan === 'siap')
                        Siap (Ambil / Antar)
                    @elseif ($pesanan->status_pesanan === 'selesai')
                        Selesai
                    @else
                        Dibatalkan
                    @endif
                </span>
            </div>

            <!-- Tombol Aksi Utama Alur Pesanan -->
            <div class="pt-1">
                @if ($pesanan->status_pesanan === 'diproses')
                    <div class="flex flex-wrap items-center gap-3">
                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="selesai">
                            <button type="submit" class="px-4 py-2.5 bg-hamta-green hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-2 cursor-pointer">
                                <x-lucide-check-circle-2 class="w-4 h-4" />
                                <span>Tandai Selesai</span>
                            </button>
                        </form>

                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="batal">
                            <button type="submit" onclick="return confirm('Apakah Anda yakin ingin membatalkan pesanan ini?')" class="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 font-bold text-xs rounded-xl border border-red-200 transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                                <x-lucide-x-circle class="w-4 h-4" />
                                <span>Batalkan Pesanan</span>
                            </button>
                        </form>
                    </div>
                @elseif ($pesanan->status_pesanan === 'siap')
                    <div class="flex flex-wrap items-center gap-3">
                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="selesai">
                            <button type="submit" class="px-4 py-2.5 bg-hamta-green hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-2 cursor-pointer">
                                <x-lucide-check-circle-2 class="w-4 h-4" />
                                <span>Tandai Selesai</span>
                            </button>
                        </form>

                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="batal">
                            <button type="submit" onclick="return confirm('Apakah Anda yakin ingin membatalkan pesanan ini?')" class="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 font-bold text-xs rounded-xl border border-red-200 transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                                <x-lucide-x-circle class="w-4 h-4" />
                                <span>Batalkan Pesanan</span>
                            </button>
                        </form>

                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="diproses">
                            <button type="submit" class="px-3 py-2 text-xs font-semibold text-stone-500 hover:text-stone-700 transition inline-flex items-center gap-1 cursor-pointer">
                                ↺ Kembalikan ke Diproses
                            </button>
                        </form>
                    </div>
                @elseif ($pesanan->status_pesanan === 'selesai')
                    <div class="flex items-center justify-between text-xs text-stone-500 font-medium">
                        <span class="inline-flex items-center gap-1.5 text-stone-600">
                            <x-lucide-check-circle-2 class="w-4 h-4 text-emerald-600 shrink-0" />
                            Pesanan telah selesai diserahkan ke pelanggan.
                        </span>
                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="diproses">
                            <button type="submit" class="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-lg text-xs font-semibold transition cursor-pointer">
                                ↺ Kembalikan ke Diproses
                            </button>
                        </form>
                    </div>
                @else
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-stone-600 font-medium inline-flex items-center gap-1.5">
                            <x-lucide-x-circle class="w-4 h-4 text-red-500 shrink-0" />
                            Pesanan ini telah dibatalkan.
                        </span>
                        <form method="POST" action="{{ route('admin.daftar_pesanan.status', $pesanan->id_pesanan) }}" class="loker-form inline">
                            @csrf
                            @method('PATCH')
                            <input type="hidden" name="status_pesanan" value="diproses">
                            <button type="submit" class="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition cursor-pointer">
                                ↺ Pulihkan Pesanan (Proses Ulang)
                            </button>
                        </form>
                    </div>
                @endif
            </div>
        </div>

        @if ($waLink)
            <div class="pt-3 border-t border-stone-200">
                <p class="font-bold text-xs text-stone-500 uppercase tracking-wider mb-2">Koneksi &amp; Notifikasi Pelanggan:</p>
                <div class="flex flex-wrap items-center gap-2">
                    <a href="{{ $waLink }}" target="_blank"
                       class="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs rounded-xl shadow-sm transition">
                        <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.53 7.34C9.36 7.34 9.09 7.41 8.86 7.65C8.63 7.9 7.99 8.5 7.99 9.71C7.99 10.93 8.88 12.1 9 12.27C9.13 12.44 10.74 14.92 13.2 15.97C13.78 16.22 14.24 16.38 14.6 16.49C15.19 16.68 15.72 16.65 16.14 16.59C16.61 16.51 17.58 16 17.79 15.41C17.99 14.83 17.99 14.33 17.93 14.22C17.87 14.12 17.7 14.05 17.44 13.93C17.19 13.8 15.93 13.18 15.7 13.1C15.47 13.01 15.3 12.97 15.13 13.22C14.96 13.47 14.47 14.05 14.33 14.22C14.18 14.38 14.04 14.4 13.79 14.27C13.54 14.15 12.72 13.88 11.75 13.02C10.99 12.35 10.48 11.51 10.33 11.26C10.19 11.01 10.31 10.88 10.44 10.75C10.55 10.64 10.69 10.46 10.82 10.31C10.95 10.16 11 10.05 11.08 9.89C11.16 9.72 11.12 9.57 11.06 9.45C11 9.33 10.5 8.12 10.3 7.62C10.1 7.15 9.9 7.21 9.74 7.21C9.6 7.21 9.43 7.21 9.26 7.21L9.53 7.34Z"/></svg>
                        <span>Beri Tahu Pelanggan via WhatsApp</span>
                    </a>
                </div>
            </div>
        @endif
    </div>

</div>
