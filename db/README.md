# Database MongoDB — Inventaris Barang

Struktur database MongoDB ini dibuat dari aplikasi web **Inventaris Barang** ([Inventaris Barang.html](../Inventaris%20Barang.html) & [inventaris-barang.js](../inventaris-barang.js)).

## Detail Koneksi
- **URI:** `mongodb://127.0.0.1:27017/inventaris_barang`
- **Nama database:** `inventaris_barang`

## Collections

### 1. `barang`
Menggantikan `localStorage["inventaris-barang-v1"]`.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `_id` | `ObjectId` | Otomatis | Primary key MongoDB |
| `kode` | `string` (1–20) | Ya | Kode unik barang (case-insensitive) |
| `nama` | `string` (1–60) | Ya | Nama barang |
| `kat` | `string` (1–30) | Ya | Kategori barang |
| `stok` | `number` (>= 0) | Ya | Jumlah stok saat ini |
| `min` | `number` (>= 0) | Tidak | Batas stok minimum |
| `harga` | `number` (>= 0) | Tidak | Harga satuan (Rupiah) |
| `lok` | `string` (<= 30) | Tidak | Lokasi penyimpanan |
| `createdAt` | `date` | Tidak | Waktu data dibuat |
| `updatedAt` | `date` | Tidak | Waktu terakhir diubah |

**Index:**
- `uq_barang_kode_ci` — unique `{ kode: 1 }` dengan collation `{ locale: "en", strength: 2 }`
- `idx_barang_kat` — `{ kat: 1 }`
- `idx_barang_nama` — `{ nama: 1 }`
- `idx_barang_text` — text index `{ nama, kode, kat }`

### 2. `snapshots`
Menggantikan `localStorage["inventaris-snapshot-v1"]` untuk kebutuhan **Laporan Inventaris Bulanan**.

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `_id` | `ObjectId` | Otomatis | Primary key MongoDB |
| `periode` | `string` (`YYYY-MM`) | Ya | Periode bulan laporan (unik) |
| `waktu` | `date` | Ya | Waktu snapshot diambil |
| `items` | `array<object>` | Ya | Daftar `{ kode, nama, kat, lok, stok }` |
| `totalJenis` | `number` (>= 0) | Tidak | Jumlah jenis barang |
| `totalUnit` | `number` (>= 0) | Tidak | Total unit stok |

**Index:**
- `uq_snapshots_periode` — unique `{ periode: 1 }`
- `idx_snapshots_waktu` — `{ waktu: -1 }`

## Views (Read-only)
- `v_ringkasan` — statistik total jenis barang, total unit, stok habis, stok menipis, dan total nilai aset.
- `v_kategori` — daftar kategori unik beserta jumlah jenis barang dan total unit.
- `v_stok_menipis` — daftar barang yang stoknya `0` (`Habis`) atau `<= min` (`Menipis`).

## Perintah Umum

Menjalankan ulang script inisialisasi (aman/idempoten):
```bash
mongosh --file db/init-mongo.js
```

Melihat isi database lewat `mongosh`:
```bash
mongosh mongodb://127.0.0.1:27017/inventaris_barang
```
```javascript
db.barang.find().pretty()
db.snapshots.find().pretty()
db.v_ringkasan.find()
db.v_kategori.find()
db.v_stok_menipis.find()
```
