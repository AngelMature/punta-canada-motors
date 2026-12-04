<?php
/**
 * Punta Canada Motors — Receptor de solicitudes técnicas y confirmación al cliente (GoDaddy Apache + PHP).
 *
 * - Sanitiza saltos de línea contra inyección de encabezados.
 * - Aplica límite de 3 solicitudes por correo/hora y 5 por IP/hora + honeypot.
 * - Genera referencia única PCM-AAAAMMDD-XXXX, guarda registro interno en data/solicitudes.jsonl,
 *   notifica a la empresa (GoDaddy Inbox + correo real info@puntacanadamotors.com con PHPMailer)
 *   y envía confirmación automática al cliente sin prometer precios, disponibilidad ni garantías.
 */

require_once __DIR__ . '/lib/security.php';
require_once __DIR__ . '/lib/mailer.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function contact_out(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    contact_out(405, ['success' => false, 'error' => 'Método no permitido.']);
}

$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 65536) {
    contact_out(413, ['success' => false, 'error' => 'Solicitud demasiado grande.']);
}
$body = json_decode($raw, true);
if (!is_array($body)) {
    contact_out(400, ['success' => false, 'error' => 'Formato de solicitud inválido.']);
}

// Honeypot anti-bots
if (!empty($body['_gotcha'])) {
    contact_out(200, ['success' => true, 'reference' => 'PCM-' . gmdate('Ymd') . '-0000']);
}

// Sanitizar todos los campos contra inyección de encabezados (CR/LF/NUL)
$email    = strtolower(pcm_clean_line((string)($body['user']['email'] ?? ''), 120));
$name     = pcm_clean_line((string)($body['user']['name'] ?? 'Cliente'), 80);
$msg      = pcm_clean_multiline((string)($body['conversation']['messages_attributes'][0]['body'] ?? ''), 2500);
$data     = is_array($body['conversation']['data'] ?? null) ? $body['conversation']['data'] : [];

$marca    = pcm_clean_line((string)($data['Marca del vehículo'] ?? ''), 50);
$modelo   = pcm_clean_line((string)($data['Modelo'] ?? ''), 60);
$anio     = pcm_clean_line((string)($data['Año'] ?? ''), 10);
$tipo     = pcm_clean_line((string)($data['Tipo de pieza'] ?? ''), 80);
$telefono = pcm_clean_line((string)($data['Teléfono'] ?? ''), 40);

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    contact_out(400, ['success' => false, 'error' => 'Ingrese un correo electrónico válido.']);
}
if ($name === '') {
    $name = 'Cliente';
}
if ($msg === '') {
    contact_out(400, ['success' => false, 'error' => 'Ingrese la descripción de la pieza solicitada.']);
}

// Límites anti-abuso: máx. 3 por correo/hora y 5 por IP/hora (evita envío de spam a terceros)
$ipKey    = pcm_anon_key('contact_ip', pcm_client_ip());
$emailKey = pcm_anon_key('contact_email', $email);

$ipCheck    = pcm_sliding_limit($ipKey, 5, 3600, false);
$emailCheck = pcm_sliding_limit($emailKey, 3, 3600, false);

if (!$ipCheck['allowed'] || !$emailCheck['allowed']) {
    contact_out(429, [
        'success' => false,
        'error'   => 'Ha alcanzado el límite de solicitudes por hora. Si desea atención inmediata, escríbanos directamente por WhatsApp.',
    ]);
}

pcm_sliding_limit($ipKey, 5, 3600, true);
pcm_sliding_limit($emailKey, 3, 3600, true);

// Generar número de referencia PCM-AAAAMMDD-XXXX
$alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
$suffix = '';
for ($i = 0; $i < 4; $i++) {
    $suffix .= $alphabet[random_int(0, strlen($alphabet) - 1)];
}
$reference = 'PCM-' . gmdate('Ymd') . '-' . $suffix;

