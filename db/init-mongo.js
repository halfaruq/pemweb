// Script inisialisasi database MongoDB untuk aplikasi "Inventaris Barang"
// Cara menjalankan:
//   mongosh --file db/init-mongo.js
//
// Script ini bersifat idempoten (aman dijalankan ulang tanpa duplikasi data).

const DB_NAME = "inventaris_barang";
const database = db.getSiblingDB(DB_NAME);

print(`Menyiapkan database: ${DB_NAME} ...`);

function ensureCollection(name, options) {
  const exists = database.getCollectionInfos({ name }).length > 0;
  if (!exists) {
    database.createCollection(name, options);
    print(`+ Collection '${name}' dibuat.`);
  } else {
    database.runCommand(Object.assign({ collMod: name }, options));
    print(`= Collection '${name}' sudah ada, validator diperbarui.`);
  }
}

// ---------------------------------------------------------------------------
// 1. Collection: barang (data utama inventaris, dari localStorage "inventaris-barang-v1")
// ---------------------------------------------------------------------------
ensureCollection("barang", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["kode", "nama", "kat", "stok"],
      properties: {
        kode: {
          bsonType: "string",
          minLength: 1,
          maxLength: 20,
          description: "Kode unik barang (maks 20 karakter, wajib)",
        },
        nama: {
          bsonType: "string",
          minLength: 1,
          maxLength: 60,
          description: "Nama barang (maks 60 karakter, wajib)",
        },
        kat: {
          bsonType: "string",
          minLength: 1,
          maxLength: 30,
          description: "Kategori barang (maks 30 karakter, wajib)",
        },
        stok: {
          bsonType: ["int", "long", "double"],
          minimum: 0,
          description: "Jumlah stok saat ini (>= 0, wajib)",
        },
        min: {
          bsonType: ["int", "long", "double"],
          minimum: 0,
          description: "Batas stok minimum (opsional, >= 0)",
        },
        harga: {
          bsonType: ["int", "long", "double"],
          minimum: 0,
          description: "Harga satuan dalam Rupiah (opsional, >= 0)",
        },
        lok: {
          bsonType: "string",
          maxLength: 30,
          description: "Lokasi simpan barang (opsional, maks 30 karakter)",
        },
        createdAt: {
          bsonType: "date",
          description: "Waktu data dibuat",
        },
        updatedAt: {
          bsonType: "date",
          description: "Waktu data terakhir diperbarui",
        },
      },
    },
  },
  validationLevel: "strict",
  validationAction: "error",
});

// Index pada collection barang
database.barang.createIndex(
  { kode: 1 },
  {
    name: "uq_barang_kode_ci",
    unique: true,
    collation: { locale: "en", strength: 2 },
  },
);
database.barang.createIndex({ kat: 1 }, { name: "idx_barang_kat" });
database.barang.createIndex({ nama: 1 }, { name: "idx_barang_nama" });
database.barang.createIndex(
  { nama: "text", kode: "text", kat: "text" },
  { name: "idx_barang_text" },
);

// ---------------------------------------------------------------------------
// 2. Collection: snapshots (arsip bulanan, dari localStorage "inventaris-snapshot-v1")
// ---------------------------------------------------------------------------
ensureCollection("snapshots", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["periode", "waktu", "items"],
      properties: {
        periode: {
          bsonType: "string",
          pattern: "^[0-9]{4}-(0[1-9]|1[0-2])$",
          description: "Periode laporan format YYYY-MM (unik, wajib)",
        },
        waktu: {
          bsonType: "date",
          description: "Waktu snapshot dicatat (wajib)",
        },
        items: {
          bsonType: "array",
          description: "Daftar kondisi barang pada periode tersebut (wajib)",
          items: {
            bsonType: "object",
            required: ["kode", "nama", "kat", "stok"],
            properties: {
              kode: {
                bsonType: "string",
                minLength: 1,
                maxLength: 20,
              },
              nama: {
                bsonType: "string",
                minLength: 1,
                maxLength: 60,
              },
              kat: {
                bsonType: "string",
                minLength: 1,
                maxLength: 30,
              },
              lok: {
                bsonType: "string",
                maxLength: 30,
              },
              stok: {
                bsonType: ["int", "long", "double"],
                minimum: 0,
              },
            },
          },
        },
        totalJenis: {
          bsonType: ["int", "long", "double"],
          minimum: 0,
          description: "Jumlah jenis barang saat snapshot diambil",
        },
        totalUnit: {
          bsonType: ["int", "long", "double"],
          minimum: 0,
          description: "Total unit stok saat snapshot diambil",
        },
      },
    },
  },
  validationLevel: "strict",
  validationAction: "error",
});

// Index pada collection snapshots
database.snapshots.createIndex(
  { periode: 1 },
  { name: "uq_snapshots_periode", unique: true },
);
database.snapshots.createIndex({ waktu: -1 }, { name: "idx_snapshots_waktu" });

