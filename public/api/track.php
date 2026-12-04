<?php
/**
 * Punta Canada Motors — Analítica anónima de demanda de piezas (GoDaddy Apache + PHP).
 *
 *   POST /api/track  { "action": "event", "event": { ... } }
 *     -> Guarda una línea JSON en data/demanda.jsonl SIN IP, SIN nombre, SIN correo, SIN teléfono y SIN cookies.
 *     -> Límite anti-abuso por IP (hash diario no reversible) y rotación mensual automática.
 *
 *   POST /api/track  { "action": "stats", "password": "...", "days": 7|30|0 }
 *     -> Devuelve el resumen agregado para la pestaña "Demanda" en /admin (misma contraseña y bloqueo por intentos).
 */

require_once __DIR__ . '/lib/security.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

function track_out(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    track_out(405, ['ok' => false, 'error' => 'Método no permitido.']);
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 16384) {
    track_out(413, ['ok' => false, 'error' => 'Carga demasiado grande.']);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    track_out(400, ['ok' => false, 'error' => 'JSON inválido.']);
}

$action = (string)($body['action'] ?? 'event');

/**
 * Rotación mensual (o por tamaño > 5 MB) de data/demanda.jsonl.
 * Conserva hasta 12 archivos históricos demanda-YYYY-MM.jsonl (todos bloqueados desde la web por .htaccess).
 */
function pcm_rotate_demanda_if_needed(string $dataDir): string {
    $file = $dataDir . '/demanda.jsonl';
    if (!is_file($file)) {
        return $file;
    }

    $currentMonth = gmdate('Y-m');
    $mtime = @filemtime($file);
    $fileMonth = $mtime ? gmdate('Y-m', $mtime) : $currentMonth;
    $size = (int)@filesize($file);

    if ($fileMonth !== $currentMonth || $size > 5 * 1024 * 1024) {
        $archiveBase = $dataDir . '/demanda-' . $fileMonth;
        $archive = $archiveBase . '.jsonl';
        $idx = 2;
        while (is_file($archive)) {
            $archive = $archiveBase . '-' . $idx . '.jsonl';
            $idx++;
        }
        @rename($file, $archive);

        $archives = glob($dataDir . '/demanda-*.jsonl') ?: [];
        sort($archives);
        while (count($archives) > 12) {
            @unlink(array_shift($archives));
        }
    }

    return $file;
}

