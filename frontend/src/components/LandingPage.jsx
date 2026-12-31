import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  Filter,
  FolderUp,
  KeyRound,
  Lock,
  Play,
  Puzzle,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Timer,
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
import { RevealSection } from "@/components/RevealSection";
import { cn } from "@/lib/utils";
import { estimateStrength, generateStrongPassword } from "@/utils/password";

const PREVIEW_ENTRIES = [
  {
    id: "preview-github",
    site: "github.com",
    username: "nikhil@studio.dev",
    secret: "k9#Vm2$qR8xP!n4L",
    cipherTag: "iv:9f3a.. · gcm:e41c..",
    category: "Engineering",
  },
  {
    id: "preview-vercel",
    site: "vercel.com",
    username: "ops@vaultguard.app",
    secret: "T7@wE3^zB5mH&y2K",
    cipherTag: "iv:4b0e.. · gcm:77d2..",
    category: "Cloud",
  },
  {
    id: "preview-atlas",
    site: "cloud.mongodb.com",
    username: "db-admin@vaultguard.app",
    secret: "p4!Nx9*cQ6rW_j8D",
    cipherTag: "iv:21d9.. · gcm:a83f..",
    category: "Database",
  },
];

const UNLOCK_STAGES = [
  { id: 0, label: "Verify JWT" },
  { id: 1, label: "Argon2id + HKDF" },
  { id: 2, label: "Unwrap vaultKey" },
  { id: 3, label: "AES-256-GCM Ready" },
];

const CAPABILITIES = [
  {
    icon: ShieldCheck,
    title: "Multi-user account isolation",
    description:
      "Every account signs in with Argon2id-hashed credentials, isolated MongoDB queries, and tokenVersion revocation on sign out or password reset.",
  },
  {
    icon: KeyRound,
    title: "HKDF-split envelope encryption",
    description:
      "Master passwords derive separate verification and key-wrapping keys via HKDF-SHA-256, protecting a 32-byte AES-256-GCM vaultKey per user.",
  },
  {
    icon: RefreshCw,
    title: "CSPRNG password generator",
    description:
      "Generate rejection-sampled 12 to 32 character passwords backed by browser crypto.getRandomValues alongside instant strength scoring.",
  },
  {
    icon: Filter,
    title: "Instant client-side filtering",
    description:
      "Search sites, usernames, notes, categories, and tags in place while keeping full vault counts and category filters intact.",
  },
  {
    icon: Timer,
    title: "Timed secret exposure",
    description:
      "Revealed passwords automatically mask after 30 seconds and the dashboard locks itself after 30 minutes of user inactivity.",
  },
  {
    icon: FolderUp,
    title: "Per-user legacy import",
    description:
      "Migrate older localStorage password entries into your encrypted MongoDB vault in one pass scoped to your active account.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create your account",
    description:
      "Register with email and password or recover access via hashed, time-limited SMTP reset links.",
    detail: "Issues an HMAC-signed JWT tagged with tokenVersion (tv).",
  },
  {
    step: "02",
    title: "Set one master password",
    description:
      "Initialize your personal vault key wrapped with Argon2id and HKDF-SHA-256 before storing any secrets.",
    detail: "Separates auth verification from key-wrapping keys on disk.",
  },
  {
    step: "03",
    title: "Manage & autofill anywhere",
    description:
      "Organize entries with categories, tags, and notes in the dashboard, or autofill active domains via the Chrome MV3 extension.",
    detail: "Sliding 30-minute lock across web sessions and browser alarms.",
  },
];

