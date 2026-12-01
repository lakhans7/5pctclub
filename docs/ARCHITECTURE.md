# Architecture

This is the working architecture for 5pctclub. It implements the product
vision in `docs/PRODUCT_SPEC.md`, adapted to concrete technology choices.
Section numbers below (§NN) refer to that spec.

## Tech stack (decided, Aug 2026)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16 (App Router), TypeScript** | One codebase for the marketing site and the app, SSR/SSG for SEO (§51), server components reduce client bundle for a content-heavy product. |
| Styling | **Tailwind CSS v4** (CSS-first `@theme`, no `tailwind.config.js`) | Utility-first matches "no one-off styles" (§5); design tokens live in `src/app/globals.css`. |
| Database | **PostgreSQL** | Relational integrity matters here — progress tracking, subscriptions, scores all need real constraints (§25/26), not a document store. |
| ORM | **Prisma 6.x** (pinned — see note below) | Type-safe queries, first-class migrations (§55). |
| Auth | **Auth.js (next-auth) v5** + `@auth/prisma-adapter` | Built-in OAuth (Google/Apple, §8), JWT sessions (required for the Credentials provider), one abstraction for both. |
| AI | Provider abstraction in `src/lib/ai` (not yet built — Phase 4) | §41: never couple directly to one model provider. |
| Payments | Provider abstraction in `src/lib/payments` (not yet built — Phase 6), Razorpay first | §29: India-first, provider-agnostic. |
| Package manager | **npm** | `pnpm` via corepack requires Node ≥22.13; this environment runs Node 20. Revisit if the environment's Node version changes — pnpm was the original intent for faster installs. |

### Why Prisma 6, not 7

Prisma 7 (current latest) requires driver adapters (`@prisma/adapter-pg`)
and a new client generator output path, and `@auth/prisma-adapter`'s
compatibility with that new client shape is unverified as of this writing.
Prisma 6.19.x is stable, works with the classic `datasource { url =
env(...) }` pattern, and is fully compatible with the auth adapter. **This
repo also has `.agents/skills/prisma-upgrade-v7/`** (shipped by Prisma
itself) with the exact migration steps — revisit the upgrade once
`@auth/prisma-adapter` confirms v7 support.

Known accepted risk: `npm audit` reports a high-severity stack-exhaustion
advisory in `deepmerge-ts`, pulled in transitively by `@prisma/config`
(used by the `prisma` CLI, not the runtime client). This only affects the
CLI parsing a maliciously crafted config at dev/build time — not the
deployed app's request path. Re-run `npm audit` periodically; a patched
Prisma release should resolve it without a major-version jump.

## Module boundaries (§40 — modular monolith)

The spec explicitly says: don't introduce microservices just because this
is a system-design teaching product. Structure:

```
src/
  app/                    # Next.js routes (pages + API routes)
  components/
    ui/                   # Design system primitives (Button, Badge, Container, ...)
    providers/            # Client-side context providers (session, theme)
  lib/
    prisma.ts             # Prisma client singleton
    auth.ts               # Auth.js configuration
    utils.ts              # cn() and other small helpers
    ai/                   # AI provider abstraction (Phase 4)
    payments/             # Payment provider abstraction (Phase 6)
prisma/
  schema.prisma           # Single source of truth for the data model
  migrations/             # Generated, committed migrations
  seed.ts                 # Demo content — also the reference implementation
                           # of the content pedagogy pattern (see
                           # docs/CONTENT_GUIDELINES.md)
docs/
  PRODUCT_SPEC.md          # The original master spec, verbatim
  ARCHITECTURE.md          # This file
  CONTENT_GUIDELINES.md    # The hook-first content rule
  ROADMAP.md               # Phase tracker
  System Design/           # Reference PDFs (knowledge base, not exhaustive —
                            # see "Content knowledge base" below)
```

As real feature surface area grows (AI, payments, interviews), each module
gets its own `src/lib/<module>/` directory with its own types and business
logic, called from thin route handlers — never the other way around. This
keeps the boundary "extractable into a service later" real without
actually building services now.

## Data model

See `prisma/schema.prisma` — it's the authoritative reference, not
duplicated here. Notable decisions:

- **Soft delete on `User`** (`deletedAt`) — §26 asks for soft deletion
  where appropriate; account deletion (§8) should be a background job that
  anonymizes/purges after a grace period, not an immediate hard delete.
- **`hookTitle`/`hookScenario`/`hookQuestion` on `Lesson`, `Challenge`,
  `Project`, `SystemDesignProblem`** — structural enforcement of the
  content pedagogy rule (see `docs/CONTENT_GUIDELINES.md`). This is a
  deliberate schema-level decision, not just a style guideline: it makes
  the pattern impossible to accidentally skip when authoring content.
- **JSON columns are used narrowly** — quiz questions, diagram/canvas
  state, AI evaluation breakdowns, interview transcripts. These are
  read-mostly, shape-varies-by-type blobs where a fully normalized schema
  would add migration churn without adding integrity guarantees. Everything
  that needs referential integrity or is queried/filtered on (progress,
  scores, relationships between users/content) is a real column/table.

## Content knowledge base

`docs/System Design/` contains reference PDFs (course material covering
core principles, cheatsheets, and worked system design problems). Treat
these as **one input among several**, not the exhaustive source — lesson
and challenge content should also draw on general engineering knowledge,
and every piece of content still has to go through the hook-first rewrite
in `docs/CONTENT_GUIDELINES.md` regardless of source material, since the
PDFs are written in traditional "definition first" style.

## Companion specs (added later)

`docs/IMPLEMENTATION_SPEC.md`, `docs/ADMIN_SPEC.md`, and
`docs/ARCHITECTURE copy.md` (the "substrate" system-architecture baseline)
were added after this file. They describe the client surfaces and the
backend in more concrete detail. Where they conflict with this file,
`ARCHITECTURE copy.md` wins on system design; this file remains the record
of the *concrete* stack choices (Next 16, Prisma 6, npm, local Postgres).
The product name stays **5pctclub**; "substrate" is the design-system /
architecture-baseline name.

## New module directories

```
src/
  components/ui/      # substrate primitives (IMPLEMENTATION_SPEC §2)
  components/app/      # authenticated learner surfaces (nav, dashboard, reader, mentor)
  components/admin/    # admin console chrome, editor, user actions
  lib/
    skill.ts           # skill-tone derivation, greeting-by-time (pure, testable)
    learning/dashboard.ts   # server-side dashboard composition
    ai/                # provider abstraction, gateway, context assembly
    admin/             # RBAC matrix, per-request guard, transactional audit, content workflow
prisma/
  content/            # typed curriculum manifest — the source of truth for seeded content
```

## Current implementation status

See `docs/ROADMAP.md` for the phase-by-phase tracker. Short version: the
substrate design system and component library are built; the authenticated
learner app (Home / Learn / Practice / Profile / lesson reader / AI Mentor)
runs against real Prisma data; the AI mentor streams through a provider
abstraction with a dev provider; the admin console has RBAC + transactional
audit + a working content-workflow state machine + Users + read-only
Overview/Subscriptions/AI-Usage/Analytics. The curriculum manifest holds 78
lessons (every one with a hand-written hook) and 16 challenges. Not built:
email verification, password reset, onboarding capture UI, OAuth, admin 2FA,
payments, the diagram editor, interviewer, Listen Mode, and the automated
test suite.
