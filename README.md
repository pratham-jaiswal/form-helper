# FormHelper

Voice-first Google Form creation for English and Hindi, built with Next.js and plain CSS.

## Local setup

Use Node.js 24, copy `.env.example` to `.env`, and configure your credentials. Do not share or commit credentials. In Google Cloud, add `http://localhost:3000/api/auth/google/callback` to the web client's authorized redirect URIs.

Start the app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

Required environment variables:
- `OPENROUTER_API_KEY`: OpenRouter API key for chat and fallback speech-to-text.
- `OPENROUTER_CHAT_MODELS`: Optional comma-separated list of OpenAI models on OpenRouter, tried in order.
- `OPENROUTER_STT_MODELS`: Optional comma-separated list of audio-capable models on OpenRouter for non-Chromium browsers (e.g. Firefox), tried in order.
- `GCP_CLIENT_ID` & `GCP_CLIENT_SECRET`: Google OAuth Web client credentials.
- `SESSION_SECRET`: At least 32 random characters, stable across restarts.
- `SITE_URL`: App origin (`http://localhost:3000` locally, or your `https://...` domain in production).

Google sessions are stored in encrypted `httpOnly` cookies (`iron-session`), so no local database or persistent disk storage is required.

### Optional sharing lookups

For contact suggestions, enable the Google People API and add `https://www.googleapis.com/auth/contacts.readonly` to the OAuth consent screen. For group selection, enable the Admin SDK API and add `https://www.googleapis.com/auth/admin.directory.group.readonly`. Manual email entry remains available when lookup is unavailable.

## Production (Vercel)

Set the environment variables above in Vercel (with `SITE_URL=https://<your-app>.vercel.app`) and add `https://<your-app>.vercel.app/api/auth/google/callback` to Google Cloud Console's authorized redirect URIs. Keep your Google OAuth consent screen in **Testing** mode with allowed **Test users** to restrict who can sign in.

## Verification

Run `npm test`, `npm run test:live` (uses `.env` against live OpenRouter/Redis), `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
