<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->



# 5pctclub — Project Brief

Read this before doing any work in this repo. It's the persistent memory
for every session — this one and every future one.

## What this is

5pctclub is a production-oriented learning platform for software
engineers, covering system design, backend engineering, AI engineering,
distributed systems, databases, and technical interview prep. The full
product vision is `docs/PRODUCT_SPEC.md` (preserved verbatim from the
original spec) — read it once, then work from `docs/ARCHITECTURE.md` and
`docs/ROADMAP.md` for what's actually decided and built.

**The one rule that overrides everything else in tone/content work:**
every lesson, challenge, project, and debugging scenario opens with a
concrete, relatable real-world scenario *before* any theory — never a
definition or a diagram first. Load Balancing opens with a Big Billion
Days flash sale; Payments/Idempotency opens with a Justin Bieber ticket
drop where fans double-click and retries overlap. Full explanation, more
examples, and the schema-level enforcement of this pattern:
`docs/CONTENT_GUIDELINES.md`. Read it before writing or editing any
lesson/challenge/project content. `prisma/seed.ts` has two fully-worked
reference examples — match their structure and register for new content.

## Where things actually stand

Don't assume completeness from the spec — the spec is the target, not the
current state. `docs/ROADMAP.md` has the real phase-by-phase checklist.
As of the last session: Phase 1 foundation is partially built (design
system, landing page, Prisma schema + migration applied, Credentials
auth, a minimal dashboard, a working lesson reader, two reference
lessons + one debugging challenge). Email verification, password reset,
onboarding, OAuth credentials, and most of the component library are not
built yet. Update `docs/ROADMAP.md`'s checkboxes as you complete things —
future sessions rely on it being accurate, not aspirational.

## Tech stack (already decided — see docs/ARCHITECTURE.md for why)

Next.js 16 (App Router) + TypeScript, Tailwind CSS v4 (CSS-first tokens
in `src/app/globals.css`, no `tailwind.config.js`), PostgreSQL + Prisma
**6.x** (deliberately not 7 — see the architecture doc before "upgrading"
this), Auth.js v5 (`next-auth`) + `@auth/prisma-adapter`. `npm`, not
`pnpm` — this environment's Node version (20) is below what the
`pnpm`/corepack toolchain here requires.

Local dev database: Postgres running via `brew services` (`postgresql@16`),
database name `pctclub_dev`, connects as the local OS user with no
password (see `.env`, `DATABASE_URL`). `.agents/skills/prisma-*` (and the
`.claude/skills/`, `.windsurf/skills/` symlinks to the same content) were
shipped by `prisma init` — they're genuine up-to-date Prisma reference
docs, not something to clean up.

## Working conventions

- Follow `docs/PRODUCT_SPEC.md` §53/54: work in phases, don't jump ahead.
  Before starting a new phase's features, `docs/ROADMAP.md` should show
  the current phase's checklist as actually done, not "mostly done."
- After any non-trivial change: `npx tsc --noEmit` and `npm run build`
  before considering it finished. This repo has already hit real
  type/build errors from Next 16 + Prisma 6/7 churn — don't assume a
  change compiles just because it looks right.
- Database changes go through `npx prisma migrate dev --name <description>`
  — never hand-edit the database or generate SQL outside a migration.
- New content (lessons/challenges/projects) must follow
  `docs/CONTENT_GUIDELINES.md`. This is not optional style guidance.
- Don't introduce microservices, a separate mobile codebase, or new major
  infra (Redis, Kafka, etc.) speculatively — the spec explicitly asks for
  a modular monolith until there's a real reason otherwise (§40).
- `docs/System Design/` (the PDFs) is one input for content, not the only
  one and not to be copied verbatim — see "Content knowledge base" in
  `docs/ARCHITECTURE.md`.
