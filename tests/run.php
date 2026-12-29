<?php
/* Starts the backend with an empty data folder and talks to it like a browser would. Run: npm test */
declare(strict_types=1);

$root = dirname(__DIR__);
$tmp = sys_get_temp_dir() . '/uart-test-' . bin2hex(random_bytes(4));
mkdir("$tmp/site/api", 0755, true);
foreach (glob("$root/public/api/*.php") as $f) if (!str_ends_with($f, '/config.php')) copy($f, "$tmp/site/api/" . basename($f));
copy("$root/src/data/siteData.json", "$tmp/site/api/seed.json");
copy("$root/index.html", "$tmp/site/index.html");
$port = random_int(20000, 40000);
$env = ['UART_DATA_DIR' => "$tmp/data", 'UART_UPLOADS_DIR' => "$tmp/uploads", 'PATH' => getenv('PATH')];
$server = proc_open([PHP_BINARY, '-S', "127.0.0.1:$port", '-t', "$tmp/site", "$root/scripts/router.php"], [['file', '/dev/null', 'r'], ['file', "$tmp/log", 'a'], ['file', "$tmp/log", 'a']], $pipes, $tmp, $env);
for ($i = 0; $i < 50 && !@fsockopen('127.0.0.1', $port); $i++) usleep(100000);

$cookies = [];
$csrf = '';
$ran = $failed = 0;

function call(string $method, string $path, mixed $body = null, array $headers = [], string $who = 'main'): array
{
    global $port, $cookies, $csrf;
    $curl = curl_init("http://127.0.0.1:$port$path");
    if (is_array($body) && isset($body['file']) && $body['file'] instanceof CURLFile) $send = $body;
    else { $send = $body === null ? null : (is_string($body) ? $body : json_encode($body)); $headers[] = 'Content-Type: application/json'; }
    if ($who === 'main' && $csrf) $headers[] = "X-CSRF-Token: $csrf";
    if (isset($cookies[$who])) $headers[] = 'Cookie: ' . $cookies[$who];
    curl_setopt_array($curl, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_HTTPHEADER => $headers, CURLOPT_USERAGENT => 'Mozilla/5.0 test', CURLOPT_PROXY => '']);
    if ($send !== null) curl_setopt($curl, CURLOPT_POSTFIELDS, $send);
    $raw = curl_exec($curl);
    $size = curl_getinfo($curl, CURLINFO_HEADER_SIZE);
    $head = substr($raw, 0, $size);
    if (preg_match_all('/^Set-Cookie: (uart_admin=[^;]+)/mi', $head, $m)) $cookies[$who] = end($m[1]);
    return ['status' => curl_getinfo($curl, CURLINFO_RESPONSE_CODE), 'head' => $head, 'text' => substr($raw, $size), 'json' => json_decode(substr($raw, $size), true)];
}

function test(string $name, callable $work): void
{
    global $ran, $failed;
    $ran++;
    try { $work(); echo "  ok    $name\n"; } catch (Throwable $e) { $failed++; echo "  FAIL  $name\n        {$e->getMessage()} (line {$e->getLine()})\n"; }
}

function same(mixed $want, mixed $got, string $what = ''): void
{
    if ($want !== $got) throw new Exception("$what expected " . json_encode($want) . ', got ' . substr(json_encode($got), 0, 300));
}

function edit(callable $change): array
{
    $now = json_decode(call('GET', '/api/admin/content')['text']);
    $change($now->content);
    return call('PUT', '/api/admin/content', json_encode(['content' => $now->content, 'version' => $now->version]));
}

$seed = json_decode(file_get_contents("$root/src/data/siteData.json"), true);

test('visitors get the built-in content', function () use ($seed) {
    $r = call('GET', '/api/content');
    same(200, $r['status']);
    same($seed['site_meta'], $r['json']['site_meta']);
    preg_match('/ETag: (\S+)/i', $r['head'], $m);
    same(304, call('GET', '/api/content', null, ["If-None-Match: $m[1]"])['status'], 'unchanged content');
});

test('the dashboard is closed until someone signs in', function () {
    foreach (['GET /overview', 'GET /content', 'PUT /content', 'GET /messages', 'POST /media', 'GET /users', 'PUT /settings', 'GET /history'] as $x) {
        [$method, $path] = explode(' ', $x);
        same(401, call($method, "/api/admin$path", $method === 'GET' ? null : [])['status'], $x);
    }
});

