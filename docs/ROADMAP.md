# Roadmap

Phases match `docs/PRODUCT_SPEC.md` §53. Do not jump ahead to a later
phase's features before the current phase is solid — the spec is explicit
about this (§53/54): work in phases, verify each one (tests, lint, types,
migrations, UI) before moving on.

## Phase 1 — Foundation

- [x] Next.js + TypeScript + Tailwind v4 scaffold
- [x] Design tokens (colors, typography, radius, shadow) in `globals.css`,
      light + dark
- [x] Article typography (`.prose-article`) — the hook callout, serif body,
      code blocks
- [x] Core UI primitives: `Button`, `Badge`, `Container`
- [x] Prisma schema covering §25's full entity list + migration applied
- [x] Auth.js wired up: Credentials provider, JWT sessions, Prisma adapter
- [x] Signup (`/signup` + `/api/signup`) and login (`/login`) — working,
      real password hashing (bcrypt, 12 rounds), verified against an
      actual production build (`next build && next start`), not just
      `next dev` — this caught a real bug (see below)
- [x] Landing page (§7) — hero, "how we teach" section, curriculum
      preview, pricing, FAQ
- [x] Minimal dashboard (§10) — continue-learning card, today's goal
- [x] Lesson reader (`/learn/[course]/[module]/[lesson]`) rendering
      real seeded content
- [x] Two reference lessons + one debugging challenge demonstrating the
      hook-first content pattern (`prisma/seed.ts`)
- [ ] Email verification
- [ ] Forgot/reset password flow
- [ ] Onboarding flow (§8 — experience level, languages, goals, daily time)
      and using it to personalize the dashboard
- [ ] Google/Apple OAuth (code path exists in `src/lib/auth.ts`, gated on
      env vars — needs real credentials + testing)
- [ ] Profile page (§9)
- [ ] Rest of the component library as pages need it: Input, Select, Tabs,
      Modal, Tooltip, Table, Alert (§5) — build these when a real page
      needs them, not speculatively
- [ ] Header/nav component (currently inlined in the landing page only;
      dashboard/learn pages have no persistent nav yet)
- [ ] **Logout is not reachable from the UI at all** — `signOut()` from
      `next-auth/react` is never called anywhere. Needs the nav/header
      component above before it has anywhere to live.

## Phase 2 — Content engine

- [ ] Full curriculum authoring for System Design Level 1-12 (§12) —
      currently only "Load Balancing" and "Idempotency in Payments" exist
- [ ] Progress tracking wired into the lesson reader (mark complete, time
      spent, quiz scoring — schema exists, UI doesn't call it yet)
- [ ] Global search (§24, Cmd/Ctrl+K palette)
- [ ] Skill map (§23)

## Phase 3 — System design practice

- [ ] Interactive architecture diagram editor (§44)
- [ ] AI System Design Evaluator (§14/45)
- [ ] Challenge-solving UI for non-system-design categories (§18)

## Phase 4 — AI Mentor / Product Builder / Coding workspace

- [ ] `src/lib/ai` provider abstraction (§41) — OpenAI/Anthropic/Google
      routing, token + cost tracking, streaming
- [ ] AI Mentor (§15, §42 — memory of weak topics)
- [ ] AI Project Builder (§16)
- [ ] AI coding agent workspace (§17)

## Phase 5 — Listen Mode / AI Interviewer

- [ ] Listen Mode (§20)
- [ ] AI Interviewer, all five types (§21)

## Phase 6 — Payments / Admin / Analytics

- [ ] `src/lib/payments` abstraction, Razorpay implementation (§29)
- [ ] Admin CMS (§30)
- [ ] Product analytics (§31)

## Phase 7 — Mobile

- [ ] Not started. §3 says web-first is fine; revisit API design for
      mobile-readiness once Phase 2-3 APIs stabilize.

## Phase 8 — Production hardening

- [ ] Test suite (unit/integration/E2E/security/load — §38)
- [ ] CI/CD (§39)
- [ ] Observability (§37)
- [ ] Security review pass (§28)

## Known gaps / decisions to revisit

- **Auth.js `trustHost: true`** — `next start` (production) 500'd every
  auth request (`UntrustedHost`) until this was set; `next dev` never
  surfaced it because Auth.js auto-trusts localhost in development. Fixed
  in `src/lib/auth.ts`. Lesson: dev-mode testing alone does not validate
  auth — always test signup/login against an actual production build
  before calling an auth change done.
- **Prisma version** — pinned to 6.x, see `docs/ARCHITECTURE.md` for why.
- **`npm audit` high-severity advisory** in `deepmerge-ts` (transitive via
  `@prisma/config`) — dev-tool only, not runtime. Recheck periodically.
- **No persistent nav/header** outside the landing page yet — dashboard
  and learn pages are currently standalone. Build a shared `AppShell` once
  there are enough authenticated pages to justify it (avoid the "one-off
  styles per page" trap from §5).
