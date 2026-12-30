# Frontend

React + Vite dashboard for the VaultGuard encrypted password vault.

## Features

- Account registration, login, and password reset flow
- Vault setup and master password unlock screens
- Dashboard UI for creating, editing, deleting, searching, and filtering credentials (categories, tags, notes, favorites)
- Cryptographically random (`crypto.getRandomValues`) password generator and strength indicator
- On-demand secret reveal with 30-second auto-hide and 30-minute client inactivity auto-lock
- Per-user one-time import from legacy browser `localStorage`

## Live URL

- Vercel: https://vault-gaurd-credential-manager.vercel.app/

## Environment

Create `.env` from `.env.example`:

```bash
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

## Scripts

- `npm run dev`: run local frontend
- `npm run build`: production build
- `npm run lint`: run ESLint
- `npm run preview`: preview production build
