<?php
/* Pictures and files sent from the dashboard. Pictures are redrawn as WebP, which shrinks them
   and drops hidden data such as the place a photo was taken. */
declare(strict_types=1);

const MAX_SIDE = 2000;
const MAX_PIXELS = 60_000_000;
const FILE_TYPES = ['video/mp4' => 'mp4', 'video/webm' => 'webm', 'application/pdf' => 'pdf'];
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function storeUpload(?array $file, array $user): array
{
    $max = ini_get('upload_max_filesize');
    if (!$file || in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) throw new Problem("That file is too large for this server, which accepts up to $max. Put long videos on YouTube instead.", 413);
    if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) throw new Problem('The upload was interrupted. Try again.');

    $type = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $isImage = in_array($type, IMAGE_TYPES, true);
    if (!$isImage && !isset(FILE_TYPES[$type])) throw new Problem('Use a JPG, PNG, WebP or GIF picture, an MP4 or WebM video, or a PDF.', 415);

    $month = gmdate('Y-m');
    $dir = config('uploads_dir') . "/$month";
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) throw new Problem('The server cannot write to its uploads folder.', 500);
    $label = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower(pathinfo($file['name'], PATHINFO_FILENAME))), '-');
    $name = (substr($label, 0, 40) ?: 'file') . '-' . bin2hex(random_bytes(5)) . '.' . ($isImage ? 'webp' : FILE_TYPES[$type]);

    $size = $isImage ? redraw($file['tmp_name'], $type, "$dir/$name") : null;
    if (!$isImage && !move_uploaded_file($file['tmp_name'], "$dir/$name")) throw new Problem('The server could not keep the file.', 500);
    @chmod("$dir/$name", 0644);

    $entry = ['url' => "/uploads/$month/$name", 'name' => mb_substr(basename($file['name']), 0, 120), 'type' => $isImage ? 'image' : explode('/', $type)[0], 'bytes' => filesize("$dir/$name"), 'width' => $size[0] ?? null, 'height' => $size[1] ?? null, 'added' => gmdate('c'), 'by' => $user['name']];
    return Store::update('media', fn ($all) => [[$entry, ...$all], $entry]);
}

/** Turns a picture upright, fits it into MAX_SIDE and saves it as WebP. Returns its size. */
function redraw(string $from, string $type, string $to): array
{
    [$w, $h] = @getimagesize($from) ?: throw new Problem('That picture is damaged or not really a picture.');
    if ($w * $h > MAX_PIXELS) throw new Problem('That picture is too large. Make it smaller than 60 megapixels.', 413);
    @ini_set('memory_limit', '512M');
    $image = @match ($type) { 'image/jpeg' => imagecreatefromjpeg($from), 'image/png' => imagecreatefrompng($from), 'image/webp' => imagecreatefromwebp($from), 'image/gif' => imagecreatefromgif($from) };
    if (!$image) throw new Problem('That picture is damaged or not really a picture.');

    // Scale first, so that turning needs less memory
    $scale = min(1, MAX_SIDE / max($w, $h));
    $canvas = imagecreatetruecolor(max(1, (int) round($w * $scale)), max(1, (int) round($h * $scale)));
    imagealphablending($canvas, false);
    imagesavealpha($canvas, true);
    imagecopyresampled($canvas, $image, 0, 0, 0, 0, imagesx($canvas), imagesy($canvas), $w, $h);
    if ($type === 'image/jpeg' && function_exists('exif_read_data')) {
        $turn = [3 => 180, 6 => -90, 8 => 90][@exif_read_data($from)['Orientation'] ?? 1] ?? 0;
        if ($turn) $canvas = imagerotate($canvas, $turn, 0);
    }
    if (!imagewebp($canvas, $to, 84)) throw new Problem('The server could not save the picture.', 500);
    return [imagesx($canvas), imagesy($canvas)];
}

function removeUpload(string $url): void
{
    if (str_contains(json_encode(content(), JSON_FLAGS), "\"$url\"") || str_contains(json_encode(content(), JSON_FLAGS), "($url)")) throw new Problem('This file is used on the website. Replace it there first.', 409);
    $known = Store::update('media', fn ($all) => [array_values(array_filter($all, fn ($m) => $m['url'] !== $url)), in_array($url, array_column($all, 'url'), true)]);
    if (!$known) throw new Problem('That file is not in the library.', 404);
    // Only listed files get here, so the path is one this server made itself
    @unlink(config('uploads_dir') . substr($url, strlen('/uploads')));
}
