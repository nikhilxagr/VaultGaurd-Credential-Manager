# PassMongo Browser Extension (MVP)

Manifest v3 autofill companion for the VaultGuard backend API.

## Current capabilities

- Account sign-in/sign-out and backend API URL configuration from the popup
- Unlock or lock the backend vault session from the popup (with sliding 30-minute auto-lock alarm)
- Query matching credentials by active tab domain
- Render Shadow DOM-isolated inline suggestions on login fields
- Autofill username and password cleanly on standard and React/SPA forms via secret retrieval endpoint
- Prompt to save new submitted logins when not already stored for the site

## Live Backend

- Render: https://vaultgaurd-credential-manager.onrender.com
- API base: https://vaultgaurd-credential-manager.onrender.com/api/v1

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this `extension` folder

## Backend requirements

- Run backend on `http://localhost:3000` (or set your deployed `/api/v1` base URL in the popup)
- Keep `ALLOW_CHROME_EXTENSION_ORIGINS=true` (or configure `EXTENSION_ORIGINS`) in backend env
- Create your account and initialize the vault in the web app before signing in from the extension

## Notes

- Vault unlock/decryption is performed by the backend session; a future iteration could move KDF and AES-GCM decryption client-side for zero-knowledge E2EE.
