<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 5pctclub — Project Brief

**Read this document before doing any work in this repository.**

This is the persistent operating context for every development session.

Do not assume that information in this document, the product specification, or previous conversations represents the current implementation. **The repository itself is the final source of truth.**

---

# 1. What 5pctclub Is

**5pctclub** is a production-oriented learning platform for software engineers.

The platform teaches:

* System Design
* Backend Engineering
* Distributed Systems
* Databases
* AI Engineering
* AI-powered Product Development
* Software Architecture
* Scalability and Reliability
* Technical Interview Preparation
* Real-world Debugging
* Production Engineering
* Engineering decision-making

The goal is **not** to create another generic programming-course website.

The product should feel like an engineer learning how real production systems work — including failures, trade-offs, architecture decisions, debugging, scale, cost, reliability, and implementation.

The complete product vision is defined in:

`docs/PRODUCT_SPEC.md`

Read that document when the requested work depends on product behavior or future scope.

For implementation decisions, use:

* `docs/ARCHITECTURE.md`
* `docs/ROADMAP.md`
* `docs/CONTENT_GUIDELINES.md`

as the primary working references.

---

# 2. Source-of-Truth Hierarchy

When instructions or assumptions conflict, use this order:

1. **Current repository code**
2. **Current database schema and migrations**
3. **Installed package versions and their documentation**
4. **`docs/ARCHITECTURE.md`**
5. **`docs/ROADMAP.md`**
6. **`docs/CONTENT_GUIDELINES.md`**
7. **`docs/PRODUCT_SPEC.md`**
8. This file
9. Your prior knowledge or assumptions

Never rely on memory when the repository can answer the question.

If something appears inconsistent:

* investigate first;
* do not silently choose an interpretation;
* preserve existing behavior unless the requested change explicitly requires changing it.

---

# 3. Mandatory First Step Before Coding

Before making a non-trivial change:

### Step 1 — Understand the repository

Inspect:

* `package.json`
* directory structure
* relevant `src/` files
* relevant Prisma schema/models
* existing components
* existing server/client boundaries
* existing authentication implementation
* relevant documentation
* current roadmap status

### Step 2 — Find existing patterns

Before creating a new:

* component
* hook
* utility
* API endpoint
* server action
* database query
* validation schema
* authentication flow
* content structure
* UI pattern

search the repository for an existing implementation.

**Prefer extending an existing pattern over introducing a new pattern.**

### Step 3 — Read the relevant framework documentation

For Next.js, Prisma, Auth.js, or other infrastructure involved in the task:

* inspect the installed version;
* read the relevant local documentation;
* verify APIs before implementing them.

Do not assume an API exists because it existed in an older version.

### Step 4 — Check the roadmap

Determine:

* which phase the requested work belongs to;
* whether it is currently allowed;
* whether prerequisite work is complete.

Do not jump ahead to later phases merely because the feature is technically easy to implement.

---

# 4. Product Development Philosophy

5pctclub should optimize for:

**Clarity → Depth → Practicality → Production realism → Maintainability**

Avoid building features merely because they are technically impressive.

Every feature should answer:

> "How does this make the learning experience materially better?"

The platform should teach engineers to reason about systems, not merely memorize terminology.

Whenever possible, expose:

* trade-offs;
* failure modes;
* scaling constraints;
* operational concerns;
* cost implications;
* data consistency;
* latency;
* reliability;
* security;
* observability;
* debugging;
* alternative designs;
* why one design was selected over another.

---

# 5. Non-Negotiable Content Rule

## Real-world scenario BEFORE theory

Every:

* lesson
* challenge
* debugging scenario
* project
* system-design exercise
* architecture explanation

must begin with a **concrete, relatable real-world scenario**.

**Never begin with:**

* a definition;
* a generic explanation;
* a diagram;
* "What is X?";
* textbook-style theory.

Instead, first establish a situation an engineer can visualize.

### Example

Bad:

> "Load balancing is the process of distributing traffic across multiple servers."

Good:

> "It's 11:58 PM during Flipkart's Big Billion Days sale. A limited-stock iPhone drops at midnight. Within seconds, millions of users hit the same APIs..."

Only after the learner understands the problem should the lesson introduce:

* the underlying concept;
* terminology;
* architecture;
* implementation;
* trade-offs.

For payments/idempotency, for example, begin with a realistic ticket-drop or payment-retry scenario where users double-click, networks retry requests, and the backend risks processing the same operation multiple times.

The complete content methodology is defined in:

`docs/CONTENT_GUIDELINES.md`

**Read it before creating or editing educational content.**

---

# 6. Content Quality Standard