// ---------------------------------------------------------------------------
// 3. Seed data awal (sama dengan array `contoh` di inventaris-barang.js)
// ---------------------------------------------------------------------------
const now = new Date();
const seedBarang = [
  {
    kode: "ATK-001",
    nama: "Kertas HVS A4 (rim)",
    kat: "Alat tulis",
    stok: Int32(24),
    min: Int32(10),
    harga: Int32(52000),
    lok: "Rak A1",
  },
  {
    kode: "ATK-002",
    nama: "Pulpen hitam",
    kat: "Alat tulis",
    stok: Int32(6),
    min: Int32(12),
    harga: Int32(3500),
    lok: "Rak A1",
  },
  {
    kode: "ELK-001",
    nama: "Kabel HDMI 2 m",
    kat: "Elektronik",
    stok: Int32(9),
    min: Int32(4),
    harga: Int32(45000),
    lok: "Rak B2",
  },
  {
    kode: "ELK-002",
    nama: "Mouse USB",
    kat: "Elektronik",
    stok: Int32(0),
    min: Int32(5),
    harga: Int32(65000),
    lok: "Rak B2",
  },
  {
    kode: "KBR-001",
    nama: "Tinta printer hitam",
    kat: "Kebersihan & printer",
    stok: Int32(3),
    min: Int32(3),
    harga: Int32(85000),
    lok: "Lemari C",
  },
];

let insertedBarang = 0;
for (const item of seedBarang) {
  const res = database.barang.updateOne(
    { kode: item.kode },
    {
      $setOnInsert: Object.assign({}, item, {
        createdAt: now,
        updatedAt: now,
      }),
    },
    { upsert: true, collation: { locale: "en", strength: 2 } },
  );
  if (res.upsertedCount > 0) insertedBarang++;
}
print(`Seed 'barang': ${insertedBarang} dokumen baru ditambahkan.`);

// Snapshot bulan berjalan
const periode =
  now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
const allBarang = database.barang.find().sort({ kat: 1, nama: 1 }).toArray();
const snapItems = allBarang.map((b) => ({
  kode: b.kode,
  nama: b.nama,
  kat: b.kat,
  lok: b.lok || "",
  stok: Int32(b.stok),
}));
const totalUnit = snapItems.reduce((sum, b) => sum + b.stok, 0);

const snapRes = database.snapshots.updateOne(
  { periode },
  {
    $setOnInsert: {
      periode,
      waktu: now,
      items: snapItems,
      totalJenis: Int32(snapItems.length),
      totalUnit: Int32(totalUnit),
    },
  },
  { upsert: true },
);
print(
  `Seed 'snapshots' (${periode}): ${snapRes.upsertedCount > 0 ? "1 snapshot baru ditambahkan" : "sudah ada"}.`,
);

// ---------------------------------------------------------------------------
// 4. Views (ringkasan statistik, daftar kategori, dan stok menipis/habis)
// ---------------------------------------------------------------------------
function recreateView(viewName, sourceCollection, pipeline) {
  const existing = database.getCollectionInfos({ name: viewName });
  if (existing.length > 0) {
    database[viewName].drop();
  }
  database.createView(viewName, sourceCollection, pipeline);
  print(`+ View '${viewName}' dibuat.`);
}

// View ringkasan dashboard
recreateView("v_ringkasan", "barang", [
  {
    $group: {
      _id: null,
      totalJenis: { $sum: 1 },
      totalUnit: { $sum: "$stok" },
      stokHabis: {
        $sum: { $cond: [{ $eq: ["$stok", 0] }, 1, 0] },
      },
      stokMenipis: {
        $sum: {
          $cond: [
            {
              $and: [
                { $gt: ["$stok", 0] },
                { $ifNull: ["$min", false] },
                { $lte: ["$stok", "$min"] },
              ],
            },
            1,
            0,
          ],
        },
      },
      totalNilaiAset: {
        $sum: { $multiply: ["$stok", { $ifNull: ["$harga", 0] }] },
      },
    },
  },
  {
    $project: {
      _id: 0,
      totalJenis: 1,
      totalUnit: 1,
      stokHabis: 1,
      stokMenipis: 1,
      totalNilaiAset: 1,
    },
  },
]);

// View daftar kategori unik beserta jumlah jenis & unit
recreateView("v_kategori", "barang", [
  {
    $group: {
      _id: "$kat",
      jumlahJenis: { $sum: 1 },
      totalUnit: { $sum: "$stok" },
    },
  },
  { $sort: { _id: 1 } },
  {
    $project: {
      _id: 0,
      kat: "$_id",
      jumlahJenis: 1,
      totalUnit: 1,
    },
  },
]);

// View barang dengan stok habis atau menipis (stok <= min)
recreateView("v_stok_menipis", "barang", [
  {
    $match: {
      $or: [
        { stok: 0 },
        {
          $expr: {
            $and: [
              { $ifNull: ["$min", false] },
              { $lte: ["$stok", "$min"] },
            ],
          },
        },
      ],
    },
  },
  {
    $addFields: {
      status: {
        $cond: [{ $eq: ["$stok", 0] }, "Habis", "Menipis"],
      },
    },
  },
  { $sort: { stok: 1, nama: 1 } },
]);

print(`Selesai! Database '${DB_NAME}' siap digunakan.`);