const DOC_TOPICS = [
  {
    id: "docs-crypto",
    icon: KeyRound,
    badge: "Security",
    title: "Key lifecycle & HKDF spec",
    summary:
      "How Argon2id, HKDF-SHA-256 context strings, AES-256-GCM envelopes, and legacy scrypt migrations work.",
  },
  {
    id: "docs-api",
    icon: Server,
    badge: "API v1",
    title: "REST API endpoint reference",
    summary:
      "Every /account, /auth, and /credentials route with required headers, rate limits, and payload behavior.",
  },
  {
    id: "docs-env",
    icon: FileCode2,
    badge: "Config",
    title: "Environment variables",
    summary:
      "Complete backend and frontend .env reference covering MongoDB, JWT, SMTP, Argon2id costs, and CORS.",
  },
  {
    id: "docs-extension",
    icon: Puzzle,
    badge: "MV3",
    title: "Chrome extension guide",
    summary:
      "Shadow DOM popup isolation, React/SPA input filling, sliding alarms, and unpacked setup steps.",
  },
];

const SECURITY_FAQ = [
  {
    id: "kdf-split",
    question: "How is my master password protected in MongoDB?",
    answer:
      "On setup and unlock, Argon2id derives a root secret that HKDF-SHA-256 splits into two independent 32-byte keys: an authentication verifier stored in vault_meta and a key-encryption key used solely in memory to unwrap your AES-256-GCM vaultKey. Legacy scrypt and v1 vaults migrate automatically on next unlock.",
  },
  {
    id: "session-ttl",
    question: "What happens when a session expires or I lock the vault?",
    answer:
      "Locking clears the active session token, zeroes the in-memory vaultKey buffer on the backend, and wipes revealed secrets in the browser. Idle sessions also expire after 30 minutes (sliding window on the server, paired with an inactivity timer in the web app and an alarm in the Chrome extension).",
  },
  {
    id: "extension-autofill",
    question: "How does the Chrome MV3 extension handle modern login forms?",
    answer:
      "The content script mounts suggestions inside an isolated Shadow DOM so page stylesheets cannot break the popup, fills inputs through HTMLInputElement prototype setters plus input/change events for React and SPA forms, and skips save prompts when the username is already stored for the active domain.",
  },
  {
    id: "legacy-import",
    question: "Can I import passwords from an older localStorage version?",
    answer:
      "Yes. Once your vault is unlocked, VaultGuard checks for legacy passwords in browser localStorage and surfaces a one-time import banner scoped to your signed-in account email.",
  },
  {
    id: "e2ee-scope",
    question: "Is VaultGuard client-side zero-knowledge E2EE?",
    answer:
      "No. VaultGuard currently performs master password verification and AES-256-GCM encryption/decryption inside the backend Node process while your vault session is unlocked in memory. Moving KDF and cipher operations fully into the browser is planned for a future zero-knowledge iteration.",
  },
];