Educational content must feel like it was written by a senior/principal engineer teaching another engineer.

Avoid:

* generic AI-generated filler;
* repetitive explanations;
* shallow definitions;
* unnecessary buzzwords;
* fake complexity;
* unexplained jargon;
* diagrams without context;
* code without explaining why it exists;
* "best practice" claims without trade-offs.

Prefer:

* realistic incidents;
* production constraints;
* concrete numbers;
* failure scenarios;
* progressively harder examples;
* implementation details;
* engineering trade-offs;
* "why this and not that?" explanations;
* debugging thought processes;
* operational considerations.

When a concept is complicated, explain it in layers:

1. Real-world problem
2. Intuition
3. Core concept
4. Simple example
5. Production example
6. Architecture
7. Implementation
8. Failure modes
9. Trade-offs
10. Interview perspective
11. Challenge/exercise

---

# 7. Content Knowledge Base

`docs/System Design/` contains PDFs and other system-design material.

These documents are **inputs to the content knowledge base**, not content to copy verbatim.

Do not:

* blindly reproduce PDF text;
* copy entire explanations;
* treat a single PDF as the sole source of truth.

Instead:

* extract concepts;
* cross-check the architecture;
* improve explanations;
* adapt examples;
* create original scenarios;
* structure content according to `docs/CONTENT_GUIDELINES.md`.

`prisma/seed.ts` contains fully worked reference content.

There are currently two reference lessons and one debugging challenge.

**Use these as structural references for new content.**

Match their:

* data structure;
* registration approach;
* metadata;
* ordering;
* content organization;
* difficulty representation;
* relationship structure.

Do not copy their subject matter blindly.

---

# 8. Current Product State

Do **not** assume the product specification is implemented.

The specification describes the target product.

The roadmap describes what has actually been built.

Current known state:

### Phase 1 — Foundation

Partially implemented:

* design system
* landing page
* Prisma schema
* database migration
* Credentials authentication
* minimal dashboard
* lesson reader
* two reference lessons
* one debugging challenge

Not yet fully implemented:

* email verification
* password reset
* OAuth credentials/providers
* onboarding
* most of the component library
* remaining Phase 1 functionality

**Always verify the actual repository before relying on this list.**

Update:

`docs/ROADMAP.md`

whenever work is completed.

The roadmap must represent **reality**, not intention.

---

# 9. Phase Discipline

Follow the phased development model defined in:

`docs/PRODUCT_SPEC.md` §53/54

and

`docs/ROADMAP.md`.

### Do not jump ahead.

Before beginning a new phase:

* confirm the previous phase's checklist is actually complete;
* update the roadmap;
* identify dependencies;
* verify that required infrastructure exists.

If a requested feature belongs to a later phase:

1. determine whether it is genuinely required as a prerequisite;
2. avoid implementing unrelated future functionality;
3. explain the dependency if implementation must be deferred.

The objective is controlled product evolution, not maximum feature count.

---

# 10. Technology Stack

The stack is already decided.

## Frontend / Application

* Next.js 16
* App Router
* TypeScript
* Tailwind CSS v4

Tailwind is CSS-first.

There is **no `tailwind.config.js`**.

Design tokens live in:

`src/app/globals.css`

Do not introduce an unnecessary Tailwind configuration file.

---

## Database

* PostgreSQL
* Prisma 6.x

**Prisma 7 is intentionally NOT the target.**

Do not upgrade Prisma versions unless explicitly requested and the architecture documentation has been updated accordingly.

---

## Authentication

* Auth.js v5
* `next-auth`
* `@auth/prisma-adapter`

Verify the installed versions and local documentation before modifying authentication.

---

## Package Manager

Use:

`npm`

Do **not** switch the repository to pnpm.

The current environment uses Node 20, while the available pnpm/Corepack toolchain requires a newer Node environment.

Do not change the package-manager strategy as part of unrelated work.

---

# 11. Local Database

Development PostgreSQL runs through:

`brew services`

Current PostgreSQL version:

`postgresql@16`

Development database:

`pctclub_dev`

Connection details are defined in:

`.env`

Do not expose credentials or environment secrets in source code, logs, commits, screenshots, or generated documentation.

---

# 12. Database Change Rules

All schema changes must go through Prisma migrations.

Use:

`npx prisma migrate dev --name <description>`

Never:

* manually edit the database;
* manually create SQL migrations outside Prisma;
* modify migration history to hide a change;
* delete existing migrations to "fix" a development issue;
* change production data casually;
* reset a database without understanding the consequences.

After schema changes:

