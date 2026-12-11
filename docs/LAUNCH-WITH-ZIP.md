# Launch AfterParty from two zip files

You upload two zips to your hosting:

| Zip | Goes to | Becomes |
|---|---|---|
| `afterparty-api.zip` | your home folder, next to `public_html` | `https://api.yourdomain.in`, the backend |
| `afterparty-web.zip` | `public_html` | `https://yourdomain.in`, the app people use in any browser, phone or laptop |

The iPhone and Android store apps come later (see the last section). The browser version is the full app, so you can launch with it today.

Below, `yourdomain.in` means your domain and `USER` means your cPanel username (top right of cPanel, or the `/home/USER` in File Manager's path).

## 1. PHP settings (5 minutes)

1. **cPanel → MultiPHP Manager**: tick your domain and set it to **PHP 8.3** or newer. Laravel 13 won't start on 8.2.
2. **cPanel → Select PHP Version → Extensions**: make sure these are ticked: `gd`, `exif`, `fileinfo`, `mbstring`, `pdo_mysql`, `openssl`, `curl`, `zip`, `intl`.
3. **cPanel → MultiPHP INI Editor** → pick your domain and set:
   - `upload_max_filesize` = `64M`
   - `post_max_size` = `70M`
   - `memory_limit` = `256M`
   - `max_execution_time` = `120`

## 2. Database (3 minutes)

**cPanel → MySQL Databases**:

1. Create a database named `afterparty`. cPanel shows it as `USER_afterparty`.
2. Create a user named `apuser` with the password generator. **Copy the password somewhere safe.**
3. Under "Add user to database", pick that user and database and tick **All Privileges**.

## 3. Upload the backend

1. **File Manager**: go to your home folder (`/home/USER`, one level *above* `public_html`).
2. **Upload** `afterparty-api.zip`, then right-click it → **Extract**. You get a folder `afterparty-api`.
3. Delete the zip.

Keeping it outside `public_html` means nobody can download your settings file or the uploaded photos directly.

## 4. Fill in the settings file

1. In File Manager click **Settings** (top right) and tick **Show Hidden Files**.
2. Open `afterparty-api`, right-click `.env` → **Edit**.
3. Change every line marked `CHANGE`:
   - replace `yourdomain.in` with your domain (three lines near the top, plus the mail lines)
   - `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` from step 2 (with the `USER_` prefix, e.g. `USER_afterparty`)
   - the mail lines: create an address in **cPanel → Email Accounts** (e.g. `hello@yourdomain.in`) and put its password in `MAIL_PASSWORD`. Without this, "Forgot password" can't send codes.
4. Save. Don't touch `APP_KEY`: it's already filled in, and changing it later logs everyone out.

## 5. Create the API subdomain

**cPanel → Domains → Create a New Domain** (older cPanel: **Subdomains**):

- Domain: `api.yourdomain.in`
- Untick "Share document root"
- Document root: `afterparty-api/public`

## 6. Upload the web app

1. File Manager → `public_html`. If there's an old `index.html` or a "coming soon" page, delete it.
2. **Upload** `afterparty-web.zip` into `public_html`, right-click → **Extract**, then delete the zip.
3. Check that `public_html` now has `index.html`, `.htaccess`, `_expo` and `assets` directly inside it, not inside a subfolder.

## 7. HTTPS

**cPanel → SSL/TLS Status → Run AutoSSL**. Wait until both `yourdomain.in` and `api.yourdomain.in` show a green padlock. It can take up to 15 minutes for a new subdomain.

## 8. Create the database tables

**If you have cPanel → Terminal** (most hosts do), paste:

```
cd ~/afterparty-api && php artisan migrate --force
```

It lists each table with DONE. That means it worked.

**No Terminal?** Use a one-time cron job:

1. **cPanel → Cron Jobs**, "Once Per Minute", command:
   ```
   cd /home/USER/afterparty-api && php artisan migrate --force > /home/USER/afterparty-api/storage/logs/setup.txt 2>&1
   ```
2. Wait two minutes, then open `afterparty-api/storage/logs/setup.txt` in File Manager. You should see the tables marked `DONE`.
3. **Delete that cron job.**

If `setup.txt` says `php: command not found` or shows an old PHP version, replace `php` with `/usr/local/bin/ea-php83` (ask your host for the PHP 8.3 path if that doesn't work either).

## 9. The two cron jobs that stay

**cPanel → Cron Jobs**. Add both:

| Common setting | Command |
|---|---|
| Once Per Minute (`* * * * *`) | `cd /home/USER/afterparty-api && php artisan schedule:run > /dev/null 2>&1` |
| Once Per Day, 2:30 am (`30 2 * * *`) | `/bin/bash /home/USER/afterparty-api/scripts/backup.sh >> /home/USER/afterparty-api/storage/logs/backup.log 2>&1` |

The first sends reveal notifications and daily reminders. The second saves a database backup every night (and the photos every Sunday) into `/home/USER/backups`. Download the newest files from there to your own computer once a week.

## 10. Check it works

1. Open `https://api.yourdomain.in/api/catalog`. You should see text starting with `{"themes":`.
2. Open `https://yourdomain.in`. You should see the welcome screen.
3. Sign up, create an event, open its invite, and add a photo from your phone's browser.
4. Open the invite link in a private window: you should see the event with a **Continue in your browser** button.

**If something fails:**

- **"500 Server Error"**: open `afterparty-api/storage/logs/` and read the newest `laravel-….log`. The usual causes are a wrong database password in `.env`, a missing PHP extension from step 1, or the tables step not having run.
- **The site loads but sign-up says "You're offline" or "Couldn't connect"**: the API subdomain isn't reachable yet. Check step 1 of this list and that AutoSSL finished for `api.yourdomain.in`.
- **Permission errors in the log**: in File Manager, right-click `afterparty-api/storage` and `afterparty-api/bootstrap/cache` → **Change Permissions** → `775`, and apply it to subfolders.
- **Photo upload fails on big files**: the INI limits in step 1 weren't saved for the right domain. Set them for `api.yourdomain.in` as well.

## 11. Taking real payments (when you're ready)

Until you add Razorpay keys, payments run in a test mode where you choose success or failure. For real money:

1. Sign up at razorpay.com and finish KYC.
2. Dashboard → **Account & Settings → API Keys** → generate keys.
3. Put them in `.env` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Try `rzp_test_…` keys first, then switch to live ones.

## 12. Phone apps in the stores

Until then, people can open `yourdomain.in` on their phone and use **Add to Home Screen**. When you're ready for the Play Store and App Store, follow [APP-RELEASE.md](APP-RELEASE.md) with `EXPO_PUBLIC_API_URL=https://api.yourdomain.in/api`. The store apps use the same backend, so nothing on the hosting changes.

## Updating later

When there's a new version: upload the new `afterparty-web.zip` over `public_html` the same way. For the backend, extract the new `afterparty-api.zip` over the old folder **but keep your `.env`**: skip it or put yours back, because the new zip carries a blank one with a different key. Then run step 8 again.
