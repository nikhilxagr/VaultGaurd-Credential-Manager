import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  FileCode2,
  KeyRound,
  Puzzle,
  Server,
  Terminal,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { RevealSection } from "@/components/RevealSection";

const DOC_NAV = [
  { id: "docs-overview", label: "Overview & Architecture", icon: BookOpen },
  { id: "docs-crypto", label: "Security & Cryptography", icon: KeyRound },
  { id: "docs-api", label: "REST API Reference", icon: Server },
  { id: "docs-env", label: "Environment Variables", icon: FileCode2 },
  { id: "docs-extension", label: "Chrome Extension (MV3)", icon: Puzzle },
  { id: "docs-setup", label: "Local Setup & Deploy", icon: Terminal },
];

const API_GROUPS = [
  {
    group: "System & Account (/api/health, /api/v1/account)",
    endpoints: [
      {
        method: "GET",
        path: "/api/health",
        auth: "Public",
        notes: "Returns service status, uptime, and ISO timestamp",
      },
      {
        method: "POST",
        path: "/api/v1/account/signup",
        auth: "Public · 15/10m",
        notes: "Creates user with Argon2id password hash and issues JWT",
      },
      {
        method: "POST",
        path: "/api/v1/account/login",
        auth: "Public · 15/10m",
        notes: "Authenticates account and signs JWT with current tokenVersion",
      },
      {
        method: "GET",
        path: "/api/v1/account/me",
        auth: "Bearer JWT",
        notes: "Returns authenticated user profile metadata",
      },
      {
        method: "POST",
        path: "/api/v1/account/logout",
        auth: "Bearer JWT",
        notes: "Increments tokenVersion and purges active vault sessions",
      },
      {
        method: "POST",
        path: "/api/v1/account/password-reset/request",
        auth: "Public · 15/10m",
        notes: "Sends SHA-256 hashed reset token via SMTP (requires SMTP_*)",
      },
      {
        method: "POST",
        path: "/api/v1/account/password-reset/confirm",
        auth: "Public · 15/10m",
        notes: "Validates reset token, updates password, and revokes sessions",
      },
    ],
  },
  {
    group: "Vault Session (/api/v1/auth)",
    endpoints: [
      {
        method: "GET",
        path: "/api/v1/auth/status",
        auth: "Bearer JWT",
        notes: "Reports whether vault is initialized and X-Vault-Token is active",
      },
      {
        method: "GET",
        path: "/api/v1/auth/kdf-params",
        auth: "Bearer JWT",
        notes: "Returns Argon2id parameters configured for the user's vault",
      },
      {
        method: "POST",
        path: "/api/v1/auth/setup",
        auth: "Bearer JWT · 15/10m",
        notes: "Initializes HKDF-split vault_meta and wraps 32-byte vaultKey",
      },
      {
        method: "POST",
        path: "/api/v1/auth/unlock",
        auth: "Bearer JWT · 15/10m",
        notes: "Verifies master password, unwraps vaultKey, returns X-Vault-Token",
      },
      {
        method: "POST",
        path: "/api/v1/auth/lock",
        auth: "Bearer + Vault Token",
        notes: "Zeroes in-memory vaultKey buffer and deletes active session",
      },
    ],
  },
  {
    group: "Credentials (/api/v1/credentials)",
    endpoints: [
      {
        method: "GET",
        path: "/api/v1/credentials",
        auth: "Bearer + Vault Token",
        notes: "Lists user credential metadata (supports search, category, favorite)",
      },
      {
        method: "POST",
        path: "/api/v1/credentials",
        auth: "Bearer + Vault Token",
        notes: "Encrypts password with AES-256-GCM and computes blind domain index",
      },
      {
        method: "PUT",
        path: "/api/v1/credentials/:id",
        auth: "Bearer + Vault Token",
        notes: "Updates fields and re-encrypts password or domain indexes if changed",
      },
      {
        method: "DELETE",
        path: "/api/v1/credentials/:id",
        auth: "Bearer + Vault Token",
        notes: "Deletes credential scoped to authenticated userId",
      },
      {
        method: "GET",
        path: "/api/v1/credentials/:id/secret",
        auth: "Bearer + Vault Token",
        notes: "Decrypts and returns plaintext password for on-demand reveal/autofill",
      },
      {
        method: "POST",
        path: "/api/v1/credentials/:id/touch",
        auth: "Bearer + Vault Token",
        notes: "Updates lastUsedAt timestamp on credential reveal or autofill",
      },
      {
        method: "GET",
        path: "/api/v1/credentials/domain/:domain",
        auth: "Bearer + Vault Token",
        notes: "Matches credentials by host, registrable domain, or blind index",
      },
      {
        method: "POST",
        path: "/api/v1/credentials/import-legacy",
        auth: "Bearer + Vault Token",
        notes: "Bulk imports up to 500 entries from legacy localStorage format",
      },
    ],
  },
];

