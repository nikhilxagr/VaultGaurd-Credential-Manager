(() => {
  if (window.top !== window.self) {
    return;
  }

  const PORTAL_ID = "passmongo-suggestion-root";

  const MULTI_LABEL_TLDS = new Set([
    "co.uk",
    "com.au",
    "co.in",
    "co.jp",
    "com.br",
    "com.mx",
    "com.tr",
    "com.sg",
    "com.cn",
  ]);

  const state = {
    activeForm: null,
    activeAnchor: null,
    usernameInput: null,
    passwordInput: null,
    suggestions: [],
    portalHost: null,
    shadowRoot: null,
    popupNode: null,
  };

  const normalizeDomain = (value) => {
    if (!value || typeof value !== "string") {
      return null;
    }

    let host = "";

    try {
      const url =
        value.startsWith("http://") || value.startsWith("https://")
          ? new URL(value)
          : new URL(`https://${value}`);
      host = url.hostname.toLowerCase();
    } catch {
      host = value
        .replace(/^https?:\/\//i, "")
        .split("/")[0]
        .split(":")[0]
        .toLowerCase();
    }

    if (!host) {
      return null;
    }

    const parts = host.split(".").filter(Boolean);
    let registrableDomain = host;

    if (parts.length > 2) {
      const lastTwo = parts.slice(-2).join(".");
      registrableDomain = MULTI_LABEL_TLDS.has(lastTwo)
        ? parts.slice(-3).join(".")
        : lastTwo;
    }

    return { host, registrableDomain };
  };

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

  const setNativeInputValue = (input, value) => {
    const prototype = Object.getPrototypeOf(input);
    const descriptor =
      Object.getOwnPropertyDescriptor(prototype, "value") ||
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");

    if (descriptor && typeof descriptor.set === "function") {
      descriptor.set.call(input, value);
    } else {
      input.value = value;
    }

    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const getPasswordInputs = (form) => {
    if (!form) {
      return [];
    }

    return Array.from(form.querySelectorAll('input[type="password"]')).filter(
      (input) => !input.disabled,
    );
  };

  const getUsernameInput = (form) => {
    if (!form) {
      return null;
    }

    const candidates = Array.from(
      form.querySelectorAll(
        'input[type="email"], input[type="text"], input:not([type])',
      ),
    ).filter(
      (input) => !input.disabled && !input.readOnly && input.type !== "search",
    );

    return (
      candidates.find((input) => {
        const auto = (input.autocomplete || "").toLowerCase();
        if (auto === "username" || auto === "email") {
          return true;
        }

        const fieldHint = `${input.name || ""} ${input.id || ""} ${input.placeholder || ""}`.toLowerCase();
        return (
          fieldHint.includes("user") ||
          fieldHint.includes("email") ||
          fieldHint.includes("login") ||
          fieldHint.includes("account")
        );
      }) ||
      candidates[0] ||
      null
    );
  };

  const removeSuggestionPopup = () => {
    if (state.popupNode) {
      state.popupNode.remove();
      state.popupNode = null;
    }
    state.activeAnchor = null;
  };

  const ensureShadowPortal = () => {
    if (state.portalHost && state.shadowRoot && document.body?.contains(state.portalHost)) {
      return state.shadowRoot;
    }

    let host = document.getElementById(PORTAL_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = PORTAL_ID;
      document.body.appendChild(host);
    }

    const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });

    if (!shadow.querySelector('link[data-passmongo-style="true"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.dataset.passmongoStyle = "true";
      link.href = chrome.runtime.getURL("src/content/content-style.css");
      shadow.appendChild(link);
    }

    state.portalHost = host;
    state.shadowRoot = shadow;
    return shadow;
  };

  const placePopupNear = (target, popup) => {
    if (!target || !popup) {
      return;
    }

    const rect = target.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - 368);
    const clampedLeft = Math.min(Math.max(8, rect.left), maxLeft);

    popup.style.top = `${window.scrollY + rect.bottom + 6}px`;
    popup.style.left = `${window.scrollX + clampedLeft}px`;
  };

  const fillCredential = async (credential) => {
    if (!state.passwordInput || !state.usernameInput) {
      return;
    }

    const secret = await sendMessage({
      type: "credentials.secret",
      id: credential.id,
    });

    setNativeInputValue(state.usernameInput, credential.username);
    setNativeInputValue(state.passwordInput, secret.password);

    sendMessage({ type: "credentials.touch", id: credential.id }).catch(() => {
      // Metadata update is non-critical for autofill.
    });

    removeSuggestionPopup();
  };

  const renderSuggestions = (target) => {
    removeSuggestionPopup();

    const shadow = ensureShadowPortal();
    const popup = document.createElement("div");
    popup.className = "passmongo-suggestions";

    const title = document.createElement("h4");
    title.textContent = "Vault suggestions";
    popup.appendChild(title);

    if (!state.suggestions.length) {
      const empty = document.createElement("p");
      empty.className = "passmongo-empty";
      empty.textContent = "No matching credentials for this site";
      popup.appendChild(empty);
    } else {
      state.suggestions.forEach((item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "passmongo-item";

        const strong = document.createElement("strong");
        strong.textContent = item.username;

        const info = document.createElement("span");
        info.textContent = `${item.site} · ${item.category || "General"}`;

        button.appendChild(strong);
        button.appendChild(info);

        button.addEventListener("click", () => {
          fillCredential(item).catch(() => {
            removeSuggestionPopup();
          });
        });

        popup.appendChild(button);
      });
    }

    state.activeAnchor = target;
    placePopupNear(target, popup);
    shadow.appendChild(popup);
    state.popupNode = popup;
  };

  const loadSuggestions = async (target) => {
    const normalized = normalizeDomain(window.location.hostname);
    if (!normalized) {
      return;
    }

    const data = await sendMessage({
      type: "credentials.byDomain",
      domain: normalized.host,
    });

    state.suggestions = Array.isArray(data.items) ? data.items : [];
    renderSuggestions(target);
  };

  const setFormContext = (input) => {
    const form = input.closest("form");
    const passwordInputs = getPasswordInputs(form);

    if (!form || passwordInputs.length === 0) {
      return false;
    }

    const usernameInput = getUsernameInput(form);

    state.activeForm = form;
    state.usernameInput = usernameInput;
    state.passwordInput = passwordInputs[0];

    return true;
  };

  const isAlreadySavedForSite = async (username) => {
    const targetUsername = username.trim().toLowerCase();
    if (!targetUsername) {
      return false;
    }

    let items = state.suggestions;
    if (!items.length) {
      try {
        const normalized = normalizeDomain(window.location.hostname);
        if (normalized) {
          const data = await sendMessage({
            type: "credentials.byDomain",
            domain: normalized.host,
          });
          items = Array.isArray(data.items) ? data.items : [];
        }
      } catch {
        // Locked or unauthenticated extension should skip intrusive save prompts.
        return true;
      }
    }

    return items.some(
      (item) => (item.username || "").trim().toLowerCase() === targetUsername,
    );
  };

  const attachSavePrompt = (form) => {
    if (form.dataset.passmongoBound === "true") {
      return;
    }

    form.dataset.passmongoBound = "true";

    form.addEventListener("submit", () => {
      if (getPasswordInputs(form).length > 1) {
        // Skip registration / password-change forms with multiple password fields.
        return;
      }

      const username = state.usernameInput?.value?.trim() || "";
      const password = state.passwordInput?.value?.trim() || "";

      if (username.length < 3 || password.length < 6) {
        return;
      }

      window.setTimeout(async () => {
        const exists = await isAlreadySavedForSite(username);
        if (exists) {
          return;
        }

        const shouldSave = window.confirm(
          "Save this login to VaultGuard?",
        );
        if (!shouldSave) {
          return;
        }

        try {
          await sendMessage({
            type: "credentials.create",
            payload: {
              site: window.location.origin,
              username,
              password,
              notes: "Saved from browser extension",
              category: "Web",
              tags: ["autofill"],
              favorite: false,
            },
          });
        } catch {
          // Background script surfaces lock/auth state in extension popup.
        }
      }, 300);
    });
  };

  document.addEventListener(
    "focusin",
    (event) => {
      const target = event.target;

      if (!(target instanceof HTMLInputElement)) {
        return;
      }

      const supportedType = ["password", "email", "text", ""].includes(
        target.type,
      );
      if (!supportedType) {
        return;
      }

      const hasContext = setFormContext(target);
      if (!hasContext) {
        return;
      }

      attachSavePrompt(state.activeForm);

      if (target === state.usernameInput || target === state.passwordInput) {
        loadSuggestions(target).catch(() => {
          removeSuggestionPopup();
        });
      }
    },
    true,
  );

  document.addEventListener("click", (event) => {
    if (!state.popupNode) {
      return;
    }

    if (
      state.portalHost &&
      (event.target === state.portalHost ||
        state.portalHost.contains(event.target))
    ) {
      return;
    }

    if (
      event.target === state.usernameInput ||
      event.target === state.passwordInput
    ) {
      return;
    }

    removeSuggestionPopup();
  });

  const repositionPopup = () => {
    if (state.popupNode && state.activeAnchor) {
      placePopupNear(state.activeAnchor, state.popupNode);
    }
  };

  window.addEventListener("scroll", repositionPopup, { passive: true });
  window.addEventListener("resize", repositionPopup, { passive: true });
})();