1. verify the Prisma schema;
2. run the migration;
3. regenerate Prisma client if required;
4. run type checking;
5. run the build;
6. verify affected application behavior.

Database migrations are part of the project's source-controlled history.

---

# 13. Architecture Rules

5pctclub is intentionally a:

**Modular Monolith**

Do not introduce microservices unless there is a demonstrated requirement.

Do not add infrastructure such as:

* Redis
* Kafka
* RabbitMQ
* Kubernetes
* service meshes
* separate backend services
* separate mobile backend
* additional databases

speculatively.

The product specification explicitly prefers a modular monolith until real scale, isolation, organizational, or reliability requirements justify decomposition.

A technology should be introduced because of a demonstrated problem, not because it is commonly used in production architectures.

---

# 14. Next.js Architecture Rules

Prefer modern Next.js 16 patterns supported by the installed version.

Before introducing or changing:

* Server Components
* Client Components
* Server Actions
* Route Handlers
* middleware/proxy behavior
* caching
* revalidation
* dynamic rendering
* streaming
* metadata
* navigation
* authentication boundaries

verify the current Next.js documentation in the repository.

Do not blindly apply patterns from Next.js 13/14/15 tutorials.

---

# 15. Server vs Client Components

Default to Server Components.

Use Client Components only when browser-side interactivity is actually required.

Do not add `"use client"` simply because:

* a component is large;
* data is displayed;
* a component uses props;
* a component contains JSX;
* an old tutorial used it.

Keep the client boundary as small as practical.

Avoid moving an entire page to the client merely to support one interactive component.

---

# 16. Data Access

Database access should remain on the server.

Do not expose:

* Prisma
* database credentials
* privileged queries
* server-only environment variables

to browser code.

Validate user-controlled input at the application boundary.

Do not trust:

* URL parameters;
* form input;
* cookies;
* request bodies;
* query parameters;
* client-side state.

Authorization must be enforced server-side.

---

# 17. Authentication and Authorization

Authentication answers:

> "Who is this user?"

Authorization answers:

> "Is this user allowed to perform this operation?"

Never treat authentication alone as authorization.

For protected operations:

* verify the session server-side;
* identify the user;
* verify ownership/permissions;
* then perform the operation.

Never rely solely on:

* hidden buttons;
* disabled UI;
* client-side checks;
* route visibility.

When modifying authentication, inspect the existing Auth.js configuration and Prisma adapter integration first.

---

# 18. Validation

Validate external input before using it.

For any user-controlled data, consider:

* type;
* required fields;
* length;
* format;
* range;
* enum membership;
* authorization;
* malicious input;
* unexpected values.

Validation should be consistent with the application's existing patterns.

Do not create multiple competing validation approaches without a reason.

---

# 19. Error Handling

Errors should be:

* predictable;
* actionable;
* safe;
* appropriately logged;
* not leaking secrets.

Never expose:

* stack traces to end users;
* database credentials;
* internal secrets;
* authentication tokens;
* environment variables;
* sensitive database details.

Do not silently swallow errors.

If an error is intentionally ignored, document why.

---

# 20. Security Baseline

Treat all external input as untrusted.

Pay attention to:

* authentication;
* authorization;
* CSRF considerations;
* XSS;
* SQL injection;
* command injection;
* insecure redirects;
* sensitive data exposure;
* IDOR/BOLA;
* session handling;
* rate limiting where appropriate;
* file uploads;
* SSRF where relevant.

Do not implement security controls merely cosmetically.

Security decisions should match the actual threat model.

---

# 21. UI / Design Principles

The UI should feel:

* premium;
* calm;
* technical;
* editorial;
* focused;
* highly readable.

The learning experience should feel closer to a high-quality technical publication than a traditional LMS.

Avoid:

* excessive gradients;
* unnecessary animations;
* clutter;
* oversized cards everywhere;
* meaningless dashboards;
* excessive badges;
* gamification that distracts from learning.

Prioritize:

* typography;
* spacing;
* hierarchy;
* readability;
* code presentation;
* navigation;
* progress visibility;
* responsive behavior.

The design system should be reused rather than recreated component-by-component.

---

# 22. Responsive Design

The application must work across:

* desktop;
* laptop;
* tablet;
* mobile.

Do not treat mobile as an afterthought.

When changing UI:

* check narrow widths;
* check long content;
* check code blocks;
* check navigation;
* check buttons;
* check forms;
* check loading/error states.

Avoid hardcoded dimensions that break content.

---

# 23. Accessibility

New UI should account for:

* semantic HTML;
* keyboard navigation;
* focus states;
* accessible labels;
* sufficient contrast;
* meaningful button/link text;
* form errors;
* screen-reader-friendly structure.

