import { useState } from "react";
import { ArrowUp, Activity, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ThemeToggle";
import { api } from "@/lib/api";

const REPO_URL = "https://github.com/nikhilxagr/VaultGaurd-Credential-Manager";

const Footer = ({ app }) => {
  const {
    theme,
    isAuthenticated,
    isUnlocked,
    toggleTheme,
    openLanding,
    openDocs,
    openAuthMode,
    openVault,
    openNewCredential,
    handleLock,
    handleLogout,
  } = app;

  const [healthState, setHealthState] = useState("idle");

  const checkHealth = async () => {
    setHealthState("checking");
    try {
      await api.health();
      setHealthState("ok");
    } catch {
      setHealthState("error");
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto w-[min(1200px,94vw)] py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary font-display text-xs font-semibold text-primary-foreground"
              >
                VG
              </span>
              <span className="font-display text-base font-semibold text-foreground">
                VaultGuard
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Multi-user encrypted credential vault built with React, Express,
              MongoDB, Argon2id, HKDF-SHA-256, and Chrome MV3 autofill.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">Argon2id</Badge>
              <Badge variant="outline">HKDF-SHA-256</Badge>
              <Badge variant="outline">AES-256-GCM</Badge>
            </div>
          </div>

          <div className="space-y-2.5 lg:col-span-2">
            <p className="font-display text-sm font-medium text-foreground">
              Overview
            </p>
            <ul className="m-0 list-none space-y-1.5 p-0 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => openLanding("features")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLanding("security")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Security
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLanding("workflow")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Workflow
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLanding("extension")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Extension
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLanding("faq")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 lg:col-span-2">
            <p className="font-display text-sm font-medium text-foreground">
              Documentation
            </p>
            <ul className="m-0 list-none space-y-1.5 p-0 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => openDocs("docs-overview")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Architecture
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDocs("docs-crypto")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Cryptography
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDocs("docs-api")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  REST API
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDocs("docs-env")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Env variables
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openDocs("docs-setup")}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Setup & deploy
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 lg:col-span-2">
            <p className="font-display text-sm font-medium text-foreground">
              Workspace
            </p>
            <ul className="m-0 list-none space-y-1.5 p-0 text-sm">
              {!isAuthenticated ? (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => openAuthMode("login")}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Sign in
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => openAuthMode("signup")}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Create account
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => openAuthMode("reset-request")}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Reset password
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={openVault}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {isUnlocked ? "Open vault" : "Unlock vault"}
                    </button>
                  </li>
                  {isUnlocked && (
                    <>
                      <li>
                        <button
                          type="button"
                          onClick={openNewCredential}
                          className="text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Add credential
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={handleLock}
                          className="text-muted-foreground transition-colors hover:text-foreground"
                        >
                          Lock vault
                        </button>
                      </li>
                    </>
                  )}
                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Sign out
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <p className="font-display text-sm font-medium text-foreground">
              System & Links
            </p>
            <div className="flex flex-col items-start gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={REPO_URL} target="_blank" rel="noreferrer">
                  <img
                    src="/icons/github.svg"
                    alt=""
                    className="h-4 w-4 dark:invert"
                  />
                  GitHub repository
                </a>
              </Button>

              <ThemeToggle theme={theme} onToggle={toggleTheme} showLabel />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={checkHealth}
                  disabled={healthState === "checking"}
                >
                  <Activity className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {healthState === "checking" ? "Checking" : "API health"}
                </Button>

                {healthState === "ok" && (
                  <Badge variant="success">
                    <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                    Online
                  </Badge>
                )}

                {healthState === "error" && (
                  <Badge variant="destructive">
                    <Lock className="h-3 w-3" strokeWidth={1.75} />
                    Offline
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="flex flex-col items-start justify-between gap-3 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p className="m-0">
            VaultGuard Credential Manager · Designed and engineered by Nikhil
            Agrahari
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={scrollToTop}>
            <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.5} />
            Back to top
          </Button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
