<?php
/* The backend. Every address under /api/ arrives here (see .htaccess). */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');

require __DIR__ . '/lib.php';
require __DIR__ . '/content.php';
require __DIR__ . '/uploads.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = preg_replace('~^.*?/api(/index\.php)?~', '', rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: ''), 1);
$parts = explode('/', trim($path, '/'));

try {
    if (!in_array($method, ['GET', 'HEAD'], true)) requireSameSite();
    route($method === 'HEAD' ? 'GET' : $method, $parts);
} catch (Problem $e) {
    respond(['error' => $e->getMessage()] + $e->extra, $e->status);
} catch (Throwable $e) {
    error_log("UART site: {$e->getMessage()} in {$e->getFile()}:{$e->getLine()}");
    respond(['error' => 'Something went wrong on the server. Its error log has the details.'], 500);
}

function route(string $method, array $parts): never
{
    match ("$method $parts[0]") {
        'GET health' => respond(['ok' => true]),
        'GET content' => sendContent(),
        'POST messages' => receiveMessage(),
        'POST visits' => countVisit(),
        'GET session' => startSession(),
        'POST setup' => setUp(),
        'POST login' => logIn(),
        'POST logout' => logOut(),
        default => $parts[0] === 'admin' ? admin($method, $parts[1] ?? '', $parts[2] ?? '', $parts[3] ?? '') : throw new Problem('There is nothing at this address.', 404),
    };
}

/* ------------------------------------------------------------------- public */

function sendContent(): never
{
    $content = content();
    $key = Store::read('settings')['google_maps_api_key'] ?? '';
    $tag = '"' . versionOf($content) . substr(sha1($key), 0, 6) . '"';
    header("ETag: $tag");
    header('Cache-Control: no-cache');
    header('X-Content-Type-Options: nosniff');
    if (str_contains($_SERVER['HTTP_IF_NONE_MATCH'] ?? '', $tag)) {
        http_response_code(304);
        exit;
    }
    $content->integrations = (object) ['google_maps_api_key' => $key];
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($content, JSON_FLAGS);
    exit;
}

function receiveMessage(): never
{
    $data = body();
    $fields = [
        'contact' => ['name', 'email', 'subject', 'message'],
        'join' => ['first_name', 'last_name', 'email', 'department', 'team', 'message'],
        'sponsor' => ['name', 'email', 'organization', 'level', 'message'],
    ][$data['type'] ?? ''] ?? throw new Problem('The form could not be read.');
    if ($data['type'] === 'join' && !content()->join_section->accepting) throw new Problem('Applications are closed right now.', 409);

    $entry = [];
    foreach ($fields as $field) {
        $entry[$field] = text($data, $field, $field === 'message' ? 4000 : 160);
        if ($entry[$field] === '') throw new Problem('Fill in every field.', 422);
    }
    if (!filter_var($entry['email'], FILTER_VALIDATE_EMAIL)) throw new Problem('Check the email address.', 422);
    if (text($data, 'website') !== '') respond(['ok' => true]); // a bot filled in the hidden field

    limit('message:' . visitor(), 5, 3600, 'You have sent several messages already. Try again in an hour.');
    $message = ['id' => bin2hex(random_bytes(8)), 'type' => $data['type'], 'at' => gmdate('c'), 'read' => false, 'fields' => $entry];
    Store::update('messages', function ($all) use ($message) {
        if (count($all) >= 5000) throw new Problem('The inbox is full.', 503);
        return [[$message, ...$all], null];
    });
    respond(['ok' => true], 201);
}