$cfg             = pcm_load_config();
$siteDomain      = (string)($cfg['site_domain'] ?? 'puntacanadamotors.com');
$siteUrl         = (string)($cfg['site_url'] ?? 'https://puntacanadamotors.com');
$companyEmail    = (string)($cfg['company_email'] ?? 'info@puntacanadamotors.com');
$whatsappUrl     = (string)($cfg['whatsapp_url'] ?? 'https://wa.me/18192121666');
$whatsappDisplay = (string)($cfg['whatsapp_display'] ?? '+1 (819) 212-1666');

// Guardar respaldo local de la solicitud en data/solicitudes.jsonl (bloqueado desde la web por .htaccess)
$logRecord = [
    'ts'        => gmdate('c'),
    'reference' => $reference,
    'nombre'    => $name,
    'email'     => $email,
    'telefono'  => $telefono,
    'tipo'      => $tipo,
    'marca'     => $marca,
    'modelo'    => $modelo,
    'anio'      => $anio,
    'mensaje'   => $msg,
];
$solicitudesPath = pcm_data_dir() . '/solicitudes.jsonl';
$savedLocally = @file_put_contents(
    $solicitudesPath,
    json_encode($logRecord, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n",
    FILE_APPEND | LOCK_EX
) !== false;

// 1. Notificar a GoDaddy Inbox (si está activo y disponible)
$inboxDelivered = false;
$inboxCfg = is_array($cfg['godaddy_inbox'] ?? null) ? $cfg['godaddy_inbox'] : [];
if (!empty($inboxCfg['enabled']) && !empty($inboxCfg['brand_id']) && function_exists('curl_init')) {
    $brandId    = (string)$inboxCfg['brand_id'];
    $categoryId = (int)($inboxCfg['category_id'] ?? 91596521);
    $inboxUrl   = "https://{$brandId}.reamaze.godaddy.com/api/v2/contact";

    $inboxPayload = [
        'conversation' => [
            'message'     => ['body' => "[Ref: {$reference}]\n" . $msg],
            'category_id' => $categoryId,
            'user'        => ['email' => $email, 'name' => $name],
            'data'        => [
                '__gd_contact_form_title' => 'solicitud-pieza',
                'Referencia'              => $reference,
                'Marca del vehículo'      => $marca,
                'Modelo'                  => $modelo,
                'Año'                     => $anio,
                'Tipo de pieza'           => $tipo,
                'Teléfono'                => $telefono,
                '__gd_type'               => 'contact',
                '__gd_override_email'     => $companyEmail,
            ],
        ],
    ];

    $ch = curl_init($inboxUrl);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => [
            'Content-Type: application/json',
            'X-Airo-Contact-Form: true',
        ],
        CURLOPT_POSTFIELDS     => json_encode($inboxPayload, JSON_UNESCAPED_UNICODE),
        CURLOPT_TIMEOUT        => 10,
    ]);
    $resp = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($resp !== false && $code >= 200 && $code < 300) {
        $inboxDelivered = true;
    }
}

// 2. Enviar notificación a la empresa (info@puntacanadamotors.com) vía PHPMailer
$vehSummary = trim("{$marca} {$modelo}" . ($anio !== '' ? " ({$anio})" : ''));
$eRef   = htmlspecialchars($reference, ENT_QUOTES, 'UTF-8');
$eName  = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
$eEmail = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
$eTel   = htmlspecialchars($telefono, ENT_QUOTES, 'UTF-8');
$eTipo  = htmlspecialchars($tipo, ENT_QUOTES, 'UTF-8');
$eVeh   = htmlspecialchars($vehSummary !== '' ? $vehSummary : 'No especificado', ENT_QUOTES, 'UTF-8');
$eMsg   = nl2br(htmlspecialchars($msg, ENT_QUOTES, 'UTF-8'));

