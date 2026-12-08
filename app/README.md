# AfterParty app

Expo Router + TypeScript. Screens live in `src/app/` (the file path is the route), shared UI in `src/components/`, and the API client, upload queue and app state in `src/lib/`.

```bash
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL
npx expo start
npx tsc --noEmit       # typecheck
```

Setup, demo logins and release steps are in the root [README](../README.md) and [docs/APP-RELEASE.md](../docs/APP-RELEASE.md).
