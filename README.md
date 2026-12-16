# AfterParty

Plan the party, invite everyone, then collect every guest's photos in one shared album and turn them into a reel. Built from the clickable prototype, on open-source parts that run on ordinary shared hosting.

| Folder | What it is | Stack |
|---|---|---|
| `api/` | Backend and database | Laravel 13 (PHP 8.3), MySQL/MariaDB, Sanctum tokens |
| `app/` | iPhone and Android app (also runs in a browser for testing) | Expo SDK 58, React Native, Expo Router, TypeScript |
| `docs/` | Hosting and release guides | |

## Run it on your computer

You need PHP 8.3 with the gd, sqlite and mbstring extensions, Composer, and Node 20+.

```bash
# 1. API on http://localhost:8000
cd api
composer install
cp .env.example .env
# for local use, switch the database to sqlite in .env:
#   DB_CONNECTION=sqlite   (and delete the other DB_ lines)
php artisan key:generate
php artisan migrate --seed --seeder=DemoSeeder
php artisan serve

# 2. App, in a second terminal
cd app
npm install
npx expo start            # press w for the browser, or scan the QR with Expo Go
```

Demo logins (all use the password `password123`): `riya@example.com` hosts a wedding, a past birthday and a Planner Pro client event, and is a guest at two live parties. `ishita@example.com` is a guest.

On a phone, `localhost` means the phone itself. Put your computer's network address in `app/.env`, for example `EXPO_PUBLIC_API_URL=http://192.168.1.20:8000/api`, and start the API with `php artisan serve --host=0.0.0.0`.

Tests: `cd api && php artisan test` (11 feature tests covering auth lockout, guest limits, invites, uploads, privacy, the reveal lock, paywalls, payments, planning, Planner Pro expiry and account deletion). `cd app && npx tsc --noEmit` typechecks the app.

## Going live

- On Hostinger: [docs/LAUNCH-HOSTINGER.md](docs/LAUNCH-HOSTINGER.md)
- On cPanel, no Git or SSH needed: [docs/LAUNCH-WITH-ZIP.md](docs/LAUNCH-WITH-ZIP.md)
- Backend on cPanel with Git and SSH: [docs/DEPLOY-CPANEL.md](docs/DEPLOY-CPANEL.md)
- App builds for the stores and push notifications: [docs/APP-RELEASE.md](docs/APP-RELEASE.md)

## What's real and what isn't yet

Everything in the prototype has a working screen backed by the API. A few things are deliberately simple in this first version:

- **Invite designs labelled "AI"** are six built-in templates (marigold, neon, minimal, filmy, sunset, royal) tinted per event. Hosts can also upload their own design. Swapping in an image-generation service later only touches `InviteController::generate`.
- **Reels** are saved as a recipe (layout, track, hashtags, photo order) with a live 9:16 preview in the app. Exporting an MP4 needs ffmpeg or a render server, which shared hosting doesn't offer, so "Save & share" copies the caption and shares the photos instead.
- **Payments** go through Razorpay's hosted checkout page in the browser and come back to the app. With no Razorpay keys in `.env`, a test provider runs instead and lets you pick success, failure or pending.
- **Password reset** emails a one-time code that the user pastes into the app. Set up real mail (cPanel email account over SMTP) before launch, or the code only lands in the log.
- **Importing contacts** works on phones only, not in the browser build.
- **Push notifications** need an Expo project ID (free) before they reach real devices. Everything else works without them.
- Photos are resized on upload during the request (2048px web copy and a 480px thumbnail) because shared hosting has no background workers. Uploads are capped at 15 MB per photo and 60 MB per video.

## Free plan rules (from the prototype)

Free events allow 50 guests and 30 uploads per guest, with a watermark on reels and no original-quality downloads. Paying for an event (₹299 party, ₹1,499 wedding) lifts all of that. Planner Pro (₹2,999, 14-day free trial) unlocks client events; when it lapses those events go read-only but nothing is deleted. Prices and limits live in `api/config/afterparty.php`.
