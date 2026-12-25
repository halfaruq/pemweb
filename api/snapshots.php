<?php

require_once __DIR__ . '/../config/database.php';

use MongoDB\BSON\UTCDateTime;

function formatSnapshot(array $doc): array
{
    $waktu = $doc['waktu'] ?? null;
    $waktuIso = $waktu instanceof UTCDateTime
        ? $waktu->toDateTime()->format(DateTimeInterface::ATOM)
        : (string) $waktu;

    return [
        'periode' => (string) $doc['periode'],
        'waktu' => $waktuIso,
        'totalJenis' => (int) ($doc['totalJenis'] ?? count($doc['items'] ?? [])),
        'totalUnit' => (int) ($doc['totalUnit'] ?? 0),
        'items' => array_values($doc['items'] ?? []),
    ];
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        jsonResponse(['error' => 'Method tidak didukung.'], 405);
    }

    $db = getDatabase();
    $collection = $db->snapshots;

    // Jika diminta satu periode spesifik: ?periode=2026-12
    $periode = trim((string) ($_GET['periode'] ?? ''));
    if ($periode !== '') {
        $doc = $collection->findOne(['periode' => $periode]);
        if (!$doc) {
            jsonResponse(['error' => 'Snapshot periode tidak ditemukan.'], 404);
        }
        jsonResponse(formatSnapshot($doc));
    }

    // Jika tidak ada data snapshot sama sekali, buat dari kondisi barang saat ini
    if ($collection->countDocuments() === 0) {
        simpanSnapshot($db);
    }

    $cursor = $collection->find([], ['sort' => ['periode' => -1]]);
    $hasil = [];
    foreach ($cursor as $doc) {
        $snap = formatSnapshot($doc);
        $hasil[$snap['periode']] = $snap;
    }

    jsonResponse($hasil);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Terjadi kesalahan server: ' . $e->getMessage()], 500);
}