/** Adds one to today's count for a page. Nothing about the visitor is kept. */
function countVisit(): never
{
    $page = text(body(1000), 'path', 120);
    if (!preg_match('~^/[a-z0-9/-]*$~', $page) || str_starts_with($page, '/admin') || preg_match('/bot|crawl|spider|preview|monitor/i', $_SERVER['HTTP_USER_AGENT'] ?? 'bot')) respond(['ok' => true]);
    limit('visit:' . visitor(), 200, 3600, 'Too many requests.');
    $today = gmdate('Y-m-d');
    Store::update('visits', function ($days) use ($page, $today) {
        $pages = $days[$today] ?? [];
        if (isset($pages[$page]) || count($pages) < 300) $pages[$page] = ($pages[$page] ?? 0) + 1;
        $days[$today] = $pages;
        ksort($days);
        return [array_slice($days, -90, null, true), null];
    });
    respond(['ok' => true]);
}

/* ------------------------------------------------------------------ sign-in */

function startSession(): never
{
    $info = sessionInfo(currentUser());
    if ($info['setup']) setupCode();
    respond($info);
}

function setUp(): never
{
    limit('setup:' . visitor(), 10, 900, 'Too many tries. Wait 15 minutes.');
    $data = body();
    if (Store::read('users')) throw new Problem('The dashboard is already set up. Sign in instead.', 409);
    if (!hash_equals(setupCode(), strtoupper(text($data, 'code')))) throw new Problem('That setup code is not right. Copy it from data/setup-code.php on the server.', 403);
    $user = newUser(text($data, 'name', 80), text($data, 'username', 60), (string) ($data['password'] ?? ''));
    Store::update('users', fn ($all) => $all ? throw new Problem('The dashboard is already set up. Sign in instead.', 409) : [[$user], null]);
    Store::delete('setup-code');
    signIn($user);
    respond(sessionInfo($user));
}

function logIn(): never
{
    $data = body();
    $username = mb_strtolower(text($data, 'username', 60));
    $wait = 'Too many tries. Wait 15 minutes, then try again.';
    limit('login:' . visitor(), 8, 900, $wait, false);
    limit("account:$username", 20, 900, $wait, false);
    $found = null;
    foreach (Store::read('users') as $user) if ($user['username'] === $username) $found = $user;
    // Checks a password even for unknown names, so that both take equally long
    $ok = password_verify((string) ($data['password'] ?? ''), $found['hash'] ?? '$2y$10$abcdefghijklmnopqrstuuQ0dQkQ2pQ0eJ0nT9Qm8wF6nJ9QJ5m1K');
    if (!$found || !$ok) {
        limit('login:' . visitor(), 8, 900, $wait);
        limit("account:$username", 20, 900, $wait);
        throw new Problem('That username and password do not match.', 401);
    }
    signIn($found);
    respond(sessionInfo($found));
}

function logOut(): never
{
    openSession();
    $_SESSION = [];
    session_destroy();
    respond(['ok' => true]);
}

/* ---------------------------------------------------------------- dashboard */

function admin(string $method, string $what, string $id, string $action): never
{
    $user = requireUser();
    session_write_close(); // lets the dashboard load several things at once

    match ("$method $what") {
        'GET overview' => overview(),
        'GET content' => respond(['content' => $c = content(), 'version' => versionOf($c)]),
        'PUT content' => putContent($user),
        'GET history' => respond($id ? ['content' => fromHistory($id)] : ['versions' => history()]),
        'POST history' => respond(['version' => saveContent(fromHistory($id), null, $user, 'Restored an earlier version')]),
        'GET media' => respond(['media' => Store::read('media'), 'max' => ini_get('upload_max_filesize')]),
        'POST media' => respond(storeUpload($_FILES['file'] ?? null, $user), 201),
        'DELETE media' => (function () { removeUpload(text(body(), 'url', 300)); respond(['ok' => true]); })(),
        'GET messages' => respond(['messages' => Store::read('messages')]),
        'PATCH messages' => changeMessage($id, fn ($m) => ['read' => (bool) (body()['read'] ?? true)] + $m),
        'DELETE messages' => changeMessage($id, fn () => null),
        'GET settings' => respond(settings()),
        'PUT settings' => putSettings(),
        'GET users' => respond(['users' => people()]),
        'POST users' => addUser(),
        'DELETE users' => removeUser($id, $user),
        'PUT password' => changePassword($user),
        default => throw new Problem('There is nothing at this address.', 404),
    };
}