test('first setup needs the code from the server', function () use ($tmp) {
    global $csrf;
    same(true, call('GET', '/api/session')['json']['setup']);
    $new = ['name' => 'Test Lead', 'username' => 'Lead', 'password' => 'correct horse 42'];
    same(403, call('POST', '/api/setup', ['code' => 'AAAA-BBBB-CCCC-DDDD'] + $new)['status'], 'wrong code');
    $code = trim(explode("\n", file_get_contents("$tmp/data/setup-code.php"))[1]);
    same(400, call('POST', '/api/setup', ['code' => $code, 'password' => 'short'] + $new)['status'], 'weak password');
    $r = call('POST', '/api/setup', ['code' => $code] + $new);
    same(200, $r['status']);
    same('lead', $r['json']['user']['username']);
    $csrf = $r['json']['csrf'];
    same(409, call('POST', '/api/setup', ['code' => $code] + $new)['status'], 'second setup');
    same(true, str_contains($r['head'], 'HttpOnly') && str_contains($r['head'], 'SameSite=Strict'), 'cookie flags');
});

test('requests need the page token and must come from this site', function () {
    global $csrf;
    [$keep, $csrf] = [$csrf, 'wrong'];
    same(403, call('PUT', '/api/admin/settings', ['google_maps_api_key' => ''])['status']);
    $csrf = $keep;
    same(403, call('PUT', '/api/admin/settings', ['google_maps_api_key' => ''], ['Origin: https://evil.example'])['status']);
});

test('an edit shows up on the website', function () {
    same(200, edit(fn ($c) => $c->hero_section->headline = 'Hello বাংলাদেশ')['status']);
    same('Hello বাংলাদেশ', call('GET', '/api/content')['json']['hero_section']['headline']);
});

test('empty groups stay groups', function () {
    same(200, edit(fn ($c) => $c->projects_section->projects[2]->specs = new stdClass())['status']);
    same(true, str_contains(call('GET', '/api/content')['text'], '"specs":{}'));
});

test('two people editing at once do not overwrite each other', function () {
    $old = json_decode(call('GET', '/api/admin/content')['text']);
    edit(fn ($c) => $c->hero_section->headline = 'First');
    same(409, call('PUT', '/api/admin/content', json_encode(['content' => $old->content, 'version' => $old->version]))['status']);
    same('First', call('GET', '/api/content')['json']['hero_section']['headline']);
});

test('content that would break the site is refused', function () {
    $bad = [
        'missing part' => function ($c) { unset($c->team_section); },
        'wrong kind' => fn ($c) => $c->hero_section->stats = 'none',
        'script address' => fn ($c) => $c->contact_info->maps_url = 'javascript:alert(1)',
        'script picture' => fn ($c) => $c->hero_section->hero_image = ['data:text/html,x'],
        'nothing in vision' => fn ($c) => $c->vision_section->items = [],
        'bad page address' => fn ($c) => $c->blog_section->posts[0]->slug = 'Has Spaces',
        'same page address' => fn ($c) => $c->news_and_blog[1]->slug = $c->news_and_blog[0]->slug,
    ];
    foreach ($bad as $what => $change) same(422, edit($change)['status'], $what);
    same('First', call('GET', '/api/content')['json']['hero_section']['headline']);
});

test('empty lists are fine where the page allows them', function () {
    same(200, edit(function ($c) { $c->projects_section->projects[1]->gallery = []; $c->timeline_section->items = []; })['status']);
});

test('content saved by an older site gets the new fields', function () use ($tmp, $seed) {
    $raw = file_get_contents("$tmp/data/content.php");
    [$guard, $json] = explode("\n", $raw, 2);
    $c = json_decode($json);
    unset($c->gallery_section, $c->blog_section->posts[0]->video);
    file_put_contents("$tmp/data/content.php", "$guard\n" . json_encode($c));
    $now = call('GET', '/api/content')['json'];
    same($seed['gallery_section'], $now['gallery_section']);
    same(['title' => '', 'url' => '', 'poster' => ''], $now['blog_section']['posts'][0]['video']);
    file_put_contents("$tmp/data/content.php", $raw);
});

