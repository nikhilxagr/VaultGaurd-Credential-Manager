import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { api } from "@/lib/api";
import { estimateStrength } from "@/utils/password";

const TOKEN_KEY = "vault_session_token";
const ACCOUNT_TOKEN_KEY = "account_access_token";
const ACCOUNT_EMAIL_KEY = "account_email";
const LEGACY_IMPORT_KEY = "legacy_import_done_v1";
const THEME_STORAGE_KEY = "vaultguard_theme";
const SECRET_REVEAL_TTL_MS = 30_000;
const IDLE_LOCK_MS = 30 * 60 * 1000;
const THEME_TRANSITION_MS = 720;

export const initialCredentialForm = {
  site: "",
  username: "",
  password: "",
  notes: "",
  tags: "",
  category: "General",
  favorite: false,
};

const formatApiError = (error, fallback) => {
  if (Array.isArray(error?.details) && error.details.length > 0) {
    return error.details.join(" ");
  }

  return error?.message || fallback;
};

const getLegacyImportKey = (email) =>
  email ? `${LEGACY_IMPORT_KEY}:${email.toLowerCase()}` : LEGACY_IMPORT_KEY;

const normalizeLegacyEntry = (entry) => {
  const site = typeof entry.site === "string" ? entry.site.trim() : "";
  const username =
    typeof entry.username === "string" ? entry.username.trim() : "";
  const password =
    typeof entry.password === "string" ? entry.password.trim() : "";

  if (!site || !username || !password) {
    return null;
  }

  return {
    site,
    username,
    password,
    notes: "",
    tags: [],
    category: "General",
    favorite: false,
  };
};

const getInitialView = () => {
  if (typeof window === "undefined") {
    return "landing";
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("token")) {
    return "vault";
  }

  return localStorage.getItem(ACCOUNT_TOKEN_KEY) ? "vault" : "landing";
};

const getInitialTheme = () => {
  if (typeof window === "undefined") {
    return "light";
  }

  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "dark" || stored === "light") {
      return stored;
    }
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
};

const applyThemeToDom = (nextTheme) => {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  root.classList.toggle("dark", nextTheme === "dark");
  root.style.colorScheme = nextTheme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", nextTheme === "dark" ? "#161513" : "#f7f4ee");
  }
};