$companySubject = "Solicitud [{$reference}]: " . ($tipo !== '' ? "{$tipo} — " : '') . ($vehSummary !== '' ? $vehSummary : $name);
$companyText = implode("\r\n", [
    "Nueva solicitud recibida en {$siteDomain}",
    "Referencia: {$reference}",
    "----------------------------------------",
    "Cliente: {$name}",
    "Teléfono: {$telefono}",
    "Correo: {$email}",
    "Tipo de pieza: {$tipo}",
    "Vehículo: " . ($vehSummary !== '' ? $vehSummary : 'No especificado'),
    "",
    "Descripción:",
    $msg,
]);
$companyHtml = <<<HTML
<div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;color:#0f172a;line-height:1.5">
  <div style="background:#070F1E;color:#ffffff;padding:18px 22px;border-bottom:3px solid #C6102E">
    <p style="margin:0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#cbd5e1">Nueva Solicitud Técnica</p>
    <h2 style="margin:4px 0 0;font-size:20px">Referencia: {$eRef}</h2>
  </div>
  <div style="padding:20px 22px;border:1px solid #e2e8f0;border-top:0">
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:6px 0;color:#64748b;width:140px">Cliente:</td><td style="padding:6px 0;font-weight:600">{$eName}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Teléfono:</td><td style="padding:6px 0">{$eTel}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Correo:</td><td style="padding:6px 0"><a href="mailto:{$eEmail}">{$eEmail}</a></td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Tipo de pieza:</td><td style="padding:6px 0;font-weight:600">{$eTipo}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Vehículo:</td><td style="padding:6px 0;font-weight:600">{$eVeh}</td></tr>
    </table>
    <hr style="border:0;border-top:1px solid #e2e8f0;margin:16px 0">
    <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;color:#64748b">Descripción enviada por el cliente</p>
    <p style="margin:0;font-size:14px;background:#f8fafc;padding:12px;border-radius:4px">{$eMsg}</p>
  </div>
</div>
HTML;

$companyMailDelivered = pcm_send_email(
    $companyEmail,
    'Punta Canada Motors',
    $companySubject,
    $companyHtml,
    $companyText,
    $email,
    $name
);

// Si ningún canal pudo avisar a la empresa, informar con transparencia para ofrecer WhatsApp/correo directo (7.4)
if (!$inboxDelivered && !$companyMailDelivered) {
    contact_out(502, [
        'success' => false,
        'error'   => 'No fue posible entregar el mensaje automáticamente desde este servidor. Puede enviar sus datos con un clic por WhatsApp o correo electrónico.',
    ]);
}

// 3. Enviar confirmación automática al cliente (si falla, igual ya quedó guardado y notificada la empresa — 7.2)
$waWithRef = $whatsappUrl . '?text=' . rawurlencode("Hola Punta Canada Motors, consulto por mi solicitud {$reference} ({$tipo} — {$vehSummary}).");
$eWaUrl    = htmlspecialchars($waWithRef, ENT_QUOTES, 'UTF-8');
$eWaDisp   = htmlspecialchars($whatsappDisplay, ENT_QUOTES, 'UTF-8');
$eCompMail = htmlspecialchars($companyEmail, ENT_QUOTES, 'UTF-8');
$eSiteUrl  = htmlspecialchars($siteUrl, ENT_QUOTES, 'UTF-8');
$eMarca    = htmlspecialchars($marca !== '' ? $marca : '—', ENT_QUOTES, 'UTF-8');
$eModelo   = htmlspecialchars($modelo !== '' ? $modelo : '—', ENT_QUOTES, 'UTF-8');
$eAnio     = htmlspecialchars($anio !== '' ? $anio : '—', ENT_QUOTES, 'UTF-8');

