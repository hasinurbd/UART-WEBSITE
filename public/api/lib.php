<?php
/* Shared pieces: settings, storage, requests and sign-in. Needs PHP 8.1+ and nothing else. */
declare(strict_types=1);

const JSON_FLAGS = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION;
const SESSION_HOURS = 8;

function config(string $key): string
{
    static $config = null;
    if ($config === null) {
        $file = is_file(__DIR__ . '/config.php') ? (array) require __DIR__ . '/config.php' : [];
        $root = dirname(__DIR__);
        $config = [
            'root' => $root,
            'data_dir' => getenv('UART_DATA_DIR') ?: ($file['data_dir'] ?? "$root/data"),
            'uploads_dir' => getenv('UART_UPLOADS_DIR') ?: ($file['uploads_dir'] ?? "$root/uploads"),
            // The content the site ships with
            'seed' => is_file(__DIR__ . '/seed.json') ? __DIR__ . '/seed.json' : "$root/../src/data/siteData.json",
        ];
    }
    return $config[$key];
}

/** Stops with an error the person can read. */
class Problem extends RuntimeException
{
    public function __construct(string $message, public int $status = 400, public array $extra = [])
    {
        parent::__construct($message);
    }
}

/* ------------------------------------------------------------------ storage */

/** Small JSON files. Each starts with a line of PHP that answers 404, so even a server that
    ignores .htaccess never hands one out. Writes are locked and swapped in whole. */
final class Store
{
    private const GUARD = "<?php http_response_code(404); __halt_compiler();\n";

    public static function dir(string $sub = ''): string
    {
        $dir = config('data_dir') . ($sub ? "/$sub" : '');
        if (!is_dir($dir) && !@mkdir($dir, 0750, true) && !is_dir($dir)) {
            throw new Problem('The server cannot create its data folder. Give the web server write access to: ' . basename($dir), 500);
        }
        if (!$sub && !is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n");
        return $dir;
    }

    private static function path(string $name): string
    {
        self::dir(str_contains($name, '/') ? dirname($name) : '');
        return self::dir() . "/$name.php";
    }

    public static function raw(string $name): ?string
    {
        $path = self::path($name);
        if (!is_file($path)) return null;
        $text = file_get_contents($path);
        return substr($text, strpos($text, "\n") + 1);
    }

    public static function read(string $name, mixed $default = []): mixed
    {
        $raw = self::raw($name);
        return $raw === null ? $default : json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    }

    public static function writeRaw(string $name, string $text): void
    {
        $path = self::path($name);
        $temp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp.php';
        if (@file_put_contents($temp, self::GUARD . $text) === false || !rename($temp, $path)) {
            throw new Problem('The server could not save. Its data folder may be read-only or full.', 500);
        }
    }

    /** Reads, changes and writes a file with nobody else in between. $change returns [new value, result]. */
    public static function update(string $name, callable $change, mixed $default = []): mixed
    {
        return self::locked($name, function () use ($name, $change, $default) {
            [$next, $result] = $change(self::read($name, $default));
            self::writeRaw($name, json_encode($next, JSON_FLAGS | JSON_THROW_ON_ERROR));
            return $result;
        });
    }

    public static function locked(string $name, callable $work): mixed
    {
        $lock = fopen(self::dir() . '/' . str_replace('/', '-', $name) . '.lock', 'c');
        if (!$lock || !flock($lock, LOCK_EX)) throw new Problem('The server is busy. Try again.', 503);
        try {
            return $work();
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    public static function delete(string $name): void
    {
        @unlink(self::path($name));
    }

    public static function names(string $sub): array
    {
        return array_map(fn ($f) => basename($f, '.php'), array_filter(glob(self::dir($sub) . '/*.php') ?: [], fn ($f) => !str_ends_with($f, '.tmp.php')));
    }
}

/* ----------------------------------------------------------------- requests */

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_FLAGS | JSON_THROW_ON_ERROR);
    exit;
}

function body(int $max = 65536): array
{
    $raw = file_get_contents('php://input', false, null, 0, $max + 1);
    if (strlen($raw) > $max) throw new Problem('That is too long to send.', 413);
    $data = json_decode($raw, true);
    if (!is_array($data)) throw new Problem('The request could not be read.');
    return $data;
}

function text(array $data, string $key, int $max = 160): string
{
    $value = $data[$key] ?? '';
    if (!is_string($value)) throw new Problem('The request could not be read.');
    return mb_substr(trim(str_replace("\0", '', $value)), 0, $max);
}

function secure(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

/** Browsers name the page a request came from. Anything from another website is refused. */
function requireSameSite(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') return;
    $parts = parse_url($origin);
    $from = ($parts['host'] ?? '') . (isset($parts['port']) ? ":{$parts['port']}" : '');
    if (strcasecmp($from, $_SERVER['HTTP_HOST'] ?? '') !== 0) throw new Problem('This request came from another website.', 403);
}

/** Address of the visitor, scrambled with a secret so that no real address is ever stored. */
function visitor(): string
{
    $secret = Store::raw('secret');
    if ($secret === null) {
        $secret = Store::locked('secret', function () {
            if (($now = Store::raw('secret')) !== null) return $now;
            Store::writeRaw('secret', $new = bin2hex(random_bytes(32)));
            return $new;
        });
    }
    return substr(hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $secret), 0, 16);
}

/** Allows $max tries per $seconds for a key. $count = false only looks. */
function limit(string $key, int $max, int $seconds, string $message, bool $count = true): void
{
    $now = time();
    $over = Store::update('limits', function ($all) use ($key, $max, $seconds, $count, $now) {
        $all = array_filter($all, fn ($l) => $l['until'] > $now);
        $hits = $all[$key]['hits'] ?? 0;
        if ($hits < $max && $count) $all[$key] = ['hits' => $hits + 1, 'until' => $all[$key]['until'] ?? $now + $seconds];
        return [$all, $hits >= $max];
    });
    if ($over) throw new Problem($message, 429);
}

/* ------------------------------------------------------------------ sign-in */

function openSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('uart_admin');
    session_save_path(Store::dir('sessions'));
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', (string) (SESSION_HOURS * 3600));
    ini_set('session.gc_probability', '1');
    ini_set('session.gc_divisor', '50');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => secure(), 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
}

