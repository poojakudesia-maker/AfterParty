<?php

namespace App\Services;

/** Static suggestion libraries (themes, decor, games, menus, plans…) shared with the app. */
class Catalog
{
    private static ?array $data = null;

    public static function all(): array
    {
        if (self::$data === null) {
            self::$data = json_decode(file_get_contents(resource_path('catalog/catalog.json')), true);
            foreach (self::$data['plans'] as &$p) {
                $p['price'] = config('afterparty.prices.'.$p['id'], $p['price']);
            }
        }
        return self::$data;
    }

    public static function get(string $key, $default = null) { return data_get(self::all(), $key, $default); }

    public static function game(string $id): ?array
    {
        foreach (self::get('games', []) as $list) {
            foreach ($list as $g) if ($g['id'] === $id) return $g;
        }
        return null;
    }
}
