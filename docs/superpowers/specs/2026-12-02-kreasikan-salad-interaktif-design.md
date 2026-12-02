# Desain Fitur Kreasikan Salad Interaktif

**Tanggal:** 2026-12-02
**Lingkup:** Halaman customer `resources/views/customer/kreasikan-salad.blade.php` dan aset gambar di `public/images/kreasi/`

---

## 1. Tujuan
Mengubah pengalaman halaman **Kreasikan Salad** dari daftar kartu statis + dropdown menjadi pembuat salad interaktif (*visual bowl builder*) yang ringkas dan nyaman di perangkat mobile, sambil tetap mempertahankan palet warna `DESIGN.md`, struktur data `schema.sql`, serta format keranjang `localStorage` yang sudah ada.

## 2. Keputusan Ruang Lingkup
- **Interaksi:** Tap bahan untuk memilih/membatalkan (tanpa *drag-and-drop*, tanpa jumlah kelipatan `x2`, dan tanpa animasi proses racik pada tombol CTA).
- **Aset Visual:** Menggunakan foto PNG transparan untuk mangkuk kosong dan potongan tiap bahan, dengan fallback ke ilustrasi CSS `.kreasi-food` jika suatu komponen belum memiliki aset PNG.
- **Tata Letak:** *Compact* dan *mobile-first* dengan mangkuk interaktif di bagian atas, pemilih Salad Dasar berbentuk *pill*, tombol bahan berbentuk bulat untuk Sayuran & Protein, serta *sticky bottom bar* untuk ringkasan harga dan tombol `+ Add to Cart`.

## 3. Arsitektur UI & Komponen

### 3.1 Palet & Tipografi (`DESIGN.md`)
- Latar halaman tetap menggunakan **Cream (`#F7F2E7`)** dengan teks **Black (`#010101`)** dan teks sekunder **Grey (`#8A8A8A`)**.
- Status aktif (pill Salad Dasar terpilih, ring & badge centang bahan) menggunakan **Green (`#65BD5E`)**.
- Tombol utama `+ Add to Cart` menggunakan **Green (`#65BD5E`)** dengan hover **Dark Green (`#0B412B`)**.

### 3.2 Pemilih Salad Dasar (Pill Selector)
- Menggantikan elemen `<select id="kreasi-base">` dengan barisan tombol *pill* horizontal tepat di atas mangkuk, dirender dari `$baseOptions` (`produk` dengan `status_aktif = true` dan `bisa_dikustom = true`).
- Opsi pertama terpilih otomatis saat halaman dibuka jika `$baseOptions` tidak kosong agar pelanggan langsung melihat harga dasar dan ukuran mangkuk.
- Setiap pill menyimpan `data-id`, `data-harga`, `data-nama`, `data-foto`, serta skala visual mangkuk (misal berdasarkan indeks/urutan varian: `0.92`, `1.0`, `1.08`) sehingga mangkuk membesar/mengecil halus dengan CSS `transform: scale(...)`.

### 3.3 Stage Mangkuk Interaktif
- Container berbentuk lingkaran (`aspect-ratio: 1`, `position: relative`, `overflow: hidden`) berisi:
  1. Gambar dasar mangkuk kosong (`public/images/kreasi/bowl.png`, `z-index: 1`).
  2. Layer wadah potongan sayuran (`z-index: 2`).
  3. Layer wadah potongan protein (`z-index: 3`).
- Tepat di bawah mangkuk terdapat teks status dinamis: menampilkan jumlah bahan terpilih (atau ajakan *"Tap bahan di bawah untuk meracik saladmu"* saat 0 bahan dipilih).

### 3.4 Mekanisme Layered PNG Potongan
- Ketika komponen dengan `data-komponen-id` dipilih (`is-checked`), JS menambahkan 4–5 elemen potongan bahan ke dalam layer mangkuk sesuai `jenis` (`sayuran` ke `z-index: 2`, `protein` ke `z-index: 3`).
- Setiap potongan diposisikan menggunakan preset koordinat aman dalam persen (`top`, `left`, `rotate`, `scale`) di area dalam bibir mangkuk agar sebaran terlihat natural dan tidak keluar area mangkuk.
- Animasi masuk menggunakan transisi CSS (`opacity: 0; transform: translateY(-14px) scale(0.55)` menuju `opacity: 1; transform: scale(1)`) dengan *stagger delay* `35ms` antar potongan. Saat bahan di-tap ulang (batal pilih), potongan tersebut dihapus dari DOM.
- **Sumber Gambar & Fallback:**
  - Prioritas 1: `$item->foto` (`asset('storage/' . $item->foto)`) jika tersedia di database.
  - Prioritas 2: File PNG lokal di `public/images/kreasi/<slug-komponen>.png`.
  - Fallback: Jika gambar tidak tersedia atau gagal dimuat (`onerror`), render elemen `<span class="kreasi-food ...">` berbasis CSS yang sudah ada agar tidak pernah tampil *broken image*.

### 3.5 Grid Bahan Bulat & Sticky Bottom Bar
- Daftar **Pilih Sayuran** dan **Pilih Protein** ditampilkan dalam grid tombol bulat ringkas (`4` kolom di desktop, `3` kolom di mobile kecil) dengan ikon bahan di tengah lingkaran, badge centang hijau di pojok kanan atas saat aktif, serta label nama + harga tambahan (`+Rp...`) di bawah lingkaran.
- **Sticky Bottom Bar** di bagian bawah viewport menampilkan jumlah bahan terpilih, total harga *live* (`harga_base + sum(harga_komponen)`), dan tombol `+ Add to Cart`.

## 4. Alur Data, Validasi & Pengujian
- **Format Keranjang:** Tetap menggunakan `window.hamtaGetCart()` dan `window.hamtaSaveCart()` di `localStorage` dengan payload `{ tipe: 'custom', id_produk, id_komponen, nama, harga, foto, jumlah, komponen }` tanpa perubahan `schema.sql` maupun `CheckoutController`.
- **Validasi:** Jika `$baseOptions` kosong atau belum ada Salad Dasar yang terpilih, tampilkan pesan via `window.hamtaToast`. Jika 0 komponen dipilih, tampilkan toast *"Pilih minimal satu komponen."*
- **Pengujian:**
  - Feature test untuk memastikan halaman `route('customer.kreasikan_salad')` memuat status `200`, menampilkan opsi `baseOptions`, `sayuran`, dan `protein` yang aktif.
  - Verifikasi manual di browser (desktop & mobile) untuk pergantian pill base, tap toggle bahan, urutan layer sayuran/protein di mangkuk, dan penambahan ke keranjang.