if ($action === 'event') {
    // Límite por IP (90 eventos cada 10 minutos por hash diario anónimo)
    $ipBucket = pcm_anon_key('track_ip', pcm_client_ip(), true);
    $rl = pcm_sliding_limit($ipBucket, 90, 600, true);
    if (!$rl['allowed']) {
        track_out(429, ['ok' => false]);
    }

    $ev = is_array($body['event'] ?? null) ? $body['event'] : $body;
    $type = (string)($ev['type'] ?? '');
    $allowedTypes = ['search', 'view', 'whatsapp', 'form'];
    if (!in_array($type, $allowedTypes, true)) {
        track_out(400, ['ok' => false, 'error' => 'Tipo de evento inválido.']);
    }

    // Construir registro estrictamente anónimo (sin IP, nombre, correo ni teléfono)
    $entry = [
        'ts'   => gmdate('c'),
        'type' => $type,
    ];

    if ($type === 'search') {
        $q      = pcm_clean_line((string)($ev['q'] ?? ''), 80);
        $cat    = pcm_clean_line((string)($ev['cat'] ?? ''), 40);
        $marca  = pcm_clean_line((string)($ev['marca'] ?? ''), 40);
        $modelo = pcm_clean_line((string)($ev['modelo'] ?? ''), 60);
        $anio   = pcm_clean_line((string)($ev['anio'] ?? ''), 10);
        if ($q === '' && $cat === '' && $marca === '' && $modelo === '' && $anio === '') {
            track_out(200, ['ok' => true]);
        }
        // Filtrar si alguien escribió un correo o teléfono dentro del buscador para no guardar PII
        if (str_contains($q, '@') || preg_match('/\d{7,}/', str_replace(['-', ' ', '(', ')'], '', $q))) {
            $q = '[consulta redactada]';
        }
        $entry['q']       = $q;
        $entry['cat']     = $cat;
        $entry['marca']   = $marca;
        $entry['modelo']  = $modelo;
        $entry['anio']    = $anio;
        $entry['results'] = max(0, (int)($ev['resultsCount'] ?? 0));
    } elseif ($type === 'view' || $type === 'whatsapp') {
        $id = substr(preg_replace('/[^A-Za-z0-9\-_]/', '', (string)($ev['id'] ?? '')), 0, 40);
        if ($id === '') {
            track_out(400, ['ok' => false]);
        }
        $entry['id']       = $id;
        $entry['partType'] = pcm_clean_line((string)($ev['partType'] ?? ''), 80);
        $entry['cat']      = pcm_clean_line((string)($ev['cat'] ?? ''), 40);
    } elseif ($type === 'form') {
        $entry['partType'] = pcm_clean_line((string)($ev['partType'] ?? ''), 80);
        $entry['marca']    = pcm_clean_line((string)($ev['marca'] ?? ''), 40);
        $entry['modelo']   = pcm_clean_line((string)($ev['modelo'] ?? ''), 60);
        $entry['anio']     = pcm_clean_line((string)($ev['anio'] ?? ''), 10);
    }

    $dataDir = pcm_data_dir();
    $target  = pcm_rotate_demanda_if_needed($dataDir);
    @file_put_contents(
        $target,
        json_encode($entry, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n",
        FILE_APPEND | LOCK_EX
    );

    track_out(200, ['ok' => true]);
}

if ($action !== 'stats') {
    track_out(400, ['ok' => false, 'error' => 'Acción inválida.']);
}

// Consulta administrativa autenticada para /admin -> pestaña "Demanda"
$password = (string)($body['password'] ?? '');
$auth = pcm_verify_admin_password($password);
if (!$auth['ok']) {
    track_out((int)$auth['code'], ['ok' => false, 'error' => (string)$auth['error']]);
}

$days = (int)($body['days'] ?? 30);
$cutoff = $days > 0 ? (time() - ($days * 86400)) : 0;

$dataDir = pcm_data_dir();
$files = glob($dataDir . '/demanda-*.jsonl') ?: [];
sort($files);
if (is_file($dataDir . '/demanda.jsonl')) {
    $files[] = $dataDir . '/demanda.jsonl';
}

$totals = [
    'events'       => 0,
    'searches'     => 0,
    'zeroSearches' => 0,
    'views'        => 0,
    'whatsapp'     => 0,
    'forms'        => 0,
];

$searchMap     = [];
$zeroSearchMap = [];
$viewMap       = [];
$waMap         = [];
$formBrands    = [];
$formVehicles  = [];
$formYears     = [];
$formTypes     = [];
$catMap        = [];

$ensureCat = static function (string $cat) use (&$catMap): void {
    if ($cat === '') return;
    if (!isset($catMap[$cat])) {
        $catMap[$cat] = ['cat' => $cat, 'searches' => 0, 'views' => 0, 'whatsapp' => 0, 'total' => 0];
    }
};

foreach ($files as $f) {
    if ($cutoff > 0 && @filemtime($f) !== false && @filemtime($f) < $cutoff) {
        continue;
    }
    $fh = @fopen($f, 'r');
    if (!$fh) continue;
    while (($line = fgets($fh)) !== false) {
        $row = json_decode($line, true);
        if (!is_array($row)) continue;
        $ts = isset($row['ts']) ? strtotime((string)$row['ts']) : false;
        if ($cutoff > 0 && ($ts === false || $ts < $cutoff)) {
            continue;
        }

        $t = (string)($row['type'] ?? '');
        $totals['events']++;

        if ($t === 'search') {
            $totals['searches']++;
            $q      = trim((string)($row['q'] ?? ''));
            $cat    = trim((string)($row['cat'] ?? ''));
            $marca  = trim((string)($row['marca'] ?? ''));
            $modelo = trim((string)($row['modelo'] ?? ''));
            $anio   = trim((string)($row['anio'] ?? ''));
            $res    = (int)($row['results'] ?? 0);

            if ($cat !== '') {
                $ensureCat($cat);
                $catMap[$cat]['searches']++;
                $catMap[$cat]['total']++;
            }

            $parts = array_values(array_filter([$q, $marca, $modelo, $anio, $q === '' && $marca === '' ? $cat : '']));
            $label = implode(' · ', $parts);
            if ($label === '') continue;
            $key = mb_strtolower($label);

            if (!isset($searchMap[$key])) {
                $searchMap[$key] = ['label' => $label, 'count' => 0, 'lastResults' => $res];
            }
            $searchMap[$key]['count']++;
            $searchMap[$key]['lastResults'] = $res;

            if ($res === 0) {
                $totals['zeroSearches']++;
                if (!isset($zeroSearchMap[$key])) {
                    $zeroSearchMap[$key] = [
                        'label'    => $label,
                        'q'        => $q,
                        'marca'    => $marca,
                        'modelo'   => $modelo,
                        'anio'     => $anio,
                        'cat'      => $cat,
                        'count'    => 0,
                        'lastSeen' => (string)($row['ts'] ?? ''),
                    ];
                }
                $zeroSearchMap[$key]['count']++;
                $zeroSearchMap[$key]['lastSeen'] = (string)($row['ts'] ?? '');
            }
        } elseif ($t === 'view') {
            $totals['views']++;
            $id  = (string)($row['id'] ?? '');
            $pt  = (string)($row['partType'] ?? '');
            $cat = (string)($row['cat'] ?? '');
            if ($cat !== '') {
                $ensureCat($cat);
                $catMap[$cat]['views']++;
                $catMap[$cat]['total']++;
            }
            if ($id !== '') {
                if (!isset($viewMap[$id])) {
                    $viewMap[$id] = ['id' => $id, 'partType' => $pt, 'cat' => $cat, 'count' => 0];
                }
                $viewMap[$id]['count']++;
            }
        } elseif ($t === 'whatsapp') {
            $totals['whatsapp']++;
            $id  = (string)($row['id'] ?? '');
            $pt  = (string)($row['partType'] ?? '');
            $cat = (string)($row['cat'] ?? '');
            if ($cat !== '') {
                $ensureCat($cat);
                $catMap[$cat]['whatsapp']++;
                $catMap[$cat]['total']++;
            }
            if ($id !== '') {
                if (!isset($waMap[$id])) {
                    $waMap[$id] = ['id' => $id, 'partType' => $pt, 'cat' => $cat, 'count' => 0];
                }
                $waMap[$id]['count']++;
            }
        } elseif ($t === 'form') {
            $totals['forms']++;
            $pt     = trim((string)($row['partType'] ?? ''));
            $marca  = trim((string)($row['marca'] ?? ''));
            $modelo = trim((string)($row['modelo'] ?? ''));
            $anio   = trim((string)($row['anio'] ?? ''));

            if ($pt !== '') {
                $formTypes[$pt] = ($formTypes[$pt] ?? 0) + 1;
            }
            if ($marca !== '') {
                $formBrands[$marca] = ($formBrands[$marca] ?? 0) + 1;
            }
            $veh = trim("{$marca} {$modelo}");
            if ($veh !== '') {
                $formVehicles[$veh] = ($formVehicles[$veh] ?? 0) + 1;
            }
            if ($anio !== '') {
                $formYears[$anio] = ($formYears[$anio] ?? 0) + 1;
            }
        }
    }
    fclose($fh);
}

$sortDescCount = static function (array $map, int $limit = 25): array {
    $list = array_values($map);
    usort($list, static fn($a, $b) => ($b['count'] ?? 0) <=> ($a['count'] ?? 0));
    return array_slice($list, 0, $limit);
};

$kvToList = static function (array $assoc, int $limit = 20): array {
    arsort($assoc);
    $out = [];
    foreach (array_slice($assoc, 0, $limit, true) as $k => $v) {
        $out[] = ['label' => (string)$k, 'count' => (int)$v];
    }
    return $out;
};

$catList = array_values($catMap);
usort($catList, static fn($a, $b) => $b['total'] <=> $a['total']);

track_out(200, [
    'ok'                 => true,
    'days'               => $days,
    'totals'             => $totals,
    'topSearches'        => $sortDescCount($searchMap, 25),
    'zeroResultSearches' => $sortDescCount($zeroSearchMap, 30),
    'topViews'           => $sortDescCount($viewMap, 25),
    'topWhatsapp'        => $sortDescCount($waMap, 25),
    'formRequests'       => [
        'types'    => $kvToList($formTypes, 15),
        'brands'   => $kvToList($formBrands, 15),
        'vehicles' => $kvToList($formVehicles, 20),
        'years'    => $kvToList($formYears, 15),
    ],
    'categories'         => $catList,
]);
