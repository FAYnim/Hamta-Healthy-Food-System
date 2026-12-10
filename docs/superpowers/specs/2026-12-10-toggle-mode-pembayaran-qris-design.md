# Desain Fitur: Toggle Mode Pembayaran QRIS (Midtrans vs QRIS Statis)

**Tanggal:** 2026-12-10
**Status:** Disetujui untuk Perencanaan Implementasi

## Ringkasan
Menambahkan pengaturan global di halaman **Pengaturan Admin** untuk memilih apakah pembayaran QRIS menggunakan **Payment Gateway Otomatis (Midtrans)** atau **QRIS Statis Saja (Verifikasi Manual)**. Pengaturan ini berlaku serentak untuk **Customer Checkout (Online)** dan **Admin Kasir / POS (Offline)**.

## Keputusan Desain
1. **Penyimpanan Konfigurasi**: Menambahkan kolom `pakai_midtrans BOOLEAN NOT NULL DEFAULT TRUE` pada tabel `pengaturan` (`schema.sql` + migration Laravel) dan helper `Pengaturan::isMidtransAktif(): bool`.
2. **Guardrail Admin**:
   - Admin tidak dapat mengaktifkan mode **QRIS Statis Saja** (`pakai_midtrans = false`) jika `qris_statis` masih kosong (`422` validation error).
   - Jika admin menghapus gambar QRIS statis (`hapus_qris`), kolom `pakai_midtrans` otomatis direset kembali ke `true`.
3. **Customer Checkout (Online)**:
   - Route `/checkout` mengirimkan prop `midtransAktif` ke `resources/views/customer/checkout.blade.php`.
   - Saat `midtransAktif === false`: klik **Buat Pesanan** langsung membuka kotak QRIS statis & form unggah bukti bayar tanpa timer loading 10 detik dan tanpa pesan error gangguan Midtrans.
   - Di backend (`CheckoutController::store`), jika `!Pengaturan::isMidtransAktif()` dan request memakai `metode_bayar = 'qris'` atau `'midtrans'`, `MidtransService::chargeQris()` tidak dipanggil dan controller langsung mengembalikan respons fallback QRIS statis (`200` jika `qris_statis` ada, `503` jika belum ada).
4. **Admin Kasir / POS (Offline)**:
   - Di `KasirController::siapkanResponQris()` dan `regenerateQris()`, jika `!Pengaturan::isMidtransAktif()`, `MidtransService::chargeQris()` tidak dipanggil. Pesanan langsung memakai `metode_bayar = 'qris_statis'` dan `status_pembayaran = 'menunggu_verifikasi'` dengan pesan informatif netral.
5. **Cakupan Pengujian**:
   - Uji validasi & auto-reset di `PengaturanController` (`PengaturanQrisStatisTest`).
   - Uji `CheckoutController` tidak memanggil `MidtransService::chargeQris()` saat `pakai_midtrans = false` (`MidtransIntegrationTest`).
   - Uji `KasirController` tidak memanggil `MidtransService::chargeQris()` saat `pakai_midtrans = false` (`KasirQrisPopupTest`).
