<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Hamta — Kreasikan Salad</title>
    @include('partials.favicon')
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    <style>
        body { padding-bottom: 92px; }
        body .page { overflow: visible; }

        .kreasi-head { text-align: center; margin-bottom: 6px; }
        .kreasi-head h1 { margin: 4px 0 4px; font-size: clamp(26px, 4vw, 36px); line-height: 1.12; letter-spacing: -.7px; font-weight: 800; color: var(--ink); }
        .kreasi-head p { margin: 0; font-size: 15px; font-weight: 600; color: var(--grey); }

        .kreasi-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 16px auto 12px; }
        .kreasi-pill {
            display: inline-flex; flex-direction: column; align-items: center; gap: 2px;
            padding: 9px 16px; border-radius: 999px; border: 1.5px solid #d9d3c3;
            background: #fff; color: var(--ink); font: inherit; font-size: 13.5px; font-weight: 700;
            cursor: pointer; transition: border-color .15s, background .15s, color .15s, box-shadow .15s, transform .15s;
        }
        .kreasi-pill small { font-size: 11.5px; font-weight: 600; color: var(--grey); }
        .kreasi-pill:hover { border-color: var(--lime); transform: translateY(-1px); }
        .kreasi-pill.is-active { background: var(--green); border-color: var(--green); color: #fff; box-shadow: 0 4px 12px rgba(11, 65, 43, .2); }
        .kreasi-pill.is-active small { color: rgba(255, 255, 255, .86); }

        .kreasi-stage { text-align: center; padding: 8px 0 22px; }
        .kreasi-bowl-wrap {
            width: min(290px, 68vw); aspect-ratio: 1; position: relative; margin: 0 auto;
            transition: transform .28s cubic-bezier(.22, 1, .36, 1);
        }
        .kreasi-bowl-base { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; z-index: 1; pointer-events: none; }
        .kreasi-bowl-layer { position: absolute; inset: 14%; pointer-events: none; }
        .kreasi-piece { position: absolute; opacity: 0; transition: opacity .26s ease, transform .34s cubic-bezier(.22, 1, .36, 1); }
        .kreasi-piece.is-visible { opacity: 1; }
        .kreasi-piece img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 3px 5px rgba(0, 0, 0, .16)); }
        .kreasi-hint { margin: 10px 0 0; font-size: 13.5px; font-weight: 600; color: var(--grey); }

        .kreasi-block { margin-bottom: 26px; }
        .kreasi-title { display: flex; align-items: center; gap: 9px; margin: 0 0 14px; font-size: 20px; line-height: 1.2; font-weight: 800; letter-spacing: -.3px; color: var(--ink); }
        .kreasi-title svg { width: 22px; height: 22px; color: var(--green); flex: 0 0 auto; }

        .kreasi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
        .kreasi-opt { display: flex; flex-direction: column; align-items: center; text-align: center; cursor: pointer; user-select: none; min-width: 0; outline: none; }
        .kreasi-opt:focus-visible .kreasi-circle { outline: 2px solid var(--green); outline-offset: 2px; }
        .kreasi-circle {
            width: 78px; height: 78px; margin: 0 auto; border-radius: 50%; background: #fff;
            border: 2px solid #e2ddcf; position: relative; display: grid; place-items: center; padding: 10px;
            transition: border-color .15s, box-shadow .15s, transform .15s;
        }
        .kreasi-opt:hover .kreasi-circle { border-color: var(--lime); transform: translateY(-2px); }
        .kreasi-opt.is-checked .kreasi-circle { border-color: var(--lime); box-shadow: 0 0 0 3px rgba(101, 189, 94, .22); }
        .kreasi-label { margin: 8px 0 0; font-size: 13px; line-height: 1.3; font-weight: 600; color: var(--ink); }
        .kreasi-label small { font-size: 11.5px; font-weight: 700; color: var(--green); }

        .kreasi-check {
            position: absolute; top: -4px; right: -4px; width: 22px; height: 22px; border-radius: 50%;
            background: #fff; border: 1.8px solid #d0cab9; color: transparent;
            display: grid; place-items: center; transition: background .15s, border-color .15s, color .15s;
        }
        .kreasi-check svg { width: 13px; height: 13px; }
        .kreasi-opt.is-checked .kreasi-check { background: var(--lime); border-color: var(--lime); color: #fff; }

        .kreasi-food { display: block; width: 74%; height: 74%; }
        .f-lettuce { background:radial-gradient(circle at 32% 30%,#b3e77c 0 24%,transparent 25%), radial-gradient(circle at 68% 38%,#86cf4f 0 26%,transparent 27%), radial-gradient(circle at 46% 72%,#5aa838 0 28%,transparent 29%), #4d9633; border-radius:50% 44% 56% 46%; }
        .f-romaine { background:linear-gradient(160deg,#d7eb9d,#79bd40 48%,#3f8327); border-radius:48% 48% 32% 32% / 60% 60% 30% 30%; width:56%; height:84%; }
        .f-purple-cabbage { background:radial-gradient(circle at 50% 46%,#edd0ee 0 22%,#b478c6 23% 52%,#8a4b9e 53% 74%,#6f3a83 75%); border-radius:50%; height:70%; }
        .f-tomato { background:radial-gradient(circle at 36% 30%,#ff8f79,#d92c1d 68%); border-radius:50% 50% 46% 46%; height:68%; }
        .f-cucumber { background:radial-gradient(circle at 22% 62%,#d8eeb4 0 12%,#5f9c34 13% 16%,transparent 17%), radial-gradient(circle at 46% 48%,#d8eeb4 0 13%,#5f9c34 14% 17%,transparent 18%), radial-gradient(circle at 74% 58%,#d8eeb4 0 12%,#5f9c34 13% 16%,transparent 17%); }
        .f-green-peas { background:radial-gradient(circle,#3f8124 0 22%,transparent 23%) 0 0/14px 14px, radial-gradient(circle,#79c94b 0 20%,transparent 21%) 7px 7px/14px 14px, #efeadd; border-radius:14px 14px 30px 30px; height:70%; }
        .f-mixed { background:radial-gradient(circle at 20% 40%,#e0533a 0 14%,transparent 15%), radial-gradient(circle at 52% 26%,#f0c34d 0 13%,transparent 14%), radial-gradient(circle at 80% 46%,#7ec94a 0 14%,transparent 15%), radial-gradient(circle at 34% 74%,#7ec94a 0 13%,transparent 14%), radial-gradient(circle at 66% 72%,#e0533a 0 13%,transparent 14%); }
        .f-chicken { background:radial-gradient(circle at 38% 32%,#fbdf94,#dd9c3c 72%); border-radius:52% 48% 44% 56%; height:66%; }
        .f-beef { background:radial-gradient(circle at 36% 30%,#8a5a3c,#4a2a1a 72%); border-radius:52% 48% 44% 56%; height:66%; }
        .f-ayam { background:repeating-linear-gradient(115deg,#a9622c 0 5px,#e9a85c 5px 13px); border-radius:44% 56% 40% 60% / 62% 42% 58% 38%; width:54%; height:82%; }
        .f-telur { background:radial-gradient(circle at 38% 42%,#f4c43a 0 18%,#fff 19% 100%); border-radius:50% 50% 48% 48%; height:66%; border: 1px solid #e6dec8; }

        .kreasi-bar {
            position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
            background: rgba(247, 242, 231, .95); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
            border-top: 1px solid #e2ddcf; padding: 12px 18px;
            box-shadow: 0 -6px 24px rgba(11, 65, 43, .08);
        }
        .kreasi-bar-inner { max-width: 1136px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
        .kreasi-bar-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        #kreasi-count { font-size: 13px; font-weight: 600; color: var(--grey); }
        #kreasi-price { font-size: 18px; font-weight: 800; color: var(--green); line-height: 1.2; }
        .kreasi-add {
            display: inline-flex; align-items: center; justify-content: center;
            padding: 11px 22px; border-radius: 10px; background: var(--lime); color: #fff;
            font-size: 14.5px; font-weight: 700; text-decoration: none; white-space: nowrap;
            transition: background .15s, transform .15s;
        }
        .kreasi-add:hover { background: var(--green); transform: translateY(-1px); }

        @media (max-width: 520px) {
            .kreasi-head h1 { font-size: 24px; }
            .kreasi-head p { font-size: 13px; }
            .kreasi-pill { padding: 7px 13px; font-size: 12.5px; }
            .kreasi-title { font-size: 17px; gap: 7px; margin-bottom: 11px; }
            .kreasi-title svg { width: 19px; height: 19px; }
            .kreasi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
            .kreasi-circle { width: 70px; height: 70px; padding: 8px; }
            .kreasi-check { width: 19px; height: 19px; top: -3px; right: -3px; }
            .kreasi-check svg { width: 11px; height: 11px; }
            .kreasi-label { font-size: 12px; }
            .kreasi-bar { padding: 10px 14px; }
            #kreasi-price { font-size: 16px; }
            .kreasi-add { padding: 10px 16px; font-size: 13.5px; }
        }
    </style>
</head>
<body>
<div class="page">
    @include('customer.partials.header')

    <section class="kreasi-head">
        <h1>Kreasikan Saladmu</h1>
        <p>Pilih base &amp; tap bahan untuk meracik</p>
    </section>

    @php
        $foodClass = function ($nama, $jenis) {
            $n = strtolower($nama);
            if (str_contains($n, 'romaine')) return 'f-romaine';
            if (str_contains($n, 'selada') || str_contains($n, 'lettuce')) return 'f-lettuce';
            if (str_contains($n, 'kol') || str_contains($n, 'cabbage') || str_contains($n, 'ungu')) return 'f-purple-cabbage';
            if (str_contains($n, 'tomat') || str_contains($n, 'tomato')) return 'f-tomato';
            if (str_contains($n, 'timun') || str_contains($n, 'cucumber')) return 'f-cucumber';
            if (str_contains($n, 'polong') || str_contains($n, 'peas')) return 'f-green-peas';
            if (str_contains($n, 'mix')) return 'f-mixed';
            if (str_contains($n, 'beef')) return 'f-beef';
            if (str_contains($n, 'telur') || str_contains($n, 'egg')) return 'f-telur';
            if (str_contains($n, 'ayam') || str_contains($n, 'grill')) return 'f-ayam';
            if (str_contains($n, 'chicken') || str_contains($n, 'patty')) return 'f-chicken';
            return $jenis === 'protein' ? 'f-chicken' : 'f-mixed';
        };
        $rupiah = fn ($n) => 'Rp. ' . number_format((float) $n, 0, ',', '.');
    @endphp

    @if ($baseOptions->isEmpty())
        <p style="text-align:center;font-size:14px;font-weight:600;color:var(--grey)">Belum ada salad dasar yang bisa dikustom.</p>
    @else
        <div class="kreasi-pills" role="group" aria-label="Pilih salad dasar">
            @foreach ($baseOptions as $base)
                @php
                    $scale = $baseOptions->count() === 1
                        ? '1'
                        : match ($loop->index % 3) {
                            0 => '0.92',
                            1 => '1',
                            default => '1.08',
                        };
                @endphp
                <button
                    type="button"
                    class="kreasi-pill {{ $loop->first ? 'is-active' : '' }}"
                    data-base-id="{{ $base->id_produk }}"
                    data-harga="{{ (float) $base->harga_online }}"
                    data-nama="{{ $base->nama_produk }}"
                    data-foto="{{ $base->foto ? asset('storage/' . $base->foto) : '' }}"
                    data-scale="{{ $scale }}"
                    aria-pressed="{{ $loop->first ? 'true' : 'false' }}"
                >
                    <span>{{ $base->nama_produk }}</span>
                    <small>{{ $rupiah($base->harga_online) }}</small>
                </button>
            @endforeach
        </div>
    @endif

    <section id="kreasi-bowl-stage" class="kreasi-stage">
        <div id="kreasi-bowl-wrap" class="kreasi-bowl-wrap">
            <img class="kreasi-bowl-base" src="{{ asset('images/kreasi/bowl.png') }}" alt="Mangkuk salad Hamta">
            <div id="kreasi-layer-sayuran" class="kreasi-bowl-layer" style="z-index:2" aria-hidden="true"></div>
            <div id="kreasi-layer-protein" class="kreasi-bowl-layer" style="z-index:3" aria-hidden="true"></div>
        </div>
        <p id="kreasi-hint" class="kreasi-hint">Tap bahan di bawah untuk meracik saladmu</p>
    </section>

    <section class="kreasi-block">
        <h2 class="kreasi-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18"/><path d="M5 12a7 7 0 0 0 14 0"/><path d="M8.5 8.5c0-1.5 1-2 1.5-3 .6 1 1.5 1.5 1.5 3"/><path d="M13.5 8.5c0-1.5.9-2 1.5-3 .6 1 1.5 1.5 1.5 3"/></svg>
            Pilih Sayuran
        </h2>
        <div class="kreasi-grid">
            @forelse ($sayuran as $item)
                @php
                    $fotoUrl = $item->foto
                        ? asset('storage/' . $item->foto)
                        : asset('images/kreasi/' . \Illuminate\Support\Str::slug($item->nama_komponen) . '.png');
                    $fallbackClass = $foodClass($item->nama_komponen, $item->jenis);
                @endphp
                <article
                    class="kreasi-opt"
                    data-komponen-id="{{ $item->id_komponen }}"
                    data-nama="{{ $item->nama_komponen }}"
                    data-harga="{{ (float) $item->harga_tambahan }}"
                    data-jenis="{{ $item->jenis }}"
                    data-foto="{{ $fotoUrl }}"
                    data-fallback-class="{{ $fallbackClass }}"
                    role="button"
                    tabindex="0"
                    aria-pressed="false"
                >
                    <div class="kreasi-circle">
                        <img
                            src="{{ $fotoUrl }}"
                            alt="{{ $item->nama_komponen }}"
                            loading="lazy"
                            style="width:100%;height:100%;object-fit:contain"
                            onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
                        >
                        <span class="kreasi-food {{ $fallbackClass }}" style="display:none"></span>
                        <span class="kreasi-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>
                    </div>
                    <p class="kreasi-label">{{ $item->nama_komponen }}@if ((float) $item->harga_tambahan > 0)<br><small>+{{ $rupiah($item->harga_tambahan) }}</small>@endif</p>
                </article>
            @empty
                <p style="font-size:13px;font-weight:600;color:var(--grey)">Belum ada sayuran.</p>
            @endforelse
        </div>
    </section>

    <section class="kreasi-block">
        <h2 class="kreasi-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6"/><path d="M20 9v6"/><path d="M7 12h10"/><path d="M2.5 8v8"/><path d="M21.5 8v8"/><path d="M7 5.5c0 2.5 1.5 3 1.5 5"/><path d="M17 5.5c0 2.5-1.5 3-1.5 5"/></svg>
            Pilih Protein
        </h2>
        <div class="kreasi-grid">
            @forelse ($protein as $item)
                @php
                    $fotoUrl = $item->foto
                        ? asset('storage/' . $item->foto)
                        : asset('images/kreasi/' . \Illuminate\Support\Str::slug($item->nama_komponen) . '.png');
                    $fallbackClass = $foodClass($item->nama_komponen, $item->jenis);
                @endphp
                <article
                    class="kreasi-opt"
                    data-komponen-id="{{ $item->id_komponen }}"
                    data-nama="{{ $item->nama_komponen }}"
                    data-harga="{{ (float) $item->harga_tambahan }}"
                    data-jenis="{{ $item->jenis }}"
                    data-foto="{{ $fotoUrl }}"
                    data-fallback-class="{{ $fallbackClass }}"
                    role="button"
                    tabindex="0"
                    aria-pressed="false"
                >
                    <div class="kreasi-circle">
                        <img
                            src="{{ $fotoUrl }}"
                            alt="{{ $item->nama_komponen }}"
                            loading="lazy"
                            style="width:100%;height:100%;object-fit:contain"
                            onerror="this.style.display='none';this.nextElementSibling.style.display='block';"
                        >
                        <span class="kreasi-food {{ $fallbackClass }}" style="display:none"></span>
                        <span class="kreasi-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>
                    </div>
                    <p class="kreasi-label">{{ $item->nama_komponen }}@if ((float) $item->harga_tambahan > 0)<br><small>+{{ $rupiah($item->harga_tambahan) }}</small>@endif</p>
                </article>
            @empty
                <p style="font-size:13px;font-weight:600;color:var(--grey)">Belum ada protein.</p>
            @endforelse
        </div>
    </section>

    <div class="kreasi-bar">
        <div class="kreasi-bar-inner">
            <div class="kreasi-bar-info">
                <span id="kreasi-count">0 bahan dipilih</span>
                <span id="kreasi-price"></span>
            </div>
            <a class="kreasi-add" href="#" id="kreasi-add">+ Add to Cart</a>
        </div>
    </div>
<script>
(function () {
    var base = document.getElementById('kreasi-base');
    var count = document.getElementById('kreasi-count');
    var price = document.getElementById('kreasi-price');
    var add = document.getElementById('kreasi-add');
    var rupiah = function (n) { return 'Rp. ' + new Intl.NumberFormat('id-ID').format(Math.round(n)); };
    function selected() {
        return Array.prototype.slice.call(document.querySelectorAll('.kreasi-opt.is-checked'));
    }
    function state() {
        var opt = base && base.selectedOptions ? base.selectedOptions[0] : null;
        var baseId = opt && opt.value ? parseInt(opt.value, 10) : null;
        var baseHarga = opt && opt.value ? parseFloat(opt.dataset.harga) || 0 : 0;
        var komponen = selected().map(function (el) {
            return { id: parseInt(el.dataset.komponenId, 10), nama: el.dataset.nama || '', harga: parseFloat(el.dataset.harga) || 0 };
        });
        return {
            baseId: baseId,
            baseNama: opt && opt.value ? (opt.dataset.nama || '') : '',
            baseFoto: opt && opt.value ? (opt.dataset.foto || '') : '',
            harga: baseHarga + komponen.reduce(function (s, k) { return s + k.harga; }, 0),
            komponen: komponen,
        };
    }
    function refresh() {
        var s = state();
        if (count) count.textContent = s.komponen.length + ' bahan dipilih';
        if (price) price.textContent = s.baseId ? rupiah(s.harga) : '';
    }
    document.querySelectorAll('.kreasi-opt').forEach(function (el) {
        var toggle = function () {
            el.classList.toggle('is-checked');
            el.setAttribute('aria-pressed', el.classList.contains('is-checked') ? 'true' : 'false');
            refresh();
        };
        el.addEventListener('click', toggle);
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
        });
    });
    if (base) base.addEventListener('change', refresh);
    if (add) add.addEventListener('click', function (e) {
        e.preventDefault();
        var s = state();
        if (!s.baseId) {
            if (window.hamtaToast) window.hamtaToast('Pilih salad dasar dulu.');
            return;
        }
        if (!s.komponen.length) {
            if (window.hamtaToast) window.hamtaToast('Pilih minimal satu komponen.');
            return;
        }
        var cart = window.hamtaGetCart ? window.hamtaGetCart() : [];
        var key = function (ids) { return ids.slice().sort(function (a, b) { return a - b; }).join(','); };
        var ids = s.komponen.map(function (k) { return k.id; });
        var existing = null;
        for (var i = 0; i < cart.length; i++) {
            if (cart[i].tipe !== 'custom') continue;
            if (parseInt(cart[i].id_produk, 10) !== s.baseId) continue;
            var cur = cart[i].id_komponen || (cart[i].komponen || []).map(function (k) { return k.id; });
            if (key(cur.map(Number)) === key(ids.map(Number))) { existing = cart[i]; break; }
        }
        if (existing) {
            existing.jumlah = (parseInt(existing.jumlah, 10) || 1) + 1;
        } else {
            cart.push({
                tipe: 'custom',
                id_produk: s.baseId,
                id_komponen: ids,
                nama: 'Kreasikan Salad Sendiri (' + s.baseNama + ')',
                harga: s.harga,
                foto: s.baseFoto,
                jumlah: 1,
                komponen: s.komponen,
            });
        }
        if (window.hamtaSaveCart) window.hamtaSaveCart(cart);
        if (window.hamtaToast) window.hamtaToast('Kreasi salad berhasil dimasukkan ke keranjang');
    });
    refresh();
})();
</script>
</div>
@include('customer.partials.footer')
</body>
</html>
