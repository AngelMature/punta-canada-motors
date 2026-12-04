<?php
/**
 * Punta Canada Motors — Utilidades compartidas de seguridad, autenticación y límites por IP/correo.
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'security.php') {
    http_response_code(403);
    exit('Forbidden');
}

function pcm_load_config(): array {
    static $cfg = null;
    if ($cfg === null) {
        $file = dirname(__DIR__) . '/config.php';
        $cfg = is_file($file) ? (require $file) : [];
    }
    return is_array($cfg) ? $cfg : [];
}

function pcm_data_dir(): string {
    $dir = dirname(__DIR__, 2) . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    return $dir;
}

function pcm_rate_dir(): string {
    $dir = pcm_data_dir() . '/.rate_limits';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
        @file_put_contents($dir . '/.htaccess', "Require all denied\nDeny from all\n");
    }
    return $dir;
}

function pcm_client_ip(): string {
    // En GoDaddy Apache directo, REMOTE_ADDR es la IP real y no puede ser falsificada por encabezados del cliente.
    return (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

function pcm_anon_key(string $prefix, string $rawValue, bool $dailyRotate = false): string {
    $cfg = pcm_load_config();
    $salt = (string)($cfg['rate_limit_salt'] ?? 'pcm-default-salt');
    if ($dailyRotate) {
        $salt .= ':' . gmdate('Y-m-d');
    }
    return $prefix . '_' . substr(hash('sha256', $salt . '|' . strtolower(trim($rawValue))), 0, 32);
}

/**
 * Limpieza ocasional de archivos de rate-limit vencidos (> 24h sin uso).
 */
function pcm_gc_rate_limits(): void {
    if (mt_rand(1, 25) !== 1) return;
    $dir = pcm_rate_dir();
    $cut = time() - 86400;
    foreach (glob($dir . '/*.json') ?: [] as $f) {
        if (@filemtime($f) < $cut) {
            @unlink($f);
        }
    }
}

/**
 * Verifica y registra ventana deslizante (sliding window).
 * Si $recordHit es true y está dentro del límite, agrega el timestamp actual.
 * Devuelve ['allowed' => bool, 'retry_after' => segundos].
 */
function pcm_sliding_limit(string $bucketKey, int $maxHits, int $windowSeconds, bool $recordHit = true): array {
    pcm_gc_rate_limits();
    $file = pcm_rate_dir() . '/' . preg_replace('/[^a-zA-Z0-9_\-]/', '', $bucketKey) . '.json';
    $now = time();
    $fp = @fopen($file, 'c+');
    if (!$fp) {
        // Si data/ aún no tiene permiso de escritura, no bloquear legítimos salvo en login.
        return ['allowed' => true, 'retry_after' => 0, 'count' => 0];
    }

    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
    $hits = (is_array($data) && isset($data['hits']) && is_array($data['hits'])) ? $data['hits'] : [];
    $lockedUntil = (int)($data['locked_until'] ?? 0);

    if ($lockedUntil > $now) {
        flock($fp, LOCK_UN);
        fclose($fp);
        return ['allowed' => false, 'retry_after' => $lockedUntil - $now, 'count' => count($hits)];
    }

    $minTs = $now - $windowSeconds;
    $hits = array_values(array_filter($hits, static fn($t) => is_int($t) && $t > $minTs));

    if (count($hits) >= $maxHits) {
        $oldest = $hits[0] ?? $now;
        $retry = max(1, ($oldest + $windowSeconds) - $now);
        flock($fp, LOCK_UN);
        fclose($fp);
        return ['allowed' => false, 'retry_after' => $retry, 'count' => count($hits)];
    }

    if ($recordHit) {
        $hits[] = $now;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode(['hits' => $hits, 'locked_until' => 0]));
        fflush($fp);
    }

    flock($fp, LOCK_UN);
    fclose($fp);
    return ['allowed' => true, 'retry_after' => 0, 'count' => count($hits)];
}

/**
 * Protección contra fuerza bruta en /admin: 5 intentos fallidos = 15 minutos (900s) de espera por IP.
 */
function pcm_verify_admin_password(string $providedPassword): array {
    $cfg = pcm_load_config();
    $configured = (string)($cfg['admin_password'] ?? '');

    if ($configured === '' || $configured === 'CAMBIAR_CLAVE_EN_GODADDY') {
        return [
            'ok' => false,
            'code' => 503,
            'error' => 'Por seguridad, configure primero su contraseña privada en api/config.php desde el Administrador de archivos de GoDaddy.',
        ];
    }

    $bucket = pcm_anon_key('admin_login', pcm_client_ip());
    $file = pcm_rate_dir() . '/' . $bucket . '.json';
    $now = time();

    $fp = @fopen($file, 'c+');
    $hits = [];
    $lockedUntil = 0;
    if ($fp) {
        flock($fp, LOCK_EX);
        $raw = stream_get_contents($fp);
        $data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
        $hits = (is_array($data) && isset($data['hits']) && is_array($data['hits'])) ? $data['hits'] : [];
        $lockedUntil = (int)($data['locked_until'] ?? 0);

        if ($lockedUntil > $now) {
            $mins = (int)ceil(($lockedUntil - $now) / 60);
            flock($fp, LOCK_UN);
            fclose($fp);
            return [
                'ok' => false,
                'code' => 429,
                'error' => "Demasiados intentos fallidos. Espere {$mins} minuto(s) antes de volver a intentarlo.",
            ];
        }
        $hits = array_values(array_filter($hits, static fn($t) => is_int($t) && $t > ($now - 900)));
    }

    // Soporta tanto contraseña en texto en api/config.php como hash bcrypt ($2y$...)
    $valid = str_starts_with($configured, '$2y$') || str_starts_with($configured, '$argon2')
        ? password_verify($providedPassword, $configured)
        : hash_equals($configured, $providedPassword);

    if ($valid) {
        if ($fp) {
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode(['hits' => [], 'locked_until' => 0]));
            fflush($fp);
            flock($fp, LOCK_UN);
            fclose($fp);
        }
        return ['ok' => true, 'code' => 200];
    }

    // Registrar fallo
    $hits[] = $now;
    $newLock = count($hits) >= 5 ? ($now + 900) : 0;
    if ($fp) {
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode(['hits' => $hits, 'locked_until' => $newLock]));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
    }

    usleep(350000);
    if ($newLock > 0) {
        return [
            'ok' => false,
            'code' => 429,
            'error' => 'Se alcanzaron 5 intentos fallidos. Acceso bloqueado temporalmente por 15 minutos.',
        ];
    }

    $remaining = max(0, 5 - count($hits));
    return [
        'ok' => false,
        'code' => 401,
        'error' => "Contraseña incorrecta. Intentos restantes antes del bloqueo temporal: {$remaining}.",
    ];
}

/**
 * Limpia saltos de línea CR/LF, bytes nulos y caracteres de control para impedir inyección de encabezados.
 */
function pcm_clean_line(string $val, int $maxLen = 160): string {
    $clean = preg_replace('/[\r\n\0\x01-\x1F\x7F]+/u', ' ', $val) ?? '';
    $clean = trim(preg_replace('/\s+/u', ' ', $clean) ?? '');
    return mb_substr($clean, 0, $maxLen);
}

/**
 * Limpia texto multilínea conservando saltos de párrafo normales pero quitando caracteres de control nulos.
 */
function pcm_clean_multiline(string $val, int $maxLen = 3000): string {
    $clean = str_replace(["\r\n", "\r"], "\n", $val);
    $clean = preg_replace('/[\0\x01-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', '', $clean) ?? '';
    return mb_substr(trim($clean), 0, $maxLen);
}
