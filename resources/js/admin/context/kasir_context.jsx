import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getCsrfToken } from '../utils/formatters';

const KasirContext = createContext(null);

const DEFAULT_CUSTOMER = {
    nama_pelanggan: '',
    no_whatsapp: '',
    metode_bayar: 'tunai',
};

function readStorage(key, fallback) {
    try {
        const raw = window.sessionStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

export function KasirProvider({ adminId, children }) {
    const storageKey = `hamta_kasir_state_${adminId || 'default'}`;
    const initial = useRef(readStorage(storageKey, null));

    const [cart, setCart] = useState(() => initial.current?.cart || []);
    const [holdOrders, setHoldOrders] = useState(() => initial.current?.holdOrders || []);
    const [customerForm, setCustomerForm] = useState(() => initial.current?.customerForm || DEFAULT_CUSTOMER);
    const [ajaxAlert, setAjaxAlert] = useState(null);

    const [qris, setQris] = useState({
        open: false,
        minimized: false,
        data: null,
        status: 'pending', // 'pending' | 'paid' | 'expired'
        secondsLeft: null,
        busy: false,
    });

    useEffect(() => {
        try {
            window.sessionStorage.setItem(storageKey, JSON.stringify({ cart, holdOrders, customerForm }));
        } catch {
            // Abaikan bila storage penuh/dibatasi
        }
    }, [storageKey, cart, holdOrders, customerForm]);

    const addProduk = useCallback((produk) => {
        const id = Number(produk.id_produk);
        setCart((prev) => {
            const idx = prev.findIndex((item) => item.tipe === 'produk' && item.id_produk === id);
            if (idx !== -1) {
                return prev.map((item, i) => (i === idx ? { ...item, jumlah: item.jumlah + 1 } : item));
            }
            return [
                ...prev,
                {
                    key: `produk-${id}`,
                    tipe: 'produk',
                    id_produk: id,
                    nama: produk.nama_produk,
                    harga: Number(produk.harga_offline) || 0,
                    foto_url: produk.foto_url || null,
                    jumlah: 1,
                    komponen: [],
                },
            ];
        });
    }, []);

    const addCustom = useCallback((baseProduk, komponenList) => {
        const hargaKomponen = komponenList.reduce((sum, k) => sum + Number(k.harga_tambahan || 0), 0);
        const totalHarga = (Number(baseProduk.harga_offline) || 0) + hargaKomponen;
        const komponenIds = komponenList.map((k) => Number(k.id_komponen)).sort((a, b) => a - b);

        setCart((prev) => [
            ...prev,
            {
                key: `custom-${baseProduk.id_produk}-${komponenIds.join('_')}-${Date.now()}`,
                tipe: 'custom',
                id_produk: Number(baseProduk.id_produk),
                nama: `Kreasikan Salad Sendiri (${baseProduk.nama_produk})`,
                harga: totalHarga,
                foto_url: baseProduk.foto_url || null,
                jumlah: 1,
                komponen: komponenList.map((k) => ({
                    id_komponen: Number(k.id_komponen),
                    nama_komponen: k.nama_komponen,
                    harga_tambahan: Number(k.harga_tambahan || 0),
                })),
            },
        ]);
    }, []);

    const updateQty = useCallback((index, delta) => {
        setCart((prev) =>
            prev.map((item, i) => {
                if (i !== index) return item;
                const nextQty = item.jumlah + delta;
                return nextQty >= 1 ? { ...item, jumlah: nextQty } : item;
            })
        );
    }, []);

    const removeItem = useCallback((index) => {
        setCart((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const clearCartAndCustomer = useCallback(() => {
        setCart([]);
        setCustomerForm((prev) => ({
            ...DEFAULT_CUSTOMER,
            metode_bayar: prev.metode_bayar || 'tunai',
        }));
    }, []);

    const clearAllStorage = useCallback(() => {
        setCart([]);
        setHoldOrders([]);
        setCustomerForm(DEFAULT_CUSTOMER);
        try {
            window.sessionStorage.removeItem(storageKey);
        } catch {
            // Abaikan
        }
    }, [storageKey]);

    const holdCurrentOrder = useCallback(() => {
        if (cart.length === 0) return;
        const label = customerForm.nama_pelanggan?.trim() || `Antrean #${holdOrders.length + 1}`;
        const nowLabel = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

        setHoldOrders((prev) => [
            ...prev,
            {
                id: Date.now(),
                label,
                savedAt: nowLabel,
                cart,
                customerForm,
            },
        ]);
        setCart([]);
        setCustomerForm(DEFAULT_CUSTOMER);
        setAjaxAlert({ type: 'success', message: `Keranjang "${label}" disimpan sementara.` });
    }, [cart, customerForm, holdOrders.length]);

    const resumeHoldOrder = useCallback((holdId) => {
        setHoldOrders((prev) => {
            const target = prev.find((h) => h.id === holdId);
            if (!target) return prev;
            setCart(target.cart);
            setCustomerForm(target.customerForm || DEFAULT_CUSTOMER);
            return prev.filter((h) => h.id !== holdId);
        });
    }, []);

    const removeHoldOrder = useCallback((holdId) => {
        setHoldOrders((prev) => prev.filter((h) => h.id !== holdId));
    }, []);

    const openQrisModal = useCallback((data) => {
        let initialSeconds = null;
        if (data?.mode === 'midtrans' && data?.expiry_time) {
            const targetMs = new Date(String(data.expiry_time).replace(' ', 'T')).getTime();
            if (!Number.isNaN(targetMs)) {
                initialSeconds = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
            }
        }

        setQris({
            open: true,
            minimized: false,
            data,
            status: initialSeconds === 0 ? 'expired' : 'pending',
            secondsLeft: initialSeconds,
            busy: false,
        });
    }, []);

    const minimizeQrisModal = useCallback(() => {
        setQris((prev) => ({ ...prev, open: false, minimized: Boolean(prev.data) }));
    }, []);

    const reopenQrisModal = useCallback(() => {
        setQris((prev) => ({ ...prev, open: true, minimized: false }));
    }, []);

    const closeQrisModal = useCallback(() => {
        setQris({
            open: false,
            minimized: false,
            data: null,
            status: 'pending',
            secondsLeft: null,
            busy: false,
        });
    }, []);

    const markQrisPaid = useCallback(
        (kode) => {
            setQris((prev) => ({ ...prev, status: 'paid', busy: false }));
            clearCartAndCustomer();
            setAjaxAlert({
                type: 'success',
                message: `Transaksi kasir ${kode} berhasil dibayar via QRIS.`,
            });
        },
        [clearCartAndCustomer]
    );

    const kodeAktif = qris.data?.kode_pesanan || null;
    const modeAktif = qris.data?.mode || null;
    const expiryAktif = qris.data?.expiry_time || null;

    // Countdown 1 detik untuk QRIS Midtrans dinamis
    useEffect(() => {
        if (!kodeAktif || modeAktif !== 'midtrans' || qris.status !== 'pending' || !expiryAktif) {
            return undefined;
        }

        const targetMs = new Date(String(expiryAktif).replace(' ', 'T')).getTime();
        if (Number.isNaN(targetMs)) return undefined;

        const timer = window.setInterval(() => {
            const diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
            setQris((prev) => {
                if (prev.status !== 'pending') return prev;
                if (diff <= 0) {
                    return { ...prev, secondsLeft: 0, status: 'expired' };
                }
                return { ...prev, secondsLeft: diff };
            });
        }, 1000);

        return () => window.clearInterval(timer);
    }, [kodeAktif, modeAktif, expiryAktif, qris.status]);

    // Polling 4 detik untuk cek status pembayaran QRIS Midtrans
    useEffect(() => {
        if (!kodeAktif || modeAktif !== 'midtrans' || qris.status !== 'pending') {
            return undefined;
        }

        const timer = window.setInterval(async () => {
            try {
                const res = await fetch(`/admin/kasir/${encodeURIComponent(kodeAktif)}/status`, {
                    headers: { Accept: 'application/json' },
                });
                if (!res.ok) return;
                const json = await res.json();
                if (json.status_pembayaran === 'terverifikasi') {
                    markQrisPaid(kodeAktif);
                } else if (json.is_expired) {
                    setQris((prev) => ({ ...prev, status: 'expired' }));
                }
            } catch {
                // Abaikan gangguan jaringan sementara saat polling
            }
        }, 4000);

        return () => window.clearInterval(timer);
    }, [kodeAktif, modeAktif, qris.status, markQrisPaid]);

    const confirmQrisManual = useCallback(async () => {
        if (!kodeAktif) return;
        setQris((prev) => ({ ...prev, busy: true }));
        try {
            const res = await fetch(`/admin/kasir/${encodeURIComponent(kodeAktif)}/konfirmasi`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
            });
            const json = await res.json();
            if (res.ok && json.ok) {
                markQrisPaid(kodeAktif);
            } else {
                setQris((prev) => ({ ...prev, busy: false }));
            }
        } catch {
            setQris((prev) => ({ ...prev, busy: false }));
        }
    }, [kodeAktif, markQrisPaid]);

    const regenerateQris = useCallback(async () => {
        if (!kodeAktif) return;
        setQris((prev) => ({ ...prev, busy: true }));
        try {
            const res = await fetch(`/admin/kasir/${encodeURIComponent(kodeAktif)}/regenerate-qris`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
            });
            const json = await res.json();
            if (res.ok && json.ok) {
                if (json.already_paid) {
                    markQrisPaid(kodeAktif);
                } else {
                    openQrisModal(json);
                }
            } else {
                setQris((prev) => ({ ...prev, busy: false }));
            }
        } catch {
            setQris((prev) => ({ ...prev, busy: false }));
        }
    }, [kodeAktif, markQrisPaid, openQrisModal]);

    const cancelQrisOrder = useCallback(async () => {
        if (!kodeAktif) {
            closeQrisModal();
            return;
        }
        const kode = kodeAktif;
        setQris((prev) => ({ ...prev, busy: true }));
        try {
            const res = await fetch(`/admin/kasir/${encodeURIComponent(kode)}/batal`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
            });
            if (res.ok) {
                closeQrisModal();
                setAjaxAlert({
                    type: 'error',
                    message: `Pembayaran QRIS untuk pesanan ${kode} dibatalkan.`,
                });
            } else {
                setQris((prev) => ({ ...prev, busy: false }));
            }
        } catch {
            setQris((prev) => ({ ...prev, busy: false }));
        }
    }, [kodeAktif, closeQrisModal]);

    return (
        <KasirContext.Provider
            value={{
                cart,
                holdOrders,
                customerForm,
                setCustomerForm,
                ajaxAlert,
                setAjaxAlert,
                addProduk,
                addCustom,
                updateQty,
                removeItem,
                clearCartAndCustomer,
                clearAllStorage,
                holdCurrentOrder,
                resumeHoldOrder,
                removeHoldOrder,
                qris,
                openQrisModal,
                minimizeQrisModal,
                reopenQrisModal,
                closeQrisModal,
                confirmQrisManual,
                regenerateQris,
                cancelQrisOrder,
            }}
        >
            {children}
        </KasirContext.Provider>
    );
}

export function useKasir() {
    const ctx = useContext(KasirContext);
    if (!ctx) {
        throw new Error('useKasir harus dipanggil di dalam KasirProvider.');
    }
    return ctx;
}