test('an earlier version can be restored', function () use ($seed) {
    $all = call('GET', '/api/admin/history')['json']['versions'];
    same('Original content', end($all)['note']);
    same('Test Lead', $all[0]['by']);
    same(200, call('POST', "/api/admin/history/" . end($all)['id'], [])['status']);
    same($seed['hero_section']['headline'], call('GET', '/api/content')['json']['hero_section']['headline']);
    same(404, call('GET', '/api/admin/history/..%2F..%2Fusers')['status']);
});

test('pictures are resized, renamed and served', function () use ($tmp) {
    $image = imagecreatetruecolor(3000, 1500);
    imagejpeg($image, "$tmp/a.jpg");
    $r = call('POST', '/api/admin/media', ['file' => new CURLFile("$tmp/a.jpg", 'image/jpeg', '../../My Photo.php.jpg')]);
    same(201, $r['status'], $r['text']);
    same([2000, 1000], [$r['json']['width'], $r['json']['height']]);
    same(1, preg_match('~^/uploads/\d{4}-\d\d/my-photo-php-[a-f0-9]{10}\.webp$~', $r['json']['url']), $r['json']['url']);
    $got = call('GET', $r['json']['url']);
    same(200, $got['status']);
    same('WEBP', substr($got['text'], 8, 4));
    $url = $r['json']['url'];
    edit(fn ($c) => $c->who_we_are_section->image = $url);
    same(409, call('DELETE', '/api/admin/media', ['url' => $url])['status'], 'deleting a used picture');
    edit(fn ($c) => $c->who_we_are_section->image = '');
    same(200, call('DELETE', '/api/admin/media', ['url' => $url])['status']);
    same(404, call('GET', $url)['status']);
    same(404, call('DELETE', '/api/admin/media', ['url' => '/uploads/../data/users.php'])['status']);
});

test('other files are refused, whatever they are called', function () use ($tmp) {
    foreach (['x.php' => '<?php echo 1;', 'x.jpg' => '<?php echo 1;', 'x.svg' => '<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>', 'x.html' => '<!doctype html><script>1</script>'] as $name => $text) {
        file_put_contents("$tmp/$name", $text);
        same(415, call('POST', '/api/admin/media', ['file' => new CURLFile("$tmp/$name", 'image/jpeg', $name)])['status'], $name);
    }
});

test('messages reach the inbox; bots and floods do not', function () {
    $ok = ['type' => 'contact', 'name' => 'Rahim', 'email' => 'rahim@example.com', 'subject' => 'Visit', 'message' => "Hello\nthere"];
    same(422, call('POST', '/api/messages', ['email' => 'nope'] + $ok, [], 'guest')['status']);
    same(422, call('POST', '/api/messages', ['message' => ''] + $ok, [], 'guest')['status']);
    same(400, call('POST', '/api/messages', ['type' => 'other'] + $ok, [], 'guest')['status']);
    same(200, call('POST', '/api/messages', ['website' => 'spam'] + $ok, [], 'guest')['status']);
    for ($i = 0; $i < 5; $i++) same(201, call('POST', '/api/messages', $ok, [], 'guest')['status']);
    same(429, call('POST', '/api/messages', $ok, [], 'guest')['status']);
    $all = call('GET', '/api/admin/messages')['json']['messages'];
    same(5, count($all));
    same(200, call('PATCH', "/api/admin/messages/{$all[0]['id']}", ['read' => true])['status']);
    same(200, call('DELETE', "/api/admin/messages/{$all[1]['id']}", [])['status']);
    same(3, call('GET', '/api/admin/overview')['json']['unread']);
});

test('visits are counted per page', function () {
    foreach (['/', '/', '/team', '/admin/x', '/<script>'] as $p) call('POST', '/api/visits', ['path' => $p], [], 'guest');
    same([['/' => 2, '/team' => 1]], array_values(call('GET', '/api/admin/overview')['json']['visits']));
});

test('nothing private can be downloaded', function () use ($tmp) {
    foreach (['/data/users.php', '/data/messages.php', '/api/lib.php', '/api/seed.json', '/api/config.php', '/uploads/../data/users.php'] as $p) same(404, call('GET', $p, null, [], 'guest')['status'], $p);
    // Even when a server runs the data files directly
    same('', (string) shell_exec(PHP_BINARY . ' ' . escapeshellarg("$tmp/data/users.php")));
});