/** Changes whenever the password does, which signs out every other device. */
function stamp(array $user): string
{
    return substr(hash('sha256', $user['hash']), 0, 16);
}

function currentUser(): ?array
{
    openSession();
    $id = $_SESSION['user'] ?? null;
    if (!$id || time() - ($_SESSION['seen'] ?? 0) > SESSION_HOURS * 3600) return null;
    foreach (Store::read('users') as $user) {
        if ($user['id'] === $id && hash_equals(stamp($user), $_SESSION['stamp'] ?? '')) {
            $_SESSION['seen'] = time();
            return $user;
        }
    }
    return null;
}

function signIn(array $user): void
{
    openSession();
    session_regenerate_id(true);
    $_SESSION = ['user' => $user['id'], 'stamp' => stamp($user), 'seen' => time(), 'csrf' => bin2hex(random_bytes(24))];
}

function requireUser(): array
{
    $user = currentUser() ?? throw new Problem('Your session has ended. Sign in again.', 401);
    if ($_SERVER['REQUEST_METHOD'] !== 'GET' && !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
        throw new Problem('This page is out of date. Reload it and try again.', 403);
    }
    return $user;
}

function sessionInfo(?array $user): array
{
    return ['setup' => !Store::read('users'), 'user' => $user ? ['id' => $user['id'], 'username' => $user['username'], 'name' => $user['name']] : null, 'csrf' => $user ? $_SESSION['csrf'] : null];
}

function newUser(string $name, string $username, string $password): array
{
    $username = mb_strtolower($username);
    if ($name === '') throw new Problem('Enter a name.');
    if (!preg_match('/^[a-z0-9._@-]{3,60}$/', $username)) throw new Problem('A username needs 3 to 60 letters, numbers, dots or dashes.');
    checkPassword($password, $username);
    return ['id' => bin2hex(random_bytes(8)), 'name' => $name, 'username' => $username, 'hash' => password_hash($password, PASSWORD_DEFAULT), 'created' => gmdate('c')];
}

function checkPassword(string $password, string $username): void
{
    if (mb_strlen($password) < 10) throw new Problem('Use a password of at least 10 characters.');
    if (strlen($password) > 72) throw new Problem('Use a password of at most 72 characters.');
    if (count(array_unique(str_split($password))) < 5 || mb_strtolower($password) === $username) throw new Problem('That password is too easy to guess.');
}

/** One-time code that proves the person can open files on the server. */
function setupCode(): string
{
    return Store::locked('setup-code', function () {
        $code = Store::raw('setup-code');
        if ($code === null) {
            $code = implode('-', str_split(strtoupper(bin2hex(random_bytes(8))), 4));
            Store::writeRaw('setup-code', $code);
        }
        return trim($code);
    });
}
