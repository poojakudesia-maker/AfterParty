# Deploying the API on cPanel shared hosting

This puts the Laravel API at `https://api.yourdomain.in`. Any cPanel host with PHP 8.3, MySQL or MariaDB, SSH or Terminal access and cron will do. Budget about an hour the first time.

## 1. Before you start

In cPanel:

1. **MultiPHP Manager**: set the domain you'll use to PHP 8.3.
2. **Select PHP Version → Extensions**: tick `gd`, `exif`, `fileinfo`, `mbstring`, `pdo_mysql`, `openssl`, `curl`, `zip`.
3. **MultiPHP INI Editor** for that domain:
   - `upload_max_filesize = 64M`
   - `post_max_size = 70M`
   - `memory_limit = 256M` (resizing a 48-megapixel photo needs it)
   - `max_execution_time = 120`
4. **Subdomains**: create `api.yourdomain.in` and set its document root to `afterparty-api/public`. Pointing the document root at `public/` keeps `.env` and uploaded photos out of the web root.
5. **SSL/TLS Status**: run AutoSSL so the subdomain gets HTTPS. The app refuses plain HTTP on iPhones.

## 2. Database

**MySQL Databases**:

1. Create a database, e.g. `cpaneluser_afterparty`.
2. Create a user with a long generated password, e.g. `cpaneluser_apuser`.
3. Add the user to the database with **All Privileges**.

## 3. Upload the code

With SSH or cPanel's Terminal:

```bash
cd ~
git clone https://github.com/poojakudesia-maker/AfterParty.git afterparty-src
cp -r afterparty-src/api ~/afterparty-api
cd ~/afterparty-api
composer install --no-dev --optimize-autoloader
```

No Composer on the host? Run `composer install --no-dev` on your own computer, zip the `api` folder including `vendor/`, upload it with File Manager and extract it to `~/afterparty-api`.

## 4. Configure `.env`

```bash
cp .env.example .env
php artisan key:generate
nano .env
```

Set at least these:

```
APP_ENV=production
APP_DEBUG=false
APP_URL=https://api.yourdomain.in
INVITE_BASE_URL=https://api.yourdomain.in/i

DB_DATABASE=cpaneluser_afterparty
DB_USERNAME=cpaneluser_apuser
DB_PASSWORD=the-password-from-step-2

MAIL_MAILER=smtp
MAIL_HOST=mail.yourdomain.in
MAIL_PORT=465
MAIL_SCHEME=smtps
MAIL_USERNAME=hello@yourdomain.in
MAIL_PASSWORD=...
MAIL_FROM_ADDRESS=hello@yourdomain.in

RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=...
```

Leave the Razorpay lines empty while testing: the test provider runs instead. Use `rzp_test_` keys before switching to live ones.

Then:

```bash
chmod 600 .env
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

Open `https://api.yourdomain.in/api/catalog` in a browser. You should see JSON with themes and games.

## 5. Cron jobs

**cPanel → Cron Jobs**. Replace `USER` with your cPanel username, and check the PHP path with `which php` (some hosts use `/usr/local/bin/ea-php83`).

| Schedule | Command | Why |
|---|---|---|
| Every minute `* * * * *` | `cd /home/USER/afterparty-api && php artisan schedule:run >> /dev/null 2>&1` | Reveal notifications, daily RSVP and to-do reminders, token cleanup |
| Daily `30 2 * * *` | `/bin/bash /home/USER/afterparty-api/scripts/backup.sh >> /home/USER/afterparty-api/storage/logs/backup.log 2>&1` | Nightly database dump, plus a weekly archive of uploaded photos on Sundays |

## 6. Backups

`backup.sh` writes `db_YYYY-MM-DD_HHMM.sql.gz` every night and `files_….tar.gz` every Sunday into `~/backups`, which is outside the web root. Files older than 14 days are deleted. Change that with `KEEP_DAYS=30` before the command in the cron line.

Once a week, download the newest `db_` and `files_` archives from File Manager to your own computer or Google Drive. A backup kept only on the same server won't help if the hosting account is lost.

To restore:

```bash
gunzip < ~/backups/db_2026-12-08_0230.sql.gz | mysql -u cpaneluser_apuser -p cpaneluser_afterparty
tar -xzf ~/backups/files_2026-12-06_0230.tar.gz -C ~/afterparty-api/storage/app
```

## 7. Razorpay

1. In the Razorpay dashboard, create API keys (test first) and put them in `.env`, then run `php artisan config:cache`.
2. No webhook is needed: the checkout page at `/pay/{order}` verifies Razorpay's signature on return and then sends the user back into the app.

## 8. Updating later

```bash
cd ~/afterparty-src && git pull
rsync -a --exclude .env --exclude storage --exclude vendor ~/afterparty-src/api/ ~/afterparty-api/
cd ~/afterparty-api
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache && php artisan route:cache && php artisan view:cache
```

## When things go wrong

- **500 error with a blank page**: read `storage/logs/laravel.log`. The usual causes are a missing PHP extension, or `storage/` and `bootstrap/cache/` not being writable (`chmod -R 775 storage bootstrap/cache`).
- **Uploads fail with "too large"**: the INI limits from step 1 didn't apply. Check them with `php -i | grep upload_max` and in the MultiPHP INI Editor for the right domain.
- **Photos don't show**: image links are signed and expire after an hour. Make sure the server clock is right and `APP_URL` matches the real HTTPS address.
- **Reveal notifications never arrive**: the every-minute cron isn't running. `php artisan schedule:list` shows what's scheduled.