test('each page is served with its own title, and unknown ones as 404', function () use ($seed) {
    $p = $seed['projects_section']['projects'][0];
    $r = call('GET', "/projects/{$p['slug']}");
    same(200, $r['status']);
    same(true, str_contains($r['text'], "<title>{$p['name']} | UART</title>") && str_contains($r['text'], "{$p['image']}\""));
    same(404, call('GET', '/blog/nope')['status']);
    same(200, call('GET', '/index.html')['status']);
    same(200, call('GET', '/admin/blog')['status']);
    same(true, str_contains(call('GET', '/sitemap.xml')['text'], "/projects/{$p['slug']}</loc>"));
    edit(fn ($c) => $c->projects_section->projects[0]->name = '"><script>alert(1)</script>$1');
    $r = call('GET', "/projects/{$p['slug']}");
    same(false, str_contains($r['text'], '<script>alert'));
    edit(fn ($c) => $c->projects_section->projects[0]->name = $p['name']);
});

test('accounts: add, sign in, change password, remove', function () {
    global $csrf;
    same(201, call('POST', '/api/admin/users', ['name' => 'Second', 'username' => 'second', 'password' => 'another good one'])['status']);
    same(409, call('POST', '/api/admin/users', ['name' => 'Second', 'username' => 'SECOND', 'password' => 'another good one'])['status']);
    same(401, call('POST', '/api/login', ['username' => 'second', 'password' => 'wrong wrong'], [], 'second')['status']);
    same(200, call('POST', '/api/login', ['username' => 'Second', 'password' => 'another good one'], [], 'second')['status']);
    same(200, call('GET', '/api/admin/overview', null, [], 'second')['status']);
    call('POST', '/api/login', ['username' => 'lead', 'password' => 'correct horse 42'], [], 'other device');
    same(200, call('GET', '/api/admin/overview', null, [], 'other device')['status']);
    same(403, call('PUT', '/api/admin/password', ['current' => 'nope', 'password' => 'brand new password'])['status']);
    $r = call('PUT', '/api/admin/password', ['current' => 'correct horse 42', 'password' => 'brand new password']);
    same(200, $r['status']);
    $csrf = $r['json']['csrf'];
    same(401, call('GET', '/api/admin/overview', null, [], 'other device')['status'], 'other device after password change');
    $users = call('GET', '/api/admin/users')['json']['users'];
    same(false, str_contains(json_encode($users), 'hash'));
    same(400, call('DELETE', "/api/admin/users/{$users[0]['id']}", [])['status'], 'removing yourself');
    same(200, call('DELETE', "/api/admin/users/{$users[1]['id']}", [])['status']);
    same(401, call('GET', '/api/admin/overview', null, [], 'second')['status'], 'removed account');
});

test('the maps key is saved and checked', function () {
    same(400, call('PUT', '/api/admin/settings', ['google_maps_api_key' => 'x"><script>'])['status']);
    same(200, call('PUT', '/api/admin/settings', ['google_maps_api_key' => 'test_key_test_key_test_key'])['status']);
    same('test_key_test_key_test_key', call('GET', '/api/content')['json']['integrations']['google_maps_api_key']);
});

test('guessing passwords is slowed down, and signing out works', function () {
    same(200, call('POST', '/api/logout', [])['status']);
    same(401, call('GET', '/api/admin/overview')['status']);
    for ($i = 0; $i < 7; $i++) call('POST', '/api/login', ['username' => 'lead', 'password' => 'guess'], [], 'thief');
    same(429, call('POST', '/api/login', ['username' => 'lead', 'password' => 'brand new password'], [], 'thief')['status']);
});

proc_terminate($server);
proc_close($server);
$log = array_filter(file("$tmp/log"), fn ($l) => preg_match('/PHP (Warning|Fatal|Notice|Deprecated)|UART site/', $l));
if ($log) { $failed++; echo "  FAIL  the server logged problems\n" . implode('', array_slice($log, 0, 8)); }
exec('rm -rf ' . escapeshellarg($tmp));
echo "\n" . ($ran - min($failed, $ran)) . " of $ran passed\n";
exit($failed ? 1 : 0);
