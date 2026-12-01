# substrate — Admin Panel Implementation Spec

**Audience:** coding agents implementing the internal admin console and its API.
**Companion to:** `IMPLEMENTATION_SPEC.md` (the learner mobile app). Shared design tokens, typography, and component semantics come from §1–§2 of that document and are **not** redefined here — only admin-specific additions are.

**Reference prototype:** `substrate-dashboard.html` for the desktop shell (236px fixed sidebar, 60px top bar, light surface cards). Admin reuses that shell.

---

## 0. Ground rules

Admin differs from the learner app in one way that governs every decision: **admin actions affect other people's accounts, other people's money, and published content seen by everyone.** Build accordingly.

1. **Deny by default.** Every endpoint and every UI affordance is unavailable until a permission explicitly grants it. A missing permission check is a security bug, not a missing feature.
2. **Every mutation is audited.** No write path may exist that doesn't produce an audit record (§7). This is not optional and not deferred to a later phase.
3. **Destructive actions require confirmation with typed intent** — not a bare "Are you sure?" See §6.4.
4. **Server enforces authorization, always.** Hiding a button is UX. It is never the control.
5. **Least PII.** Admin screens show the minimum personal data needed for the task. Full email/payment detail is behind an explicit reveal that is itself audited.
6. **No raw SQL console, no arbitrary query runner, no impersonation without consent flow.** If a task seems to need one, it needs a purpose-built screen instead.

---

## 1. Roles & permissions

Four roles. Permissions are additive; a user has exactly one role.

| Permission | Support | Content Editor | Analyst | Super Admin |
|---|:--:|:--:|:--:|:--:|
| View users (masked PII) | ✓ | — | ✓ | ✓ |
| Reveal user PII | ✓ | — | — | ✓ |
| Suspend / reinstate user | ✓ | — | — | ✓ |
| Delete user account | — | — | — | ✓ |
| View content | ✓ | ✓ | ✓ | ✓ |
| Create / edit content (draft) | — | ✓ | — | ✓ |
| Submit content for review | — | ✓ | — | ✓ |
| Approve & publish content | — | — | — | ✓ |
| Archive published content | — | — | — | ✓ |
| View subscriptions | ✓ | — | ✓ | ✓ |
| Issue refund / comp Pro | ✓ | — | — | ✓ |
| View analytics | — | — | ✓ | ✓ |
| View AI usage & cost | — | — | ✓ | ✓ |
| Change AI budgets / model routing | — | — | — | ✓ |
| Manage admin accounts & roles | — | — | — | ✓ |
| View audit log | — | — | — | ✓ |

