<?php
/**
 * Punta Canada Motors — Configuración privada del servidor (GoDaddy Apache + PHP).
 *
 * IMPORTANTE:
 * - Este archivo está bloqueado desde el navegador mediante .htaccess y validación directa.
 * - Cambie 'admin_password' antes de usar el panel /admin en producción.
 * - Complete 'smtp' con la clave de su buzón real info@puntacanadamotors.com para envío SMTP autenticado.
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'config.php') {
    http_response_code(403);
    exit('Forbidden');
}

return [
    // =========================================================================
    // 1. CONTRASEÑA DEL PANEL /admin (OBLIGATORIO CAMBIARLA EN GODADDY)
    // Reemplace 'CAMBIAR_CLAVE_EN_GODADDY' por su contraseña privada (mín. 10 caracteres).
    // Mientras conserve el valor inicial o esté vacía, el acceso a /admin permanecerá deshabilitado.
    // También puede colocar un hash bcrypt generado con password_hash(..., PASSWORD_DEFAULT).
    // =========================================================================
    'admin_password' => 'CAMBIAR_CLAVE_EN_GODADDY',

    // =========================================================================
    // 2. IDENTIDAD Y DOMINIO OFICIAL
    // =========================================================================
    'site_name'        => 'Punta Canada Motors',
    'site_domain'      => 'puntacanadamotors.com',
    'site_url'         => 'https://puntacanadamotors.com',
    'company_email'    => 'info@puntacanadamotors.com',
    'from_name'        => 'Punta Canada Motors',
    'whatsapp_number'  => '18192121666',
    'whatsapp_display' => '+1 (819) 212-1666',
    'whatsapp_url'     => 'https://wa.me/18192121666',

    // =========================================================================
    // 3. CORREO SMTP AUTENTICADO (PHPMailer)
    // Active 'enabled' => true y coloque la contraseña real del buzón info@puntacanadamotors.com:
    // - Correo cPanel GoDaddy local: host 'localhost' (puerto 25, encryption '') o 'mail.puntacanadamotors.com' (puerto 465, 'ssl')
    // - Microsoft 365 (GoDaddy Email): host 'smtp.office365.com', puerto 587, encryption 'tls'
    // - GoDaddy Workspace Email: host 'smtpout.secureserver.net', puerto 465, encryption 'ssl'
    // Si 'enabled' es false, el sistema usa el transporte de correo local del servidor con remitente real info@puntacanadamotors.com.
    // =========================================================================
    'smtp' => [
        'enabled'    => false,
        'host'       => 'mail.puntacanadamotors.com',
        'port'       => 465,
        'encryption' => 'ssl', // 'ssl' (puerto 465), 'tls' (puerto 587) o '' (sin cifrado en localhost:25)
        'username'   => 'info@puntacanadamotors.com',
        'password'   => '',
        'timeout'    => 12,
    ],

    // =========================================================================
    // 4. BUZÓN GODADDY INBOX (OPCIONAL / RESPALDO)
    // =========================================================================
    'godaddy_inbox' => [
        'enabled'     => true,
        'brand_id'    => 'a4b3f890-e412-42e2-b7d6-a924ad8f51fd',
        'category_id' => 91596521,
    ],

    // =========================================================================
    // 5. SAL SECRETA INTERNA PARA HASH ANÓNIMO DE LÍMITES POR IP
    // =========================================================================
    'rate_limit_salt' => 'pcm-rl-v1-puntacanadamotors',
];
