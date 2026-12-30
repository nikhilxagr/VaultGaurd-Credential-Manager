import { normalizeDomain } from "../shared/domain.js";

const STORAGE_KEYS = {
  accountToken: "account_token",
  accountEmail: "account_email",
  vaultToken: "vault_token",
  vaultExpiresAt: "vault_expires_at",
  apiBase: "api_base",
};

const AUTO_LOCK_ALARM = "vault-auto-lock";
const DEFAULT_API_BASE = "http://localhost:3000/api/v1";
const AUTO_LOCK_MINUTES = 30;

const getStorageArea = () => chrome.storage.session || chrome.storage.local;

const normalizeApiBase = (rawUrl) => {
  const candidate = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!candidate) {
    return DEFAULT_API_BASE;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("Backend API URL must be a valid http or https URL.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Backend API URL must use http or https.");
  }

  return parsed.toString().replace(/\/+$/, "");
};

const getApiBase = async () => {
  const value = await chrome.storage.local.get(STORAGE_KEYS.apiBase);
  return value[STORAGE_KEYS.apiBase] || DEFAULT_API_BASE;
};

const renewAutoLockAlarm = async () => {
  await chrome.alarms.create(AUTO_LOCK_ALARM, {
    delayInMinutes: AUTO_LOCK_MINUTES,
  });
};

const getVaultSession = async () => {
  const storage = getStorageArea();
  const data = await storage.get([
    STORAGE_KEYS.vaultToken,
    STORAGE_KEYS.vaultExpiresAt,
  ]);

  return {
    token: data[STORAGE_KEYS.vaultToken] || "",
    expiresAt: data[STORAGE_KEYS.vaultExpiresAt] || null,
  };
};

const setVaultSession = async ({ token, expiresAt }) => {
  const storage = getStorageArea();

  await storage.set({
    [STORAGE_KEYS.vaultToken]: token,
    [STORAGE_KEYS.vaultExpiresAt]: expiresAt || null,
  });

  await renewAutoLockAlarm();
};

const clearVaultSession = async () => {
  const storage = getStorageArea();

  await storage.remove([STORAGE_KEYS.vaultToken, STORAGE_KEYS.vaultExpiresAt]);
  await chrome.alarms.clear(AUTO_LOCK_ALARM);
};

const getAccountSession = async () => {
  const data = await chrome.storage.local.get([
    STORAGE_KEYS.accountToken,
    STORAGE_KEYS.accountEmail,
  ]);

  return {
    token: data[STORAGE_KEYS.accountToken] || "",
    email: data[STORAGE_KEYS.accountEmail] || "",
  };
};

const setAccountSession = async ({ token, email }) => {
  await chrome.storage.local.set({
    [STORAGE_KEYS.accountToken]: token,
    [STORAGE_KEYS.accountEmail]: email || "",
  });
};

const clearAccountSession = async () => {
  await chrome.storage.local.remove([
    STORAGE_KEYS.accountToken,
    STORAGE_KEYS.accountEmail,
  ]);
  await clearVaultSession();
};

const setApiBase = async (rawUrl) => {
  const previous = await getApiBase();
  const next = normalizeApiBase(rawUrl);

  await chrome.storage.local.set({
    [STORAGE_KEYS.apiBase]: next,
  });

  if (previous !== next) {
    await clearAccountSession();
  }

  return next;
};

