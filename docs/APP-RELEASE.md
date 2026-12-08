# Building and releasing the app

The app in `app/` is an Expo project. Day to day you test it in Expo Go. For the stores you build it with EAS, Expo's build service (free tier is enough to start).

## Point it at your API

Create `app/.env`:

```
EXPO_PUBLIC_API_URL=https://api.yourdomain.in/api
```

The value is baked in at build time, so rebuild after changing it.

## Test on your phone

```bash
cd app
npm install
npx expo start
```

Scan the QR code with the Expo Go app. Login, events, invites, the album, uploads and payments all work in Expo Go. Push notifications don't: they need a development or store build.

## Push notifications

1. `npm install -g eas-cli && eas login`
2. `cd app && eas init`. This creates a free Expo project and writes its ID into `app.json` under `extra.eas.projectId`, which the app reads when it registers for push.
3. Android: add a Firebase project and upload its FCM key with `eas credentials`. iOS: EAS creates the push key for you during the first build.

The API sends through Expo's push service (`config/afterparty.php → expo_push_url`), so the server needs no Apple or Google keys.

## Store builds

```bash
eas build --platform android   # .aab for Google Play
eas build --platform ios       # needs an Apple Developer account (₹8,700/year)
eas submit --platform android
eas submit --platform ios
```

The bundle identifier and package are `in.afterparty.app` in `app.json`. Change them before the first store build if you want a different ID, because the stores don't let you change it later.

## Links into the app

The app uses the `afterparty://` scheme, so payment returns and notification taps open the right screen. Invite links are web links (`https://api.yourdomain.in/i/{code}`): the page there shows the event and tries to open the app. If the app isn't installed it tells the guest to install it and open the link again. Add your store links to `api/resources/views/invite-link.blade.php` once the app is listed. To have invite links open the app directly without the page, set up iOS universal links and Android app links on your domain later.

## Store review checklist

- An in-app account deletion screen exists (Profile → Delete account), which both stores require.
- Permission prompts for the camera, photos and contacts carry plain-language reasons in `app.json`.
- Photo reporting and hiding exist for user-generated content, which Apple asks about.
- Add a privacy policy URL in both store listings.
