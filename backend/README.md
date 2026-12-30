# Backend

Express API for the multi-user encrypted password vault.

## Features

- Environment validation from `.env`
- Security middleware: Helmet, CORS, proxy-aware rate limiting (global + stricter auth/unlock limiters)
- Account signup, login, logout (`tokenVersion` revocation), and SMTP password reset
- Vault setup / unlock / lock endpoints with Argon2id + HKDF-SHA-256 key separation and legacy KDF auto-migration
- AES-256-GCM encryption for stored credential passwords
- Credential CRUD, secret reveal endpoint, `touch` usage tracking, and legacy import endpoint
- Domain lookup endpoint for extension autofill (`GET /api/v1/credentials/domain/:domain`)

## Live URL

- Render: https://vaultgaurd-credential-manager.onrender.com
- API base: https://vaultgaurd-credential-manager.onrender.com/api/v1

## Environment

See `.env.example` for all required and optional keys, including:

- `MONGO_URI`, `DB_NAME`, `JWT_SECRET`, `BLIND_INDEX_KEY`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `AUTH_RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX_REQUESTS`
- `ALLOW_CHROME_EXTENSION_ORIGINS`, `EXTENSION_ORIGINS`

## Scripts

- `npm run dev`: start in watch mode
- `npm start`: start in normal mode

## API Endpoints

- Health: `GET /api/health`
- Account: `/api/v1/account/*` (`signup`, `login`, `me`, `logout`, `password-reset/request`, `password-reset/confirm`)
- Vault auth: `/api/v1/auth/*` (`status`, `kdf-params`, `setup`, `unlock`, `lock`)
- Credentials: `/api/v1/credentials/*` (`GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `GET /:id/secret`, `POST /:id/touch`, `GET /domain/:domain`, `POST /import-legacy`)
