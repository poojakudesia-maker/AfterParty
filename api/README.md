# AfterParty API

Laravel 13 JSON API. Routes are in `routes/api.php`, controllers in `app/Http/Controllers/Api/`, business rules (limits, prices, upload sizes) in `config/afterparty.php`, and the catalog of themes, games, menus and invite templates in `resources/catalog/catalog.json`.

```bash
composer install && cp .env.example .env && php artisan key:generate
php artisan migrate --seed --seeder=DemoSeeder
php artisan serve
php artisan test
```

Hosting: [docs/DEPLOY-CPANEL.md](../docs/DEPLOY-CPANEL.md).
