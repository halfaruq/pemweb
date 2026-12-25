<?php

require_once __DIR__ . '/../vendor/autoload.php';

use MongoDB\BSON\UTCDateTime;
use MongoDB\Client;
use MongoDB\Database;

function getDatabase(): Database
{
    static $db = null;
    if ($db !== null) {
        return $db;
    }

    $uri = getenv('MONGODB_URI') ?: 'mongodb://127.0.0.1:27017';
    $dbName = getenv('MONGODB_DB') ?: 'inventaris_barang';

    $client = new Client($uri, [], [
        'typeMap' => [
            'root' => 'array',
            'document' => 'array',
            'array' => 'array',
        ],
    ]);

    $db = $client->selectDatabase($dbName);
    return $db;
}

function jsonResponse(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonResponse(['error' => 'Format JSON tidak valid.'], 400);
    }

    return $decoded;
}

function formatBarang(array $doc): array
{
    $item = [
        'id' => (string) $doc['_id'],
        'kode' => (string) ($doc['kode'] ?? ''),
        'nama' => (string) ($doc['nama'] ?? ''),
        'kat' => (string) ($doc['kat'] ?? ''),
        'stok' => (int) ($doc['stok'] ?? 0),
        'lok' => (string) ($doc['lok'] ?? ''),
    ];

    if (array_key_exists('min', $doc)) {
        $item['min'] = (int) $doc['min'];
    }
    if (array_key_exists('harga', $doc)) {
        $item['harga'] = (float) $doc['harga'];
    }

    return $item;
}

function simpanSnapshot(Database $db): void
{
    $periode = date('Y-m');
    $cursor = $db->barang->find([], ['sort' => ['kat' => 1, 'nama' => 1]]);

    $items = [];
    $totalUnit = 0;

    foreach ($cursor as $doc) {
        $stok = (int) ($doc['stok'] ?? 0);
        $totalUnit += $stok;
        $items[] = [
            'kode' => (string) $doc['kode'],
            'nama' => (string) $doc['nama'],
            'kat' => (string) $doc['kat'],
            'lok' => (string) ($doc['lok'] ?? ''),
            'stok' => $stok,
        ];
    }

    $db->snapshots->updateOne(
        ['periode' => $periode],
        [
            '$set' => [
                'periode' => $periode,
                'waktu' => new UTCDateTime(),
                'items' => $items,
                'totalJenis' => count($items),
                'totalUnit' => $totalUnit,
            ],
        ],
        ['upsert' => true]
    );
}
