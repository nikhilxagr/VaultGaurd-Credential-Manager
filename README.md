<div align="center">
	<img
		src="https://capsule-render.vercel.app/api?type=waving&height=200&section=header&text=VaultGuard%20Credential%20Manager&fontSize=36&fontAlignY=35&fontColor=ffffff&color=0:0f2027,50:203a43,100:2c5364&animation=twinkling"
		alt="VaultGuard Credential Manager"
	/>
	<p>
		Multi-user credential vault with a React + Vite dashboard, Express + MongoDB API, and a Chrome MV3 autofill companion.
	</p>
	<p>
		<img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square" alt="React 19" />
		<img src="https://img.shields.io/badge/Vite-7-646cff?style=flat-square" alt="Vite 7" />
		<img src="https://img.shields.io/badge/Express-4-000000?style=flat-square" alt="Express 4" />
		<img src="https://img.shields.io/badge/MongoDB-7-47a248?style=flat-square" alt="MongoDB Driver 7" />
		<img src="https://img.shields.io/badge/Chrome_Extension-MV3-4285f4?style=flat-square" alt="Chrome MV3" />
	</p>
	<p>
		<a href="#live-urls">Live URLs</a> | <a href="#features">Features</a> | <a href="#tech-stack">Tech Stack</a> | <a href="#local-development">Local Development</a>
	</p>
</div>

## Overview

VaultGuard Credential Manager is a multi-user password vault with account authentication (email/password + email password reset), per-user encrypted credential storage, session-based vault unlock, and an optional Chrome MV3 autofill companion (`PassMongo Autofill`) powered by domain lookup endpoints.

## Live URLs

- Frontend (Vercel): https://vault-gaurd-credential-manager.vercel.app/
- Backend (Render): https://vaultgaurd-credential-manager.onrender.com
- API base: https://vaultgaurd-credential-manager.onrender.com/api/v1

## Features

- Multi-user account signup, login, logout revocation, and email-based password reset
- Per-user master password setup with unlock and lock flow
- Sliding session TTL (`SESSION_TTL_MINUTES`) and client inactivity auto-lock
- Argon2id key derivation with HKDF-SHA-256 auth/KEK separation and AES-256-GCM encryption for passwords at rest
- Credential CRUD with search, categories, tags, notes, favorites, and auto-hiding secret reveal
- CSPRNG (`crypto.getRandomValues`) strong password generator and strength meter
- Domain lookup endpoint and Shadow DOM inline autofill in the Chrome MV3 extension
- Per-user one-time import from legacy `localStorage` passwords

## Tech Stack

### Frontend

- React 19 + React DOM
- Vite 7 build system
- Tailwind CSS, PostCSS, Autoprefixer
- React Toastify notifications
- ESLint 9

### Backend

- Node.js + Express 4
- MongoDB Node Driver 7
- Argon2 (`argon2id`) + Node `crypto` (`hkdfSync` + AES-256-GCM)
- JWT-based account auth with `tokenVersion` revocation
- Security middleware: Helmet, CORS, Express Rate Limit (global + stricter auth/unlock limiters)
- Nodemailer for password reset emails
- Morgan request logging
- `tldts` for domain parsing

### Browser Extension

- Chrome Extension Manifest v3 (`extension/`)
- Module service worker background + Shadow DOM content script
- Popup UI for account sign-in, vault unlock/lock, API base settings, and site matches

### Security Model & Primitives

- Account passwords hashed with Argon2id; JWTs carry `tokenVersion` and are revoked on logout and password reset
- Vault master password derives a root secret via Argon2id, then splits independent auth-verifier and key-wrapping keys via HKDF-SHA-256 (`vault_meta`)
- Randomly generated 32-byte `vaultKey` wraps/unwraps credential passwords using AES-256-GCM
- HMAC-SHA-256 blind indexes (`hostIndex`, `registrableDomainIndex`) for domain lookups
- **Note**: Vault decryption happens server-side while a vault session is unlocked in memory (not client-side zero-knowledge E2EE)

## Project Structure

```
backend/    Express API + account, vault, and credential services
frontend/   React dashboard
extension/  Chrome MV3 autofill companion
```

## Local Development

### 1) Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 2) Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Defaults:

- Backend: `http://localhost:3000`
- Frontend: `http://localhost:5173`

### 3) Browser Extension (MVP)

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click Load unpacked
4. Select the `extension` folder

Sign in with your account in the popup (after creating the account and initializing the vault in the web app), then unlock the vault to autofill matching logins.

## Environment Variables

Backend `.env` is required (see `backend/.env.example`):

- **Database & Server**: `MONGO_URI`, `DB_NAME`, `PORT`, `CLIENT_ORIGIN`, `APP_BASE_URL`
- **JWT & Reset**: `JWT_SECRET`, `JWT_ISSUER`, `JWT_EXPIRES_IN`, `PASSWORD_RESET_TOKEN_TTL_MINUTES`
- **SMTP (password reset)**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- **Crypto & Sessions**: `BLIND_INDEX_KEY`, `ARGON2_TIME_COST`, `ARGON2_MEMORY_COST_KIB`, `ARGON2_PARALLELISM`, `SESSION_TTL_MINUTES`
- **Rate Limits**: `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`, `AUTH_RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX_REQUESTS`
- **Extension CORS**: `ALLOW_CHROME_EXTENSION_ORIGINS` and optional `EXTENSION_ORIGINS`

Frontend `.env`:

- `VITE_API_BASE_URL=http://localhost:3000/api/v1`

## Notes

- Keep `ALLOW_CHROME_EXTENSION_ORIGINS=true` (or populate `EXTENSION_ORIGINS`) in backend env for Chrome extension requests.
- Initialize your account and vault master password in the web app before unlocking from the extension.
- Vault sessions are held in backend process memory; server restarts or free-tier spin-downs require unlocking again.

## Deployment

- Backend (Render): https://vaultgaurd-credential-manager.onrender.com (config: `render.yaml`)
- Frontend (Vercel): https://vault-gaurd-credential-manager.vercel.app/ (config: `frontend/vercel.json`)
