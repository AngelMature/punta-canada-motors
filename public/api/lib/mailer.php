<?php
/**
 * Punta Canada Motors — Envío de correos con PHPMailer (SMTP autenticado o respaldo mail() del dominio real).
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'mailer.php') {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . '/PHPMailer/Exception.php';
require_once __DIR__ . '/PHPMailer/PHPMailer.php';
require_once __DIR__ . '/PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception as MailException;

/**
 * Envía un correo usando la cuenta corporativa real configurada en api/config.php.
 * Intenta primero SMTP autenticado si está habilitado; si no está activo o falla la conexión local,
 * intenta el transporte nativo del servidor manteniendo el remitente real del dominio (SPF alineado).
 */
function pcm_send_email(
    string $toEmail,
    string $toName,
    string $subject,
    string $htmlBody,
    string $textBody,
    ?string $replyToEmail = null,
    ?string $replyToName = null
): bool {
    $cfg = pcm_load_config();
    $fromEmail = pcm_clean_line((string)($cfg['company_email'] ?? 'info@puntacanadamotors.com'), 120);
    $fromName  = pcm_clean_line((string)($cfg['from_name'] ?? 'Punta Canada Motors'), 80);
    $toEmail   = pcm_clean_line($toEmail, 120);
    $toName    = pcm_clean_line($toName, 80);

    if ($toEmail === '' || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $smtp = is_array($cfg['smtp'] ?? null) ? $cfg['smtp'] : [];
    $useSmtp = !empty($smtp['enabled']) && !empty($smtp['host']);

    $attempts = $useSmtp ? ['smtp', 'mail'] : ['mail'];

    foreach ($attempts as $transport) {
        try {
            $mail = new PHPMailer(true);
            $mail->CharSet = PHPMailer::CHARSET_UTF8;
            $mail->Encoding = PHPMailer::ENCODING_BASE64;

            if ($transport === 'smtp') {
                $mail->isSMTP();
                $mail->Host = (string)$smtp['host'];
                $mail->Port = (int)($smtp['port'] ?? 465);
                $mail->Timeout = (int)($smtp['timeout'] ?? 12);
                $enc = strtolower(trim((string)($smtp['encryption'] ?? '')));
                if ($enc === 'ssl' || $enc === 'smtps') {
                    $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
                } elseif ($enc === 'tls' || $enc === 'starttls') {
                    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
                } else {
                    $mail->SMTPSecure = '';
                    $mail->SMTPAutoTLS = false;
                }

                $user = (string)($smtp['username'] ?? '');
                $pass = (string)($smtp['password'] ?? '');
                if ($user !== '' && $pass !== '') {
                    $mail->SMTPAuth = true;
                    $mail->Username = $user;
                    $mail->Password = $pass;
                } else {
                    $mail->SMTPAuth = false;
                }
            } else {
                if (!function_exists('mail')) {
                    continue;
                }
                $mail->isMail();
            }

            $mail->Sender = $fromEmail;
            $mail->setFrom($fromEmail, $fromName);
            $mail->addAddress($toEmail, $toName);

            if ($replyToEmail !== null && $replyToEmail !== '') {
                $cleanReply = pcm_clean_line($replyToEmail, 120);
                if (filter_var($cleanReply, FILTER_VALIDATE_EMAIL)) {
                    $mail->addReplyTo($cleanReply, pcm_clean_line((string)$replyToName, 80));
                }
            } else {
                $mail->addReplyTo($fromEmail, $fromName);
            }

            $mail->isHTML(true);
            $mail->Subject = pcm_clean_line($subject, 180);
            $mail->Body    = $htmlBody;
            $mail->AltBody = $textBody;

            if ($mail->send()) {
                return true;
            }
        } catch (MailException|\Throwable $e) {
            // Intentar el siguiente transporte disponible sin exponer credenciales en pantalla
            continue;
        }
    }

    return false;
}