const LandingPage = ({ app }) => {
  const {
    isAuthenticated,
    isUnlocked,
    openAuthMode,
    openVault,
    openDocs,
  } = app;

  const [revealedPreviewId, setRevealedPreviewId] = useState("preview-github");
  const [copiedId, setCopiedId] = useState("");
  const [samplePassword, setSamplePassword] = useState(
    () => PREVIEW_ENTRIES[0].secret,
  );
  const [demoLocked, setDemoLocked] = useState(false);
  const [unlockStage, setUnlockStage] = useState(3);
  const [isAnimatingUnlock, setIsAnimatingUnlock] = useState(false);
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);

  const sampleStrength = useMemo(
    () => estimateStrength(samplePassword),
    [samplePassword],
  );

  // Subtle workflow step progression unless user is hovering/clicking manually
  useEffect(() => {
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveWorkflowIdx((current) => (current + 1) % WORKFLOW_STEPS.length);
    }, 3400);

    return () => window.clearInterval(timer);
  }, []);

  const triggerUnlockAnimation = () => {
    if (isAnimatingUnlock) {
      return;
    }

    setDemoLocked(true);
    setUnlockStage(0);
    setIsAnimatingUnlock(true);

    window.setTimeout(() => setUnlockStage(1), 260);
    window.setTimeout(() => setUnlockStage(2), 540);
    window.setTimeout(() => {
      setUnlockStage(3);
      setDemoLocked(false);
      setIsAnimatingUnlock(false);
    }, 840);
  };

  const handleCopyPreview = (id) => {
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? "" : current));
    }, 1500);
  };

  return (
    <div className="space-y-24 pb-12">
      <RevealSection
        id="top"
        className="grid items-center gap-12 pt-4 lg:grid-cols-12 lg:gap-12"
      >
        <div className="space-y-7 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-sm bg-secondary px-3.5 py-1.5 text-sm text-secondary-foreground">
            <Shield className="h-4 w-4 text-primary" strokeWidth={1.5} />
            <span>Multi-user encrypted vault · Web & Chrome MV3</span>
          </div>

          <h1 className="font-display text-4xl font-medium leading-[1.06] tracking-[-0.025em] text-foreground sm:text-5xl lg:text-[58px]">
            Keep every account credential encrypted and within reach
          </h1>

          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            VaultGuard pairs isolated user accounts with Argon2id key derivation,
            HKDF-SHA-256 key separation, and AES-256-GCM encryption in one calm
            credential ledger.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <>
                <Button size="lg" className="h-12 px-6 text-base" onClick={openVault}>
                  {isUnlocked ? "Open your vault" : "Unlock your vault"}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-6 text-base"
                  onClick={() => openDocs()}
                >
                  <BookOpen className="h-4 w-4" strokeWidth={1.5} />
                  Read documentation
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="lg"
                  className="h-12 px-6 text-base"
                  onClick={() => openAuthMode("signup")}
                >
                  Create vault account
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-6 text-base"
                  onClick={() => openDocs()}
                >
                  <BookOpen className="h-4 w-4" strokeWidth={1.5} />
                  Documentation
                </Button>
              </>
            )}
          </div>

          <div className="grid grid-cols-3 gap-5 border-t border-border pt-6">
            <div>
              <p className="font-mono text-xs text-muted-foreground">KDF & split</p>
              <p className="mt-1 font-display text-base font-medium text-foreground">
                Argon2id + HKDF
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-muted-foreground">Cipher at rest</p>
              <p className="mt-1 font-display text-base font-medium text-foreground">
                AES-256-GCM
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-muted-foreground">Session lock</p>
              <p className="mt-1 font-display text-base font-medium text-foreground tabular-nums">
                30 min sliding TTL
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <Card className="overflow-hidden shadow-[var(--shadow-md)]">
            <CardHeader className="bg-secondary/55 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {demoLocked ? (
                    <Lock className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.5} />
                  )}
                  <CardTitle className="text-base font-medium">
                    Live vault unlock & ledger demo
                  </CardTitle>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    onClick={
                      demoLocked
                        ? triggerUnlockAnimation
                        : () => {
                            setDemoLocked(true);
                            setUnlockStage(0);
                          }
                    }
                    disabled={isAnimatingUnlock}
                  >
                    {demoLocked ? (
                      <>
                        <Play className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                        {isAnimatingUnlock ? "Unlocking..." : "Animate unlock"}
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Lock preview
                      </>
                    )}
                  </Button>
                  <Badge variant={demoLocked ? "secondary" : "success"}>
                    {demoLocked ? "Encrypted" : "Unlocked"}
                  </Badge>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {UNLOCK_STAGES.map((stage) => {
                  const active = !demoLocked || unlockStage >= stage.id;
                  const current = isAnimatingUnlock && unlockStage === stage.id;
                  return (
                    <div
                      key={stage.id}
                      className={cn(
                        "rounded-sm px-1.5 py-1 transition-[opacity,transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        active ? "text-foreground opacity-100" : "text-muted-foreground opacity-65",
                        current && "scale-[1.03]",
                      )}
                    >
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-card">
                        <div
                          className={cn(
                            "h-full origin-left bg-primary transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                            active ? "scale-x-100" : "scale-x-0",
                          )}
                        />
                      </div>
                      <p className="mt-1.5 truncate font-mono text-[11px]">
                        {stage.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 p-5">
              <div className="divide-y divide-border/70 overflow-hidden rounded-md bg-background">
                {PREVIEW_ENTRIES.map((entry, idx) => {
                  const isRevealed = !demoLocked && revealedPreviewId === entry.id;
                  const isCopied = copiedId === entry.id;

                  return (
                    <div
                      key={entry.id}
                      style={{ transitionDelay: `${idx * 45}ms` }}
                      className="flex flex-col justify-between gap-3 p-3.5 transition-[background-color,opacity] duration-200 hover:bg-secondary/35 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-medium text-foreground">
                            {entry.site}
                          </span>
                          <span className="rounded-sm bg-secondary px-2 py-0.5 font-mono text-xs text-secondary-foreground">
                            {entry.category}
                          </span>
                        </div>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {demoLocked ? entry.cipherTag : entry.username}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <code
                          className={cn(
                            "rounded-sm bg-card px-2.5 py-1 font-mono text-xs transition-[opacity,transform] duration-300",
                            demoLocked
                              ? "text-muted-foreground opacity-75"
                              : "text-foreground opacity-100",
                          )}
                        >
                          {demoLocked
                            ? "aes-256-gcm"
                            : isRevealed
                              ? entry.secret
                              : "••••••••••••"}
                        </code>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          disabled={demoLocked}
                          aria-label={isRevealed ? "Hide sample secret" : "Reveal sample secret"}
                          onClick={() =>
                            setRevealedPreviewId(isRevealed ? "" : entry.id)
                          }
                        >
                          {isRevealed ? (
                            <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                          ) : (
                            <Eye className="h-4 w-4" strokeWidth={1.5} />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          disabled={demoLocked}
                          aria-label="Copy sample state"
                          onClick={() => handleCopyPreview(entry.id)}
                        >
                          {isCopied ? (
                            <Check className="h-4 w-4 text-primary" strokeWidth={1.75} />
                          ) : (
                            <Copy className="h-4 w-4" strokeWidth={1.5} />
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-md bg-secondary/45 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-secondary-foreground">
                    Live generator (crypto.getRandomValues)
                  </span>
                  <span className="font-mono text-xs font-medium text-primary">
                    {sampleStrength.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-md bg-card px-3 py-2 font-mono text-sm text-foreground">
                    {samplePassword}
                  </code>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSamplePassword(generateStrongPassword(16))}
                  >
                    <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Regenerate
                  </Button>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-card">
                  <div
                    className="h-full origin-left bg-primary transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `scaleX(${sampleStrength.percent / 100})` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </RevealSection>

      <RevealSection id="features" className="space-y-10">
        <div className="max-w-3xl space-y-3">
          <p className="text-sm font-medium text-muted-foreground">Capabilities</p>
          <h2 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
            Built for everyday credential hygiene
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            Every feature in the dashboard and extension maps directly to verified
            cryptographic primitives and clean session controls.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealSection
                key={item.title}
                as="div"
                delayMs={Math.min(idx * 55, 275)}
              >
                <Card className="h-full transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-foreground/20">
                  <CardHeader className="pb-3">
                    <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary/60 text-primary">
                      <Icon className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-[15px]">
                      {item.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </RevealSection>
            );
          })}
        </div>
      </RevealSection>

      <RevealSection id="security" className="space-y-6">
        <Card className="overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <div className="space-y-6 p-7 sm:p-9 lg:col-span-6">
              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">
                  Security architecture
                </p>
                <h2 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
                  Separate keys for verifying access and wrapping secrets
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground">
                  Reading the database alone never yields the AES key-encryption
                  key. Master password verification and key wrapping stay isolated
                  through domain-separated HKDF-SHA-256 outputs.
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-md bg-background p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-medium text-foreground">
                      1. Account authentication & JWT revocation
                    </span>
                    <Badge variant="secondary">Argon2id + tv claim</Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Signing out or confirming an email password reset increments
                    the user tokenVersion in MongoDB and purges active vault keys.
                  </p>
                </div>

                <div className="rounded-md bg-background p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-medium text-foreground">
                      2. HKDF-SHA-256 key derivation split
                    </span>
                    <Badge variant="secondary">v2 KDF</Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Derives distinct{" "}
                    <code className="font-mono text-foreground">vault-auth:v1</code>{" "}
                    and{" "}
                    <code className="font-mono text-foreground">vault-kek:v1</code>{" "}
                    subkeys from one Argon2id pass, then zeroes temporary buffers.
                  </p>
                </div>

                <div className="rounded-md bg-background p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-medium text-foreground">
                      3. AES-256-GCM credential envelopes
                    </span>
                    <Badge variant="secondary">12-byte IV + GCM tag</Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Each credential password is encrypted independently with the
                    user&apos;s unwrapped 32-byte vaultKey and queried by HMAC blind
                    domain indexes.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between bg-secondary/40 p-7 sm:p-9 lg:col-span-6">
              <div className="space-y-4">
                <p className="text-sm font-medium text-muted-foreground">
                  Inspect cryptographic details
                </p>
                <Accordion
                  type="single"
                  collapsible
                  defaultValue="rate-limits"
                  className="rounded-md bg-card px-5"
                >
                  <AccordionItem value="rate-limits">
                    <AccordionTrigger className="text-base">
                      Brute-force & proxy rate limiting
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px]">
                      Auth and unlock endpoints enforce dedicated rate limits
                      (default 15 attempts per 10 minutes) with Express{" "}
                      <code className="font-mono text-foreground">trust proxy</code>{" "}
                      enabled for Render deployments.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="legacy-upgrade">
                    <AccordionTrigger className="text-base">
                      Automatic legacy KDF migration
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px]">
                      Existing scrypt and v1 Argon2id vault records seamlessly
                      re-wrap the user&apos;s existing vaultKey under the HKDF-split
                      v2 scheme on next unlock.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="session-boundary">
                    <AccordionTrigger className="text-base">
                      Server-side session boundary
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px]">
                      Active unlocked vault keys reside strictly in backend process
                      memory with a 30-minute sliding TTL, and are cleared on lock,
                      logout, expiry, or server restart.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md bg-card p-4">
                <span className="text-sm text-muted-foreground">
                  Want the full endpoint and key-wrapping specification?
                </span>
                <Button size="sm" variant="outline" onClick={() => openDocs("docs-crypto")}>
                  Read crypto docs
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </RevealSection>

      <RevealSection id="workflow" className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Workflow</p>
            <h2 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
              From signup to autofill in three steps
            </h2>
          </div>
          <Button
            variant="outline"
            size="lg"
            onClick={() =>
              isAuthenticated ? openVault() : openAuthMode("login")
            }
          >
            {isAuthenticated ? "Go to vault" : "Sign in to workspace"}
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item, idx) => {
            const isActive = activeWorkflowIdx === idx;
            return (
              <RevealSection key={item.step} as="div" delayMs={idx * 60}>
                <Card
                  onClick={() => setActiveWorkflowIdx(idx)}
                  className={cn(
                    "h-full cursor-pointer transition-[border-color,background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isActive
                      ? "border-primary/50 bg-secondary/40 -translate-y-0.5"
                      : "hover:border-foreground/20",
                  )}
                >
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-medium text-primary tabular-nums">
                        Step {item.step}
                      </span>
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
                        <span
                          className={cn(
                            "block h-full origin-left bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                            isActive ? "scale-x-100" : "scale-x-0",
                          )}
                        />
                      </span>
                    </div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <CardDescription className="text-[15px]">
                      {item.description}
                    </CardDescription>
                    <p className="font-mono text-xs text-muted-foreground">
                      {item.detail}
                    </p>
                  </CardContent>
                </Card>
              </RevealSection>
            );
          })}
        </div>
      </RevealSection>

      <RevealSection id="extension" className="space-y-6">
        <Card>
          <div className="grid items-center gap-8 p-7 sm:p-9 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-sm border border-border bg-secondary/70 px-3 py-1 text-sm text-secondary-foreground">
                <Puzzle className="h-4 w-4 text-primary" strokeWidth={1.5} />
                <span>Chrome Manifest v3 companion</span>
              </div>

              <h2 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
                Domain-aware autofill without page style conflicts
              </h2>

              <p className="text-base leading-relaxed text-muted-foreground">
                The extension connects to your local or deployed VaultGuard API,
                matches credentials by host or registrable domain, and injects
                suggestions through an isolated Shadow DOM container compatible with
                React and SPA inputs.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="outline">Shadow DOM popup</Badge>
                <Badge variant="outline">React/SPA input events</Badge>
                <Badge variant="outline">30m alarm auto-lock</Badge>
                <Badge variant="outline">Duplicate-aware save prompt</Badge>
              </div>
            </div>

            <div className="rounded-md bg-secondary/50 p-6 lg:col-span-5">
              <p className="font-display text-base font-medium text-foreground">
                Load unpacked in Chrome
              </p>
              <ol className="mt-3 space-y-2.5 pl-4 text-sm leading-relaxed text-muted-foreground">
                <li>
                  Open{" "}
                  <code className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                    chrome://extensions
                  </code>
                </li>
                <li>Enable Developer mode in the top-right corner</li>
                <li>
                  Click Load unpacked and select the{" "}
                  <code className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                    extension/
                  </code>{" "}
                  directory
                </li>
                <li>
                  Sign in and unlock your vault after creating your account in the
                  web app
                </li>
              </ol>
              <div className="mt-5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openDocs("docs-extension")}
                >
                  Open extension docs
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </RevealSection>

      <RevealSection id="docs-preview" className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              Documentation
            </p>
            <h2 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
              Structured technical reference inside the app
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Browse every REST endpoint, environment key, cryptographic split
              detail, and extension guide in one organized documentation page.
            </p>
          </div>
          <Button size="lg" onClick={() => openDocs()}>
            <BookOpen className="h-4 w-4" strokeWidth={1.5} />
            Open full docs
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOC_TOPICS.map((topic, idx) => {
            const Icon = topic.icon;
            return (
              <RevealSection key={topic.id} as="div" delayMs={idx * 50}>
                <Card
                  onClick={() => openDocs(topic.id)}
                  className="flex h-full cursor-pointer flex-col justify-between transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-primary/45"
                >
                  <CardHeader>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Icon className="h-5 w-5 text-primary" strokeWidth={1.5} />
                      <Badge variant="outline">{topic.badge}</Badge>
                    </div>
                    <CardTitle className="text-base">{topic.title}</CardTitle>
                    <CardDescription className="text-sm">
                      {topic.summary}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                      Read section
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </span>
                  </CardContent>
                </Card>
              </RevealSection>
            );
          })}
        </div>
      </RevealSection>

      <RevealSection id="faq" className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          <p className="text-sm font-medium text-muted-foreground">FAQ</p>
          <h2 className="font-display text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
            Common technical questions
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Clear answers about key storage, session timeouts, legacy migration, and
            extension autofill.
          </p>
        </div>

        <div className="lg:col-span-8">
          <Card className="px-6 py-2">
            <Accordion type="single" collapsible>
              {SECURITY_FAQ.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="text-base sm:text-lg">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-[15px]">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </div>
      </RevealSection>

      <RevealSection className="rounded-lg border border-border bg-secondary/50 p-7 sm:p-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-medium text-foreground sm:text-3xl">
              {isAuthenticated
                ? "Your encrypted workspace is ready"
                : "Start organizing your credentials in minutes"}
            </h2>
            <p className="text-base text-muted-foreground">
              {isAuthenticated
                ? "Jump back to your vault to add, search, or rotate stored logins."
                : "Create an account, initialize your master password, and keep daily logins in one place."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <Button size="lg" className="h-12 px-6 text-base" onClick={openVault}>
                {isUnlocked ? "Open vault" : "Unlock vault"}
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            ) : (
              <>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-6 text-base"
                  onClick={() => openAuthMode("login")}
                >
                  Sign in
                </Button>
                <Button
                  size="lg"
                  className="h-12 px-6 text-base"
                  onClick={() => openAuthMode("signup")}
                >
                  Create account
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </>
            )}
          </div>
        </div>
      </RevealSection>
    </div>
  );
};

export default LandingPage;
