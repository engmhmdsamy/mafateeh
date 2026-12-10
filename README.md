# مفاتيح (Mafateeh) — rent & bills manager

An Arabic RTL app for a landlord: units, tenants, monthly rent, utility bills and reminders.
Ships as a web app and as an Android WebView wrapper; everything works offline and the data
never leaves the phone.

**Live:** https://mafateeh.pages.dev
**Android:** https://mafateeh.pages.dev/mafateeh-1.7.apk (versionCode 8)

## What it does

- Tabs: وحداتي (my units) · شهري (monthly) · الفواتير (bills) · المزيد (more).
- Flats and shops as units, each with tenant, phone, rent, cleaning, deposit and deposit status.
- Monthly view of what is paid, due and late; per-unit history.
- Bills: gas, water, electricity per unit, marked paid or unpaid.
- Owner info, dark mode, backup and restore as a JSON file.
- Data is device-local (localStorage + IndexedDB for photos). No account, no server, no tracking.

## Layout

```
src/                 the whole web app, no build step
  index.html, app.css, sw.js, manifest.webmanifest
  js/{native,store,ui,screens,main}.js
  fonts/ icons/
android/             Gradle project pieces
  app-src/           copy to app/src
  app-build.gradle   copy to app/build.gradle
  build.gradle, settings.gradle, gradle.properties
_headers.deploy      Cloudflare Pages _headers (APK download headers)
tests/               puppeteer-core scripts that drive the app in Chrome
```

## Run it

Serve `src/` over any static server, e.g. `npx serve src`, and open it on a phone.

## Rebuild the APK

1. JDK 17, Android SDK (platform 34, build-tools 34.0.0), Gradle 8.7.
2. `mkdir proj && cd proj`, copy `android/build.gradle`, `settings.gradle`, `gradle.properties`
   here, then `mkdir app`; `cp android/app-build.gradle app/build.gradle`;
   `cp -r android/app-src app/src`; `mkdir -p app/src/main/assets/www && cp -r ../src/. app/src/main/assets/www/`.
3. Put your keystore at `proj/mafateeh-release.jks`, set `sdk.dir` in `local.properties`.
4. Bump `versionCode` / `versionName` in `app/build.gradle`.
   `KS_PASS=... gradle --offline assembleRelease`
5. Output: `app/build/outputs/apk/release/app-release.apk`.
   Verify with `aapt2 dump badging` and `apksigner verify --print-certs`.
6. Publish under a new version-named file (`mafateeh-X.Y.apk`), never reuse a name.

**The signing key is not in this repo.** Android only installs an update over an installed app if it
is signed with the same key, so keep the original keystore backed up somewhere safe.
`app-build.gradle` reads the password from the environment (`KS_PASS`); no password is stored here.

## Redeploy the web app (Cloudflare Pages)

1. `site/` = a copy of `src/` + `_headers` + the APKs (`mafateeh-X.Y.apk` and `mafateeh.apk`).
   Update the file names in `_headers`.
2. Bump the cache name in `src/sw.js` (`mafateeh-vN`) on any asset change; the service worker is network-first.
3. Deploy with a short-lived API token that has **Cloudflare Pages: Edit**:

```bash
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
  npx wrangler@3 pages deploy site --project-name mafateeh --branch main --commit-dirty=true
```

4. Delete the token afterwards, then check the headers, the sha256 and the live app.

## Notes

- Units start empty: flats 1, 3, 4, 5 and 3 shops, every money field at 0.
- Backup / restore is a JSON file from the More tab; the app warns when no backup was taken recently.
- The fixtures in `tests/` use placeholder tenants and round amounts. No real tenant names, phone numbers or rents belong in this repo: it is public.
