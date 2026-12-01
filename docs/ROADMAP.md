# Roadmap

Phases match `docs/PRODUCT_SPEC.md` §53. Do not jump ahead to a later
phase's features before the current phase is solid — the spec is explicit
about this (§53/54): work in phases, verify each one (tests, lint, types,
migrations, UI) before moving on.

> **substrate design system** — the client specs (`IMPLEMENTATION_SPEC.md`,
> `ADMIN_SPEC.md`, `ARCHITECTURE copy.md`) are branded "substrate". The
> product stays **5pctclub**; "substrate" is the name of the design system
> (tokens in `src/app/globals.css`, primitives in `src/components/ui/`) and
> the internal architecture baseline. See `/design` for the primitive
> preview (light + dark).

## Phase 1 — Foundation

- [x] Next.js + TypeScript + Tailwind v4 scaffold
- [x] **substrate design tokens** (IMPLEMENTATION_SPEC §1) in `globals.css`,
      light + dark + follow-system, with a pre-paint theme script and
      `ThemeProvider` (`Light / Dark / Follow system`, persisted)
- [x] **Type scale** utility classes (`.t-display-*`, `.t-body*`, `.t-mono-*`)
- [x] Fonts self-hosted via `next/font`: Space Grotesk / Inter / JetBrains
      Mono / Source Serif
- [x] **Component library** (IMPLEMENTATION_SPEC §2): `Card`, `SectionLabel`,
      `Button` (primary/outline/ghost + loading), `Tag`, `Chip`,
      `ProgressBar` + `ProgressRing` (skill-tone derivation in
      `src/lib/skill.ts`), `Avatar`, `Skeleton`, `Sheet` (focus-trapped
      modal), `Toast` (provider), `StatusPill` (admin), plus admin
      `PermissionGate` / chrome. Preview at `/design`.
- [x] Article typography (`.prose-article`) — hook callout, serif body,
      code/table styling
- [x] Prisma schema covering §25's full entity list + migrations applied
      (`init`, `admin_rbac_audit_content_workflow`)
- [x] Auth.js wired up: Credentials provider, JWT sessions, Prisma adapter,
      `trustHost`
- [x] Signup / login — real bcrypt hashing, verified against a production
      build
- [x] Landing page (§7)
- [x] **App shell** (`src/app/(app)/layout.tsx`) — persistent nav (top bar
      on desktop, bottom nav + mentor FAB on mobile), per-request auth
      guard, **logout reachable** from the user menu and Profile settings
      (closes the old Phase 1 gap)
- [x] **Home dashboard** (IMPLEMENTATION_SPEC §3.1) — continue-learning,
      today's goal ring, learning path, rules-based recommendations with
      "why" tags, skill map, daily challenge, mentor strip; composed
      server-side in `src/lib/learning/dashboard.ts` (one call, per-section
      degradation); `loading.tsx` skeletons
- [x] **Learn** (§3.2) — accordion track cards, per-track progress, current
      lesson emphasis
- [x] **Practice** (§3.3) — client-side filter chips, problem list, guided
      challenge flow (`ChallengeFlow`: scenario → problem → progressive
      hints → solution → mark solved)
- [x] **Profile** (§3.4) — header, stat grid, full skill map, settings
      (theme choice, logout with confirmation)
- [x] Lesson reader — substrate styling, interactive quiz, mark-complete
      wired to `POST /api/v1/lessons/:id/complete`; visiting records
      IN_PROGRESS so "Continue learning" has a target
- [ ] Email verification
- [ ] Forgot/reset password flow
- [ ] Onboarding flow (§8) — schema fields exist, no capture UI yet; the
      demo user is seeded with a profile
- [ ] Google/Apple OAuth (code path exists, gated on env vars)
- [ ] Input / Select / Tabs / Tooltip / Table as standalone primitives
      (currently inlined where needed)

## Phase 2 — Content engine

- [x] **Curriculum manifest** (`prisma/content/`) — typed source of truth.
      System Design Levels 1–12 (63 lessons) + AI Engineering (15 lessons),
      **every lesson with a hand-written hook** from a recurring world
      (`WORLDS` in `prisma/content/types.ts`). ~13 flagship lessons carry
      full `content` + quiz; the rest render from hook + `keyIdeas`.
- [x] 16 practice challenges (debugging incidents, system design, backend,
      database, AI engineering, DSA) reusing the same worlds
- [x] `prisma/seed.ts` rebuilt to consume the manifest (idempotent) + seed
      skills, a demo learner with progress/skill map, a Super Admin, and a
      Content Editor
- [x] Progress tracking wired into the reader (mark complete, IN_PROGRESS
      on visit) and Practice (attempts)
- [ ] Expand the ~65 non-flagship lessons from `keyIdeas` scaffolds to full
      narrative treatment (the hooks are done; the prose is the work)
- [ ] Global search (§24, Cmd/Ctrl+K palette) — not started
- [ ] Skill map is displayed but scores are seeded, not computed — needs
      the event-driven recompute from `ARCHITECTURE copy.md` §4.3

