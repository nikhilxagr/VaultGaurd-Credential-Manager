import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Filter,
  FolderKanban,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { generateStrongPassword } from "@/utils/password";

const isSafeHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const formatDisplayHost = (site) => {
  if (!site) return "unknown";
  try {
    const url =
      site.startsWith("http://") || site.startsWith("https://")
        ? new URL(site)
        : new URL(`https://${site}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return site;
  }
};

const formatShortDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

function SortHeaderButton({ label, field, sortBy, sortOrder, onSort }) {
  const active = sortBy === field;
  const Icon = !active
    ? ArrowUpDown
    : sortOrder === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-foreground",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <span>{label}</span>
      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
    </button>
  );
}

const Manager = ({ app }) => {
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [showUnlockPassword, setShowUnlockPassword] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  const {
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
    openLanding,
    openNewCredential,
    closeEditor,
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
  } = app;

  const markCopied = (key) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? "" : current));
    }, 1400);
  };

  const handleCopyField = async (text, label, key) => {
    await copyText(text, label);
    markCopied(key);
  };

  const handleCopyPassword = async (id) => {
    await copySecret(id);
    markCopied(`pw-${id}`);
  };

  const hasActiveFilters =
    Boolean(search.trim()) || categoryFilter !== "All" || favoriteOnly;

  const editorVisible =
    isEditorOpen ||
    Boolean(editingId) ||
    (!isLoadingCredentials && credentials.length === 0);

  const renderAccountLogin = () => (
    <div className="mx-auto max-w-md pt-6 view-enter">
      <Card className="shadow-[var(--shadow-md)]">
        <CardHeader className="space-y-2 pb-4">
          <Badge variant="outline" className="w-fit">
            Account sign in
          </Badge>
          <CardTitle className="text-2xl">Sign in to VaultGuard</CardTitle>
          <CardDescription>
            Access your personal encrypted credential store
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Email address
              <Input
                type="email"
                value={authForm.email}
                onChange={(event) =>
                  setAuthForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                required
                placeholder="you@example.com"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Password
              <div className="relative">
                <Input
                  type={showAuthPassword ? "text" : "password"}
                  value={authForm.password}
                  onChange={(event) =>
                    setAuthForm((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                  required
                  minLength={8}
                  placeholder="Enter password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowAuthPassword((prev) => !prev)}
                  aria-label={showAuthPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showAuthPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </label>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Signing in" : "Sign in"}
            </Button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => setAuthMode("signup")}
              >
                Create an account
              </button>
              <button
                type="button"
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                onClick={() => setAuthMode("reset-request")}
              >
                Forgot password
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );

  const renderAccountSignup = () => (
    <div className="mx-auto max-w-md pt-6 view-enter">
      <Card className="shadow-[var(--shadow-md)]">
        <CardHeader className="space-y-2 pb-4">
          <Badge variant="outline" className="w-fit">
            New account
          </Badge>
          <CardTitle className="text-2xl">Create account</CardTitle>
          <CardDescription>
            Register an account to isolate and encrypt your personal vault
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSignupSubmit} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Email address
              <Input
                type="email"
                value={authForm.email}
                onChange={(event) =>
                  setAuthForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                required
                placeholder="you@example.com"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Password
              <Input
                type="password"
                value={authForm.password}
                onChange={(event) =>
                  setAuthForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Confirm password
              <Input
                type="password"
                value={authForm.confirmPassword}
                onChange={(event) =>
                  setAuthForm((current) => ({
                    ...current,
                    confirmPassword: event.target.value,
                  }))
                }
                required
                minLength={8}
                placeholder="Repeat password"
              />
            </label>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating account" : "Create account"}
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => setAuthMode("login")}
              >
                Already have an account
              </button>
              <button
                type="button"
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                onClick={() => openLanding()}
              >
                Back to overview
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );

  const renderPasswordResetRequest = () => (
    <div className="mx-auto max-w-md pt-6 view-enter">
      <Card className="shadow-[var(--shadow-md)]">
        <CardHeader className="space-y-2 pb-4">
          <Badge variant="outline" className="w-fit">
            Account recovery
          </Badge>
          <CardTitle className="text-2xl">Reset account password</CardTitle>
          <CardDescription>
            Enter your account email to receive a reset link
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordResetRequest} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Email address
              <Input
                type="email"
                value={resetForm.email}
                onChange={(event) =>
                  setResetForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                required
                placeholder="you@example.com"
              />
            </label>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Sending link" : "Send reset link"}
            </Button>

            <div className="pt-1 text-xs">
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => setAuthMode("login")}
              >
                Back to sign in
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );

  const renderPasswordResetConfirm = () => (
    <div className="mx-auto max-w-md pt-6 view-enter">
      <Card className="shadow-[var(--shadow-md)]">
        <CardHeader className="space-y-2 pb-4">
          <Badge variant="outline" className="w-fit">
            Confirm reset
          </Badge>
          <CardTitle className="text-2xl">Set a new password</CardTitle>
          <CardDescription>
            Enter your reset token and choose a new account password
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordResetConfirm} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Reset token
              <Input
                type="text"
                value={resetForm.token}
                onChange={(event) =>
                  setResetForm((current) => ({
                    ...current,
                    token: event.target.value,
                  }))
                }
                required
                placeholder="Paste token from email"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              New password
              <Input
                type="password"
                value={resetForm.password}
                onChange={(event) =>
                  setResetForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Confirm new password
              <Input
                type="password"
                value={resetForm.confirmPassword}
                onChange={(event) =>
                  setResetForm((current) => ({
                    ...current,
                    confirmPassword: event.target.value,
                  }))
                }
                required
                minLength={8}
                placeholder="Repeat password"
              />
            </label>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Updating password" : "Update password"}
            </Button>

            <div className="pt-1 text-xs">
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => setAuthMode("login")}
              >
                Back to sign in
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );

  const renderAccountGate = () => {
    if (authMode === "signup") return renderAccountSignup();
    if (authMode === "reset-request") return renderPasswordResetRequest();
    if (authMode === "reset-confirm") return renderPasswordResetConfirm();
    return renderAccountLogin();
  };

  const renderVaultSetup = () => (
    <div className="mx-auto max-w-md pt-6 view-enter">
      <Card className="shadow-[var(--shadow-md)]">
        <CardHeader className="space-y-2 pb-4">
          <Badge variant="outline" className="w-fit">
            Master key initialization
          </Badge>
          <CardTitle className="text-2xl">Create vault master password</CardTitle>
          <CardDescription>
            Set a strong master password to encrypt and unlock your credentials
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSetupSubmit} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Master password
              <Input
                type="password"
                value={setupForm.masterPassword}
                onChange={(event) =>
                  setSetupForm((current) => ({
                    ...current,
                    masterPassword: event.target.value,
                  }))
                }
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Confirm master password
              <Input
                type="password"
                value={setupForm.confirmMasterPassword}
                onChange={(event) =>
                  setSetupForm((current) => ({
                    ...current,
                    confirmMasterPassword: event.target.value,
                  }))
                }
                required
                minLength={8}
                placeholder="Repeat master password"
              />
            </label>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating vault" : "Create vault"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );

  const renderVaultUnlock = () => (
    <div className="mx-auto max-w-md pt-6 view-enter">
      <Card className="shadow-[var(--shadow-md)]">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="secondary">
              <Lock className="h-3 w-3" strokeWidth={1.75} />
              Vault locked
            </Badge>
            {accountEmail && (
              <span className="truncate font-mono text-xs text-muted-foreground">
                {accountEmail}
              </span>
            )}
          </div>
          <CardTitle className="text-2xl">Unlock vault</CardTitle>
          <CardDescription>
            Enter your master password to decrypt credentials
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUnlockSubmit} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
              Master password
              <div className="relative">
                <Input
                  type={showUnlockPassword ? "text" : "password"}
                  value={unlockPassword}
                  onChange={(event) => setUnlockPassword(event.target.value)}
                  required
                  minLength={8}
                  placeholder="Enter master password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowUnlockPassword((prev) => !prev)}
                  aria-label={
                    showUnlockPassword
                      ? "Hide master password"
                      : "Show master password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showUnlockPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </label>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Unlocking" : "Unlock vault"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );

  const renderSiteCell = (item) => {
    const hostLabel = formatDisplayHost(item.site);
    const initial = hostLabel.charAt(0).toUpperCase() || "V";
    const safeUrl = isSafeHttpUrl(item.site);

    return (
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-secondary font-display text-xs font-semibold text-secondary-foreground"
        >
          {initial}
        </span>

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5">
            {safeUrl ? (
              <a
                href={item.site}
                target="_blank"
                rel="noreferrer"
                title={item.site}
                className="inline-flex items-center gap-1 truncate font-medium text-foreground transition-colors hover:text-primary"
              >
                <span className="truncate">{hostLabel}</span>
                <ExternalLink
                  className="h-3 w-3 shrink-0 text-muted-foreground"
                  strokeWidth={1.5}
                />
              </a>
            ) : (
              <span className="truncate font-medium text-foreground">
                {item.site}
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                handleCopyField(item.site, "Site URL", `site-${item.id}`)
              }
              title="Copy site URL"
              aria-label={`Copy URL for ${hostLabel}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {copiedKey === `site-${item.id}` ? (
                <Check className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
            </button>
          </div>

          {item.notes && (
            <p
              title={item.notes}
              className="m-0 truncate text-xs text-muted-foreground"
            >
              {item.notes}
            </p>
          )}
        </div>
      </div>
    );
  };

  if (isBooting) {
    return (
      <div className="mx-auto max-w-md pt-10 view-enter">
        <Card className="p-8">
          <CardTitle className="text-xl">Loading vault</CardTitle>
          <CardDescription className="mt-1.5">
            Verifying active account session
          </CardDescription>
        </Card>
      </div>
    );
  }

  if (!isAuthenticated) {
    return renderAccountGate();
  }

  if (!isInitialized) {
    return renderVaultSetup();
  }

  if (!isUnlocked) {
    return renderVaultUnlock();
  }

  return (
    <div className="space-y-6 pb-8 view-enter">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              Vault unlocked
            </Badge>
            {accountEmail && (
              <span className="font-mono text-xs text-muted-foreground">
                {accountEmail}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground">
            Password Vault
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => {
              if (editorVisible && !editingId) {
                setIsEditorOpen(false);
              } else {
                openNewCredential();
              }
            }}
          >
            {editorVisible && !editingId ? (
              <>
                <X className="h-4 w-4" strokeWidth={1.5} />
                Close form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                Add credential
              </>
            )}
          </Button>
          <Button onClick={handleLock} variant="outline" size="sm" type="button">
            <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
            Lock vault
          </Button>
          <Button onClick={handleLogout} variant="ghost" size="sm" type="button">
            Sign out
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Stored logins</span>
            <KeyRound className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <p className="mt-2 font-display text-3xl font-medium text-foreground tabular-nums">
            {stats.total}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Favorites</span>
            <Star className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <p className="mt-2 font-display text-3xl font-medium text-foreground tabular-nums">
            {stats.favorites}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Categories</span>
            <FolderKanban className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <p className="mt-2 font-display text-3xl font-medium text-foreground tabular-nums">
            {stats.categories}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Showing</span>
            <Filter className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <p className="mt-2 font-display text-3xl font-medium text-foreground tabular-nums">
            {filteredCredentials.length}
          </p>
        </Card>
      </div>

      {legacyImportNeeded && (
        <Card className="bg-secondary/50 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="font-display text-base font-medium text-foreground">
                Legacy local passwords detected
              </p>
              <p className="text-sm text-muted-foreground">
                Import entries stored in browser localStorage into this encrypted
                vault
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" onClick={importLegacy}>
                Import legacy data
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={dismissLegacyImport}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          editorVisible
            ? "grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <Card id="vault-editor" className="scroll-mt-24 shadow-[var(--shadow-sm)]">
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border bg-secondary/35 px-6 py-4">
              <div>
                <CardTitle className="text-lg">
                  {editingId ? "Edit credential" : "Add new credential"}
                </CardTitle>
                <CardDescription className="text-xs">
                  {editingId
                    ? "Leave password blank to keep the existing encrypted secret"
                    : "Encrypted with AES-256-GCM before saving to MongoDB"}
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={closeEditor}
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
                Cancel
              </Button>
            </CardHeader>

            <CardContent className="p-6">
              <form onSubmit={handleSubmitCredential} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
                    Website URL
                    <Input
                      ref={siteInputRef}
                      type="text"
                      value={form.site}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          site: event.target.value,
                        }))
                      }
                      placeholder="https://github.com"
                      required
                    />
                  </label>

                  <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
                    Username or email
                    <Input
                      type="text"
                      value={form.username}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          username: event.target.value,
                        }))
                      }
                      placeholder="user@company.com"
                      minLength={3}
                      required
                    />
                  </label>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
                      <span>
                        Password {editingId ? "(optional)" : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Input
                            type={showFormPassword ? "text" : "password"}
                            value={form.password}
                            onChange={(event) =>
                              setForm((current) => ({
                                ...current,
                                password: event.target.value,
                              }))
                            }
                            placeholder={
                              editingId
                                ? "Leave blank to keep current"
                                : "At least 6 characters"
                            }
                            minLength={editingId ? undefined : 6}
                            required={!editingId}
                            className="pr-10 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowFormPassword((current) => !current)
                            }
                            aria-label={
                              showFormPassword ? "Hide password" : "Show password"
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showFormPassword ? (
                              <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                            ) : (
                              <Eye className="h-4 w-4" strokeWidth={1.5} />
                            )}
                          </button>
                        </div>

                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              password: generateStrongPassword(16),
                            }))
                          }
                        >
                          <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                          Generate
                        </Button>
                      </div>
                    </label>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Strength</span>
                        <span className="font-mono font-medium text-foreground">
                          {strength.label}
                        </span>
                      </div>
                      <div className="strength-bar">
                        <div
                          data-tone={strength.tone}
                          style={{ width: `${strength.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
                      Category
                      <Input
                        type="text"
                        value={form.category}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            category: event.target.value,
                          }))
                        }
                        placeholder="General"
                      />
                    </label>

                    <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground">
                      Tags (comma separated)
                      <Input
                        type="text"
                        value={form.tags}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            tags: event.target.value,
                          }))
                        }
                        placeholder="work, finance"
                      />
                    </label>

                    <label className="grid gap-1.5 text-sm font-medium text-secondary-foreground sm:col-span-2">
                      Notes
                      <Input
                        type="text"
                        value={form.notes}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            notes: event.target.value,
                          }))
                        }
                        placeholder="Optional recovery hint or workspace note"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={form.favorite}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          favorite: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[var(--brand)]"
                    />
                    Mark as favorite
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetCredentialForm}
                      disabled={isSubmitting}
                    >
                      Clear fields
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting
                        ? "Saving"
                        : editingId
                          ? "Update credential"
                          : "Save credential"}
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="overflow-hidden shadow-[var(--shadow-sm)]">
        <div className="flex flex-col justify-between gap-4 border-b border-border bg-secondary/30 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-lg font-medium text-foreground">
              Stored credentials
            </h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              {filteredCredentials.length} of {credentials.length} entries
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-[240px] flex-1 sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
              />
              <Input
                ref={searchInputRef}
                type="text"
                placeholder="Search site, username, notes, tags"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-10 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {categoryOptions.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <Button
              type="button"
              variant={favoriteOnly ? "default" : "outline"}
              size="default"
              onClick={() => setFavoriteOnly((current) => !current)}
              className="gap-1.5"
            >
              <Star
                className={cn("h-4 w-4", favoriteOnly && "fill-current")}
                strokeWidth={1.5}
              />
              Favorites
            </Button>

            {hasActiveFilters && (
              <Button type="button" variant="ghost" onClick={resetFilters}>
                Reset
              </Button>
            )}
          </div>
        </div>

        {isLoadingCredentials ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Loading encrypted credentials
          </div>
        ) : filteredCredentials.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <p className="font-display text-base font-medium text-foreground">
              {credentials.length === 0
                ? "Your vault is empty"
                : "No credentials match the active filters"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {credentials.length === 0
                ? "Use the form above to save your first encrypted account login."
                : "Clear or adjust your search query, category filter, or favorites toggle."}
            </p>
            {hasActiveFilters && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/70">
                    <th className="w-[23%] px-5 py-3.5 font-medium">
                      <SortHeaderButton
                        label="Service / Site"
                        field="site"
                        sortBy={sortBy}
                        sortOrder={sortOrder}
                        onSort={toggleSort}
                      />
                    </th>
                    <th className="w-[21%] px-4 py-3.5 font-medium">
                      <SortHeaderButton
                        label="Username"
                        field="username"
                        sortBy={sortBy}
                        sortOrder={sortOrder}
                        onSort={toggleSort}
                      />
                    </th>
                    <th className="w-[22%] px-4 py-3.5 text-xs font-medium text-muted-foreground">
                      Password
                    </th>
                    <th className="w-[15%] px-4 py-3.5 font-medium">
                      <SortHeaderButton
                        label="Category & Tags"
                        field="category"
                        sortBy={sortBy}
                        sortOrder={sortOrder}
                        onSort={toggleSort}
                      />
                    </th>
                    <th className="w-[9%] px-3 py-3.5 font-medium">
                      <SortHeaderButton
                        label="Updated"
                        field="updatedAt"
                        sortBy={sortBy}
                        sortOrder={sortOrder}
                        onSort={toggleSort}
                      />
                    </th>
                    <th className="w-[10%] px-5 py-3.5 text-right text-xs font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {filteredCredentials.map((item) => {
                    const isRevealed = Boolean(revealedSecrets[item.id]);

                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-secondary/35"
                      >
                        <td className="px-5 py-3.5 align-middle">
                          {renderSiteCell(item)}
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-1.5">
                            <span
                              title={item.username}
                              className="truncate font-mono text-xs text-foreground"
                            >
                              {item.username}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyField(
                                  item.username,
                                  "Username",
                                  `user-${item.id}`,
                                )
                              }
                              title="Copy username"
                              aria-label={`Copy username ${item.username}`}
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              {copiedKey === `user-${item.id}` ? (
                                <Check
                                  className="h-3.5 w-3.5 text-primary"
                                  strokeWidth={1.75}
                                />
                              ) : (
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                              )}
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-1.5">
                            <code className="max-w-[140px] truncate rounded-sm bg-secondary px-2 py-1 font-mono text-xs text-foreground">
                              {isRevealed ? revealedSecrets[item.id] : "••••••••••••"}
                            </code>
                            <button
                              type="button"
                              onClick={() => toggleSecret(item.id)}
                              title={isRevealed ? "Hide password" : "Reveal password"}
                              aria-label={
                                isRevealed ? "Hide password" : "Reveal password"
                              }
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              {isRevealed ? (
                                <EyeOff className="h-3.5 w-3.5" strokeWidth={1.5} />
                              ) : (
                                <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(item.id)}
                              title="Copy password"
                              aria-label="Copy password"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              {copiedKey === `pw-${item.id}` ? (
                                <Check
                                  className="h-3.5 w-3.5 text-primary"
                                  strokeWidth={1.75}
                                />
                              ) : (
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                              )}
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-middle">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Badge variant="secondary" className="text-[11px]">
                                {item.category || "General"}
                              </Badge>
                              {item.favorite && (
                                <Star
                                  aria-label="Favorite"
                                  className="h-3.5 w-3.5 shrink-0 fill-current text-primary"
                                  strokeWidth={1.5}
                                />
                              )}
                            </div>
                            {Array.isArray(item.tags) && item.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {item.tags.slice(0, 3).map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-sm bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 align-middle font-mono text-xs text-muted-foreground tabular-nums">
                          {formatShortDate(item.updatedAt || item.createdAt)}
                        </td>

                        <td className="px-5 py-3.5 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              title="Edit credential"
                              aria-label={`Edit ${formatDisplayHost(item.site)}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              title="Delete credential"
                              aria-label={`Delete ${formatDisplayHost(item.site)}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-border/70 md:hidden">
              {filteredCredentials.map((item) => {
                const isRevealed = Boolean(revealedSecrets[item.id]);

                return (
                  <article key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">{renderSiteCell(item)}</div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.favorite && (
                          <Star
                            className="h-3.5 w-3.5 fill-current text-primary"
                            strokeWidth={1.5}
                          />
                        )}
                        <Badge variant="secondary" className="text-[11px]">
                          {item.category || "General"}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-md bg-secondary/45 px-3 py-2">
                      <span className="truncate font-mono text-xs text-foreground">
                        {item.username}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() =>
                          handleCopyField(
                            item.username,
                            "Username",
                            `m-user-${item.id}`,
                          )
                        }
                      >
                        {copiedKey === `m-user-${item.id}` ? "Copied" : "Copy user"}
                      </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-md bg-secondary/45 px-3 py-2">
                      <code className="truncate font-mono text-xs text-foreground">
                        {isRevealed ? revealedSecrets[item.id] : "••••••••••••"}
                      </code>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => toggleSecret(item.id)}
                        >
                          {isRevealed ? "Hide" : "Reveal"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => handleCopyPassword(item.id)}
                        >
                          {copiedKey === `pw-${item.id}` ? "Copied" : "Copy"}
                        </Button>
                      </div>
                    </div>

                    {Array.isArray(item.tags) && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-sm bg-secondary px-2 py-0.5 font-mono text-[11px] text-secondary-foreground"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        Updated {formatShortDate(item.updatedAt || item.createdAt)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default Manager;