function overview(): never
{
    $messages = Store::read('messages');
    $latest = Store::names('history');
    rsort($latest);
    $last = $latest ? Store::read("history/$latest[0]") : null;
    $media = Store::read('media');
    respond([
        'unread' => count(array_filter($messages, fn ($m) => !$m['read'])),
        'messages' => array_slice($messages, 0, 4),
        'visits' => (object) Store::read('visits'),
        'today' => gmdate('Y-m-d'),
        'saved' => $last ? ['by' => $last['by'], 'at' => $last['at']] : null,
        'uploads' => ['count' => count($media), 'bytes' => array_sum(array_column($media, 'bytes'))],
    ]);
}

function putContent(array $user): never
{
    $raw = file_get_contents('php://input', false, null, 0, 4_000_001);
    if (strlen($raw) > 4_000_000) throw new Problem('The content is too large to save.', 413);
    $data = json_decode($raw);
    if (!(($data->content ?? null) instanceof stdClass) || !is_string($data->version ?? null)) throw new Problem('The changes could not be read.');
    unset($data->content->integrations);
    respond(['version' => saveContent($data->content, $data->version, $user, mb_substr((string) ($data->note ?? ''), 0, 120))]);
}

function changeMessage(string $id, callable $change): never
{
    $found = Store::update('messages', function ($all) use ($id, $change) {
        $found = false;
        foreach ($all as $i => $message) {
            if ($message['id'] !== $id) continue;
            $found = true;
            $all[$i] = $change($message);
        }
        return [array_values(array_filter($all)), $found];
    });
    respond($found ? ['ok' => true] : throw new Problem('That message was already deleted.', 404));
}

function settings(): array
{
    return ['google_maps_api_key' => Store::read('settings')['google_maps_api_key'] ?? ''];
}

function putSettings(): never
{
    $key = text(body(), 'google_maps_api_key', 100);
    if ($key !== '' && !preg_match('/^[\w-]{20,100}$/', $key)) throw new Problem('That does not look like a Google Maps key. It should be one long word, usually starting with AIza.');
    Store::update('settings', fn ($all) => [['google_maps_api_key' => $key] + $all, null]);
    respond(settings());
}

function people(): array
{
    return array_map(fn ($u) => ['id' => $u['id'], 'name' => $u['name'], 'username' => $u['username'], 'created' => $u['created']], Store::read('users'));
}

function addUser(): never
{
    $data = body();
    $user = newUser(text($data, 'name', 80), text($data, 'username', 60), (string) ($data['password'] ?? ''));
    Store::update('users', fn ($all) => in_array($user['username'], array_column($all, 'username'), true) ? throw new Problem('That username is taken.', 409) : [[...$all, $user], null]);
    respond(['users' => people()], 201);
}

function removeUser(string $id, array $me): never
{
    if ($id === $me['id']) throw new Problem('You cannot remove your own account.');
    Store::update('users', fn ($all) => [array_values(array_filter($all, fn ($u) => $u['id'] !== $id)), null]);
    respond(['users' => people()]);
}

function changePassword(array $user): never
{
    limit('password:' . $user['id'], 8, 900, 'Too many tries. Wait 15 minutes.');
    $data = body();
    if (!password_verify((string) ($data['current'] ?? ''), $user['hash'])) throw new Problem('Your current password is not right.', 403);
    $next = (string) ($data['password'] ?? '');
    checkPassword($next, $user['username']);
    $user['hash'] = password_hash($next, PASSWORD_DEFAULT);
    Store::update('users', fn ($all) => [array_map(fn ($u) => $u['id'] === $user['id'] ? $user : $u, $all), null]);
    signIn($user); // stays signed in here; every other device is signed out
    respond(sessionInfo($user));
}
