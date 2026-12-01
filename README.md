# VIDFIND

Video clip identification for web and Android. React + TypeScript + Vite, Capacitor (Android), Supabase.

## Modes
- **Demo** (Supabase variables blank): labelled, invented sample results. A user's own video is never uploaded or given a result.
- **Live** (Supabase keys set): real accounts, uploads and history. Results come only from your identification service.
  Without one configured, analysis returns a clear error. There is no mock fallback.

## Run
    npm install
    npm run dev            # http://localhost:5173
    npm test
    npm run build          # web output in dist/ (host on any static HTTPS host)
    npm run build:preview  # single-file demo in dist-preview/

## Supabase project
Project **VIDFIND** (`zanopqhdilqfeenqotsz`, London, Free plan when created).
Done: tables and access rules, private `clips` bucket, `identify` and `delete-account` functions.
`.env` holds the project URL and public publishable key.

Still to do:
1. Host `dist/` on an HTTPS static host. Set `VITE_SITE_URL` in `.env` to that address and run `npm run build` again.
2. Supabase dashboard > Authentication > URL Configuration: set the Site URL to that address and add it to Redirect URLs.
   Keep email confirmation on. Set up custom SMTP before real users sign up.
3. Connect an identification service (`docs/PROVIDER_CONTRACT.md`). Add the secrets `VIDEO_ID_API_URL` and
   `VIDEO_ID_API_KEY` under Edge Functions > Secrets. `TMDB_READ_TOKEN` and `DAILY_LIMIT` are optional.

To redeploy later: `npx supabase link --project-ref zanopqhdilqfeenqotsz`, then `npx supabase db push`
and `npx supabase functions deploy identify` / `delete-account` (`supabase/config.toml` keeps their settings).
For a different project, change `.env` and `project_id`.

## Android
Option A, GitHub (nothing to install for the build):
1. Put this folder in a **private** GitHub repository, with this README at the top level. Include the hidden
   `.github` folder, `.env` (public values only) and `.gitignore`. GitHub Desktop keeps hidden files.
2. Open the repository on github.com: **Actions** > **Android debug APK** > **Run workflow**.
3. When it succeeds, download the `vidfind-debug-apk` artifact, unzip it and install `app-debug.apk` on a phone,
   allowing installation from that source when Android asks.

Option B, Android Studio (SDK and JDK 21): `npm install && npm run android:sync && npm run android:open`,
then Build > Build APK(s).

This is a debug APK for testing. Each GitHub build may be signed with a different debug key, so uninstall the old
one before installing a newer one. A Play Store release also needs a signed app bundle, a privacy policy and an
account-deletion web page. Confirm the app ID `com.vidfind.app` before first release.
Password reset is done on the website. Until a website is set as the Site URL in Supabase, the page opened by the
confirmation email may fail to load; try logging in to the app afterwards.

## Limits
- Default upload limit is 50 MB. To raise it, change the Supabase storage limit, the `clips` bucket limit and `VITE_MAX_UPLOAD_MB` together.
- Analysis is synchronous with a 110 s provider timeout; check your plan's Edge Function limits. Longer jobs need a queue.
- Clips are removed after analysis. Abandoned uploads are swept on the same user's next search;
  add a scheduled cleanup for users who never return.
- `DAILY_LIMIT` caps searches per user. It does not cap raw uploads or new sign-ups: enable CAPTCHA and monitor usage.

## Before launch
Privacy policy and terms; rights to process uploaded clips; terms for each provider (including TMDB and JustWatch
attribution and commercial use); review the viewing-link allowlist; a trademark check on the name VIDFIND.
