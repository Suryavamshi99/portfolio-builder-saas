# Architecture & Security Specification

This document details the core system architecture, generation pipeline, security boundaries, hosting isolation, and database privilege model for **Shipfolio AI**.

---

## 1. High-Level Architecture & Three Generation Paths

Shipfolio supports three distinct generation paths. All paths bypass rigid JSON steps or static themes: the model writes a complete, bespoke HTML/CSS document directly, which passes through a shared verification and fact-checking pipeline.

```mermaid
flowchart TD
    subgraph INPUTS["User Inputs"]
        R["Resume PDF/DOCX"]
        P["Profile Photo & References"]
        I["Links & Design Intensity (Minimal/Bold)"]
    end

    INPUTS --> PREP["Text & Image Preparation"]
    PREP --> RT["Save resume_texts (Service-role only)"]

    subgraph PATHS["Three Generation Paths"]
        PA["Path A: Free Model Chain<br/>(OpenRouter :free models only, daily limits)"]
        PB["Path B: Claude.ai / ChatGPT MCP<br/>(User's subscription via OAuth 2.1 connector)"]
        PD["Path D: BYOK Google Gemini<br/>(User's Gemini 3.5 Flash API key)"]
    end

    RT --> PA
    RT --> PB
    RT --> PD

    PA --> RAW["Model-Written HTML Document"]
    PB --> RAW
    PD --> RAW

    RAW --> PIPE["Shared Processing Pipeline"]
    subgraph PIPE["Shared Processing Pipeline"]
        F1["finalizeHtml(): Strip fences, Google Fonts only, sanitize mXSS/forms/scripts"]
        F2["factCheckHtml(): Check numbers, %, $, years against resume_texts (1 repair round)"]
        F3["Storage Marker Normalization: Rewrite URLs to storage:uploads/..."]
    end

    PIPE --> STO["Save to portfolio_versions & portfolios"]

    subgraph SERVING["Studio & Distribution"]
        S1["Studio Workspace: Sandboxed preview (Watermarked if unpaid)"]
        S2["Path Hosting: /s/<slug> (Opaque origin CSP sandbox)"]
        S3["Custom Domains: janedoe.com (Vercel Domains API + TXT proof)"]
        S4["Paid Exports: ZIP, HTML, GitHub App commit push"]
    end

    STO --> S1
    S1 --> S2
    S1 --> S3
    S1 --> S4
```

