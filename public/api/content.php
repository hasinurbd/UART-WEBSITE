<?php
/* Site content: reading, checking, saving and version history. */
declare(strict_types=1);

const HISTORY_KEEP = 40;
// Lists the page cannot be drawn without
const NEEDS_ENTRIES = ['content.navigation.primary_links', 'content.vision_section.items', 'content.team_section.filters', 'content.projects_section.filters'];

function seed(): stdClass
{
    static $seed = null;
    return $seed ??= json_decode(file_get_contents(config('seed')), false, 512, JSON_THROW_ON_ERROR);
}

function content(): stdClass
{
    $raw = Store::raw('content');
    if ($raw === null) return seed();
    return withNewFields(json_decode($raw, false, 512, JSON_THROW_ON_ERROR), seed());
}

function versionOf(stdClass $content): string
{
    return substr(sha1(json_encode($content, JSON_FLAGS)), 0, 12);
}

/** Adds fields that a newer version of the site introduced to content saved by an older one. */
function withNewFields(mixed $value, mixed $template): mixed
{
    if ($template instanceof stdClass && $value instanceof stdClass) {
        foreach (get_object_vars($template) as $key => $default) {
            if ($key === 'specs') continue; // free-form
            $value->$key = property_exists($value, (string) $key) ? withNewFields($value->$key, $default) : $default;
        }
    } elseif (is_array($template) && is_array($value) && ($template[0] ?? null) instanceof stdClass) {
        $blank = blank($template[0]);
        foreach ($value as $i => $entry) $value[$i] = withNewFields($entry, $blank);
    }
    return $value;
}

/** Same shape, nothing filled in. */
function blank(mixed $value): mixed
{
    if ($value instanceof stdClass) {
        $copy = new stdClass();
        foreach (get_object_vars($value) as $key => $v) $copy->$key = blank($v);
        return $copy;
    }
    // Lists keep one blank entry as a pattern only where withNewFields looks inside them
    return match (true) { is_array($value) => [], is_string($value) => '', is_bool($value) => false, default => $value };
}

/** Compares content with the shape the page expects, so that a bad save can never break the site. */
function check(mixed $value, mixed $template, string $path = 'content'): array
{
    if (str_ends_with($path, 'hero_image')) {
        foreach (is_array($value) ? $value : [$value] as $one) if (!is_string($one) || !safeAddress($one)) return ["$path: needs a picture or video address"];
        return [];
    }
    $kind = fn ($v) => match (true) { $v instanceof stdClass => 'group', is_array($v) => 'list', is_string($v) => 'text', is_bool($v) => 'yes/no', is_int($v), is_float($v) => 'number', default => 'nothing' };
    if ($kind($value) !== $kind($template)) return ["$path: expected {$kind($template)}, got {$kind($value)}"];

    if (is_string($value)) {
        if (strlen($value) > 120000) return ["$path: too long"];
        if (preg_match('/\.(url|\w*_url|href|linkedin|image|poster|logo|gallery\[\d+\])$/', $path) && !safeAddress($value)) return ["$path: must start with https:// or /"];
        return [];
    }
    if (is_array($value)) {
        if (!$value && in_array($path, NEEDS_ENTRIES, true)) return ["$path: needs at least one entry"];
        if (count($value) > 1000) return ["$path: too many entries"];
        $problems = [];
        if ($template) foreach ($value as $i => $entry) array_push($problems, ...check($entry, $template[0], "{$path}[$i]"));
        return $problems;
    }
    if ($value instanceof stdClass) {
        $problems = [];
        if (str_ends_with($path, '.specs')) {
            foreach (get_object_vars($value) as $key => $v) if (!is_string($v)) $problems[] = "$path.$key: expected text";
            return $problems;
        }
        foreach (get_object_vars($template) as $key => $inner) {
            array_push($problems, ...(property_exists($value, (string) $key) ? check($value->$key, $inner, "$path.$key") : ["$path.$key: missing"]));
        }
        return $problems;
    }
    return [];
}

function safeAddress(string $address): bool
{
    return $address === '' || (bool) preg_match('~^(https?://|mailto:|tel:|/(?!/)|#)[^\s<>"]*$~i', $address);
}

/** Every page needs its own address. */
function checkAddresses(stdClass $c): array
{
    $problems = [];
    foreach (['Projects' => [$c->projects_section->projects, 'name'], 'Blog' => [$c->blog_section->posts, 'title'], 'News' => [$c->news_and_blog, 'title'], 'Legal pages' => [$c->legal_pages, 'title']] as $where => [$entries, $title]) {
        $seen = [];
        foreach ($entries as $entry) {
            if (trim($entry->$title) === '') $problems[] = "$where: every entry needs a " . $title . '.';
            elseif (!preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $entry->slug)) $problems[] = "$where: the page address of “{$entry->$title}” may only have small letters, numbers and dashes.";
            elseif (isset($seen[$entry->slug])) $problems[] = "$where: “{$entry->$title}” and “{$seen[$entry->slug]}” have the same page address. Change one of them.";
            $seen[$entry->slug] = $entry->$title;
        }
    }
    return $problems;
}

/** Saves new content if nobody saved in the meantime. Returns the new version. */
function saveContent(stdClass $next, ?string $basedOn, array $user, string $note = ''): string
{
    $problems = check($next, seed()) ?: checkAddresses($next);
    if ($problems) throw new Problem('Not saved. ' . implode(' ', array_slice($problems, 0, 3)), 422, ['problems' => array_slice($problems, 0, 20)]);

    return Store::locked('content', function () use ($next, $basedOn, $user, $note) {
        $now = content();
        if ($basedOn !== null && $basedOn !== versionOf($now)) {
            throw new Problem('Someone else saved changes while you were editing. Reload to get them, then make your change again.', 409);
        }
        $version = versionOf($next);
        if ($version === versionOf($now)) return $version;
        if (!Store::names('history')) keepVersion($now, 'UART', 'Original content', time() - 1);
        Store::writeRaw('content', json_encode($next, JSON_FLAGS | JSON_THROW_ON_ERROR));
        keepVersion($next, $user['name'], $note);
        return $version;
    });
}

function keepVersion(stdClass $content, string $by, string $note, ?int $at = null): void
{
    $id = gmdate('Ymd-His', $at ?? time()) . '-' . bin2hex(random_bytes(3));
    Store::writeRaw("history/$id", json_encode(['by' => $by, 'note' => $note, 'at' => gmdate('c', $at ?? time()), 'version' => versionOf($content), 'content' => $content], JSON_FLAGS));
    $all = Store::names('history');
    sort($all);
    foreach (array_slice($all, 0, -HISTORY_KEEP) as $old) Store::delete("history/$old");
}

function history(): array
{
    $all = Store::names('history');
    rsort($all);
    return array_map(function ($id) {
        $entry = Store::read("history/$id");
        unset($entry['content']);
        return ['id' => $id] + $entry;
    }, $all);
}

function fromHistory(string $id): stdClass
{
    if (!preg_match('/^\d{8}-\d{6}-[a-f0-9]{6}$/', $id) || !($raw = Store::raw("history/$id"))) throw new Problem('That version is no longer kept.', 404);
    return withNewFields(json_decode($raw, false, 512, JSON_THROW_ON_ERROR)->content, seed());
}
