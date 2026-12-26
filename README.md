# Inventaris Barang

Aplikasi web sederhana untuk mencatat, mencari, memantau stok, dan mencetak atau mengunduh **laporan inventaris bulanan** dalam format PDF. Aplikasi ini menggunakan frontend HTML/CSS/JavaScript, backend PHP, dan database MongoDB.

## Fitur Utama

- **Ringkasan stok**: Menampilkan total jenis barang dan total unit stok secara langsung.
- **Kelola data barang (CRUD)**: Tambah, ubah, dan hapus barang lengkap dengan dialog konfirmasi.
- **Ubah stok cepat**: Tambah (`+`) atau kurangi (`−`) stok langsung dari tabel (stok tidak bisa kurang dari `0`).
- **Pencarian & filter kategori**: Cari berdasarkan nama atau kode barang dan saring berdasarkan kategori. Daftar kategori pada form ikut terisi otomatis sebagai saran (`datalist`).
- **Validasi data**: Kode barang bersifat unik (tidak peka huruf besar/kecil) dengan validasi di backend PHP dan schema validator MongoDB.
- **Snapshot bulanan otomatis**: Setiap penambahan, perubahan, penyesuaian stok, atau penghapusan barang otomatis memperbarui arsip snapshot bulan berjalan (`YYYY-MM`).
- **Laporan bulanan & PDF**: Tampilkan arsip per bulan, cetak langsung dari browser (`window.print()` / `Ctrl+P`), atau simpan sebagai file PDF (`laporan-inventaris-YYYY-MM.pdf`).

## Teknologi

