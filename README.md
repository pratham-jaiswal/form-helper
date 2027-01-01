# FormHelper

[![License: AGPL v3](https://img.shields.io/github/license/pratham-jaiswal/form-helper?v=2)](./LICENSE)
[![CodeFactor](https://www.codefactor.io/repository/github/pratham-jaiswal/form-helper/badge)](https://www.codefactor.io/repository/github/pratham-jaiswal/form-helper/badge)
<!-- [![codecov](https://codecov.io/gh/pratham-jaiswal/form-helper/graph/badge.svg)](https://codecov.io/gh/pratham-jaiswal/form-helper) -->

FormHelper is a voice-first, accessible AI assistant for creating, editing, and sharing Google Forms through natural conversation. It connects directly to your Google account so forms live in your own Google Drive with zero separate form database.

## Features

- **Google OAuth & Direct Drive Storage:** Sign in with Google to create, update, and list forms directly in your Google Drive, with optional Google Contacts and Google Groups lookup for sharing.
- **Voice & Chat AI Assistant (OpenRouter):**
  - Strictly scoped to creating, editing, structuring, and sharing Google Forms through natural conversation.
  - Build or edit forms by typing or speaking (browser `SpeechRecognition` with `MediaRecorder` silence auto-stop + OpenRouter audio STT fallback for non-Chromium browsers like Firefox).
  - Optional **Read aloud** voice replies (`SpeechSynthesis` with OpenRouter TTS fallback) and optional web search context.
  - Ordered comma-separated model fallback chains for chat, STT, and TTS.
- **Preview & Response Management:** Review, reorder, duplicate, or edit questions before publishing, choose sharing permissions (`Restricted`, `Specific people`, `Google Group`, or `Anyone with the link`), and view form responses or linked Google Sheets.
- **Multi-Language & Accessible UI:** Full English (`en`) and Hindi (`hi`) support persisted across routes, plus light/dark/system themes with a smooth contour-wave transition and `prefers-reduced-motion` support.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Auth & Storage:** `iron-session`, `ioredis` (Upstash Redis), `google-auth-library`
- **AI & Voice:** OpenRouter (Chat, STT, TTS), Web Speech API
- **Testing & Quality:** Vitest, Testing Library, Codecov, ESLint

## Getting Started

### Prerequisites

- **Node.js 24+**
- A [Google Cloud](https://console.cloud.google.com/) OAuth 2.0 Web Client (with Google Forms API enabled; optionally People API and Admin SDK API for Contacts/Groups lookup)
- An [OpenRouter](https://openrouter.ai/keys) API key
- A Redis instance such as [Upstash Redis](https://upstash.com/) (required in production; optional locally)

### Local Setup

```sh
git clone https://github.com/pratham-jaiswal/form-helper.git
cd form-helper
npm install
```

Copy `.env.example` to `.env` and fill in your credentials (see [Environment Variables](#environment-variables)).

In Google Cloud Console, add `http://localhost:3000/api/auth/google/callback` to your OAuth client's **Authorized redirect URIs**.

Run the development server:

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on `0.0.0.0` |
| `npm run build` | Build the production Next.js bundle |
| `npm start` | Start the production server on `127.0.0.1` |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run unit, route, and UI tests (`tests/*.test.*`, mocked external APIs) |
| `npm run test:coverage` | Run Vitest with V8 coverage (`text` and `lcov` reports) |
| `npm run test:live` | Run live external-API integration tests (`tests/live`) using `.env` |

## Environment Variables

Create `.env` from [`.env.example`](./.env.example).

| Variable | Scope | Required | Description & How to Get It |
| --- | --- | --- | --- |
| `OPENROUTER_API_KEY` | Server-only | Yes | From [OpenRouter Keys](https://openrouter.ai/keys). Used by `/api/agent`, `/api/stt`, and `/api/tts`. |
| `OPENROUTER_CHAT_MODELS` | Server-only | No | Ordered comma-separated OpenRouter chat models tried as fallbacks. |
| `OPENROUTER_STT_MODELS` | Server-only | No | Ordered comma-separated audio-capable models for `/api/stt` fallback (non-Chromium browsers). |
| `OPENROUTER_TTS_MODELS` | Server-only | No | Ordered comma-separated audio models for `/api/tts` fallback. |
| `REDIS_URL` | Server-only | Prod only | Redis connection URL (e.g. Upstash `rediss://...`). Falls back to in-memory/cookie-only locally when unset. |
| `REDIS_KEY_PREFIX` | Server-only | No | Optional Redis key prefix override. Defaults to `formhelper:local` in dev/test and `formhelper` in production. |
| `GCP_CLIENT_ID` | Server-only | Yes | OAuth 2.0 Client ID from Google Cloud Console. |
| `GCP_CLIENT_SECRET` | Server-only | Yes | OAuth 2.0 Client Secret from Google Cloud Console. |
| `SESSION_SECRET` | Server-only | Yes | Random secret (minimum 32 characters, e.g. `openssl rand -base64 32`) used to encrypt sessions. |
| `SITE_URL` | Server-only | Yes | Public origin (`http://localhost:3000` locally, or `https://<your-domain>` in production) for OAuth redirects. |

## Architecture & Security

- **Encrypted Sessions & Device Limits:** Google OAuth credentials are sealed with `iron-session` (`httpOnly`, `SameSite=Lax`, `Secure` in production) and stored in Redis when `REDIS_URL` is configured (7-day TTL). Each Google account is limited to **2 signed-in devices** (a 3rd login invalidates the oldest device's session) and **1 active device at a time** (concurrent requests from another device return `409`).
- **Environment-Isolated Redis Keys:** Keys are automatically namespaced as `formhelper:local:*` in local/test environments and `formhelper:*` in production so a single free Upstash instance can be shared safely.
- **Rate Limiting & Validation:** API routes enforce per-user per-minute rate limits (`withinRateLimit`) and strict `zod` request/form-spec validation.
- **Invite-Only Access:** Keep the Google OAuth consent screen in **Testing** mode with approved **Test users** to restrict who can sign in and use your API quotas.


## License

This project is licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE).

## Support

If you find this project useful, you can support it on [Patreon](https://www.patreon.com/collection/1819237).

<a href="https://www.patreon.com/MaxxDevs"><img width="200px" src="https://res.cloudinary.com/dhzmockpa/image/upload/v1745678642/PATREON_Lockup_Horizontal_BLACK_RGB_rgl86v.svg" alt="Patreon" /></a>