### Path A: Free Model Harness (step-by-step builder)
- **Why steps:** a free model cannot write a whole page in one call. The first design (one big call, a fallback chain) had **0 successes in production**: pages cut off, calls timing out after 9-12 minutes. The page is now built in small saved steps (`src/server/generation/pipeline/`): plan, design (code only), hero, one call per section, assemble and check.
- **The model never copies resume text.** The plan returns line ranges; `sliceFor()` cuts the exact text. Section calls see only their slice and a fixed class vocabulary. Design choices come from fixed menus (`Design` in `types.ts`) that select vetted CSS, so a small model cannot produce unreadable colours.
- **Fallbacks in code at every step** (plan from the resume's headings, hero and sections rendered from the resume text), so a build always finishes. A fallback part can only contain resume text, so it cannot fail the fact check. A warning tells the user when a build used simple mode.
- **Resumable and self-continuing:** state lives in `generation_jobs.params.pipeline` (done steps, parts, a log of provider, time and any rejection reason per call). A run holds a lease (`params->pipeline->lease->>owner`, a compare-and-set on `updated_at` to take it) for about 170 s of work, saves after every step, then starts the next run through `GET /api/cron/generation-advance` (Bearer `CRON_SECRET`, answers 202 and works in the background). The status poll (`GET /api/generations/:id`) restarts a build that has not moved for 45 s and has no active lease.
- **Providers:** best first, in order: Groq models (`FREE_MODELS_GROQ`, default `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`; gpt-oss gets `reasoning_effort: low`), then OpenRouter slots A-D, then Cerebras. A failure or rate limit moves to the next provider and starts a cooldown. Each model call uses one unit of that provider's daily budget (`claim_provider_budget`); a build uses about 10. Defaults: Groq 55 calls per model a day (the 200K-tokens-a-day limit), OpenRouter 12 per slot (its free models share one 50-requests-a-day account cap). Typical build on Groq: 20-30 s.
- **Free-Models-Only Rule:** enforced in code (`src/config/free-models.ts`). Every OpenRouter model ID **must end with `:free`**; anything else is discarded so it can never bill the owner's OpenRouter account.
- **Privacy:** free providers may log requests or train on them; the free option has a consent checkbox and the Privacy Policy says so.

### Path B: Claude.ai & ChatGPT Connector (MCP)
- **Model Context Protocol (MCP):** Connects external AI desktop/chat clients (Claude.ai, ChatGPT) via Streamable HTTP at `/mcp`.
- **OAuth 2.1 & PKCE:** Dynamic client registration (`/register`), authorization consent screen (`/authorize`), and token grants (`/token`).
- **Execution:** The user's own subscription runs the model. The first step is always `list_portfolio_themes` (unless a company look was chosen, see below); the user picks a look or "Custom". MCP tools provide context and save results:
  - `list_portfolio_themes`: the looks that have a template, with tier, whether this account can use each (server-side `checkThemeAccess`), supported sections and default accent.
  - `get_themed_brief` / `build_themed_portfolio` (themed flow): the model does only the text curation. The brief gives resume text, verified links, the `PortfolioFacts` shape with length targets and strict fact rules, and stores `params.theme = { id }` on the MCP job. The model's `facts` and `custom` are untrusted: size-capped (200 KB), run through `verifyFacts` against the resume, details and links, `customisations` validated strictly, photo and links replaced by the server's values, then `renderTheme` and the same `finalizeHtml` and fact check as `save_portfolio_html`. Problems (and dropped facts) come back as a list to fix. On success the tool returns the Studio link and tells the model to ask the user whether to keep the page or change wording, colour/type/sections (`custom`), the look, or go deeper.
  - `get_portfolio_brief` / `save_portfolio_html` (Custom flow, unchanged): resume text, photo URL, visual references, links and guardrail rules; the saved HTML is validated through `finalizeHtml()` and fact checking.
  - **Company look (replica) in Path B.** Rule: if the user opted into a company look, the FIRST build must already follow that company's site (layout, colours, type feel, UI patterns) with the user's own details. Never build a generic or themed page first and wait to be corrected. If the user did not opt in, no company look is applied. Opt-in is the wizard toggle or the user explicitly asking in chat for a company's look; a resume mentioning a company never counts.
    - Storage, no database change: the wizard (step 5, method connector) calls `POST /api/generations` with `source: "mcp"` and `replica` (`null` clears it). The same `checkReplicaRequest` gate runs (flag, no theme, valid address; no plan check, so free users get the preview and publishing/downloads stay paid), and `storeMcpReplica` (`src/server/mcp/replica-job.ts`) writes `generation_jobs.params.replica` on the user's connector job, creating it if none is running. `get_company_look(url, company?)` does the same for a chat-only request.
    - `list_portfolio_themes` tells the model to skip the looks when `params.replica` exists. `get_portfolio_brief` re-checks the gate, then returns the company look brief in its FIRST response: `resolveReplica` (the same builder `run-job` uses) reads the site with `captureBrandFromUrl`, plus the hard rules and the disclaimer text. If the site cannot be read and the user has no screenshots, it tells the model to ask the user for screenshots and never to fall back to a generic design. `get_themed_brief` and `build_themed_portfolio` refuse while `params.replica` is set.
    - The opt-in carries over to connector revisions: `activeReplica` falls back to the user's latest job when it is a connector job, and a new connector job (a "keep or change" revision) inherits `params.replica`, so revisions are guarded too. It lasts until the wizard clears it (`replica: null`), or a later free or Gemini job becomes the latest.
    - On save, `checkAndSave` runs `applyReplicaGuard` (disclaimer at top and footer, noindex, company-hosted graphics removed) BEFORE `finalizeHtml` and the fact check, exactly as `run-job` does.
  - `get_portfolio_html`: Retrieves the current HTML for revisions (watermarked on the free plan).
- **Deterrents:** Tool instructions instruct the model to return the Studio preview link rather than pasting the complete HTML in chat; clean exports, watermark removal, and custom domains remain paid.

### Path D: BYOK Google Gemini Key
- **Direct Integration:** Uses Google Gemini (`gemini-3.5-flash`) via the user's personal API key.
- **Key Security:** Envelope-encrypted using AES-256-GCM (`ENCRYPTION_KEY`) in `public.byok_keys`. Keys are decrypted only inside server handlers at generation time.

---

## 2. Background Job Lifecycle & Concurrency Model

All portfolio generations run as asynchronous jobs managed by `generation_jobs`.

```mermaid
stateDiagram-v2
    [*] --> queued: Budgets exhausted (Waits for midnight UTC reset)
    [*] --> reading: Capacity available
    queued --> reading: Triggered by /api/cron/free-queue
    queued --> failed: User cancelled via DELETE /api/generations/:id
    reading --> writing: Resume extracted & inputs loaded
    writing --> checking: LLM produced HTML
    checking --> writing: Fact check failed (1 repair round)
    checking --> saving: Fact check passed
    saving --> done: Version saved & portfolio updated
    reading --> failed: Error / Timeout
    writing --> failed: Provider failure / Timeout
    checking --> failed: Irreparable factual hallucination
    saving --> failed: Storage / DB error
    done --> [*]
    failed --> [*]
```

### Lifecycle Rules:
1. **Concurrency Constraint:** Strictly **one active job per user**. `createJob` rejects overlapping requests with `409 job_in_progress` (returning the active `jobId`).
2. **State Progression:** `queued` → `reading` (extracting resume text) → `writing` (LLM generation) → `checking` (numeric fact checking) → `saving` (sanitization & version insertion) → `done` (or `failed`).
3. **Queue & Cron:** When free model daily budgets are exhausted, jobs are created with status `queued` and `retry_at` set to the next UTC midnight. Vercel Cron triggers `/api/cron/free-queue` daily at `10 0 * * *` (`Authorization: Bearer <CRON_SECRET>`), executing pending jobs within the `RUN_BUDGET_MS` execution window (270s).
4. **Cancellation:** Users can cancel active queued jobs at any time via `DELETE /api/generations/:id`.

---

## 3. Shared Processing & Security Verification Pipeline

Every generated HTML document passes through a rigorous sanitization and fact-checking pipeline before storage:

### A. HTML Sanitization (`src/server/finalize-html.ts`)
- **Tag Removal:** Prohibits `<script src="...">`, `<iframe>`, `<object>`, `<embed>`, `<base>`, `<meta http-equiv="refresh">`, and remote `<form>` actions. Small inline scripts for visual interactions and CSS animations are permitted.
- **mXSS Defense:** Multi-pass cleaning runs until the DOM tree reaches structural stability against mutational XSS injections.
- **Link Whitelisting:** Rewrites outgoing hyperlink `href` attributes to keep only URLs explicitly provided in `portfolio_inputs` (plus internal `#anchor` links and `mailto:`/`tel:` addresses verified from the resume). Unverified links have their `href` removed while retaining label copy.
- **Asset Restrictions:** Restricts external resources exclusively to Google Fonts (`https://fonts.googleapis.com` and `https://fonts.gstatic.com`). Remote external images are stripped; only user uploads and inline SVG/data URIs are permitted.
- **Storage Marker Translation:** Normalizes expiring signed Supabase Storage URLs into permanent storage markers (`storage:uploads/...`) before database insertion. When serving, markers are dynamically re-signed.

### B. Numeric Fact Checking (`src/server/fact-check.ts`)
- **No-Hallucination Guardrail:** Analyzes visible text in the generated HTML against extracted text saved in `resume_texts`.
- **Claim Extraction:** Extracts numbers, percentages, currency values, and calendar years.
- **Repair Round:** If claims appear in the HTML that cannot be substantiated by the resume text, an automated repair prompt is dispatched to the LLM with the exact unverified claims. If claims remain unresolved after repair, generation fails with `422 generation_unsupported_claims`.

### C. Server-Side Watermark Injection (`src/server/watermark.ts`)
- **Unpaid User Gating:** For users without paid access (`hasPaidAccess() === false`), `injectWatermark()` adds a persistent banner with `data-shipfolio-watermark`.
- **Integrity Guarantee:** Watermarks are injected server-side upon delivery (`GET /api/content`). The database copy (`portfolios.generated_html`) remains clean. When saving revisions, `finalizeHtml()` strips any existing watermark tags before re-sanitization.

---

## 4. Hosting & Sandbox Isolation Model

Shipfolio supports two hosting models: path-based hosting on the app domain (`/s/<slug>`) and custom domains (`janedoe.com`) via a separate Vercel project (`sites-app`).

```mermaid
flowchart LR
    subgraph CLIENT["Client Request"]
        R1["GET https://www.shipfolio.xyz/s/janedoe"]
        R2["GET https://janedoe.com"]
    end

    subgraph APP["Main App (TanStack Start)"]
        H1["Route: /s/$ (src/routes/s.$.ts)"]
        S1["sites-serve.ts"]
    end

    subgraph SITES["sites-app Project (Vercel)"]
        H2["api/serve.ts (Custom Domains)"]
    end

    subgraph STORAGE["Supabase Storage"]
        B["Bucket: sites<br/>(janedoe/index.html & images/*)"]
    end

    R1 --> H1 --> S1 --> B
    R2 --> H2 --> B

    S1 --> RESP["Response: Strict CSP Sandbox<br/>(Opaque origin, 20s cache)"]
    H2 --> RESP
```

### Opaque Origin Sandbox
To protect the main app's authentication cookies and session state, every response from `/s/*` and `sites-app` includes a strict Content Security Policy with `sandbox`:

```http
Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; connect-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'none'; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox
```

**Why `sandbox` without `allow-same-origin`?**
Omitting `allow-same-origin` forces the browser to treat the served page as having a unique, opaque origin (`origin: "null"`). Even though the page is served from the same domain (`shipfolio.xyz/s/<slug>`), client scripts running on the portfolio **cannot access `document.cookie` or localStorage** of the app domain. Any attempt to inspect cookies throws a `SecurityError`.

### Cache Control & Immediate Takedowns
All hosted responses specify:
```http
Cache-Control: public, max-age=0, s-maxage=20
```
This enables fast edge-caching on Vercel's CDN while ensuring that unpublishing or admin takedowns take effect globally within 20 seconds.

### Removing a site's files
`removeSiteFiles(admin, slug)` (`src/server/sites-storage.ts`) deletes everything under `sites/{slug}/` in Storage. It validates the slug first and never leaves that folder. It runs on a user's unpublish, an admin takedown, and before an account is deleted. On unpublish and takedown the site status flips first (so nothing is served immediately) and a clean-up failure is only logged; a daily job deletes sites that have been unpublished for 30 days together with any leftover files.

---

## 5. Custom Domain Verification & Ownership Proof

Custom domain attachment requires verified DNS proof before any domain is registered with Vercel or traffic is served.

```mermaid
sequenceDiagram
    actor U as User
    participant API as /api/domains
    participant DB as Supabase DB
    participant DNS as Public DNS
    participant V as Vercel Domains API

    U->>API: POST /api/domains { hostname: "janedoe.com" }
    API->>DB: Check if verified domain exists (409 if taken)
    API->>API: Generate verify_token = newVerifyToken()
    API->>DB: Insert status: pending, verify_token
    API-->>U: TXT record instructions (_shipfolio-verify.janedoe.com)

    U->>DNS: Add DNS TXT record
    U->>API: POST /api/domains/verify
    API->>DNS: resolveTxt("_shipfolio-verify.janedoe.com")
    alt TXT Record Missing / Mismatched
        API-->>U: { status: "pending", message: "DNS changes can take a few minutes" }
    else TXT Record Matches Token
        API->>V: addDomain("janedoe.com") to sites-app project
        API->>V: getDomainConfig("janedoe.com")
        API->>DB: Update status: verified (or live if misconfigured == false)
        API-->>U: { status: "verified" | "live", dns: { a, cname } }
    end
```

### Protection Against Squatting
- **Pending Claims Prove Nothing:** Anyone can attempt to add a domain, but unverified `pending` claims do not grant ownership. If another user subsequently submits the same hostname, the pending claim is overwritten. Only domains that have achieved `verified` or `live` status are protected from duplicate claims.
- **Stale Record Cleanup:** A scheduled cron job (`/api/cron/domains`) runs daily at `20 0 * * *` via Vercel Cron to purge all pending domain records older than 14 days.

---

## 6. OAuth 2.1 & MCP Connector Security Model

The MCP connector enables external AI agents (Claude.ai, ChatGPT) to interact with Shipfolio via RFC 8414 / RFC 9728 standards.

```mermaid
sequenceDiagram
    actor U as User
    participant C as Claude.ai / ChatGPT
    participant R as /register
    participant A as /authorize
    participant T as /token
    participant M as /mcp
    participant DB as Supabase DB

    C->>R: POST /register { client_name, redirect_uris }
    R->>DB: Rate limit check & name spoofing validation
    R-->>C: 201 { client_id, token_endpoint_auth_method: "none" }

    C->>A: GET /authorize?client_id=&redirect_uri=&code_challenge=&state=
    A->>U: Render consent screen (Client name, return host, permissions)
    U->>A: POST /authorize (Allow)
    A-->>C: 303 Redirect redirect_uri?code=...&state=...

    C->>T: POST /token (grant_type=authorization_code, code, code_verifier)
    T->>T: verifyPkce(verifier, codeChallenge)
    T->>DB: Store token hashes (sha256) with family_id
    T-->>C: 200 { access_token, refresh_token, expires_in: 3600 }

    C->>M: POST /mcp (Authorization: Bearer <access_token>)
    M->>DB: Validate access_token hash
    M-->>C: JSON-RPC 2.0 Response (Tools: get_portfolio_brief, save_portfolio_html)
```

### Security Guardrails:
1. **PKCE S256 Required:** All authorization requests must use `code_challenge_method: "S256"`. Plain authorization codes are strictly rejected.
2. **Name Spoofing Protection:** `/register` validates client names. Names imitating "Claude", "ChatGPT", or "Shipfolio" are rejected unless the registered redirect URI belongs to the respective official host (e.g. `claude.ai`, `chatgpt.com`). All zero-width and bidirectional override characters are stripped. Unverified apps display an explicit warning and return host on `/authorize`.
3. **Registration Rate Limiting:** Client registrations are capped at 300 per hour with unused registrations swept periodically.
4. **Hashed Token Storage:** All tokens (authorization codes, access tokens, and refresh tokens) are hashed via SHA-256 (`token_hash`) before insertion into `mcp_tokens`. Plaintext tokens are never stored.
5. **Rotating Refresh Tokens & Reuse Tolerance:**
   - Every refresh grant issues a new access token and rotating refresh token while invalidating the previous token.
   - A single `family_id` tracks the entire grant lineage.
   - **Reuse within 10 seconds:** Treated as an idempotent client retry (network glitch); the request is rejected without revoking the token family.
   - **Reuse after 10 seconds:** Detected as token compromise; the entire token family is immediately revoked.
6. **Request Size Cap:** `/mcp` checks `Content-Length` and rejects payloads exceeding 1 MB (`413 too_large`) before reading the request stream.

---

## 7. Database Privilege Lockdown & Table Inventory (Migrations 0001–0021)

### The Table Privilege Rule
Column-level `REVOKE` statements in PostgreSQL are ineffective if table-wide privileges are granted to `anon` or `authenticated`. Therefore, **every table must enforce complete privilege revocation**:

```sql
-- 1. Enable Row Level Security
alter table public.<table_name> enable row level security;

-- 2. Revoke all privileges from public roles
revoke all on public.<table_name> from anon, authenticated;

-- 3. Explicitly mediate all operations via service-role client scoped to AuthedContext.user.id
```

### Migration History & Table Inventory:

| Migration | Table / Feature | Security & Access Pattern |
|---|---|---|
| `0001_init.sql` | `users`, `portfolios`, `uploads`, `byok_keys`, `vercel_connections` | Core database schema. |
| `0002_retention_cron.sql` | `upload_deletion_warnings`, `app_config` | pg_cron schedules & retention configuration. |
| `0003_storage_cleanup.sql` | Storage purge routines | Edge Function webhook caller. |
| `0004_vercel_team_id.sql` | `vercel_connections.team_id` | Multi-team Vercel OAuth support. |
| `0005_payments.sql` | `purchases` | Records Dodo Payments transactions (idempotent on `dodo_payment_id`). `kind` and `refunded_at` added in 0021. |
| `0006_admin_flag.sql` | `users.is_admin` | Superuser flag (hardened in 0010). |
| `0007_generated_html.sql` | `portfolios.generated_html` | Stores master clean HTML. |
| `0008_purge_orphaned_uploads.sql` | Cleanup functions | Orphaned upload purge triggers. |
| `0009_portfolio_inputs.sql` | `portfolio_inputs` | Stores wizard links, specifics, and design intensity. |
| `0010_lock_down_privileges.sql` | `users`, `portfolios` privilege lockdown | Fixed 0006 vulnerability. Revoked all direct access to `portfolios`. Restricted `users` table to `insert (id), update (id)`. All portfolio reads/writes mediated via service-role client. |
| `0011_portfolio_versions.sql` | `portfolio_versions` | Version history snapshots. RLS enabled, all privileges revoked from `anon` and `authenticated`. |
| `0012_resume_texts.sql` | `resume_texts` | Extracted resume text cache. RLS enabled, all privileges revoked from `anon` and `authenticated`. Cascades on upload deletion. |
| `0013_generation_jobs.sql` | `generation_jobs`, `provider_budgets` | Background job queue and daily shared provider quota tracking. RLS enabled, privileges revoked. |
| `0014_github_connections_exports.sql` | `github_connections`, `exports` | GitHub App installations and export audit log. RLS enabled, privileges revoked. |
| `0015_sites.sql` | `sites` | Subdomain & path-hosted sites registry. RLS enabled, privileges revoked. |
| `0016_mcp_oauth.sql` | `mcp_clients`, `mcp_tokens` | Dynamic clients and SHA-256 hashed OAuth tokens. RLS enabled, privileges revoked. |
| `0017_custom_domains.sql` | `custom_domains` | Custom domain hostnames, TXT tokens, and verification statuses. RLS enabled, privileges revoked. |
| `0018_retention_new_tables.sql` | Retention extensions | Cascade rules and cleanup triggers across generation jobs and site storage. |
| `0019_admin_audit_log.sql` | `admin_audit_log` | Append-only record of admin actions and sign-ins. RLS enabled, privileges revoked. |
| `0020_admin_security.sql` | `admin_security`, `admin_login_attempts` | Admin 2FA secret (encrypted), recovery hashes, session epoch, login lockout attempts. RLS enabled, privileges revoked. |
| `0021_hosting_subscriptions.sql` | `hosting_subscriptions`, `webhook_events`, `purchases.kind`, `purchases.refunded_at` | Hosting term per user (`grace_until`) and processed Dodo webhook ids. RLS enabled, all privileges revoked from `anon` and `authenticated`; written only by the service-role webhook and cron. |
| `0022_enable_rls_upload_deletion_warnings.sql` | `upload_deletion_warnings` | Enables RLS and revokes `anon`/`authenticated` access (server-only; written by the cron function). Also revokes `EXECUTE` on the retention and one-off grant `SECURITY DEFINER` functions from `public`, `anon`, `authenticated`. |

## 8. Admin console security
Admin identity is separate from user auth: env credentials + TOTP 2FA, 8 h / 30 min-idle `__Host-` cookie with a DB epoch for sign-out-everywhere, 5-minute step-up (password + code) for destructive actions, DB-backed lockout, reasons and an append-only audit log, no impersonation, user HTML only in an empty-sandbox iframe. Details: [`ADMIN.md`](./ADMIN.md).

## 9. Payments & Billing security model

One Dodo checkout buys Pro and one year of hosting; hosting renews yearly (see the README section *Payments & Billing* for the offer and products). The security-relevant rules:

- **Nothing is trusted from the browser.** Access changes only in the Dodo webhook (`src/routes/api/webhooks/dodo.ts`) and the hosting cron (`src/server/billing.ts`), both on the service-role client. The `return_url` redirect after payment never grants anything.
- **Signature and replay.** Every webhook is verified with the Standard Webhooks HMAC (`src/lib/standard-webhooks.ts`, constant-time compare, 5-minute timestamp tolerance). The `webhook-id` is then claimed in `webhook_events`; a redelivery is acknowledged and skipped, and a failed handler releases the id so Dodo's retry is processed.
- **Who the payment belongs to.** The user comes from `metadata.userId`, which only our own checkout session sets, or from the stored subscription id for later events. An event naming an unknown user returns 500 so Dodo retries.
- **Only our products count.** Payment and subscription events whose product is not one of the four configured product ids are ignored, so another product in the same Dodo account can never unlock Pro.
- **Refunds and disputes.** `refund.succeeded`, `dispute.lost` and `dispute.accepted` look the payment up in `purchases` (unknown ids are ignored). A refunded Pro payment returns the user to `free`, ends hosting immediately, cancels the Dodo subscription and unpublishes the site. Partial refunds are ignored. Hosting end is written as `current_period_end = grace_until = now()`, so the `subscription.cancelled` event that follows cannot read the old paid-through date back and give hosting back.
- **No double billing.** When a new subscription becomes active for a user who has an older one (a renewal after a lapse), the older Dodo subscription is cancelled.
- **Hosting is a separate gate from Pro.** `hasPaidAccess` (Pro) never expires. `hasHostingAccess` (publish, custom domains) holds while `now() < grace_until`, which is the paid-through date plus 14 days (Indian UPI and card renewals settle about 48 hours late). Only users that have a `hosting_subscriptions` row are ever unpublished by the daily cron.
- **Pricing by country** uses Vercel's `x-vercel-ip-country` (set by the platform, not forgeable by the browser on production). A visitor behind a VPN is priced for the country they appear from; the price is a display and product choice, not a security boundary.
- **One-time purchases (India).** A `payment.succeeded` without a `subscription_id` starts a 365-day hosting term in our own code (`applyOneTimeHosting`, idempotent per payment id; the payment id is stored in `hosting_subscriptions.dodo_subscription_id`). Refunds of such payments never call Dodo's subscription cancel (ids not starting with `sub_` are skipped).
- **Checkout guard.** `POST /api/billing/checkout` refuses a second purchase while hosting is active (`409 already_subscribed`).