const ENV_GROUPS = [
  {
    title: "Core Database & Server",
    vars: [
      { key: "MONGO_URI", defaultVal: "mongodb://localhost:27017", desc: "Required MongoDB connection URI" },
      { key: "DB_NAME", defaultVal: "passop", desc: "Required MongoDB database name" },
      { key: "PORT", defaultVal: "3000", desc: "Express server listening port" },
      { key: "CLIENT_ORIGIN", defaultVal: "http://localhost:5173", desc: "Allowed web frontend CORS origin" },
      { key: "APP_BASE_URL", defaultVal: "http://localhost:5173", desc: "Base URL used in password reset email links" },
    ],
  },
  {
    title: "JWT, Sessions & Rate Limiting",
    vars: [
      { key: "JWT_SECRET", defaultVal: "(required)", desc: "HMAC signing secret for account access tokens" },
      { key: "JWT_EXPIRES_IN", defaultVal: "7d", desc: "JWT expiration window" },
      { key: "JWT_ISSUER", defaultVal: "vaultguard", desc: "Expected JWT issuer claim" },
      { key: "SESSION_TTL_MINUTES", defaultVal: "30", desc: "Sliding idle TTL for in-memory vault sessions" },
      { key: "RATE_LIMIT_WINDOW_MS", defaultVal: "600000", desc: "Global /api rate limit window (ms)" },
      { key: "RATE_LIMIT_MAX_REQUESTS", defaultVal: "200", desc: "Global /api request cap per window" },
      { key: "AUTH_RATE_LIMIT_WINDOW_MS", defaultVal: "600000", desc: "Auth and unlock rate limit window (ms)" },
      { key: "AUTH_RATE_LIMIT_MAX_REQUESTS", defaultVal: "15", desc: "Max signup, login, reset, or unlock attempts per window" },
    ],
  },
  {
    title: "Crypto, Extension CORS & SMTP",
    vars: [
      { key: "BLIND_INDEX_KEY", defaultVal: "(required in prod)", desc: "HMAC-SHA-256 secret for domain blind indexes" },
      { key: "ARGON2_TIME_COST", defaultVal: "3", desc: "Argon2id iteration count" },
      { key: "ARGON2_MEMORY_COST_KIB", defaultVal: "65536", desc: "Argon2id memory cost in KiB (64 MiB default)" },
      { key: "ARGON2_PARALLELISM", defaultVal: "1", desc: "Argon2id thread parallelism" },
      { key: "ALLOW_CHROME_EXTENSION_ORIGINS", defaultVal: "true", desc: "Permits chrome-extension://* origins when true" },
      { key: "EXTENSION_ORIGINS", defaultVal: "(empty)", desc: "Comma-separated explicit extension origin allowlist" },
      { key: "SMTP_HOST / PORT / USER / PASS / FROM", defaultVal: "(optional)", desc: "Required for sending password reset emails" },
    ],
  },
];

const LOCAL_COMMANDS = `# 1. Start backend API (http://localhost:3000)
cd backend
cp .env.example .env
npm install
npm run dev

# 2. Start React frontend (http://localhost:5173)
cd frontend
cp .env.example .env
npm install
npm run dev`;

function CopySnippetButton({ text, id, copiedKey, onCopy }) {
  const isCopied = copiedKey === id;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => onCopy(text, id)}
      className="h-8 gap-1.5 text-xs"
    >
      {isCopied ? (
        <>
          <Check className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
          Copy
        </>
      )}
    </Button>
  );
}

