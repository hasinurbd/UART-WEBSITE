<?php
/* Does for PHP's built-in server what .htaccess does on a real one. Used by `npm run server` and `npm start`. */
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
$root = $_SERVER['DOCUMENT_ROOT'];
if (str_starts_with($path, '/api/')) {
    require "$root/api/index.php";
    return true;
}
if (str_starts_with($path, '/uploads/') && ($dir = getenv('UART_UPLOADS_DIR'))) {
    $file = realpath($dir . substr($path, 8));
    if (!$file || !str_starts_with($file, realpath($dir) . '/') || !preg_match('/\.(webp|mp4|webm|pdf)$/', $file)) {
        http_response_code(404);
        return true;
    }
    header('Content-Type: ' . mime_content_type($file));
    header('Content-Length: ' . filesize($file));
    readfile($file);
    return true;
}
if ($path !== '/' && $path !== '/index.html' && is_file($root . $path) && !preg_match('~/\.|^/data/~', $path)) return false;
if (preg_match('~^/(assets|media|uploads|data)/~', $path)) {
    http_response_code(404);
    return true;
}
require "$root/api/page.php";