Do not use a `<div>` as a button when a `<button>` is appropriate.

Do not rely solely on color to communicate state.

---

# 24. Performance

Performance matters, but premature optimization does not.

Prefer:

* Server Components where appropriate;
* efficient database queries;
* avoiding unnecessary client JavaScript;
* pagination for large datasets;
* selective data fetching;
* appropriate indexes;
* avoiding N+1 queries;
* lazy loading when justified.

Do not introduce Redis/Kafka/etc. merely to claim performance improvements.

First identify the actual bottleneck.

---

# 25. Code Quality

Prefer code that is:

* readable;
* boring where possible;
* strongly typed;
* composable;
* testable;
* explicit;
* easy for another engineer to maintain.

Avoid:

* clever abstractions;
* giant utility files;
* generic "helpers" with unclear ownership;
* unnecessary wrappers;
* premature design patterns;
* duplicated business logic;
* `any` unless genuinely unavoidable.

TypeScript should provide meaningful type safety.

Do not suppress errors with:

* `as any`
* `@ts-ignore`
* `@ts-expect-error`

unless there is a documented and legitimate reason.

---

# 26. Reuse Before Abstraction

Before adding an abstraction, ask:

1. Does this pattern already exist?
2. Is the duplication actually harmful?
3. Will abstraction make the code easier to understand?
4. Does the abstraction represent a stable concept?

Do not create an abstraction merely to eliminate two similar lines of code.

Prefer local clarity over premature generalization.

---

# 27. Changes Should Be Minimal

When fixing a bug:

**Fix the bug.**

Do not simultaneously:

* restructure unrelated files;
* rename unrelated components;
* upgrade dependencies;
* redesign the UI;
* refactor the entire module;
* change architecture.

Small changes are easier to:

* review;
* test;
* revert;
* reason about;
* deploy.

If a broader refactor is genuinely required, explain the dependency before doing it.

---

# 28. Dependency Rules

Do not add an npm dependency simply because it makes one small task easier.

Before installing a package:

1. check whether the functionality already exists;
2. check whether the repository already has an equivalent dependency;
3. consider native platform/framework functionality;
4. consider maintenance and bundle impact;
5. verify compatibility with the installed versions.

Never upgrade unrelated dependencies during feature work unless explicitly required.

---

# 29. Environment and Secrets

Never commit:

* `.env`
* API keys
* database passwords
* OAuth secrets
* authentication secrets
* private tokens
* certificates
* credentials

Use `.env.example` for documentation when appropriate.

Never print secrets in debugging output.

---

# 30. Git Discipline

Before changing files, understand the current working tree.

Do not overwrite unrelated user changes.

Do not:

* reset the repository;
* force checkout files;
* delete untracked files;
* rewrite history;

unless explicitly instructed.

Keep changes focused.

Before finishing, inspect the diff.

Look specifically for:

* accidental files;
* debug logs;
* secrets;
* generated artifacts;
* unrelated modifications;
* formatting churn.

---

# 31. Roadmap Discipline

After completing a feature that corresponds to a roadmap item:

1. verify the feature actually works;
2. update its checkbox in `docs/ROADMAP.md`;
3. do not mark partially implemented work as complete;
4. do not mark something complete merely because code exists.

A roadmap checkbox means:

> "This capability has been implemented and validated."

It does not mean:

> "Someone started working on it."

---

# 32. Required Validation

After **any non-trivial change**, run:

```bash
npx tsc --noEmit
npm run build
```

Both must pass before considering the work complete.

The project has previously experienced real compatibility problems involving:

* Next.js 16
* Prisma 6/7 differences
* framework API changes
* TypeScript issues

Never assume code compiles because it looks correct.

---

# 33. Validation Depending on Change

### UI changes

Also verify:

* affected route loads;
* responsive layout;
* browser interactions;
* loading states;
* error states;
* empty states.

### Authentication changes

Also verify:

* login;
* logout;
* protected routes;
* unauthorized access;
* session behavior;
* database adapter behavior.

### Database changes

Also verify:

* migration;
* Prisma client;
* affected queries;
* seed behavior;
* application build.

### Content changes

Also verify:

* content structure;
* ordering;
* metadata;
* lesson/challenge relationships;
* rendering;
* scenario-first requirement.

---

# 34. Definition of Done

A task is **not complete** merely because the code was written.

A task is complete when:

* the requested behavior exists;
* existing behavior has not been unintentionally broken;
* types pass;
* production build passes;
* relevant database migrations exist;
* relevant documentation is updated;
* roadmap status is accurate;
* no debug code remains;
* no secrets were introduced;
* the diff is focused;
* the implementation follows repository patterns;
* the feature has been manually or automatically verified where practical.

