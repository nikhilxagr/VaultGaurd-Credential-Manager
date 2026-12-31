import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

const LANDING_SECTIONS = [
  { id: "features", label: "Features" },
  { id: "security", label: "Security" },
  { id: "extension", label: "Extension" },
  { id: "faq", label: "FAQ" },
];

const Navbar = ({ app }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const {
    view,
    theme,
    isAuthenticated,
    isInitialized,
    isUnlocked,
    accountEmail,
    authMode,
    toggleTheme,
    openLanding,
    openDocs,
    openAuthMode,
    openVault,
    openNewCredential,
    focusSearch,
    handleLock,
    handleLogout,
  } = app;

  const closeAndRun = (fn) => () => {
    setMobileOpen(false);
    fn();
  };

  const getContextSubtitle = () => {
    if (view === "docs") return "Documentation";
    if (view === "landing") return "Encrypted Credential Vault";
    if (!isAuthenticated) return "Account Access";
    if (!isUnlocked) return isInitialized ? "Vault Locked" : "Vault Setup";
    return "Active Workspace";
  };

  const renderStatusBadge = () => {
    if (!isAuthenticated) {
      return null;
    }

    if (isUnlocked) {
      return <Badge variant="success">Unlocked</Badge>;
    }

    return (
      <Badge variant="secondary">
        {isInitialized ? "Locked" : "Setup required"}
      </Badge>
    );
  };

  const renderDesktopNavCenter = () => {
    if (view === "landing" || view === "docs") {
      return (
        <nav aria-label="Primary sections" className="hidden items-center gap-1 lg:flex">
          <Button
            type="button"
            variant={view === "landing" ? "secondary" : "ghost"}
            size="sm"
            className={view === "landing" ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
            onClick={() => openLanding()}
          >
            Overview
          </Button>
          {LANDING_SECTIONS.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => openLanding(item.id)}
            >
              {item.label}
            </Button>
          ))}
          <Button
            type="button"
            variant={view === "docs" ? "secondary" : "ghost"}
            size="sm"
            className={view === "docs" ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
            onClick={() => openDocs()}
          >
            Docs
          </Button>
        </nav>
      );
    }

    if (!isAuthenticated) {
      return (
        <nav aria-label="Account access" className="hidden items-center gap-1 lg:flex">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => openLanding()}
          >
            Overview
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => openDocs()}
          >
            Docs
          </Button>
          <Button
            type="button"
            variant={authMode === "login" ? "secondary" : "ghost"}
            size="sm"
            className={authMode === "login" ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
            onClick={() => openAuthMode("login")}
          >
            Sign in
          </Button>
          <Button
            type="button"
            variant={authMode === "signup" ? "secondary" : "ghost"}
            size="sm"
            className={authMode === "signup" ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
            onClick={() => openAuthMode("signup")}
          >
            Create account
          </Button>
          <Button
            type="button"
            variant={
              authMode === "reset-request" || authMode === "reset-confirm"
                ? "secondary"
                : "ghost"
            }
            size="sm"
            className={
              authMode === "reset-request" || authMode === "reset-confirm"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }
            onClick={() => openAuthMode("reset-request")}
          >
            Reset password
          </Button>
        </nav>
      );
    }

    return (
      <nav aria-label="Workspace navigation" className="hidden items-center gap-2 lg:flex">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => openLanding()}
        >
          Overview
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => openDocs()}
        >
          Docs
        </Button>
        {accountEmail && (
          <span className="max-w-[180px] truncate rounded-sm bg-secondary px-2.5 py-1 font-mono text-xs text-secondary-foreground">
            {accountEmail}
          </span>
        )}
        {renderStatusBadge()}
      </nav>
    );
  };

  const renderDesktopActions = () => {
    if (view === "landing" || view === "docs") {
      if (isAuthenticated) {
        return (
          <>
            <Button type="button" size="sm" onClick={openVault}>
              {isUnlocked ? "Open vault" : "Unlock vault"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleLogout}>
              Sign out
            </Button>
          </>
        );
      }

      return (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openAuthMode("login")}
          >
            Sign in
          </Button>
          <Button type="button" size="sm" onClick={() => openAuthMode("signup")}>
            Create account
          </Button>
        </>
      );
    }

    if (!isAuthenticated) {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => openLanding()}
        >
          Back to overview
        </Button>
      );
    }

    if (!isUnlocked) {
      return (
        <Button type="button" variant="ghost" size="sm" onClick={handleLogout}>
          Sign out
        </Button>
      );
    }

    return (
      <>
        <Button type="button" size="sm" onClick={openNewCredential}>
          New entry
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={focusSearch}>
          Search
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleLock}>
          Lock vault
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={handleLogout}>
          Sign out
        </Button>
      </>
    );
  };

  return (
    <header className="site-navbar">
      <div className="mx-auto flex h-16 w-[min(1200px,94vw)] items-center justify-between gap-4">
        <button
          type="button"
          onClick={closeAndRun(() => openLanding())}
          className="flex shrink-0 items-center gap-3 rounded-md text-left transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary font-display text-sm font-semibold text-primary-foreground"
          >
            VG
          </span>
          <span>
            <span className="block font-display text-base font-semibold leading-tight text-foreground">
              VaultGuard
            </span>
            <span className="block text-xs leading-tight text-muted-foreground">
              {getContextSubtitle()}
            </span>
          </span>
        </button>

        {renderDesktopNavCenter()}

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {renderDesktopActions()}
          <ThemeToggle
            theme={theme}
            onToggle={toggleTheme}
            showLabel
            labelVariant="short"
          />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {renderStatusBadge()}
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "site-navbar-drawer grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden",
          mobileOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] border-t-transparent opacity-0",
        )}
      >
        <div className="min-h-0">
          <div className="mx-auto flex w-[min(1200px,94vw)] flex-col gap-2 py-4">
            <div className="grid grid-cols-2 gap-1.5 pb-2">
              <Button
                type="button"
                variant={view === "landing" ? "secondary" : "ghost"}
                size="sm"
                className="justify-start"
                onClick={closeAndRun(() => openLanding())}
              >
                Overview
              </Button>
              <Button
                type="button"
                variant={view === "docs" ? "secondary" : "ghost"}
                size="sm"
                className="justify-start"
                onClick={closeAndRun(() => openDocs())}
              >
                Documentation
              </Button>
              {LANDING_SECTIONS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-start text-muted-foreground"
                  onClick={closeAndRun(() => openLanding(item.id))}
                >
                  {item.label}
                </Button>
              ))}
            </div>

            {!isAuthenticated && (
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeAndRun(() => openAuthMode("login"))}
                >
                  Sign in
                </Button>
                <Button
                  type="button"
                  onClick={closeAndRun(() => openAuthMode("signup"))}
                >
                  Create account
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={closeAndRun(() => openAuthMode("reset-request"))}
                >
                  Reset password
                </Button>
              </div>
            )}

            {isAuthenticated && (
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                {accountEmail && (
                  <p className="m-0 rounded-md border border-border bg-secondary/50 px-3 py-2 font-mono text-xs text-secondary-foreground">
                    {accountEmail}
                  </p>
                )}

                {view !== "vault" && (
                  <Button type="button" onClick={closeAndRun(openVault)}>
                    {isUnlocked ? "Open vault" : "Unlock vault"}
                  </Button>
                )}

                {isUnlocked && (
                  <>
                    <Button type="button" onClick={closeAndRun(openNewCredential)}>
                      New entry
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={closeAndRun(focusSearch)}
                    >
                      Search ledger
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={closeAndRun(handleLock)}
                    >
                      Lock vault
                    </Button>
                  </>
                )}

                <Button
                  type="button"
                  variant="destructive"
                  onClick={closeAndRun(handleLogout)}
                >
                  Sign out
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
