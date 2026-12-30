import { normalizeDomain } from "../shared/domain.js";

const els = {
  statusText: document.getElementById("statusText"),
  accountEmail: document.getElementById("accountEmail"),
  accountPanel: document.getElementById("accountPanel"),
  accountForm: document.getElementById("accountForm"),
  accountEmailInput: document.getElementById("accountEmailInput"),
  accountPassword: document.getElementById("accountPassword"),
  unlockPanel: document.getElementById("unlockPanel"),
  actionsPanel: document.getElementById("actionsPanel"),
  matchesPanel: document.getElementById("matchesPanel"),
  unlockForm: document.getElementById("unlockForm"),
  masterPassword: document.getElementById("masterPassword"),
  lockVault: document.getElementById("lockVault"),
  logoutAccount: document.getElementById("logoutAccount"),
  refreshMatches: document.getElementById("refreshMatches"),
  matchesList: document.getElementById("matchesList"),
  activeDomain: document.getElementById("activeDomain"),
  apiBase: document.getElementById("apiBase"),
  saveApiBase: document.getElementById("saveApiBase"),
};

let currentDomain = "";

const sendMessage = (payload) => {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(payload, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }

      if (!response || !response.ok) {
        reject(new Error(response?.error || "Request failed."));
        return;
      }

      resolve(response.data);
    });
  });
};

const setAccountUi = (message) => {
  els.statusText.textContent = message || "Sign in required";
  els.accountPanel.classList.remove("hidden");
  els.unlockPanel.classList.add("hidden");
  els.actionsPanel.classList.add("hidden");
  els.matchesPanel.classList.add("hidden");
};

const setLockedUi = (message) => {
  els.statusText.textContent = message || "Vault is locked";
  els.accountPanel.classList.add("hidden");
  els.unlockPanel.classList.remove("hidden");
  els.actionsPanel.classList.add("hidden");
  els.matchesPanel.classList.add("hidden");
};

const setUnlockedUi = (message) => {
  els.statusText.textContent = message || "Vault unlocked";
  els.accountPanel.classList.add("hidden");
  els.unlockPanel.classList.add("hidden");
  els.actionsPanel.classList.remove("hidden");
  els.matchesPanel.classList.remove("hidden");
};

const loadCurrentTabDomain = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.url) {
    currentDomain = "";
    els.activeDomain.textContent = "Current site: unavailable";
    return;
  }

  const normalized = normalizeDomain(tab.url);
  currentDomain = normalized?.host || "";
  els.activeDomain.textContent = currentDomain
    ? `Current site: ${currentDomain}`
    : "Current site: unavailable";
};

const renderMatches = (items) => {
  els.matchesList.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No matching credentials for this domain";
    els.matchesList.appendChild(li);
    return;
  }

  items.slice(0, 6).forEach((item) => {
    const li = document.createElement("li");

    const title = document.createElement("strong");
    title.textContent = item.username;

    const meta = document.createElement("span");
    const favoriteTag = item.favorite ? " · Favorite" : "";
    meta.textContent = `${item.site} · ${item.category || "General"}${favoriteTag}`;

    li.appendChild(title);
    li.appendChild(meta);

    els.matchesList.appendChild(li);
  });
};

const refreshMatches = async () => {
  if (!currentDomain) {
    renderMatches([]);
    return;
  }

  const result = await sendMessage({
    type: "credentials.byDomain",
    domain: currentDomain,
  });

  renderMatches(result.items || []);
};

const initialize = async () => {
  try {
    const status = await sendMessage({ type: "vault.getStatus" });

    if (status.apiBase) {
      els.apiBase.value = status.apiBase;
    }

    els.accountEmail.textContent = status.accountEmail
      ? `Account: ${status.accountEmail}`
      : "";

    await loadCurrentTabDomain();

    if (!status.authenticated) {
      setAccountUi();
      return;
    }

    if (!status.initialized) {
      setLockedUi("Initialize vault in the web app first");
      return;
    }

    if (status.unlocked && status.tokenPresent) {
      setUnlockedUi();
      await refreshMatches();
      return;
    }

    setLockedUi();
  } catch (error) {
    setLockedUi(error.message || "Unable to reach backend API");
  }
};

els.unlockForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const masterPassword = els.masterPassword.value.trim();
  if (!masterPassword) {
    return;
  }

  const submitBtn = els.unlockForm.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  try {
    await sendMessage({ type: "vault.unlock", masterPassword });
    els.masterPassword.value = "";
    setUnlockedUi();
    await refreshMatches();
  } catch (error) {
    setLockedUi(error.message || "Unlock failed");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

els.accountForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = els.accountEmailInput.value.trim();
  const password = els.accountPassword.value.trim();

  if (!email || !password) {
    return;
  }

  const submitBtn = els.accountForm.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  try {
    await sendMessage({ type: "account.login", email, password });
    els.accountPassword.value = "";
    await initialize();
  } catch (error) {
    setAccountUi(error.message || "Sign in failed");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

els.lockVault.addEventListener("click", async () => {
  try {
    await sendMessage({ type: "vault.lock" });
  } finally {
    setLockedUi("Vault locked");
  }
});

els.logoutAccount.addEventListener("click", async () => {
  try {
    await sendMessage({ type: "account.logout" });
  } finally {
    els.accountEmail.textContent = "";
    setAccountUi("Signed out");
  }
});

els.refreshMatches.addEventListener("click", async () => {
  els.refreshMatches.disabled = true;
  try {
    await loadCurrentTabDomain();
    await refreshMatches();
    setUnlockedUi();
  } catch (error) {
    setUnlockedUi(error.message || "Failed to load domain matches");
  } finally {
    els.refreshMatches.disabled = false;
  }
});

els.saveApiBase.addEventListener("click", async () => {
  const apiBase = els.apiBase.value.trim();
  els.saveApiBase.disabled = true;

  try {
    const result = await sendMessage({ type: "vault.setApiBase", apiBase });
    els.apiBase.value = result.apiBase;
    await initialize();
    els.statusText.textContent = `API base saved (${els.statusText.textContent})`;
  } catch (error) {
    els.statusText.textContent = error.message || "Could not update API base";
  } finally {
    els.saveApiBase.disabled = false;
  }
});

initialize();
