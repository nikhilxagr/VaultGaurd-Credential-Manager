import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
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
  Search,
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
import { Input } from "@/components/ui/input";
import { RevealSection } from "@/components/RevealSection";
import { cn } from "@/lib/utils";
import { estimateStrength, generateStrongPassword } from "@/utils/password";

const SNAPSHOT_TABS = [
  {
    id: 0,
    step: "Step 01",
    label: "Account Sign In",
    url: "https://vault-gaurd-credential-manager.vercel.app/login",
  },
  {
    id: 1,
    step: "Step 02",
    label: "HKDF Vault Unlock",
    url: "https://vault-gaurd-credential-manager.vercel.app/unlock",
  },
  {
    id: 2,
    step: "Step 03",
    label: "Vault Dashboard",
    url: "https://vault-gaurd-credential-manager.vercel.app/vault",
  },
  {
    id: 3,
    step: "Step 04",
    label: "Chrome Autofill",
    url: "https://github.com/login · PassMongo MV3",
  },
];

const INITIAL_PREVIEW_ENTRIES = [
  {
    id: "preview-github",
    site: "github.com",
    username: "nikhil@studio.dev",
    secret: "k9#Vm2$qR8xP!n4L",
    category: "Engineering",
  },
  {
    id: "preview-vercel",
    site: "vercel.com",
    username: "ops@vaultguard.app",
    secret: "T7@wE3^zB5mH&y2K",
    category: "Cloud",
  },
  {
    id: "preview-atlas",
    site: "cloud.mongodb.com",
    username: "db-admin@vaultguard.app",
    secret: "p4!Nx9*cQ6rW_j8D",
    category: "Database",
  },
];