const DocsPage = ({ app }) => {
  const { isAuthenticated, isUnlocked, openLanding, openAuthMode, openVault, openDocs } = app;
  const [copiedKey, setCopiedKey] = useState("");

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? "" : current));
      }, 1500);
    } catch {
      // Clipboard API may be blocked in restricted contexts.
    }
  };

  return (
    <div className="view-enter space-y-10 pb-10">
      <div className="rounded-lg border border-border bg-card p-6 shadow-[var(--shadow-sm)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">Technical Documentation</Badge>
              <Badge variant="secondary">API v1</Badge>
              <Badge variant="secondary">KDF v2 (HKDF-SHA-256)</Badge>
            </div>
            <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-foreground sm:text-5xl">
              VaultGuard architecture, API, and setup guide
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              Complete reference for the React dashboard, Express and MongoDB
              backend, cryptographic key lifecycle, environment configuration, and
              Chrome MV3 autofill companion.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" onClick={() => openLanding()}>
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
              Back to overview
            </Button>
            <Button
              onClick={() => (isAuthenticated ? openVault() : openAuthMode("signup"))}
            >
              {isAuthenticated
                ? isUnlocked
                  ? "Open vault"
                  : "Unlock vault"
                : "Create account"}
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <aside className="lg:sticky lg:top-24 lg:col-span-3">
          <Card className="p-4">
            <p className="mb-3 px-2 font-display text-sm font-medium text-foreground">
              Documentation index
            </p>
            <nav aria-label="Documentation sections" className="flex flex-col gap-1">
              {DOC_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDocs(item.id)}
                    className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary/70 hover:text-foreground"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </Card>
        </aside>

        <div className="space-y-10 lg:col-span-9">
          <RevealSection id="docs-overview" className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                Overview & Architecture
              </h2>
              <p className="text-base text-muted-foreground">
                Three decoupled packages sharing one authenticated API surface.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <Badge variant="outline" className="w-fit">frontend/</Badge>
                  <CardTitle className="text-base">React 19 + Vite 7</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Dashboard, landing overview, documentation, shadcn/ui
                    components, CSPRNG password generator, and 30m idle auto-lock.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <Badge variant="outline" className="w-fit">backend/</Badge>
                  <CardTitle className="text-base">Express 4 + MongoDB 7</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Multi-user accounts, Argon2id + HKDF vault unlocking,
                    AES-256-GCM secret wrapping, SMTP resets, and rate limiters.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <Badge variant="outline" className="w-fit">extension/</Badge>
                  <CardTitle className="text-base">Chrome Manifest v3</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Popup vault controller, module service worker with 30m alarms,
                    and Shadow DOM content script for domain autofill.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </RevealSection>

          <Separator />

          <RevealSection id="docs-crypto" className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                Security & Cryptography
              </h2>
              <p className="text-base text-muted-foreground">
                How accounts, master passwords, vault keys, and domain indexes are isolated.
              </p>
            </div>

            <Card>
              <CardContent className="space-y-4 p-6">
                <Accordion type="multiple" defaultValue={["layer-1", "layer-2"]}>
                  <AccordionItem value="layer-1">
                    <AccordionTrigger>
                      Layer 1: Account authentication & tokenVersion revocation
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px]">
                      Account passwords are hashed with{" "}
                      <code className="font-mono text-foreground">argon2id</code>.
                      Signing in issues an HMAC-signed JWT carrying{" "}
                      <code className="font-mono text-foreground">sub</code>,{" "}
                      <code className="font-mono text-foreground">email</code>, and{" "}
                      <code className="font-mono text-foreground">tv</code>{" "}
                      (tokenVersion). Calling{" "}
                      <code className="font-mono text-foreground">POST /account/logout</code>{" "}
                      or completing a password reset increments{" "}
                      <code className="font-mono text-foreground">tokenVersion</code>{" "}
                      in MongoDB and clears all active in-memory vault keys for that
                      user.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="layer-2">
                    <AccordionTrigger>
                      Layer 2: Argon2id + HKDF-SHA-256 split & AES-256-GCM wrapping
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px]">
                      On vault setup and unlock, Argon2id derives a 32-byte{" "}
                      <code className="font-mono text-foreground">masterSecret</code>{" "}
                      using the user&apos;s random 16-byte salt. HKDF-SHA-256 derives
                      two cryptographically independent keys with distinct info
                      contexts:{" "}
                      <code className="font-mono text-foreground">vaultguard:vault-auth:v1</code>{" "}
                      (stored in <code className="font-mono text-foreground">vault_meta.passwordHash</code>)
                      and{" "}
                      <code className="font-mono text-foreground">vaultguard:vault-kek:v1</code>{" "}
                      (used solely in memory to unwrap the random 32-byte{" "}
                      <code className="font-mono text-foreground">vaultKey</code>).
                      Both temporary buffers are zeroed immediately after key
                      derivation. Legacy scrypt and v1 Argon2id vaults upgrade
                      automatically to v2 on unlock.
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="layer-3">
                    <AccordionTrigger>
                      Layer 3: Credential encryption & session boundaries
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px]">
                      Each credential password is encrypted with{" "}
                      <code className="font-mono text-foreground">aes-256-gcm</code>{" "}
                      using a fresh 12-byte random IV and stored as{" "}
                      <code className="font-mono text-foreground">{`{ iv, ciphertext, tag }`}</code>.
                      Active <code className="font-mono text-foreground">vaultKey</code>{" "}
                      buffers live in backend RAM inside the{" "}
                      <code className="font-mono text-foreground">sessions</code>{" "}
                      Map with a sliding 30-minute TTL—meaning server restarts or
                      free-tier spin-downs require unlocking again, and decryption is
                      server-assisted rather than client-side E2EE.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </RevealSection>

          <Separator />

          <RevealSection id="docs-api" className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                REST API Reference
              </h2>
              <p className="text-base text-muted-foreground">
                Base prefix{" "}
                <code className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-sm text-foreground">
                  /api/v1
                </code>{" "}
                with global rate limit (200 req / 10 min) and strict auth limiter (15 req / 10 min).
              </p>
            </div>

            <div className="space-y-5">
              {API_GROUPS.map((group) => (
                <Card key={group.group} className="overflow-hidden">
                  <CardHeader className="border-b border-border bg-secondary/40 px-5 py-3.5">
                    <CardTitle className="text-base">{group.group}</CardTitle>
                  </CardHeader>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-background text-xs text-muted-foreground">
                          <th className="px-4 py-3 font-medium">Method</th>
                          <th className="px-4 py-3 font-medium">Path</th>
                          <th className="px-4 py-3 font-medium">Auth & Limit</th>
                          <th className="px-4 py-3 font-medium">Behavior</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.endpoints.map((ep) => (
                          <tr
                            key={`${ep.method}-${ep.path}`}
                            className="border-b border-border last:border-b-0"
                          >
                            <td className="px-4 py-3">
                              <Badge variant="outline" className="font-mono text-[11px]">
                                {ep.method}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-foreground">
                              {ep.path}
                            </td>
                            <td className="px-4 py-3 text-xs text-muted-foreground">
                              {ep.auth}
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {ep.notes}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))}
            </div>
          </RevealSection>

          <Separator />

          <RevealSection id="docs-env" className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                Environment Variables
              </h2>
              <p className="text-base text-muted-foreground">
                Configure <code className="font-mono text-foreground">backend/.env</code>{" "}
                from <code className="font-mono text-foreground">.env.example</code> and{" "}
                <code className="font-mono text-foreground">frontend/.env</code> with{" "}
                <code className="font-mono text-foreground">VITE_API_BASE_URL</code>.
              </p>
            </div>

            <div className="space-y-4">
              {ENV_GROUPS.map((grp) => (
                <Card key={grp.title} className="overflow-hidden">
                  <CardHeader className="border-b border-border bg-secondary/40 px-5 py-3.5">
                    <CardTitle className="text-base">{grp.title}</CardTitle>
                  </CardHeader>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-background text-xs text-muted-foreground">
                          <th className="px-4 py-2.5 font-medium">Key</th>
                          <th className="px-4 py-2.5 font-medium">Default</th>
                          <th className="px-4 py-2.5 font-medium">Purpose</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grp.vars.map((v) => (
                          <tr
                            key={v.key}
                            className="border-b border-border last:border-b-0"
                          >
                            <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                              {v.key}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
                              {v.defaultVal}
                            </td>
                            <td className="px-4 py-2.5 text-sm text-muted-foreground">
                              {v.desc}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))}
            </div>
          </RevealSection>

          <Separator />

          <RevealSection id="docs-extension" className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                Chrome Extension (MV3)
              </h2>
              <p className="text-base text-muted-foreground">
                Manifest v3 autofill companion located in{" "}
                <code className="font-mono text-foreground">extension/</code>.
              </p>
            </div>

            <Card>
              <CardContent className="grid gap-6 p-6 md:grid-cols-2">
                <div className="space-y-3">
                  <p className="font-display text-base font-medium text-foreground">
                    Runtime flow
                  </p>
                  <ul className="m-0 space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                    <li>
                      Popup configures{" "}
                      <code className="font-mono text-foreground">apiBase</code>{" "}
                      (default{" "}
                      <code className="font-mono text-foreground">http://localhost:3000/api/v1</code>)
                      and clears prior tokens automatically if the backend URL changes.
                    </li>
                    <li>
                      Service worker renews the 30-minute{" "}
                      <code className="font-mono text-foreground">vault-auto-lock</code>{" "}
                      alarm on active domain queries and secret fills.
                    </li>
                    <li>
                      Content script mounts inline suggestions inside a Shadow DOM
                      portal and fills fields via native prototype setters +{" "}
                      <code className="font-mono text-foreground">input</code> /{" "}
                      <code className="font-mono text-foreground">change</code> events.
                    </li>
                  </ul>
                </div>

                <div className="space-y-3 rounded-md bg-secondary/45 p-4">
                  <p className="font-display text-base font-medium text-foreground">
                    Load unpacked steps
                  </p>
                  <ol className="m-0 space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                    <li>Open <code className="font-mono text-foreground">chrome://extensions</code></li>
                    <li>Toggle Developer mode on</li>
                    <li>Click Load unpacked and choose <code className="font-mono text-foreground">extension/</code></li>
                    <li>Initialize your account and vault in the web app, then sign in from the popup</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
          </RevealSection>

          <Separator />

          <RevealSection id="docs-setup" className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                Local Setup & Deployment
              </h2>
              <p className="text-base text-muted-foreground">
                Run locally with Node 20+ and MongoDB, or deploy via Render and Vercel.
              </p>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border bg-secondary/40 px-5 py-3">
                <CardTitle className="font-mono text-xs font-medium text-muted-foreground">
                  Local development commands
                </CardTitle>
                <CopySnippetButton
                  text={LOCAL_COMMANDS}
                  id="local-cmd"
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
              </CardHeader>
              <CardContent className="p-0">
                <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-foreground sm:text-sm">
                  {LOCAL_COMMANDS}
                </pre>
              </CardContent>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Backend on Render</CardTitle>
                  <CardDescription>
                    Configured via <code className="font-mono text-foreground">render.yaml</code>{" "}
                    with <code className="font-mono text-foreground">rootDir: backend</code>,{" "}
                    <code className="font-mono text-foreground">npm install</code>, and{" "}
                    <code className="font-mono text-foreground">npm run start</code>. Set{" "}
                    <code className="font-mono text-foreground">MONGO_URI</code>,{" "}
                    <code className="font-mono text-foreground">JWT_SECRET</code>,{" "}
                    <code className="font-mono text-foreground">BLIND_INDEX_KEY</code>, and{" "}
                    <code className="font-mono text-foreground">CLIENT_ORIGIN</code> in Render env.
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Frontend on Vercel</CardTitle>
                  <CardDescription>
                    Configured via <code className="font-mono text-foreground">frontend/vercel.json</code>{" "}
                    SPA rewrite (<code className="font-mono text-foreground">/(.*) -&gt; /index.html</code>) so
                    password reset links (<code className="font-mono text-foreground">/reset-password?token=...</code>)
                    resolve cleanly.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </RevealSection>
        </div>
      </div>
    </div>
  );
};

export default DocsPage;