export function useVaultApp() {
  const [view, setView] = useState(getInitialView);
  const [theme, setTheme] = useState(getInitialTheme);
  const [isBooting, setIsBooting] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [token, setToken] = useState("");
  const [accountToken, setAccountToken] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [resetForm, setResetForm] = useState({
    email: "",
    token: "",
    password: "",
    confirmPassword: "",
  });

  const [setupForm, setSetupForm] = useState({
    masterPassword: "",
    confirmMasterPassword: "",
  });
  const [unlockPassword, setUnlockPassword] = useState("");

  const [credentials, setCredentials] = useState([]);
  const [isLoadingCredentials, setIsLoadingCredentials] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [form, setForm] = useState(initialCredentialForm);
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [revealedSecrets, setRevealedSecrets] = useState({});
  const [legacyDismissed, setLegacyDismissed] = useState(false);

  const [search, setSearch] = useState("");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState("updatedAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const secretTimersRef = useRef(new Map());
  const themeTimerRef = useRef(null);
  const lastActivityRef = useRef(0);
  const searchInputRef = useRef(null);
  const siteInputRef = useRef(null);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (themeTimerRef.current) {
        window.clearTimeout(themeTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const flipTheme = () => {
      setTheme((current) => {
        const next = current === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          // Ignore storage write issues.
        }
        return next;
      });
    };

    if (reducedMotion) {
      flipTheme();
      return;
    }

    root.classList.add("theme-transitioning");
    if (themeTimerRef.current) {
      window.clearTimeout(themeTimerRef.current);
    }

    window.requestAnimationFrame(() => {
      flipTheme();
      themeTimerRef.current = window.setTimeout(() => {
        root.classList.remove("theme-transitioning");
        themeTimerRef.current = null;
      }, THEME_TRANSITION_MS);
    });
  }, []);

  const clearSecretTimers = useCallback(() => {
    for (const timerId of secretTimersRef.current.values()) {
      clearTimeout(timerId);
    }
    secretTimersRef.current.clear();
  }, []);

  const hideSecret = useCallback((id) => {
    const existingTimer = secretTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      secretTimersRef.current.delete(id);
    }

    setRevealedSecrets((current) => {
      if (!(id in current)) {
        return current;
      }
      const next = { ...current };
      delete next[id];
      return next;
    });
  }, []);

  const strength = useMemo(
    () => estimateStrength(form.password),
    [form.password],
  );

  const categoryOptions = useMemo(() => {
    const categories = new Set(
      credentials.map((item) => item.category || "General"),
    );
    return [
      "All",
      ...Array.from(categories).sort((a, b) => a.localeCompare(b)),
    ];
  }, [credentials]);

  const stats = useMemo(() => {
    const total = credentials.length;
    const favorites = credentials.filter((item) => item.favorite).length;
    const categories = new Set(
      credentials.map((item) => item.category || "General"),
    ).size;

    return { total, favorites, categories };
  }, [credentials]);

  const filteredCredentials = useMemo(() => {
    const query = search.trim().toLowerCase();

    const matched = credentials.filter((item) => {
      if (favoriteOnly && !item.favorite) {
        return false;
      }

      const itemCategory = item.category || "General";
      if (categoryFilter !== "All" && itemCategory !== categoryFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const tagMatch = Array.isArray(item.tags)
        ? item.tags.some((tag) => tag.toLowerCase().includes(query))
        : false;

      return (
        item.site.toLowerCase().includes(query) ||
        item.username.toLowerCase().includes(query) ||
        (item.notes || "").toLowerCase().includes(query) ||
        itemCategory.toLowerCase().includes(query) ||
        tagMatch
      );
    });

    const direction = sortOrder === "asc" ? 1 : -1;

    return [...matched].sort((a, b) => {
      if (sortBy === "updatedAt") {
        const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return (aTime - bTime) * direction;
      }

      const aVal = String(
        sortBy === "category" ? a.category || "General" : a[sortBy] || "",
      );
      const bVal = String(
        sortBy === "category" ? b.category || "General" : b[sortBy] || "",
      );
      return aVal.localeCompare(bVal) * direction;
    });
  }, [credentials, search, categoryFilter, favoriteOnly, sortBy, sortOrder]);

  const legacyImportNeeded = useMemo(() => {
    if (!isUnlocked || legacyDismissed) {
      return false;
    }

    const scopedKey = getLegacyImportKey(accountEmail);
    if (
      localStorage.getItem(scopedKey) === "true" ||
      localStorage.getItem(LEGACY_IMPORT_KEY) === "true"
    ) {
      return false;
    }

    const raw = localStorage.getItem("passwords");
    if (!raw) {
      return false;
    }

    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  }, [isUnlocked, legacyDismissed, accountEmail]);

  const clearSession = useCallback(() => {
    clearSecretTimers();
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setIsUnlocked(false);
    setCredentials([]);
    setRevealedSecrets({});
  }, [clearSecretTimers]);

  const clearAccount = useCallback(() => {
    localStorage.removeItem(ACCOUNT_TOKEN_KEY);
    localStorage.removeItem(ACCOUNT_EMAIL_KEY);
    setAccountToken("");
    setAccountEmail("");
    setIsAuthenticated(false);
    setIsInitialized(false);
    setLegacyDismissed(false);
    setAuthMode("login");
    setAuthForm({ email: "", password: "", confirmPassword: "" });
    setResetForm({
      email: "",
      token: "",
      password: "",
      confirmPassword: "",
    });
    clearSession();
  }, [clearSession]);

  const fetchCredentials = useCallback(
    async (accessToken, vaultToken) => {
      if (!accessToken || !vaultToken) {
        return;
      }

      setIsLoadingCredentials(true);
      try {
        const response = await api.credentials.list(accessToken, vaultToken);
        setCredentials(response.data || []);
      } catch (error) {
        if (error.status === 401) {
          clearSession();
        }
        toast.error(formatApiError(error, "Failed to load credentials"));
      } finally {
        setIsLoadingCredentials(false);
      }
    },
    [clearSession],
  );

  const handleLock = useCallback(async () => {
    try {
      if (token && accountToken) {
        await api.auth.lock(accountToken, token);
      }
    } catch {
      // Clear local session even if remote lock fails.
    } finally {
      clearSession();
      toast.info("Vault locked");
    }
  }, [token, accountToken, clearSession]);

  useEffect(() => {
    const initialize = async () => {
      const storedAccountToken = localStorage.getItem(ACCOUNT_TOKEN_KEY) || "";
      const storedVaultToken = localStorage.getItem(TOKEN_KEY) || "";

      try {
        if (!storedAccountToken) {
          setIsBooting(false);
          return;
        }

        const meResponse = await api.account.me(storedAccountToken);
        const user = meResponse.data?.user;

        setAccountToken(storedAccountToken);
        setAccountEmail(
          user?.email || localStorage.getItem(ACCOUNT_EMAIL_KEY) || "",
        );
        setIsAuthenticated(true);

        const statusResponse = await api.auth.status(
          storedAccountToken,
          storedVaultToken || undefined,
        );
        const status = statusResponse.data;
        setIsInitialized(Boolean(status.initialized));

        if (status.initialized && storedVaultToken && status.unlocked) {
          setToken(storedVaultToken);
          setIsUnlocked(true);
          lastActivityRef.current = Date.now();
          await fetchCredentials(storedAccountToken, storedVaultToken);
        } else {
          clearSession();
        }
      } catch (error) {
        clearAccount();
        setView("landing");
        toast.error(formatApiError(error, "Failed to restore session"));
      } finally {
        setIsBooting(false);
      }
    };

    initialize();
  }, [fetchCredentials, clearSession, clearAccount]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");
    if (tokenParam) {
      setResetForm((current) => ({
        ...current,
        token: tokenParam,
      }));
      setAuthMode("reset-confirm");
      setView("vault");
    }
  }, []);

  useEffect(() => {
    return () => {
      clearSecretTimers();
    };
  }, [clearSecretTimers]);

  useEffect(() => {
    if (!isUnlocked) {
      return undefined;
    }

    lastActivityRef.current = Date.now();

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };

    window.addEventListener("pointerdown", markActive, { passive: true });
    window.addEventListener("keydown", markActive, { passive: true });

    const intervalId = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= IDLE_LOCK_MS) {
        handleLock();
      }
    }, 60_000);

    return () => {
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("keydown", markActive);
      window.clearInterval(intervalId);
    };
  }, [isUnlocked, handleLock]);

  const openLanding = useCallback((sectionId) => {
    setView("landing");
    window.requestAnimationFrame(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);

  const openAuthMode = useCallback((mode = "login") => {
    setAuthMode(mode);
    setView("vault");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openVault = useCallback(() => {
    setView("vault");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const openDocs = useCallback((sectionId) => {
    setView("docs");
    window.requestAnimationFrame(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);

  const resetCredentialForm = useCallback(() => {
    setEditingId(null);
    setForm(initialCredentialForm);
    setShowFormPassword(false);
  }, []);

  const closeEditor = useCallback(() => {
    resetCredentialForm();
    setIsEditorOpen(false);
  }, [resetCredentialForm]);

  const openNewCredential = useCallback(() => {
    resetCredentialForm();
    setIsEditorOpen(true);
    setView("vault");
    window.requestAnimationFrame(() => {
      const editor = document.getElementById("vault-editor");
      editor?.scrollIntoView({ behavior: "smooth", block: "start" });
      siteInputRef.current?.focus();
    });
  }, [resetCredentialForm]);

  const toggleSort = useCallback(
    (field) => {
      if (sortBy === field) {
        setSortOrder((current) => (current === "asc" ? "desc" : "asc"));
      } else {
        setSortBy(field);
        setSortOrder(field === "updatedAt" ? "desc" : "asc");
      }
    },
    [sortBy],
  );

  const focusSearch = useCallback(() => {
    setView("vault");
    window.requestAnimationFrame(() => {
      searchInputRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      searchInputRef.current?.focus();
    });
  }, []);

  const resetFilters = useCallback(() => {
    setSearch("");
    setCategoryFilter("All");
    setFavoriteOnly(false);
  }, []);

  const handleSetupSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await api.auth.setup(accountToken, setupForm);
      const unlockResponse = await api.auth.unlock(accountToken, {
        masterPassword: setupForm.masterPassword,
      });
      const newToken = unlockResponse.data.token;

      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
      setIsInitialized(true);
      setIsUnlocked(true);
      lastActivityRef.current = Date.now();
      setSetupForm({ masterPassword: "", confirmMasterPassword: "" });
      toast.success("Vault created and unlocked");
      await fetchCredentials(accountToken, newToken);
    } catch (error) {
      toast.error(formatApiError(error, "Failed to create vault"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.account.signup(authForm);
      const { token: newToken, user } = response.data;

      localStorage.setItem(ACCOUNT_TOKEN_KEY, newToken);
      localStorage.setItem(ACCOUNT_EMAIL_KEY, user.email);
      setAccountToken(newToken);
      setAccountEmail(user.email);
      setIsAuthenticated(true);
      setAuthForm({ email: "", password: "", confirmPassword: "" });
      clearSession();

      const statusResponse = await api.auth.status(newToken, undefined);
      setIsInitialized(Boolean(statusResponse.data?.initialized));
      toast.success("Account created");
    } catch (error) {
      toast.error(formatApiError(error, "Failed to create account"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.account.login({
        email: authForm.email,
        password: authForm.password,
      });
      const { token: newToken, user } = response.data;

      localStorage.setItem(ACCOUNT_TOKEN_KEY, newToken);
      localStorage.setItem(ACCOUNT_EMAIL_KEY, user.email);
      setAccountToken(newToken);
      setAccountEmail(user.email);
      setIsAuthenticated(true);
      setAuthForm({ email: "", password: "", confirmPassword: "" });
      clearSession();

      const statusResponse = await api.auth.status(newToken, undefined);
      setIsInitialized(Boolean(statusResponse.data?.initialized));
      toast.success("Signed in");
    } catch (error) {
      toast.error(formatApiError(error, "Failed to sign in"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = useCallback(async () => {
    try {
      if (accountToken) {
        await api.account.logout(accountToken);
      }
    } catch {
      // Clear local state even if API logout fails.
    } finally {
      clearAccount();
      setView("landing");
      toast.info("Signed out");
    }
  }, [accountToken, clearAccount]);

  const handlePasswordResetRequest = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await api.account.requestPasswordReset({ email: resetForm.email });
      toast.success("If that email exists, a reset link was sent");
      setAuthMode("login");
    } catch (error) {
      toast.error(formatApiError(error, "Failed to request reset link"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordResetConfirm = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await api.account.confirmPasswordReset({
        token: resetForm.token,
        password: resetForm.password,
        confirmPassword: resetForm.confirmPassword,
      });
      setResetForm({
        email: "",
        token: "",
        password: "",
        confirmPassword: "",
      });
      if (window.location.search) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      setAuthMode("login");
      toast.success("Password updated");
    } catch (error) {
      toast.error(formatApiError(error, "Failed to reset password"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnlockSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await api.auth.unlock(accountToken, {
        masterPassword: unlockPassword,
      });
      const newToken = response.data.token;

      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
      setIsUnlocked(true);
      lastActivityRef.current = Date.now();
      setUnlockPassword("");
      toast.success("Vault unlocked");
      await fetchCredentials(accountToken, newToken);
    } catch (error) {
      toast.error(formatApiError(error, "Failed to unlock vault"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitCredential = async (event) => {
    event.preventDefault();

    const payload = {
      site: form.site.trim(),
      username: form.username.trim(),
      notes: form.notes.trim(),
      category: form.category.trim() || "General",
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      favorite: form.favorite,
    };

    if (form.password.trim()) {
      payload.password = form.password.trim();
    }

    if (!editingId && !payload.password) {
      toast.error("Password is required when creating a credential");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.credentials.update(accountToken, token, editingId, payload);
        toast.success("Credential updated");
      } else {
        await api.credentials.create(accountToken, token, payload);
        toast.success("Credential saved");
      }

      resetCredentialForm();
      setIsEditorOpen(false);
      await fetchCredentials(accountToken, token);
    } catch (error) {
      toast.error(formatApiError(error, "Failed to save credential"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setIsEditorOpen(true);
    setForm({
      site: item.site,
      username: item.username,
      password: "",
      notes: item.notes || "",
      tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
      category: item.category || "General",
      favorite: Boolean(item.favorite),
    });
    window.requestAnimationFrame(() => {
      document.getElementById("vault-editor")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const handleDelete = async (id) => {
    const shouldDelete = window.confirm("Delete this credential permanently?");
    if (!shouldDelete) {
      return;
    }

    try {
      await api.credentials.delete(accountToken, token, id);
      hideSecret(id);
      toast.success("Credential deleted");
      await fetchCredentials(accountToken, token);
    } catch (error) {
      toast.error(formatApiError(error, "Failed to delete credential"));
    }
  };

  const toggleSecret = async (id) => {
    if (revealedSecrets[id]) {
      hideSecret(id);
      return;
    }

    try {
      const response = await api.credentials.secret(accountToken, token, id);
      setRevealedSecrets((current) => ({
        ...current,
        [id]: response.data.password,
      }));

      const existingTimer = secretTimersRef.current.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      const timerId = window.setTimeout(() => {
        hideSecret(id);
      }, SECRET_REVEAL_TTL_MS);
      secretTimersRef.current.set(id, timerId);

      api.credentials.touch(accountToken, token, id).catch(() => {
        // Metadata update should not interrupt secret reveal.
      });
    } catch (error) {
      toast.error(formatApiError(error, "Failed to reveal password"));
    }
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Copy failed");
    }
  };

  const copySecret = async (id) => {
    try {
      let secretValue = revealedSecrets[id];
      if (!secretValue) {
        const response = await api.credentials.secret(accountToken, token, id);
        secretValue = response.data.password;
        api.credentials.touch(accountToken, token, id).catch(() => {
          // Metadata update should not interrupt clipboard copy.
        });
      }

      await navigator.clipboard.writeText(secretValue);
      toast.success("Password copied");
    } catch (error) {
      toast.error(formatApiError(error, "Failed to copy password"));
    }
  };

  const dismissLegacyImport = () => {
    localStorage.setItem(getLegacyImportKey(accountEmail), "true");
    setLegacyDismissed(true);
  };

  const importLegacy = async () => {
    const raw = localStorage.getItem("passwords");
    if (!raw) {
      toast.info("No local legacy passwords found");
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const normalized = Array.isArray(parsed)
        ? parsed.map(normalizeLegacyEntry).filter(Boolean)
        : [];

      if (normalized.length === 0) {
        toast.info("No valid legacy entries found");
        return;
      }

      const response = await api.credentials.importLegacy(
        accountToken,
        token,
        normalized,
      );
      localStorage.setItem(getLegacyImportKey(accountEmail), "true");
      setLegacyDismissed(true);
      toast.success(`Imported ${response.data.importedCount} legacy entries`);
      await fetchCredentials(accountToken, token);
    } catch (error) {
      toast.error(formatApiError(error, "Failed to import legacy credentials"));
    }
  };

  return {
    view,
    theme,
    isBooting,
    isAuthenticated,
    isInitialized,
    isUnlocked,
    accountEmail,
    authMode,
    authForm,
    resetForm,
    setupForm,
    unlockPassword,
    credentials,
    filteredCredentials,
    categoryOptions,
    stats,
    strength,
    legacyImportNeeded,
    isLoadingCredentials,
    isSubmitting,
    editingId,
    isEditorOpen,
    form,
    showFormPassword,
    revealedSecrets,
    search,
    favoriteOnly,
    categoryFilter,
    sortBy,
    sortOrder,
    searchInputRef,
    siteInputRef,
    setAuthMode,
    setAuthForm,
    setResetForm,
    setSetupForm,
    setUnlockPassword,
    setForm,
    setShowFormPassword,
    setSearch,
    setFavoriteOnly,
    setCategoryFilter,
    setIsEditorOpen,
    toggleTheme,
    openLanding,
    openDocs,
    openAuthMode,
    openVault,
    openNewCredential,
    closeEditor,
    focusSearch,
    resetCredentialForm,
    resetFilters,
    toggleSort,
    handleSetupSubmit,
    handleSignupSubmit,
    handleLoginSubmit,
    handleLogout,
    handlePasswordResetRequest,
    handlePasswordResetConfirm,
    handleUnlockSubmit,
    handleLock,
    handleSubmitCredential,
    handleEdit,
    handleDelete,
    toggleSecret,
    copyText,
    copySecret,
    importLegacy,
    dismissLegacyImport,
  };
}
