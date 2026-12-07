# HERE & THERE: mobile app (iOS + Android)

One Expo / React Native codebase, one app. HERE (activities happening now) and THERE (group trips)
are two modes inside it. Switch with the HERE | THERE toggle at the top of any main tab.

Both modes share the same five tabs (Explore, Map or Search, Create, Inbox, Profile), the same
account, identity verification, blocking, reports and chat. The API is `backend/api`.

## Run it on your phone (fastest)

1. Install **Expo Go** on the phone (App Store / Google Play).
2. Phone and computer on the **same Wi-Fi**.
3. Start the API, then the app:
   ```
   cd backend/api && npm start          # API on :3000
   cd frontend/mobile  && npm start          # Expo on :8082, shows a QR code
   ```
4. Scan the QR code (Camera on iOS, Expo Go on Android).

The app finds the API on your computer by itself (same address as Expo, port 3000).
If it can't connect, Windows Firewall is usually blocking port 3000 or 8082: allow Node.js on
"Private networks" when Windows asks, or set `EXPO_PUBLIC_API_URL=http://<your-pc-ip>:3000` in `.env`.

Sign in with the seeded demo users (`sofia@demo.local` / `demo-password-1`) or register and get
verified from the admin console (`frontend/admin`).

## Android emulator / iOS simulator

- Android: install Android Studio, create a virtual device, then `npm run android`.
  The emulator reaches your computer at `10.0.2.2` automatically.
- iOS simulator needs a Mac (`npm run ios`). Windows users test iOS on a real iPhone with Expo Go
  or through an EAS build (below).

## Installable builds (EAS Build)

The full, current guide is **`deployment/BUILDS.md`** (GitHub Actions workflow, credentials, TestFlight, over-the-air updates, Firebase push, Sign in with Apple and Google). In short:

- There is **one app**, `LAMIS`, id `io.herethere.app` (Android package and iOS bundle), for every build. Profiles in `eas.json`: `development` (dev client, Android APK), `preview` (internal test, Android APK), `production` (store), and `development-testflight`, `preview-testflight`, `production-testflight` for iPhone. Only one build can be installed on a phone at a time.
- Minimum phone: **Android 7.0** and **iOS 16.4** (Expo SDK 58 / React Native 0.88 defaults; nothing in the project overrides them).
- Before every build or over-the-air update, raise `"version"` in `package.json` (now `1.0.6`). Build numbers go up by themselves. A native change (new library, permission, icon, push setup, Expo SDK) also needs `runtimeVersion` raised in `app.config.ts` (now `'7'`).
- Production builds set `APP_ENV=production`, which turns off the development-only network allowances (plain HTTP to a local server). All profiles point at `https://getlamis.com`.

## Still to do before the stores (checklist)

- [ ] Both store accounts and listings: Apple Developer (99 USD/year) and Google Play Console (25 USD one-time), with privacy policy and terms URLs and the data-safety / privacy-label answers (the pages are in `frontend/landing`).
- [ ] Google Maps key for Android as the EAS variable `GOOGLE_MAPS_ANDROID_KEY`, restricted to the app id and signing SHA-1 (`deployment/BUILDS.md`, "Move Firebase and Maps to the company"). iPhone uses Apple Maps and needs no key. Expo Go works without it.
- [ ] A real identity-verification provider (Manual Review by staff is the default; Persona is connected in its sandbox, iDenfy is built) set in the admin console under Settings > Integrations.
- [ ] Once the app is listed: `APP_STORE_URL`, `PLAY_STORE_URL`, `ANDROID_CERT_SHA256` on the server so shared links open the app (`APPLE_TEAM_ID` is set already).

## What's inside

```
src/app/            screens (Expo Router: every file is a route)
  (auth)/           welcome, login, register
  (tabs)/           the five tabs; each swaps HERE / THERE content by mode
  activity/ join/ host/     HERE: detail, join request, host review
  trip/ apply/ review/      THERE: detail, application, organizer review
  chat/ group/ safety       shared (chat, group info, safety)
  settings, my-data, appeal, no-shows/ ...   account and safety screens
src/features/       the HERE and THERE tab screens
src/components/     shared UI kit
src/lib/            API client, auth, theme, hooks
```

## Not built yet

- Host transfer when a host leaves (a host can only cancel) and per-chat mute.
- Deferred deep linking (after installing from a shared link the person taps the link again).
- Maps: only Milan has map data in the pilot; Android needs a Google Maps key.

Built since this list was first written: push notifications through Firebase (the live server holds the key; Settings > "Send a test push" checks it), notification groups with quiet hours, Sign in with Apple and Google, THERE date polls, shared itinerary and budget notes, travel-buddy matching, the HERE waiting list, appeals, account deletion and export, live chat updates over a WebSocket, drafts, place search, shared links, and server-side paging with chat history loaded on scroll.

## Checks

```
npm run typecheck     # TypeScript
npm run doctor        # Expo project health
```
