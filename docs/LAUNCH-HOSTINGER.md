# Launch AfterParty on Hostinger

Hostinger uses **hPanel**, not cPanel, and it won't point a subdomain at a folder outside `public_html`. So the backend lives outside `public_html`, and the `api` subdomain gets three small "bridge" files that load it from there.

You need three zips:

| Zip | Extract it in | Becomes |
|---|---|---|
| `afterparty-api.zip` | `domains/yourdomain.in/` (next to `public_html`) | the backend, kept private |
| `api-subdomain-files.zip` | the `api` subdomain's own folder (see step 4) | `https://api.yourdomain.in` |
| `afterparty-web.zip` | `domains/yourdomain.in/public_html/` | `https://yourdomain.in`, the app |

When it's done, File Manager looks like this:

```
domains/yourdomain.in/
├── afterparty-api/          ← backend + your .env (not reachable from the web)
└── public_html/
    ├── index.html, .htaccess, _expo/, assets/, favicon.ico   ← the app
domains/api.yourdomain.in/public_html/   ← the subdomain's folder (newer accounts)
    ├── index.php            ← bridge: finds afterparty-api on its own
    ├── .htaccess
    └── robots.txt
```

On older accounts the subdomain's folder is `public_html/api` instead. The bridge works from either place.

Your Hostinger username looks like `u123456789`. It's shown in **hPanel → Advanced → SSH Access**, and in File Manager's path. It's written as `uXXXXXXXXX` below.

## 1. PHP

**hPanel → Websites → yourdomain.in → Advanced → PHP Configuration**:

1. **PHP version**: 8.3 or newer. Laravel 13 won't start on 8.2.
2. **PHP extensions**: make sure `gd`, `exif`, `fileinfo`, `intl`, `mbstring`, `pdo_mysql`, `zip` and `curl` are ticked.
3. **PHP options**: set `upload_max_filesize` to 64M, `post_max_size` to 70M, `memory_limit` to 256M (or the highest your plan allows), and `max_execution_time` to 120.

The subdomain uses the same PHP settings as the main domain.

## 2. Database

**hPanel → Databases → Management**: create a database and user. Hostinger adds your user prefix, so the names look like `uXXXXXXXXX_afterparty` and `uXXXXXXXXX_apuser`. Save the password.

## 3. Backend

1. **File Manager** → open `domains` → `yourdomain.in`. You're in the right place when you can see `public_html` in the list.
2. Upload `afterparty-api.zip` here → right-click → **Extract** → delete the zip.
3. Open `afterparty-api/.env` → **Edit**, and change every line marked `CHANGE`:
   - `yourdomain.in` → your domain
   - `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` from step 2
   - mail, using an address from **hPanel → Emails**: `MAIL_HOST=smtp.hostinger.com`, `MAIL_PORT=465`, `MAIL_SCHEME=smtps`, and that address and its password
4. Save. Leave `APP_KEY` as it is.

## 4. The `api` subdomain

1. **hPanel → Domains → Subdomains**: create `api`.
2. Find the subdomain's own folder. On newer Hostinger accounts it's separate from the main site: in File Manager, use the **domain dropdown** at the top (next to `yourdomain.in ˅`), pick `api.yourdomain.in`, and open its `public_html`. On older accounts it's `public_html/api` inside the main site. The right one is the folder whose `default.php` shows the "Coming soon" page.
3. **Delete everything in it**, including `default.php`.
4. Upload `api-subdomain-files.zip` here → **Extract** → delete the zip. You should see `index.php`, `.htaccess` and `robots.txt`.

## 5. The app

1. In File Manager, open `public_html` and delete `default.php` if it's there. Don't touch the `api` folder.
2. Upload `afterparty-web.zip` → **Extract** → delete the zip. `index.html`, `.htaccess`, `_expo` and `assets` should sit directly in `public_html`.

## 6. HTTPS

**hPanel → Security → SSL**: both `yourdomain.in` and `api.yourdomain.in` should show as active. If the subdomain isn't listed, install the free SSL for it there.

## 7. Create the database tables

**If your plan has SSH** (hPanel → Advanced → SSH Access, then connect with the browser terminal or any SSH app):

```
cd ~/domains/yourdomain.in/afterparty-api && php artisan migrate --force
```

**Without SSH**, use a one-time cron job. In **hPanel → Advanced → Cron Jobs**, choose **Custom**, set every field to `*` (every minute), and use this command:

```
/usr/bin/php /home/uXXXXXXXXX/domains/yourdomain.in/afterparty-api/artisan migrate --force
```

After two minutes, click **View output** next to the job. It should list the tables with `DONE`. **Then delete the job.**

## 8. Cron jobs that stay

Also in **Cron Jobs → Custom**:

| When | Command |
|---|---|
| Every minute (`* * * * *`) | `/usr/bin/php /home/uXXXXXXXXX/domains/yourdomain.in/afterparty-api/artisan schedule:run` |
| Daily at 2:30 (`30 2 * * *`) | `/bin/bash /home/uXXXXXXXXX/domains/yourdomain.in/afterparty-api/scripts/backup.sh` |

The backup goes to `/home/uXXXXXXXXX/backups`. Download the newest files from there once a week. Hostinger's own backups are good to have too, but a copy on your computer is the one you control.

## 9. Check it works

1. Open `https://api.yourdomain.in/api/health`. You should see `{"ok":true,...}`.
   - **"Coming soon"** means `default.php` is still in `public_html/api`.
   - **"afterparty-api folder was not found"** means the backend was extracted somewhere else. It must sit next to `public_html`, not inside it.
   - **500 error**: open `afterparty-api/storage/logs/` and read the newest log. It's usually the database password, or step 7 hasn't run yet.
2. Open `https://yourdomain.in`, sign up and create an event.

## Hostinger CDN

Hostinger puts a CDN in front of your site. After you upload a new `afterparty-web.zip` and still see the old version, go to **hPanel → Performance → CDN → Flush cache**.

## Updating later

Upload the new zips the same way. For `afterparty-api.zip`, keep your existing `.env`: don't let the new one overwrite it. Then run step 7 again.
