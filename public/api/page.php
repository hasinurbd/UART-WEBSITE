<?php
/* Serves index.html for every page of the site, with that page's own title, description and
   picture filled in, so that links shared on Facebook, WhatsApp or in a search look right. */
declare(strict_types=1);
ini_set('display_errors', '0');

require __DIR__ . '/lib.php';
require __DIR__ . '/content.php';

$path = '/' . trim(rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/'), '/');
if ($path === '/index.html') $path = '/';
$host = preg_match('/^[a-z0-9.:-]+$/i', $_SERVER['HTTP_HOST'] ?? '') ? $_SERVER['HTTP_HOST'] : 'localhost';
$base = (secure() ? 'https' : 'http') . "://$host";
$html = file_get_contents(config('root') . '/index.html');

try {
    $c = content();
    $picture = fn ($p) => is_string($p) && preg_match('/\.(webp|jpe?g|png)$/i', $p) ? $p : '';
    $home = $c->hero_section->subheadline;
    $label = fn ($href) => current(array_filter($c->navigation->primary_links, fn ($l) => $l->href === $href))->label ?? '';

    // address => [title, description, picture]
    $pages = [
        '/' => ['', $home, ''], '/admin' => ['Dashboard', '', ''],
        '/projects' => [$c->projects_section->title, $c->projects_section->subtitle, ''],
        '/advisors' => [$label('/advisors'), $c->advisors_section->subtitle, ''],
        '/team' => [$label('/team'), $c->team_section->subtitle, $picture($c->who_we_are_section->image)],
        '/join' => [$label('/join'), $c->join_section->description, ''],
        '/blog' => [$c->blog_section->title, $c->blog_section->subtitle, ''],
        '/news' => [$c->news_section->title, $c->news_section->subtitle, ''],
        '/contact' => [$label('/contact'), $c->contact_info->address, ''],
        '/sponsor' => [$label('/sponsor'), $c->sponsors_section->partner_description, ''],
        '/gallery' => [$c->gallery_section->title, $c->gallery_section->subtitle, $picture($c->gallery_section->items[0]->image ?? '')],
    ];
    foreach ($c->projects_section->projects as $p) $pages["/projects/$p->slug"] = [$p->name, $p->description, $picture($p->image)];
    foreach ($c->blog_section->posts as $p) $pages["/blog/$p->slug"] = [$p->title, $p->excerpt, $picture($p->image)];
    foreach ($c->news_and_blog as $n) $pages["/news/$n->slug"] = [$n->title, $n->content, $picture($n->image)];
    foreach ($c->legal_pages as $l) $pages["/$l->slug"] = [$l->title, $l->body, ''];

    if ($path === '/sitemap.xml') {
        header('Content-Type: application/xml; charset=utf-8');
        echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
        foreach (array_keys($pages) as $p) if ($p !== '/admin') echo '  <url><loc>' . htmlspecialchars($base . $p) . "</loc></url>\n";
        echo "</urlset>\n";
        exit;
    }

    $admin = $path === '/admin' || str_starts_with($path, '/admin/');
    $page = $pages[$admin ? '/admin' : $path] ?? null;
    if (!$page) http_response_code(404);
    [$title, $about, $image] = $page ?? ['Page not found', '', ''];
    $e = fn ($s) => htmlspecialchars(trim(preg_replace('/\s+/', ' ', $s)), ENT_QUOTES | ENT_SUBSTITUTE);
    $full = $title === '' ? $c->site_meta->brand_name : "$title | {$c->site_meta->short_name}";
    $about = mb_strimwidth(trim(preg_replace('/\s+/', ' ', strip_tags($about ?: $home))), 0, 200, '…');
    $image = $image ?: ($picture($c->projects_section->projects[0]->image ?? '') ?: '/media/uart-badge.webp');
    if (!preg_match('~^https?://~', $image)) $image = $base . $image;
    $meta = "<title>{$e($full)}</title>\n    <meta name=\"description\" content=\"{$e($about)}\" />"
        . ($admin || !$page ? "\n    <meta name=\"robots\" content=\"noindex\" />" : "\n    <link rel=\"canonical\" href=\"{$e($base . $path)}\" />"
        . "\n    <meta property=\"og:type\" content=\"" . (preg_match('~^/(blog|news)/~', $path) ? 'article' : 'website') . '" />'
        . "\n    <meta property=\"og:site_name\" content=\"{$e($c->site_meta->brand_name)}\" />\n    <meta property=\"og:title\" content=\"{$e($title ?: $full)}\" />"
        . "\n    <meta property=\"og:description\" content=\"{$e($about)}\" />\n    <meta property=\"og:url\" content=\"{$e($base . $path)}\" />"
        . "\n    <meta property=\"og:image\" content=\"{$e($image)}\" />\n    <meta name=\"twitter:card\" content=\"summary_large_image\" />");
    $html = preg_replace_callback('/<!--meta-->.*?<!--\/meta-->/s', fn () => $meta, $html, 1);
} catch (Throwable $error) {
    error_log('UART site: ' . $error->getMessage()); // the page still works with its built-in title
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');
echo $html;
