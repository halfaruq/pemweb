<?php

require_once __DIR__ . '/../config/database.php';

use MongoDB\BSON\ObjectId;
use MongoDB\BSON\Regex;
use MongoDB\BSON\UTCDateTime;
use MongoDB\Driver\Exception\BulkWriteException;

const COLLATION_CI = ['locale' => 'en', 'strength' => 2];

function validasiBarang(array $body): array
{
    $kode = trim((string) ($body['kode'] ?? ''));
    $nama = trim((string) ($body['nama'] ?? ''));
    $kat = trim((string) ($body['kat'] ?? ''));
    $lok = trim((string) ($body['lok'] ?? ''));
    $stokRaw = $body['stok'] ?? null;

    if ($kode === '' || mb_strlen($kode) > 20) {
        jsonResponse(['error' => 'Kode barang wajib diisi (maks 20 karakter).'], 400);
    }
    if ($nama === '' || mb_strlen($nama) > 60) {
        jsonResponse(['error' => 'Nama barang wajib diisi (maks 60 karakter).'], 400);
    }
    if ($kat === '' || mb_strlen($kat) > 30) {
        jsonResponse(['error' => 'Kategori wajib diisi (maks 30 karakter).'], 400);
    }
    if (mb_strlen($lok) > 30) {
        jsonResponse(['error' => 'Lokasi simpan maksimal 30 karakter.'], 400);
    }
    if (!is_numeric($stokRaw) || (int) $stokRaw < 0) {
        jsonResponse(['error' => 'Stok harus berupa angka >= 0.'], 400);
    }

    return [
        'kode' => $kode,
        'nama' => $nama,
        'kat' => $kat,
        'stok' => (int) $stokRaw,
        'lok' => $lok,
    ];
}

function parseObjectId(string $id): ObjectId
{
    try {
        return new ObjectId($id);
    } catch (Throwable) {
        jsonResponse(['error' => 'ID barang tidak valid.'], 400);
    }
}

try {
    $db = getDatabase();
    $collection = $db->barang;
    $method = $_SERVER['REQUEST_METHOD'];

    // GET: ambil semua barang (bisa difilter dengan ?q= dan ?kat=)
    if ($method === 'GET') {
        $filter = [];
        $q = trim((string) ($_GET['q'] ?? ''));
        $kat = trim((string) ($_GET['kat'] ?? ''));

        if ($q !== '') {
            $regex = new Regex(preg_quote($q, '/'), 'i');
            $filter['$or'] = [
                ['nama' => $regex],
                ['kode' => $regex],
            ];
        }
        if ($kat !== '') {
            $filter['kat'] = $kat;
        }

        $cursor = $collection->find($filter, ['sort' => ['_id' => 1]]);
        $hasil = [];
        foreach ($cursor as $doc) {
            $hasil[] = formatBarang($doc);
        }

        jsonResponse($hasil);
    }

    // POST: tambah barang baru
    if ($method === 'POST') {
        $data = validasiBarang(getJsonBody());

        $duplikat = $collection->findOne(
            ['kode' => $data['kode']],
            ['collation' => COLLATION_CI]
        );
        if ($duplikat) {
            jsonResponse(['error' => 'Kode ' . $data['kode'] . ' sudah dipakai. Gunakan kode lain.'], 409);
        }

        $now = new UTCDateTime();
        $data['createdAt'] = $now;
        $data['updatedAt'] = $now;

        $insert = $collection->insertOne($data);
        $data['_id'] = $insert->getInsertedId();

        simpanSnapshot($db);
        jsonResponse(formatBarang($data), 201);
    }

    // PUT: ubah data barang (field min & harga yang sudah ada tetap dipertahankan)
    if ($method === 'PUT') {
        $body = getJsonBody();
        $id = parseObjectId((string) ($body['id'] ?? $_GET['id'] ?? ''));
        $data = validasiBarang($body);

        $duplikat = $collection->findOne(
            ['kode' => $data['kode'], '_id' => ['$ne' => $id]],
            ['collation' => COLLATION_CI]
        );
        if ($duplikat) {
            jsonResponse(['error' => 'Kode ' . $data['kode'] . ' sudah dipakai. Gunakan kode lain.'], 409);
        }

        $data['updatedAt'] = new UTCDateTime();
        $result = $collection->updateOne(
            ['_id' => $id],
            ['$set' => $data]
        );

        if ($result->getMatchedCount() === 0) {
            jsonResponse(['error' => 'Barang tidak ditemukan.'], 404);
        }

        $updated = $collection->findOne(['_id' => $id]);
        simpanSnapshot($db);
        jsonResponse(formatBarang($updated));
    }

    // PATCH: tambah atau kurangi stok (+/-)
    if ($method === 'PATCH') {
        $body = getJsonBody();
        $id = parseObjectId((string) ($body['id'] ?? $_GET['id'] ?? ''));

        $barang = $collection->findOne(['_id' => $id]);
        if (!$barang) {
            jsonResponse(['error' => 'Barang tidak ditemukan.'], 404);
        }

        $delta = isset($body['delta']) ? (int) $body['delta'] : 0;
        if ($delta === 0) {
            jsonResponse(['error' => 'Perubahan stok (delta) tidak valid.'], 400);
        }

        $stokBaru = max(0, (int) $barang['stok'] + $delta);
        $collection->updateOne(
            ['_id' => $id],
            ['$set' => ['stok' => $stokBaru, 'updatedAt' => new UTCDateTime()]]
        );

        $updated = $collection->findOne(['_id' => $id]);
        simpanSnapshot($db);
        jsonResponse(formatBarang($updated));
    }

    // DELETE: hapus barang
    if ($method === 'DELETE') {
        $body = getJsonBody();
        $id = parseObjectId((string) ($_GET['id'] ?? $body['id'] ?? ''));

        $result = $collection->deleteOne(['_id' => $id]);
        if ($result->getDeletedCount() === 0) {
            jsonResponse(['error' => 'Barang tidak ditemukan.'], 404);
        }

        simpanSnapshot($db);
        jsonResponse(['ok' => true, 'id' => (string) $id]);
    }

    jsonResponse(['error' => 'Method tidak didukung.'], 405);
} catch (BulkWriteException $e) {
    if ($e->getCode() === 11000) {
        jsonResponse(['error' => 'Kode barang sudah dipakai. Gunakan kode lain.'], 409);
    }
    jsonResponse(['error' => 'Gagal menyimpan data: ' . $e->getMessage()], 500);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Terjadi kesalahan server: ' . $e->getMessage()], 500);
}