## Phase 4 (partial) — AI Mentor

- [x] **AI provider abstraction** (`src/lib/ai/`): `AIProvider` interface,
      `EchoProvider` dev implementation (no API key; Socratic, context-aware,
      streams), `getProvider()` factory as the single vendor chokepoint
- [x] **AI gateway** (`src/lib/ai/gateway.ts`) — ordered stages: policy
      (hourly rate limit 20 free / 200 pro, 10k input-token cap) → context
      assembly → provider stream → usage logging (`AiMessage`
      tokenCount/provider/model + a structured `ai.completion` log line)
- [x] **Context assembly** (`src/lib/ai/context.ts`) — pulls weak skills,
      recent completed lessons, recent failed challenges, profile into the
      system prompt; hint-first pedagogy rules baked in
- [x] Mentor UI (`/mentor`, `MentorChat`) — SSE streaming, typing
      indicator, history load, failed-message retention
- [x] Endpoints: `POST /api/v1/mentor/messages` (SSE),
      `GET /api/v1/mentor/sessions/current`
- [ ] Real vendor provider (e.g. `@anthropic-ai/sdk`, `claude-opus-5`) —
      documented extension point in `src/lib/ai/index.ts`
- [ ] Semantic cache, per-feature budgets, anomaly detection, eval harness
      (`ARCHITECTURE copy.md` §6.3–6.5)
- [ ] AI Product Builder / coding workspace — not started

## Phase 6 (partial) — Admin console (`ADMIN_SPEC.md`)

- [x] **RBAC** — 4 admin roles (`SUPPORT`, `CONTENT_EDITOR`, `ANALYST`,
      `SUPER_ADMIN`; `ADMIN` kept as a Super Admin alias). Permission matrix
      in `src/lib/admin/permissions.ts`; server guards in
      `src/lib/admin/guard.ts` re-resolve the role per request; API routes
      use `assertApiPermission` (403 without 404-leakage)
- [x] **Transactional audit** (`src/lib/admin/audit.ts`) — `withAudit()`
      writes the `AuditEvent` in the same transaction as the mutation
      (rolls back together); `auditRead()` for PII reveal. Redacts
      sensitive fields from diffs.
- [x] **Admin shell** (`/admin/*`) — fixed sidebar filtered by permission,
      mandatory environment banner (PRODUCTION in danger), `<1024px` notice,
      `PermissionGate`, per-screen no-permission state
- [x] **Content CMS** — list with status filter, editor with autosave
      (10s + on blur, "Saved Ns ago"), optimistic-concurrency `version`
      check (409 on stale), live learner preview, **workflow state machine**
      (`src/lib/admin/content-workflow.ts`: Draft→Review→Published→Archived,
      reject/unpublish with required reason, author≠approver enforced,
      required-fields gate on submit), immutable version snapshots on publish
- [x] **Users** — list (masked identity, exact email/id search only),
      detail, PII reveal (audited, reason required), suspend/reinstate
      (reason required, sessions revoked), recent audit trail per account
- [x] **Audit Log** screen — filter by action / actor
- [x] **Overview**, **Subscriptions**, **AI Usage**, **Analytics** —
      read-only dashboards from live data (aggregate only in Analytics)
- [x] Endpoints under `/api/v1/admin/*` for content workflow + user actions,
      each behind a named permission
- [ ] 2FA for admin roles (mandatory per §8) — not built
- [ ] `DataTable` primitive (sort/pagination/column toggle/bulk actions) —
      screens use plain tables for now
- [ ] `DestructiveConfirm` with typed-intent confirmation — screens use
      `prompt()`/`confirm()` placeholders
- [ ] Refunds via a payment abstraction, failed-payment queue, account
      deletion (schedule → grace → hard delete), AI kill switch / budget
      controls, CSV export, table-driven authorization test suite (§9)

## Phases not started

- Phase 3 — diagram editor, AI System Design Evaluator, non-SD challenge UIs
- Phase 5 — Listen Mode, AI Interviewer
- Phase 6 (rest) — real payment provider integration
- Phase 7 — mobile clients
- Phase 8 — production hardening (test suite, CI/CD, observability,
  security review)

## Known gaps / decisions to revisit

- **A long-running `next dev` won't pick up a Prisma migration** — after
  `prisma migrate dev` you must restart `next dev` (it caches the generated
  client). `next build` / `next start` are unaffected.
- **Auth.js `trustHost: true`** — required for `next start`; see
  `src/lib/auth.ts`.
- **Prisma version** — pinned to 6.x, see `docs/ARCHITECTURE.md`.
- **Skill scores are seeded, not computed** — the event log + recompute job
  from `ARCHITECTURE copy.md` §4.3 / §16 is the real design.
- **Recommendations & mentor insight are rules-based** — the model boundary
  is an open question (`ARCHITECTURE copy.md` §16).
- **Challenge evaluation is the scripted v1** (IMPLEMENTATION_SPEC §4.4);
  the AI-evaluated version (§5.4) is designed-for but not built.