---

# 35. When Requirements Are Ambiguous

Do not invent major product behavior.

If ambiguity affects architecture, data model, security, or user-facing behavior:

1. inspect the product spec;
2. inspect the architecture;
3. inspect existing implementation;
4. inspect the roadmap;
5. infer the smallest behavior consistent with existing decisions.

Only ask for clarification when the ambiguity cannot safely be resolved from the repository.

For minor implementation details, choose the simplest solution consistent with existing patterns.

---

# 36. Debugging Protocol

When debugging:

### First reproduce

Determine:

* expected behavior;
* actual behavior;
* exact error;
* affected route/component;
* whether it is deterministic.

### Then isolate

Check:

* browser/client;
* server;
* database;
* authentication;
* network;
* environment;
* framework behavior.

### Then fix

Do not patch symptoms blindly.

Identify the root cause.

### Finally validate

Verify:

* original failure is fixed;
* related behavior still works;
* TypeScript passes;
* build passes.

---

# 37. Do Not Hide Problems

Never make a build "pass" by:

* weakening types;
* removing functionality;
* commenting out code;
* suppressing errors;
* bypassing validation;
* deleting tests;
* disabling lint/type checks.

A green build is useful only if the underlying behavior is correct.

---

# 38. Generated Files

Respect generated files.

Do not manually edit generated artifacts when they are expected to be regenerated by:

* Next.js;
* Prisma;
* package managers;
* build tooling.

If generated output changes, determine why.

The `.agents/skills/prisma-*` files and the corresponding:

* `.claude/skills/`
* `.windsurf/skills/`

symlinks were shipped by `prisma init`.

They are legitimate, current Prisma reference material.

**Do not clean them up simply because they look unfamiliar.**

---

# 39. Working With Prisma

Before Prisma changes:

1. inspect `prisma/schema.prisma`;
2. inspect existing migrations;
3. inspect seed behavior;
4. inspect existing query patterns;
5. verify installed Prisma version.

For content-related work, always inspect:

`prisma/seed.ts`

before creating new seed structures.

Do not introduce Prisma 7 APIs into a Prisma 6 project.

---

# 40. Working With Educational Content

Before editing or creating educational content:

1. read `docs/CONTENT_GUIDELINES.md`;
2. inspect at least one existing reference lesson;
3. inspect the relevant Prisma models;
4. inspect `prisma/seed.ts`;
5. identify the target roadmap phase;
6. create the real-world scenario first;
7. build theory around that scenario;
8. include practical engineering reasoning.

Content should be original and adapted for 5pctclub.

---

# 41. Production Mindset

Even though this is a learning platform, implementation should be production-oriented.

When designing a feature, consider:

* failure;
* concurrency;
* retries;
* idempotency;
* consistency;
* observability;
* security;
* scalability;
* maintainability;
* cost.

However:

**Do not over-engineer prematurely.**

The correct architecture is the simplest architecture that satisfies the current requirements while leaving a clean path for future evolution.

---

# 42. Agent Behavior

You are acting as an engineer working inside an existing production-oriented codebase.

Therefore:

* inspect before modifying;
* reuse before creating;
* verify before assuming;
* migrate before manually changing databases;
* document before introducing architectural changes;
* test before declaring success;
* keep changes focused;
* preserve existing behavior;
* follow the roadmap;
* treat framework documentation as authoritative.

Do not optimize for the amount of code written.

Optimize for **correctness, maintainability, and product value**.

---

# 43. Final Response After Completing Work

When reporting completed work, keep the summary concise and include:

### What changed

Short bullet list of meaningful changes.

### Files changed

Only important files, not every generated artifact.

### Validation

Explicitly state whether:

* `npx tsc --noEmit`
* `npm run build`

passed or failed.

If either failed, **say so clearly** and include the reason.

### Notes

Mention:

* migrations;
* roadmap updates;
* known limitations;
* follow-up work;

only when relevant.

Never claim a task is complete if required validation failed.

---

# 44. Golden Rule

When uncertain, do not guess from generic Next.js/Prisma knowledge.

**Read the repository.**

When uncertain about product behavior:

**Read the specification and roadmap.**

When uncertain about content:

**Read `docs/CONTENT_GUIDELINES.md`.**

When uncertain about framework behavior:

**Read the installed framework documentation.**

When uncertain about whether something is complete:

**Verify it.**

The goal is not to write code that looks correct.

The goal is to make **5pctclub actually correct.**
