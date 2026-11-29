export function formatRupiah(value) {
    const num = Math.round(Number(value) || 0);
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
}

export function formatAngkaRibuan(value) {
    const digits = String(value ?? '').replace(/\D/g, '');
    return digits ? parseInt(digits, 10).toLocaleString('id-ID') : '';
}

export function stripNonDigits(value) {
    return String(value ?? '').replace(/\D/g, '');
}

export function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

/**
 * Hitung estimasi promo otomatis di keranjang kasir (selaras dengan PromoService backend).
 */
export function hitungEstimasiPromo(cart, promoAktif = []) {
    const subtotal = cart.reduce((sum, item) => sum + Number(item.harga) * Number(item.jumlah), 0);
    const totalPorsi = cart.reduce((sum, item) => sum + Number(item.jumlah), 0);

    if (subtotal <= 0 || totalPorsi <= 0 || !Array.isArray(promoAktif) || promoAktif.length === 0) {
        return { subtotal, totalDiskon: 0, totalBayar: subtotal, appliedPromos: [] };
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    const calcSingle = (promo, baseAmount) => {
        if (promo.tipe_potongan === 'gratis_ongkir') return 0;
        const raw =
            promo.tipe_potongan === 'persen'
                ? (Number(promo.nilai_potongan) * baseAmount) / 100
                : Number(promo.nilai_potongan);
        return Math.round(Math.min(raw, baseAmount) * 100) / 100;
    };

    const layak = promoAktif
        .filter((p) => {
            if (p.jumlah_terpakai >= p.batas_penggunaan) return false;
            if (p.tipe_potongan === 'gratis_ongkir') return false;
            if (p.tanggal_mulai && todayStr < p.tanggal_mulai) return false;
            if (p.tanggal_selesai && todayStr > p.tanggal_selesai) return false;
            if (p.syarat_min_porsi !== null && p.syarat_min_porsi !== undefined && totalPorsi < p.syarat_min_porsi) {
                return false;
            }
            return true;
        })
        .sort((a, b) => calcSingle(b, subtotal) - calcSingle(a, subtotal));

    let sisaSubtotal = subtotal;
    let totalDiskon = 0;
    const appliedPromos = [];

    for (const promo of layak) {
        const potongan = calcSingle(promo, sisaSubtotal);
        if (potongan <= 0) continue;
        appliedPromos.push({
            id_promo: promo.id_promo,
            nama_promo: promo.nama_promo,
            potongan,
        });
        totalDiskon += potongan;
        sisaSubtotal = Math.round((sisaSubtotal - potongan) * 100) / 100;
    }

    totalDiskon = Math.round(totalDiskon * 100) / 100;
    const totalBayar = Math.max(0, Math.round((subtotal - totalDiskon) * 100) / 100);

    return { subtotal, totalDiskon, totalBayar, appliedPromos };
}