**Rules:**
- **An author cannot publish their own content.** Submit and approve are separate permissions held by different roles. Enforce server-side, not just in the UI.
- Super Admin cannot edit their own role or delete their own account — prevents lockout and self-escalation.
- Role changes take effect on the next request (revalidate per-request; don't trust a long-lived claim in the token).
- Admin sessions: 8-hour max, 30-minute idle timeout, **mandatory 2FA** for every admin role. No exceptions, no "remind me later".

---

## 2. Shell & navigation

Desktop-first, minimum 1280px. Below 1024px, show a "use a larger screen" notice rather than a broken responsive layout — admin is not a mobile surface.

**Sidebar (236px, fixed):** Overview · Users · Content · Challenges · Subscriptions · AI Usage · Analytics · Audit Log · Settings. Items the role can't access are **hidden, not disabled** — a greyed-out "Delete users" tells Support something they don't need to know.

**Top bar (60px):** global search (⌘K, searches users by ID/email hash and content by title), environment badge, admin avatar + role label.

**Environment badge is mandatory and unmissable.** `PRODUCTION` renders in `danger` on every screen; staging in `amber`; local in `textFaint`. The single most common admin incident is running a destructive action against the wrong environment.

---

## 3. Content workflow

The state machine from the product spec, enforced in the database and the API — not just the UI.

```
Draft ──submit──> In Review ──approve──> Published ──archive──> Archived
  ^                   │                      │                     │
  └────reject─────────┘                      └──unpublish──────────┘
                                                    (back to Draft)
```

**Transition rules:**
- `Draft → In Review` — requires all required fields present and valid (§4.2). Blocked otherwise with a per-field list of what's missing.
- `In Review → Published` — requires `content.publish` permission **and** a reviewer different from the last editor. Records reviewer, timestamp, and optional note.
- `In Review → Draft` (reject) — requires a rejection reason, surfaced to the author.
- `Published → Archived` — content stops appearing to learners immediately; **existing learner progress records are preserved, never deleted.**
- `Published → Draft` (unpublish) — allowed only for Super Admin, requires a reason, and warns how many learners currently have it in progress.

**Versioning:** every publish creates an immutable version snapshot. Admin can view a diff between versions and roll back to a previous published version (which itself creates a new version — history is append-only, never rewritten).

---

## 4. Screens

Each screen needs loading, empty, error, and loaded states, plus a "you don't have permission" state that renders instead of the content when accessed directly by URL.

### 4.1 Overview
Operational health, not vanity metrics. Cards: content awaiting review (with count, links to queue) · new signups today/7d · active subscriptions and MRR · AI spend today vs. monthly budget (with a progress bar that turns amber at 75% and danger at 90%) · failed payments needing attention · error rate and p95 API latency. Each card links to the screen that acts on it.

### 4.2 Content (Courses → Modules → Lessons)
Three-level tree navigation matching the learner content hierarchy.

**List view:** title · type · track · status pill (`Draft` faint / `In Review` amber / `Published` teal / `Archived` faint) · author · last modified · version. Filter by status, track, and author. Sort by modified date.

**Editor:** rich content editor supporting headings, paragraphs, code blocks with language selection and syntax highlighting, tables, images with alt text, callouts, diagrams, quizzes, and embeds. Requirements:
- **Autosave draft every 10 seconds** and on blur, with a visible "Saved 12s ago" indicator. Losing a half-written lesson is unacceptable.
- **Conflict detection:** if another admin saved since this editor loaded, block the save and show a diff rather than silently overwriting.
- **Live learner preview** in a panel — renders exactly as the mobile/web learner sees it, in both light and dark theme.
- Alt text on images is a **required field** before submit-for-review, not a warning.
- Required-for-publish fields: title, slug (unique, auto-generated, editable, warns if changing a published slug), summary, difficulty, estimated duration, track assignment, and at least one body block.

### 4.3 Users
**List:** masked identity (name + `a•••@gmail.com`), plan, signup date, last active, status. Search by exact email or user ID only — no partial-match browsing of the user base.

**Detail:** account info, plan and billing status, progress summary, recent activity. Actions per permission: reveal PII (audited, with reason), suspend/reinstate (requires reason), reset password (sends a link — **never** shows or sets a password), export user data (GDPR/DPDP request), delete account.

**Deletion** is a two-stage flow: schedule deletion → 7-day grace period during which it's reversible → hard delete. Deletion removes PII and anonymizes retained analytics rows; it does not silently break foreign keys.

### 4.4 Challenges & Problems
Same workflow and editor patterns as content. Additionally: test cases with expected outputs, hint sequence ordering, difficulty, category, and a **"run against reference solution"** validation step that must pass before submit-for-review. Shows solve rate and average attempts per problem once live, so bad problems can be found and fixed.

### 4.5 Subscriptions
List of subscriptions with plan, status, started, renews, and lifetime value. Detail shows payment history with provider references.
- Refunds and comps go through the **payment provider abstraction**, never a direct provider SDK call from a screen.
- Every refund requires an amount, a reason, and a confirmation; partial refunds supported.
- Failed-payment queue with retry status and dunning state.
- **Never store or display full card details.** Last four and brand only, sourced from the provider.

### 4.6 AI Usage
Token consumption and cost by day, by model, and by feature (mentor, evaluator, interviewer). Per-user leaderboard for abuse detection. Controls (Super Admin): per-user rate limits, monthly org budget, model routing and fallback order, and a **kill switch** that disables AI features and returns a graceful degraded response to learners rather than errors.
Alerting: notify when daily spend exceeds a threshold or when any single user exceeds their limit by 3×.

### 4.7 Analytics
Activation (first lesson completed), engagement (lessons/week, DAU/MAU), learning (challenge completion), retention (D7/D30 cohorts), monetization (free→Pro conversion, churn), and feature usage (Listen Mode, mentor sessions, interviews).
- Aggregate only. No screen in Analytics may expose an individual learner's behavior — that's what Users is for, and it's separately permissioned.
- Date-range picker, cohort comparison, CSV export (exports are audited).

### 4.8 Audit Log
Append-only, searchable, **never editable or deletable through any interface including this one.** Columns: timestamp · actor (admin id + role) · action · target type and id · IP · request id · before/after diff for updates · reason where one was required. Filter by actor, action type, target, and date range. Retain 2 years minimum.

---

## 5. API contracts

Namespace `/api/v1/admin`, separate from learner routes. Every endpoint requires an authenticated admin session with 2FA satisfied and checks a named permission.

| Method | Path | Permission |
|---|---|---|
| `GET` | `/overview` | any admin |
| `GET` | `/users?q=&plan=&status=&page=` | `users.read` |
| `GET` | `/users/:id` | `users.read` |
| `POST` | `/users/:id/reveal` | `users.pii` — body requires `reason` |
| `POST` | `/users/:id/suspend` | `users.suspend` — body requires `reason` |
| `DELETE` | `/users/:id` | `users.delete` — schedules, doesn't hard-delete |
| `GET` | `/content?status=&trackId=&page=` | `content.read` |
| `POST` | `/content` | `content.write` |
| `PATCH` | `/content/:id` | `content.write` — requires `version` for conflict detection, returns `409` on mismatch |
| `POST` | `/content/:id/submit` | `content.write` |
| `POST` | `/content/:id/approve` | `content.publish` — rejects if actor is the last editor |
| `POST` | `/content/:id/reject` | `content.publish` — requires `reason` |
| `POST` | `/content/:id/archive` | `content.publish` |
| `GET` | `/content/:id/versions` | `content.read` |
| `POST` | `/content/:id/rollback` | `content.publish` |
| `GET` | `/subscriptions?status=&page=` | `billing.read` |
| `POST` | `/subscriptions/:id/refund` | `billing.write` — requires `amount`, `reason` |
| `GET` | `/ai/usage?from=&to=&groupBy=` | `ai.read` |
| `PATCH` | `/ai/config` | `ai.write` |
| `GET` | `/analytics/:metric?from=&to=&cohort=` | `analytics.read` |
| `GET` | `/audit?actor=&action=&from=&page=` | `audit.read` |

Uses the same error envelope as the learner API. Authorization failures return **`403` with no detail about what exists** — never `404` vs `403` leakage that lets an admin enumerate resources they can't see.

**Mutating endpoints require an `Idempotency-Key` header.** A double-clicked refund button must not issue two refunds.

---

## 6. Admin-specific UI patterns

Additions to the shared component library in `IMPLEMENTATION_SPEC.md` §2.

### 6.1 `StatusPill`
Content workflow states. Draft `borderSoft`/`textMuted` · In Review `amberSoft`/`amber` · Published `tealSoft`/`teal` · Archived `borderSoft`/`textFaint`. Always includes the status word — never color alone.

### 6.2 `DataTable`
Sortable columns, sticky header, 50 rows per page, column visibility toggles, row selection with a bulk-action bar. Empty and filtered-empty states are distinct messages. Loading shows skeleton rows, preserving column widths so the layout doesn't jump.

### 6.3 `PermissionGate`
Wraps any action. Renders nothing when the permission is absent. Pairs with a server check — the gate is a convenience, not a control.

### 6.4 `DestructiveConfirm`
For delete, unpublish, refund, and suspend. Shows: exactly what will happen, the blast radius in real numbers ("2,481 learners have this lesson in progress"), a **required reason field**, and for irreversible actions a **typed confirmation** of the resource name. Confirm button is `danger` and disabled until the typed value matches. No default-focused confirm button.

### 6.5 `EnvironmentBanner`
Persistent, top of viewport, on every screen in non-local environments.

---

## 7. Audit logging

Emit an audit record **in the same database transaction as the mutation.** If the audit write fails, the mutation rolls back. An unaudited change is worse than a failed change.

```ts
AuditEvent {
  id, timestamp, actorId, actorRole, action,       // 'user.suspend', 'content.publish'
  targetType, targetId, before?, after?,           // JSON diffs for updates
  reason?, ip, userAgent, requestId, environment
}
```

Audit everything that writes, plus these reads: PII reveal, user data export, analytics CSV export, audit-log access itself. Redact secrets and full PII from diff payloads — store that a field changed, not the plaintext value.

---

## 8. Security

- **2FA mandatory** for all admin roles (TOTP; recovery codes issued once at enrollment).
- Admin console on a **separate subdomain** with its own session cookie scope. Optional IP allowlist for Super Admin, configurable per deployment.
- CSRF tokens on all state-changing requests. Strict CSP. `SameSite=Strict` session cookies.
- Rate limit admin endpoints too — a compromised admin account is the highest-value target in the system.
- **Impersonation ("view as learner"), if built:** read-only, time-boxed to 15 minutes, banner visible throughout, fully audited, and never permits actions on the learner's behalf. If it can't meet all five conditions, don't build it.
- Server-side authorization is re-checked on every request. Never trust a role claim cached in the client or embedded in a long-lived token.
- Failed admin login attempts alert the security channel after 3 failures.

---

## 9. Testing & done

Everything in `IMPLEMENTATION_SPEC.md` §9 applies, plus:

**Authorization tests are mandatory and non-negotiable.** For every endpoint, assert that each of the four roles either succeeds or gets `403`, matching the §1 matrix exactly. This is a table-driven test suite, and a new endpoint without a row in it does not merge.

Also test: workflow transitions including every illegal transition (rejected with `409`) · author-cannot-approve-own-content · optimistic-concurrency `409` on stale version · idempotency (same key twice = one refund) · audit record written for every mutation, and mutation rolled back when the audit write fails · PII masked by default and revealed only with permission plus reason · destructive confirm blocks until the typed name matches.

**Done means:** permission matrix enforced server-side and tested, audit trail verified, all four async states plus the no-permission state, destructive actions gated, and no endpoint reachable without an explicit permission check.

---

## 10. Build order

1. **Auth & RBAC** — admin login, 2FA, role model, permission middleware, the authorization test suite. Nothing else starts until this is green.
2. **Audit infrastructure** — transactional logging, the audit screen. Built second so every subsequent feature is audited from its first commit rather than retrofitted.
3. **Shell** — sidebar, top bar, environment banner, `DataTable`, `PermissionGate`, `DestructiveConfirm`.
4. **Content CMS** — tree, editor, autosave, versioning, workflow state machine, preview.
5. **Users** — list, detail, masked PII, suspend, deletion flow.
6. **Subscriptions** — via the payment abstraction, refunds with idempotency.
7. **AI Usage** — cost dashboards, budgets, limits, kill switch.
8. **Analytics** — aggregate dashboards, cohorts, export.
9. **Hardening** — pen test of the authorization surface, audit completeness review, rate limiting, alerting.

---

## 11. Out of scope here

Needs separate specs: the system-design diagram editor and its AI evaluator, Listen Mode audio pipeline and its content tooling, the AI interviewer, learner-facing web article reader, marketing site and SEO, and the data warehouse / BI layer behind Analytics (this document covers the admin *interface* to metrics, not the pipeline that computes them).