const apiRequest = async (
  path,
  { method = "GET", accessToken, vaultToken, body } = {},
) => {
  const apiBase = await getApiBase();
  const url = `${apiBase}${path}`;

  const headers = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  if (vaultToken) {
    headers["X-Vault-Token"] = vaultToken;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload.error || payload.message || "Request failed.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
};

const withActiveAccount = async () => {
  const account = await getAccountSession();

  if (!account.token) {
    throw new Error("Login required in extension.");
  }

  return account;
};

const withActiveVaultSession = async () => {
  const account = await withActiveAccount();
  const session = await getVaultSession();

  if (!session.token) {
    throw new Error("Vault is locked in extension. Unlock it from the popup.");
  }

  return { account, session };
};

const vaultApiRequest = async (path, options = {}) => {
  const { account, session } = await withActiveVaultSession();

  try {
    const response = await apiRequest(path, {
      ...options,
      accessToken: account.token,
      vaultToken: session.token,
    });
    await renewAutoLockAlarm();
    return response;
  } catch (error) {
    if (error.status === 401) {
      const msg = (error.message || "").toLowerCase();
      if (msg.includes("vault")) {
        await clearVaultSession();
      } else {
        await clearAccountSession();
      }
    }
    throw error;
  }
};

const getCredentialsForDomain = async (domainInput) => {
  const normalized = normalizeDomain(domainInput);

  if (!normalized) {
    return [];
  }

  const response = await vaultApiRequest(
    `/credentials/domain/${encodeURIComponent(normalized.host)}`,
  );

  return response.data || [];
};

const unlockVault = async (masterPassword) => {
  const account = await withActiveAccount();

  try {
    const response = await apiRequest("/auth/unlock", {
      method: "POST",
      accessToken: account.token,
      body: { masterPassword },
    });

    await setVaultSession(response.data);
    return response.data;
  } catch (error) {
    if (
      error.status === 401 &&
      !(error.message || "").toLowerCase().includes("master password")
    ) {
      await clearAccountSession();
    }
    throw error;
  }
};

const lockVault = async () => {
  const account = await getAccountSession();
  const { token } = await getVaultSession();

  if (token && account.token) {
    try {
      await apiRequest("/auth/lock", {
        method: "POST",
        accessToken: account.token,
        vaultToken: token,
      });
    } catch {
      // Local lock should always proceed even if API call fails.
    }
  }

  await clearVaultSession();
  return true;
};

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === AUTO_LOCK_ALARM) {
    await clearVaultSession();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handle = async () => {
    switch (message?.type) {
      case "vault.getStatus": {
        const account = await getAccountSession();
        const session = await getVaultSession();
        const apiBase = await getApiBase();

        if (!account.token) {
          return {
            authenticated: false,
            initialized: false,
            unlocked: false,
            tokenPresent: false,
            apiBase,
            accountEmail: "",
          };
        }

        let response;
        try {
          response = await apiRequest("/auth/status", {
            accessToken: account.token,
            vaultToken: session.token || undefined,
          });
        } catch (error) {
          if (error.status === 401) {
            await clearAccountSession();
            return {
              authenticated: false,
              initialized: false,
              unlocked: false,
              tokenPresent: false,
              apiBase,
              accountEmail: "",
            };
          }
          throw error;
        }

        if (session.token && !response.data?.unlocked) {
          await clearVaultSession();
        }

        return {
          ...response.data,
          authenticated: true,
          tokenPresent: Boolean(session.token && response.data?.unlocked),
          apiBase,
          accountEmail: account.email || "",
        };
      }
      case "account.login": {
        const response = await apiRequest("/account/login", {
          method: "POST",
          body: {
            email: message.email,
            password: message.password,
          },
        });

        const { token, user } = response.data;
        await clearVaultSession();
        await setAccountSession({ token, email: user.email });
        return { user };
      }
      case "account.logout": {
        const account = await getAccountSession();

        if (account.token) {
          try {
            await apiRequest("/account/logout", {
              method: "POST",
              accessToken: account.token,
            });
          } catch {
            // Ignore logout API errors.
          }
        }

        await clearAccountSession();
        return { ok: true };
      }
      case "vault.setApiBase": {
        const apiBase = await setApiBase(message.apiBase);
        return { apiBase };
      }
      case "vault.unlock": {
        if (!message.masterPassword) {
          throw new Error("Master password is required.");
        }

        return unlockVault(message.masterPassword);
      }
      case "vault.lock": {
        await lockVault();
        return { locked: true };
      }
      case "credentials.byDomain": {
        const data = await getCredentialsForDomain(
          message.domain || sender?.url || "",
        );
        return { items: data };
      }
      case "credentials.secret": {
        const response = await vaultApiRequest(
          `/credentials/${encodeURIComponent(message.id)}/secret`,
        );
        return response.data;
      }
      case "credentials.touch": {
        await vaultApiRequest(
          `/credentials/${encodeURIComponent(message.id)}/touch`,
          { method: "POST" },
        );
        return { ok: true };
      }
      case "credentials.create": {
        const response = await vaultApiRequest("/credentials", {
          method: "POST",
          body: message.payload,
        });
        return response.data;
      }
      default:
        throw new Error("Unsupported message type.");
    }
  };

  handle()
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});