const UNLOCK_STAGES = [
  { id: 0, label: "Verify JWT" },
  { id: 1, label: "Argon2id" },
  { id: 2, label: "HKDF Split" },
  { id: 3, label: "Unwrap Key" },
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

  const [snapshotTab, setSnapshotTab] = useState(2);
  const [unlockStage, setUnlockStage] = useState(3);
  const [isAnimatingFlow, setIsAnimatingFlow] = useState(false);

  const [previewEntries, setPreviewEntries] = useState(INITIAL_PREVIEW_ENTRIES);
  const [previewSearch, setPreviewSearch] = useState("");
  const [revealedPreviewId, setRevealedPreviewId] = useState("preview-github");
  const [copiedId, setCopiedId] = useState("");
  const [samplePassword, setSamplePassword] = useState(
    () => INITIAL_PREVIEW_ENTRIES[0].secret,
  );

  const [extUsername, setExtUsername] = useState("");
  const [extPassword, setExtPassword] = useState("");
  const [extStatus, setExtStatus] = useState("");

  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);

  const sampleStrength = useMemo(
    () => estimateStrength(samplePassword),
    [samplePassword],
  );

  const filteredPreviewEntries = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    if (!q) return previewEntries;
    return previewEntries.filter(
      (item) =>
        item.site.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [previewEntries, previewSearch]);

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

  const runUnlockSequence = (advanceToDashboard = true) => {
    if (isAnimatingFlow) return;
    setSnapshotTab(1);
    setUnlockStage(0);
    setIsAnimatingFlow(true);

    window.setTimeout(() => setUnlockStage(1), 240);
    window.setTimeout(() => setUnlockStage(2), 500);
    window.setTimeout(() => setUnlockStage(3), 780);
    window.setTimeout(() => {
      setIsAnimatingFlow(false);
      if (advanceToDashboard) {
        setSnapshotTab(2);
      }
    }, 1250);
  };

  const playFullWorkflow = () => {
    if (isAnimatingFlow) return;
    setIsAnimatingFlow(true);
    setSnapshotTab(0);

    window.setTimeout(() => {
      setSnapshotTab(1);
      setUnlockStage(0);
    }, 750);
    window.setTimeout(() => setUnlockStage(1), 1000);
    window.setTimeout(() => setUnlockStage(2), 1250);
    window.setTimeout(() => setUnlockStage(3), 1500);
    window.setTimeout(() => {
      setSnapshotTab(2);
    }, 2050);
    window.setTimeout(() => {
      setSnapshotTab(3);
      setExtUsername("nikhil@studio.dev");
      setExtPassword("k9#Vm2$qR8xP!n4L");
      setExtStatus("Autofilled via Shadow DOM & /credentials/:id/secret");
      setIsAnimatingFlow(false);
    }, 3400);
  };

  const handleCopyPreview = (id) => {
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? "" : current));
    }, 1500);
  };

  const addSampleEntry = () => {
    const newId = `preview-${Date.now()}`;
    const generated = generateStrongPassword(16);
    setPreviewEntries((current) => [
      {
        id: newId,
        site: "stripe.com",
        username: "billing@vaultguard.app",
        secret: generated,
        category: "Finance",
      },
      ...current,
    ]);
    setRevealedPreviewId(newId);
  };

  return (
    <div className="space-y-24 pb-12">
      <RevealSection id="top" className="space-y-12 pt-6">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-sm bg-secondary px-3.5 py-1.5 text-sm text-secondary-foreground">
            <Shield className="h-4 w-4 text-primary" strokeWidth={1.5} />
            <span>Multi-user encrypted vault · Web & Chrome MV3</span>
          </div>

          <h1 className="font-display text-4xl font-medium leading-[1.05] tracking-[-0.025em] text-foreground sm:text-5xl lg:text-[62px]">
            Keep every account credential encrypted and within reach
          </h1>

          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            VaultGuard pairs isolated user accounts with Argon2id key derivation,
            HKDF-SHA-256 key separation, and AES-256-GCM encryption in one calm
            credential ledger.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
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

          <div className="mx-auto grid max-w-xl grid-cols-3 gap-4 border-t border-border pt-6 text-center">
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

        <Card className="overflow-hidden shadow-[var(--shadow-md)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/60 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
              </div>
              <span className="rounded-sm bg-card px-2.5 py-1 font-mono text-xs text-muted-foreground">
                {SNAPSHOT_TABS[snapshotTab].url}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={playFullWorkflow}
                disabled={isAnimatingFlow}
                className="h-8 gap-1.5 text-xs"
              >
                <Play className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                {isAnimatingFlow ? "Running workflow..." : "Play workflow"}
              </Button>
              <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                <a
                  href="/workflow-snapshot.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open HTML page
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              </Button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Project workflow snapshot stages"
            className="grid grid-cols-2 gap-2 border-b border-border bg-background/70 p-3 sm:grid-cols-4 sm:px-5"
          >
            {SNAPSHOT_TABS.map((tab) => {
              const active = snapshotTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSnapshotTab(tab.id)}
                  className={cn(
                    "rounded-md px-3 py-2 text-left transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    active
                      ? "bg-card text-foreground shadow-[var(--shadow-sm)]"
                      : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
                  )}
                >
                  <span className="block font-mono text-[11px] text-primary">
                    {tab.step}
                  </span>
                  <span className="block font-display text-sm font-medium">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-7">
            {snapshotTab === 0 && (
              <div className="mx-auto max-w-md space-y-4 rounded-lg bg-background p-6 view-enter">
                <div className="space-y-1">
                  <Badge variant="outline">Layer 1 · Account Auth</Badge>
                  <h2 className="font-display text-xl font-medium text-foreground">
                    Sign in to VaultGuard
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Verifies Argon2id account credentials and issues a
                    tokenVersion-bound JWT.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-secondary-foreground">
                      Email address
                    </span>
                    <Input readOnly value="nikhil@studio.dev" className="font-mono text-xs" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-secondary-foreground">
                      Account password
                    </span>
                    <Input readOnly type="password" value="••••••••••••" />
                  </div>
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => runUnlockSequence(false)}
                  >
                    Simulate sign in &amp; open vault unlock
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            )}

            {snapshotTab === 1 && (
              <div className="mx-auto max-w-xl space-y-5 rounded-lg bg-background p-6 view-enter">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Badge variant="secondary">
                      <Lock className="h-3 w-3" strokeWidth={1.5} />
                      Layer 2 · HKDF Key Derivation
                    </Badge>
                    <h2 className="mt-2 font-display text-xl font-medium text-foreground">
                      Unlock encrypted vault
                    </h2>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => runUnlockSequence(true)}
                    disabled={isAnimatingFlow}
                  >
                    <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {isAnimatingFlow ? "Deriving keys..." : "Unlock sample vault"}
                  </Button>
                </div>

                <p className="text-sm text-muted-foreground">
                  Argon2id derives one root secret, then HKDF-SHA-256 splits an
                  authentication verifier from the AES-256-GCM key-encryption key.
                </p>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {UNLOCK_STAGES.map((stage) => {
                    const active = unlockStage >= stage.id;
                    return (
                      <div key={stage.id} className="rounded-md bg-card p-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className={cn(
                              "h-full origin-left bg-primary transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                              active ? "scale-x-100" : "scale-x-0",
                            )}
                          />
                        </div>
                        <p className="mt-2 font-mono text-xs text-foreground">
                          {stage.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {snapshotTab === 2 && (
              <div className="space-y-5 view-enter">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <Badge variant="success">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Unlocked Dashboard Snapshot
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {filteredPreviewEntries.length} entries
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-56">
                      <Search
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        strokeWidth={1.5}
                      />
                      <Input
                        type="text"
                        placeholder="Filter site or email"
                        value={previewSearch}
                        onChange={(e) => setPreviewSearch(e.target.value)}
                        className="h-9 pl-8 text-xs"
                      />
                    </div>
                    <Button type="button" size="sm" onClick={addSampleEntry}>
                      Add sample entry
                    </Button>
                  </div>
                </div>

                <div className="divide-y divide-border/70 overflow-hidden rounded-md bg-background">
                  {filteredPreviewEntries.map((entry) => {
                    const isRevealed = revealedPreviewId === entry.id;
                    const isCopied = copiedId === entry.id;

                    return (
                      <div
                        key={entry.id}
                        className="flex flex-col justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/35 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-secondary font-display text-xs font-semibold text-secondary-foreground"
                          >
                            {entry.site.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">
                                {entry.site}
                              </span>
                              <Badge variant="secondary" className="text-[11px]">
                                {entry.category}
                              </Badge>
                            </div>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              {entry.username}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <code className="rounded-sm bg-card px-2.5 py-1 font-mono text-xs text-foreground">
                            {isRevealed ? entry.secret : "••••••••••••"}
                          </code>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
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

                <div className="flex flex-col gap-3 rounded-md bg-secondary/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-secondary-foreground">
                        CSPRNG Generator (crypto.getRandomValues)
                      </span>
                      <span className="font-mono font-medium text-primary">
                        {sampleStrength.label}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-card">
                      <div
                        className="h-full origin-left bg-primary transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ transform: `scaleX(${sampleStrength.percent / 100})` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="rounded-md bg-card px-3 py-1.5 font-mono text-xs text-foreground">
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
                </div>
              </div>
            )}

            {snapshotTab === 3 && (
              <div className="grid gap-6 md:grid-cols-2 view-enter">
                <div className="space-y-4 rounded-lg bg-background p-5">
                  <Badge variant="outline">Active Tab · github.com/login</Badge>
                  <h2 className="font-display text-lg font-medium text-foreground">
                    Site Login Form
                  </h2>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-secondary-foreground">
                        Username or email
                      </span>
                      <Input
                        value={extUsername}
                        onChange={(e) => setExtUsername(e.target.value)}
                        placeholder="Click a suggestion on the right"
                        className="font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-secondary-foreground">
                        Password
                      </span>
                      <Input
                        type="password"
                        value={extPassword}
                        onChange={(e) => setExtPassword(e.target.value)}
                        placeholder="••••••••••••"
                      />
                    </div>
                  </div>
                  {extStatus && (
                    <p className="font-mono text-xs text-primary">{extStatus}</p>
                  )}
                </div>

                <div className="space-y-3 rounded-lg bg-secondary/45 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-medium text-foreground">
                      PassMongo Shadow DOM Popup
                    </span>
                    <Badge variant="success">Domain matched</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Click an entry below to test prototype-setter autofill:
                  </p>
                  <div className="space-y-2">
                    {INITIAL_PREVIEW_ENTRIES.slice(0, 2).map((item) => (
                      <button
                        key={item.username}
                        type="button"
                        onClick={() => {
                          setExtUsername(item.username);
                          setExtPassword(item.secret);
                          setExtStatus(
                            "Filled via Shadow DOM & /credentials/:id/secret",
                          );
                        }}
                        className="flex w-full items-center justify-between rounded-md bg-card px-4 py-3 text-left transition-colors hover:bg-secondary"
                      >
                        <div>
                          <span className="block text-sm font-medium text-foreground">
                            {item.username}
                          </span>
                          <span className="block font-mono text-xs text-muted-foreground">
                            {item.site} · {item.category}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-primary">
                          Fill →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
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
                    <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-md bg-secondary/60 text-primary">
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
              <div className="inline-flex items-center gap-2 rounded-sm bg-secondary px-3 py-1 text-sm text-secondary-foreground">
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
                  <code className="rounded-sm bg-card px-1.5 py-0.5 font-mono text-foreground">
                    chrome://extensions
                  </code>
                </li>
                <li>Enable Developer mode in the top-right corner</li>
                <li>
                  Click Load unpacked and select the{" "}
                  <code className="rounded-sm bg-card px-1.5 py-0.5 font-mono text-foreground">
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

      <RevealSection className="rounded-lg bg-secondary/50 p-7 sm:p-10">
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