- **Frontend**: HTML5, CSS3, JavaScript (vanilla), [jsPDF](https://github.com/parallax/jsPDF) & jsPDF-AutoTable (CDN), font *Plus Jakarta Sans* (Google Fonts)
- **Backend**: PHP `>= 8.1` dengan ekstensi `ext-mongodb` dan pustaka `mongodb/mongodb` (`^2.0`)
- **Database**: MongoDB (nama default: `inventaris_barang`)

## Struktur Proyek

```text
inventaris-barang/
├── api/
│   ├── barang.php            # Endpoint REST CRUD & ubah stok barang
│   └── snapshots.php         # Endpoint GET laporan snapshot bulanan
├── config/
│   └── database.php          # Koneksi MongoDB, helper JSON, & fungsi simpanSnapshot()
├── db/
│   ├── init-mongo.js         # Script inisialisasi collection, index, seed data, & views
│   └── README.md             # Dokumentasi detail skema database MongoDB
├── composer.json             # Daftar dependensi PHP
├── composer.lock
├── index.php                 # Redirect otomatis ke Inventaris Barang.html
├── Inventaris Barang.html    # Halaman utama aplikasi
├── inventaris-barang.css     # Styling & aturan tampilan cetak (@media print)
└── inventaris-barang.js      # Logika UI, request API, cetak, & ekspor PDF
```

## Prasyarat

Sebelum menjalankan aplikasi, pastikan di komputer sudah terpasang:

- **PHP** versi `8.1` atau lebih baru beserta ekstensi **`mongodb`** (cek dengan `php -m | grep mongodb`)
- **Composer**
- **MongoDB** yang sudah berjalan (default di `127.0.0.1:27017`)
- **`mongosh`** (opsional, untuk menjalankan script inisialisasi dan mengecek isi database)
- **Koneksi internet** (agar font *Plus Jakarta Sans* dan pustaka PDF `jsPDF` termuat dari CDN; jika offline, fitur cetak browser tetap bisa dipakai)

## Cara Instalasi & Menjalankan

### 1. Pasang dependensi PHP

Jalankan perintah berikut dari root folder proyek:

```bash
composer install
```

### 2. Inisialisasi database MongoDB

Pastikan layanan MongoDB sudah aktif, lalu jalankan script inisialisasi:

```bash
mongosh --file db/init-mongo.js
```

Script ini bersifat **idempoten** (aman dijalankan ulang tanpa menduplikasi data). Script akan:
- Membuat collection `barang` dan `snapshots` beserta schema validator & index.
- Menambahkan 5 data contoh barang (`ATK-001`, `ATK-002`, `ELK-001`, `ELK-002`, `KBR-001`) dan snapshot bulan berjalan jika belum ada.
- Membuat views read-only: `v_ringkasan`, `v_kategori`, dan `v_stok_menipis`.

Detail skema database dan perintah `mongosh` lainnya dapat dilihat di [db/README.md](db/README.md).

### 3. Konfigurasi koneksi (opsional)

Secara default, backend terhubung ke:
- `MONGODB_URI`: `mongodb://127.0.0.1:27017`
- `MONGODB_DB`: `inventaris_barang`

Jika ingin mengubahnya, set environment variable tersebut sebelum menjalankan server PHP:

```bash
export MONGODB_URI="mongodb://127.0.0.1:27017"
export MONGODB_DB="inventaris_barang"
```

### 4. Jalankan server PHP

Gunakan server bawaan PHP dari folder proyek:

```bash
php -S localhost:8000
```

Atau simpan proyek ini di folder web server lokal (mis. `htdocs` pada XAMPP/Laragon) lalu akses lewat URL yang sesuai.

### 5. Buka aplikasi di browser

Kunjungi:

```text
http://localhost:8000
```

Halaman `index.php` akan otomatis mengarahkan kamu ke `Inventaris Barang.html`.

> **Catatan:** Jangan membuka `Inventaris Barang.html` langsung lewat `file://`, karena permintaan ke `api/barang.php` dan `api/snapshots.php` harus berjalan melalui server PHP.

## Cara Menggunakan Aplikasi

1. **Menambah barang**
   - Klik tombol **Tambah barang**.
   - Isi **Nama barang** (wajib, maks 60 karakter), **Kode** (wajib, unik, maks 20 karakter), **Kategori** (wajib, maks 30 karakter), **Stok** (wajib, angka `>= 0`), dan **Lokasi simpan** (opsional, maks 30 karakter).
   - Klik **Simpan barang**. Data langsung tersimpan ke MongoDB dan snapshot bulan berjalan ikut diperbarui.

2. **Mencari dan memfilter barang**
   - Ketik nama atau kode barang di kolom **Cari nama atau kode barang**.
   - Gunakan dropdown **Semua kategori** untuk menampilkan barang pada kategori tertentu.

3. **Mengubah stok dengan cepat**
   - Klik tombol **`−`** untuk mengurangi stok sebanyak 1 unit, atau **`+`** untuk menambah 1 unit.
   - Tombol **`−`** tidak mengurangi stok jika nilainya sudah `0`.

4. **Mengubah atau menghapus barang**
   - Klik **Ubah** pada baris barang untuk mengedit nama, kode, kategori, stok, atau lokasi. Field opsional `min` dan `harga` yang sudah ada di database tetap dipertahankan.
   - Klik **Hapus**, lalu konfirmasi dengan **Ya, hapus**. Tindakan ini tidak bisa dibatalkan.

5. **Mencetak atau menyimpan laporan bulanan (PDF)**
   - Klik **Cetak laporan bulanan**.
   - Pilih periode pada dropdown **Pilih bulan**.
   - Klik **Simpan sebagai PDF** untuk mengunduh file `laporan-inventaris-YYYY-MM.pdf`.
   - Klik **Cetak** untuk mencetak langsung lewat dialog cetak browser (atau tekan `Ctrl+P` jika jendela cetak tidak muncul).

## Referensi Endpoint API

### `api/barang.php`

| Method | Keterangan | Parameter / Body JSON |
| --- | --- | --- |
| `GET` | Mengambil semua data barang (mendukung filter `?q=` untuk cari nama/kode dan `?kat=` untuk kategori) | Query opsional: `q`, `kat` |
| `POST` | Menambah barang baru | `{ "kode", "nama", "kat", "stok", "lok" }` |
| `PUT` | Mengubah data barang berdasarkan `id` (mempertahankan `min` & `harga` yang sudah ada) | `{ "id", "kode", "nama", "kat", "stok", "lok" }` (atau `?id=`) |
| `PATCH` | Menambah/mengurangi stok barang | `{ "id", "delta" }` (`delta` bilangan bulat selain `0`) |
| `DELETE` | Menghapus barang | Query `?id=<ObjectId>` atau body `{ "id" }` |

Aturan validasi pada `POST` dan `PUT`:
- `kode`: wajib, maks 20 karakter, unik (case-insensitive)
- `nama`: wajib, maks 60 karakter
- `kat`: wajib, maks 30 karakter
- `lok`: opsional, maks 30 karakter
- `stok`: wajib, angka `>= 0`

### `api/snapshots.php`

| Method | Keterangan | Parameter |
| --- | --- | --- |
| `GET` | Mengambil semua snapshot bulanan (diurutkan dari periode terbaru). Jika koleksi masih kosong, snapshot bulan berjalan otomatis dibuat dari data barang saat ini. | Tanpa parameter |
| `GET` | Mengambil snapshot untuk satu periode tertentu | Query `?periode=YYYY-MM` (mis. `?periode=2026-12`) |

## Pemecahan Masalah

- **Error ekstensi MongoDB / class `MongoDB\Client` tidak ditemukan**
  Pastikan sudah menjalankan `composer install` dan ekstensi `mongodb` aktif di `php.ini` (`php -m | grep mongodb`).
- **Gagal memuat data dari server**
  Pastikan layanan MongoDB sedang berjalan di `127.0.0.1:27017` (atau sesuai `MONGODB_URI`) dan database sudah diinisialisasi dengan `mongosh --file db/init-mongo.js`.
- **Pesan *"Pustaka PDF belum termuat"***
  Periksa koneksi internet karena `jsPDF` dan `jsPDF-AutoTable` dimuat dari CDN. Sebagai alternatif, gunakan tombol **Cetak** atau tekan `Ctrl+P` lalu pilih *Save as PDF* di browser.
- **Kode barang ditolak (status `409`)**
  Kode barang bersifat unik tanpa membedakan huruf besar/kecil (mis. `atk-001` dianggap sama dengan `ATK-001`). Gunakan kode lain.
