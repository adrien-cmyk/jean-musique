<?php
/* ============================================================================
   Envoi du formulaire de contact — site Jean Darbellay
   Envoie un email à l'adresse ci-dessous. Répond en JSON {ok:true|false}.
   Le script front (main.js) bascule automatiquement sur le client mail de
   l'internaute si l'envoi serveur échoue.
   ============================================================================ */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

/* Adresse de réception (modifiable). */
const MAIL_TO = 'jeandarbellay@gmail.com';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['ok'=>false]); exit; }

/* Anti-spam : champ piège invisible rempli => on ignore silencieusement. */
if (!empty($_POST['website'])) { echo json_encode(['ok'=>true]); exit; }

$subject = trim((string)($_POST['_subject'] ?? 'Message — site Jean Darbellay'));
$subject = preg_replace('/[\r\n]+/', ' ', $subject);

/* Corps : toutes les paires clé/valeur sauf champs techniques. */
$lines = [];
$replyTo = '';
foreach ($_POST as $k => $v) {
    if (in_array($k, ['_subject','website'], true)) continue;
    if (is_array($v)) $v = implode(', ', $v);
    $v = trim((string)$v);
    if ($v === '') continue;
    if (stripos($k, 'email') !== false && filter_var($v, FILTER_VALIDATE_EMAIL)) $replyTo = $v;
    $lines[] = ucfirst($k) . " : " . $v;
}
$body = "Nouveau message depuis le site jeandarbellay.ch\n\n" . implode("\n", $lines) . "\n";

$headers = [];
$headers[] = 'From: Site Jean Darbellay <no-reply@jeandarbellay.ch>';
if ($replyTo) $headers[] = 'Reply-To: ' . $replyTo;
$headers[] = 'Content-Type: text/plain; charset=UTF-8';
$headers[] = 'MIME-Version: 1.0';

$ok = @mail(MAIL_TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, implode("\r\n", $headers));

echo json_encode(['ok' => (bool)$ok]);
