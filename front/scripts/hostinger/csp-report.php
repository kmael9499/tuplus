<?php
/* Recibe los avisos de la Content-Security-Policy (algo que el navegador bloqueó) y los anota en
   csp-report.log, un nivel por encima de la carpeta pública: no se puede abrir desde internet.
   El archivo no pasa de ~2 MB (el actual y el anterior). No se guardan IP ni parámetros de las direcciones. */
const MAX_CUERPO = 8192;
const MAX_REGISTRO = 1048576;

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    exit;
}
$cuerpo = (string) file_get_contents('php://input', false, null, 0, MAX_CUERPO + 1);
if (strlen($cuerpo) > MAX_CUERPO) {
    http_response_code(413);
    exit;
}
$datos = json_decode($cuerpo, true);
$aviso = is_array($datos) ? ($datos['csp-report'] ?? null) : null;
if (!is_array($aviso)) {
    http_response_code(400);
    exit;
}
$linea = ['fecha' => gmdate('c')];
foreach (['document-uri', 'violated-directive', 'blocked-uri', 'source-file', 'line-number'] as $campo) {
    if (isset($aviso[$campo]) && is_scalar($aviso[$campo])) {
        $linea[$campo] = substr(preg_replace('/[?#].*$/s', '', (string) $aviso[$campo]), 0, 300);
    }
}
$carpeta = dirname(rtrim($_SERVER['DOCUMENT_ROOT'] ?? __DIR__, '/'));
$archivo = $carpeta . '/csp-report.log';
if (is_file($archivo) && filesize($archivo) > MAX_REGISTRO) {
    rename($archivo, $carpeta . '/csp-report.old.log');
}
if (file_put_contents($archivo, json_encode($linea, JSON_INVALID_UTF8_SUBSTITUTE) . "\n", FILE_APPEND | LOCK_EX) === false) {
    error_log('csp-report: no se pudo escribir ' . $archivo);
}
http_response_code(204);
