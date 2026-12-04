<?php
/**
 * Punta Canada Motors — API de inventario (GoDaddy Apache + PHP).
 *
 *   POST /api/inventory   { "action": "login",   "password": "..." }
 *   POST /api/inventory   { "action": "publish", "password": "...", "manifest": { ... } }
 *
 * La contraseña se lee exclusivamente desde api/config.php (bloqueado desde la web).
 * Incluye bloqueo contra fuerza bruta: 5 intentos fallidos = 15 minutos de espera por IP.
 */

require_once __DIR__ . '/lib/security.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

function out(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    out(405, ['ok' => false, 'error' => 'Método no permitido.']);
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 8 * 1024 * 1024) {
    out(413, ['ok' => false, 'error' => 'Solicitud demasiado grande.']);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    out(400, ['ok' => false, 'error' => 'JSON inválido.']);
}

$password = (string)($body['password'] ?? '');
$auth = pcm_verify_admin_password($password);
if (!$auth['ok']) {
    out((int)$auth['code'], ['ok' => false, 'error' => (string)$auth['error']]);
}

$action = (string)($body['action'] ?? '');
if ($action === 'login') {
    out(200, ['ok' => true]);
}

if ($action !== 'publish') {
    out(400, ['ok' => false, 'error' => 'Acción desconocida.']);
}

$manifest = $body['manifest'] ?? null;
if (!is_array($manifest) || !isset($manifest['items']) || !is_array($manifest['items'])) {
    out(400, ['ok' => false, 'error' => 'El inventario no tiene el formato esperado.']);
}
if (count($manifest['items']) > 20000) {
    out(400, ['ok' => false, 'error' => 'Demasiadas piezas.']);
}

// Sanear: solo campos permitidos, nada de precios ni datos del proveedor
$cats = ['motores', 'transmisiones', 'tren-motriz', 'electronica-arranque', 'carroceria-iluminacion', 'componentes-motor'];
$clean = [];
foreach ($manifest['items'] as $it) {
    if (!is_array($it)) continue;
    $id = substr(preg_replace('/[^A-Za-z0-9\-_]/', '', (string)($it['id'] ?? '')), 0, 40);
    if ($id === '') continue;
    $cat = (string)($it['cat'] ?? '');
    if (!in_array($cat, $cats, true)) $cat = 'componentes-motor';
    $det = [];
    if (isset($it['detalles']) && is_array($it['detalles'])) {
        foreach (array_slice($it['detalles'], 0, 12) as $d) $det[] = mb_substr((string)$d, 0, 80);
    }
    $anio = $it['anio'] ?? null;
    $clean[] = [
        'id' => $id,
        'cat' => $cat,
        'tipo' => mb_substr((string)($it['tipo'] ?? ''), 0, 80),
        'nombre' => mb_substr((string)($it['nombre'] ?? ''), 0, 120),
        'marca' => mb_substr((string)($it['marca'] ?? ''), 0, 40),
        'modelo' => mb_substr((string)($it['modelo'] ?? ''), 0, 60),
        'anio' => is_numeric($anio) ? (int)$anio : null,
        'detalles' => $det,
        'interchange' => mb_substr((string)($it['interchange'] ?? ''), 0, 30),
        'grado' => mb_substr((string)($it['grado'] ?? ''), 0, 2),
        'estado' => (($it['estado'] ?? '') === 'vendido') ? 'vendido' : 'disponible',
        'cantidad' => max(1, (int)($it['cantidad'] ?? 1)),
        'contenedor' => mb_substr((string)($it['contenedor'] ?? ''), 0, 80),
    ];
}

$final = [
    'version' => 1,
    'contenedor' => mb_substr((string)($manifest['contenedor'] ?? ''), 0, 120),
    'updatedAt' => gmdate('c'),
    'items' => $clean,
];

$dataDir = pcm_data_dir();
$target = $dataDir . '/inventario.json';

// Respaldo automático (se conservan los últimos 10)
if (is_file($target)) {
    $bk = $dataDir . '/respaldos';
    if (!is_dir($bk)) {
        @mkdir($bk, 0755, true);
        @file_put_contents($bk . '/.htaccess', "Require all denied\nDeny from all\n");
    }
    @copy($target, $bk . '/inventario-' . gmdate('Ymd-His') . '.json');
    $files = glob($bk . '/inventario-*.json') ?: [];
    sort($files);
    while (count($files) > 10) @unlink(array_shift($files));
}

$json = json_encode($final, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
$tmp = $target . '.tmp';
if (file_put_contents($tmp, $json, LOCK_EX) === false || !rename($tmp, $target)) {
    out(500, ['ok' => false, 'error' => 'No se pudo guardar el inventario (verifique permisos 755 en la carpeta data/).']);
}

out(200, ['ok' => true, 'total' => count($clean), 'updatedAt' => $final['updatedAt']]);