$customerSubject = 'Recibimos su solicitud – Punta Canada Motors';
$customerText = implode("\r\n", [
    "Hola {$name},",
    "",
    "Recibimos su solicitud en Punta Canada Motors.",
    "Número de referencia: {$reference}",
    "",
    "Resumen de su solicitud:",
    "- Pieza solicitada: " . ($tipo !== '' ? $tipo : '—'),
    "- Marca: " . ($marca !== '' ? $marca : '—'),
    "- Modelo: " . ($modelo !== '' ? $modelo : '—'),
    "- Año: " . ($anio !== '' ? $anio : '—'),
    "- Descripción: {$msg}",
    "",
    "Nuestro equipo revisará su solicitud y le responderá por correo o WhatsApp.",
    "",
    "Canales directos de contacto:",
    "- WhatsApp: {$whatsappDisplay} ({$waWithRef})",
    "- Correo electrónico: {$companyEmail}",
    "- Sitio web: {$siteUrl}",
    "",
    "Punta Canada Motors",
]);

$customerHtml = <<<HTML
<div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6">
  <div style="background:#070F1E;color:#ffffff;padding:22px 24px;border-bottom:3px solid #C6102E">
    <p style="margin:0;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#cbd5e1">Punta Canada Motors</p>
    <h1 style="margin:6px 0 0;font-size:20px;font-weight:700">Recibimos su solicitud</h1>
  </div>
  <div style="padding:24px;border:1px solid #e2e8f0;border-top:0;background:#ffffff">
    <p style="margin:0 0 14px">Hola <strong>{$eName}</strong>,</p>
    <p style="margin:0 0 16px">Hemos registrado los datos de su consulta con el siguiente número de referencia:</p>
    <div style="background:#f1f5f9;border-left:4px solid #C6102E;padding:12px 16px;margin:0 0 20px">
      <span style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;display:block">Número de referencia</span>
      <strong style="font-family:Consolas,monospace;font-size:18px;color:#070F1E">{$eRef}</strong>
    </div>

    <p style="margin:0 0 8px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:600">Resumen de lo solicitado</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px">
      <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9;color:#64748b;width:130px">Pieza:</td><td style="padding:6px 0;border-bottom:1px solid #f1f5f9;font-weight:600">{$eTipo}</td></tr>
      <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9;color:#64748b">Marca:</td><td style="padding:6px 0;border-bottom:1px solid #f1f5f9">{$eMarca}</td></tr>
      <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9;color:#64748b">Modelo:</td><td style="padding:6px 0;border-bottom:1px solid #f1f5f9">{$eModelo}</td></tr>
      <tr><td style="padding:6px 0;border-bottom:1px solid #f1f5f9;color:#64748b">Año:</td><td style="padding:6px 0;border-bottom:1px solid #f1f5f9">{$eAnio}</td></tr>
    </table>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:4px;padding:12px 14px;font-size:13px;margin-bottom:20px">
      <strong style="display:block;font-size:11px;text-transform:uppercase;color:#64748b;margin-bottom:4px">Descripción</strong>
      {$eMsg}
    </div>

    <p style="margin:0 0 20px;font-size:14px;color:#1e293b">
      Nuestro equipo revisará su solicitud y le responderá por correo o WhatsApp.
    </p>

    <div style="padding-top:16px;border-top:1px solid #e2e8f0;font-size:13px">
      <p style="margin:0 0 10px;font-weight:600;color:#070F1E">Contacto directo:</p>
      <p style="margin:0 0 6px">WhatsApp: <a href="{$eWaUrl}" style="color:#C6102E;font-weight:600;text-decoration:none">{$eWaDisp}</a></p>
      <p style="margin:0 0 6px">Correo: <a href="mailto:{$eCompMail}" style="color:#070F1E;text-decoration:underline">{$eCompMail}</a></p>
      <p style="margin:0">Web: <a href="{$eSiteUrl}" style="color:#64748b;text-decoration:none">{$siteDomain}</a></p>
    </div>
  </div>
</div>
HTML;

$confirmationSent = pcm_send_email(
    $email,
    $name,
    $customerSubject,
    $customerHtml,
    $customerText,
    $companyEmail,
    'Punta Canada Motors'
);

contact_out(200, [
    'success'          => true,
    'reference'        => $reference,
    'confirmationSent' => $confirmationSent,
    'saved'            => $savedLocally,
]);
