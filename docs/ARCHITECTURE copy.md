# substrate — System Architecture

**Status:** baseline for implementation. Supersedes ad-hoc decisions in the client specs where they conflict.
**Audience:** engineers and coding agents building the backend, plus anyone reviewing a design decision.
**Companions:** `IMPLEMENTATION_SPEC.md` (mobile client), `ADMIN_SPEC.md` (admin console). Those two describe surfaces. This describes the system.

---

## 1. What this system actually is

Before any diagram, the honest sizing, because it determines nearly every decision below.

**Year-one target:** 100,000 registered users, 10,000 daily active, 5% paid conversion.

| Dimension | Figure | Implication |
|---|---|---|
| API requests | 800k/day, **9 rps average, ~46 rps peak** | Trivial. A single well-tuned application server handles this with room to spare. |
| Progress events | 500k/day, **182M/year** | The only table with real volume. Needs partitioning from day one. |
| AI completions | 24k/day | Modest count, enormous cost weight. |
| AI tokens | **1.8B input / 288M output per month** | This is the system's dominant cost and latency risk. |
| MRR at target | ₹2.49M | AI budget ceiling ~₹624k/mo (25% of revenue). |

**The architectural conclusion:** this is not a high-throughput system. It is a **low-traffic, high-token-cost, latency-sensitive AI application** wearing the costume of a scalable web platform. Ninety percent of engineering risk sits in three places: AI cost control, AI latency, and content correctness. Almost none sits in request handling.

This is worth stating plainly because the product teaches distributed systems, and there will be constant temptation to build a distributed system to prove the point. **Resist it.** A learning platform that teaches Kafka does not need Kafka to serve a lesson. Section 3.1 makes this binding.

---

## 2. Architectural drivers

### 2.1 Quality attributes, ranked

Ranked, because when two conflict the higher one wins, and unranked NFRs are decoration.

1. **Correctness of learner state.** A lost completion or a wrongly reset streak destroys trust faster than downtime. Progress writes are durable and idempotent, never fire-and-forget.
2. **AI cost predictability.** An unbounded token bill kills the business at 5% conversion. Every AI path is metered, budgeted, and degradable.
3. **Perceived latency.** p95 dashboard under 800ms; first mentor token under 1.5s. Streaming makes a 6-second completion feel fast; nothing makes a 6-second blank screen feel fast.
4. **Content integrity.** Published content is versioned and reviewable. A bad lesson reaching 10,000 learners is a worse incident than an outage.
5. **Availability.** 99.5% for core learning (about 3.6h/month). Deliberately not 99.99%. The extra nines cost more than they are worth for asynchronous self-paced learning.
6. **Security and privacy.** Learner PII, payment data, and prompt content each get distinct handling.
7. **Throughput scalability.** Last, honestly. See §1.

### 2.2 Service level objectives

| SLO | Target | Measured |
|---|---|---|
| Core learning availability | 99.5% monthly | Successful non-5xx on `/dashboard`, `/lessons/*`, `/tracks/*` |
| Dashboard latency | p95 < 800ms, p99 < 1.5s | Server-side, excluding client network |
| Mentor time-to-first-token | p95 < 1.5s | Instrumented at the streaming boundary |
| Mentor completion | p95 < 8s | End of stream |
| Progress write durability | 100%, zero tolerance | Reconciliation job compares client-acked vs. persisted |
| AI spend | ≤ ₹624k/month | Daily burn rate against monthly budget |

**Error budget:** 0.5% monthly. When 75% is consumed, feature work stops and reliability work starts. This is a rule, not a suggestion, and it is the mechanism that stops "ship faster" from silently winning every argument.

### 2.3 Constraints

- Small team. Operational surface area is a first-class cost. Every additional runtime component must justify its on-call burden.
- India-primary user base. Single region (`ap-south-1`) initially. Mobile clients on variable networks, so payload size and retry behavior matter more than server efficiency.
- AI providers are third parties with independent outages, rate limits, and pricing changes. They are assumed unreliable.
- Payment providers are India-first (Razorpay/PayU class), which forces a provider abstraction from day one since regulatory and provider churn is real.

---

## 3. Key decisions

Each decision states the choice, why, what was rejected, and what would make us revisit. Decisions without a revisit trigger become dogma.

### 3.1 ADR-001: Modular monolith, not microservices

**Decision.** One deployable application, internally partitioned into modules with enforced boundaries. Modules: `identity`, `learning`, `content`, `practice`, `ai`, `assessment`, `billing`, `notifications`, `analytics`, `admin`.

**Why.** At 46 rps peak with a team small enough to fit in one room, microservices buy distributed transactions, network partitions, and deployment coordination in exchange for scaling we do not need and independent deployment we cannot staff. The dominant cost is tokens, not CPU, and splitting services does not reduce token spend by a rupee.

**Rejected:** service-per-domain (premature, multiplies ops surface); serverless functions (cold starts poison the sub-1.5s first-token target, and connection pooling against Postgres becomes a problem to solve rather than a feature).

**Boundary enforcement, which is what makes this a modular monolith rather than a mess:**
- Each module owns its tables. **No cross-module SQL joins.** Cross-module reads go through the owning module's public interface.
- Modules expose a narrow public API (`learning/api.ts`); everything else is internal. Enforced by lint rule and CI check on import paths, not by convention. A convention-only boundary erodes within two sprints.
- Cross-module writes happen through domain events, not direct calls, wherever the write is not required to be synchronous.
- Foreign keys across module boundaries are permitted (same database, and referential integrity is worth more here than purity), but they are documented as seams in §4.6.

**Revisit when:** a single module needs independent scaling for real measured reasons, or team size exceeds roughly 25 engineers. The `ai` module is the likeliest first extraction because its resource profile (long-lived streaming connections, unpredictable latency) genuinely differs from the rest.

### 3.2 ADR-002: PostgreSQL as the primary store

**Decision.** Postgres 16 for everything transactional, relational, and searchable at current scale. Redis for cache and queues. Object storage for media.

**Why.** One store to operate, back up, and reason about. Postgres covers the requirements that would otherwise pull in three systems: JSONB for flexible lesson content blocks, full-text search via `tsvector` for the search feature, partitioning for the events table, and `pgvector` for AI memory retrieval if and when that is needed.

**Rejected:** a document store for content (loses referential integrity with progress, and content is genuinely relational); a separate search cluster (Elasticsearch is operationally expensive for a corpus of a few thousand lessons); a dedicated vector database (premature; `pgvector` handles a corpus this size without a new dependency).

**Revisit when:** search corpus exceeds ~100k documents or search requires relevance tuning Postgres cannot express; or vector corpus exceeds ~1M embeddings.

### 3.3 ADR-003: AI provider abstraction is mandatory and non-bypassable

**Decision.** All model calls pass through an internal `AIGateway`. No vendor SDK type appears outside `ai/providers/`. No module calls a provider directly.

**Why.** Three independent reasons, any one sufficient: providers have outages and we need failover; pricing and model quality shift on a timescale of months; and cost governance, rate limiting, prompt-injection filtering, and audit are only enforceable at a chokepoint. A bypassable abstraction gives none of these.

**Enforcement:** CI fails on any import of a provider SDK outside the gateway directory. This is a hard gate.

### 3.4 ADR-004: Streaming everywhere a model is involved

**Decision.** SSE for all model-backed responses. No blocking JSON completion endpoints for user-facing AI.

**Why.** Time-to-first-token is the metric users feel. A 6s streamed response with a 1.2s first token is experienced as responsive; the same 6s delivered as one blob is experienced as broken. This changes API design, load balancer timeouts, and client architecture, so it is decided once here rather than per-feature.

**Consequence:** load balancer idle timeout ≥ 120s on AI routes, response buffering disabled, and clients handle partial responses and mid-stream failure.

### 3.5 ADR-005: Aggregate the dashboard server-side

**Decision.** `GET /dashboard` returns one composed payload. Clients do not orchestrate eight calls.

**Why.** Mobile on Indian networks: eight round trips at 150ms RTT is 1.2s of pure latency before any server work. Server-side composition against a local database costs single-digit milliseconds. This is the single highest-leverage latency decision in the product.

**Consequence:** the endpoint fans out internally with a per-section timeout budget, and **degrades per section** rather than failing whole. If recommendations time out at 200ms, the dashboard returns without them and the client renders that section's empty state.

### 3.6 ADR-006: Events table is append-only and partitioned from day one

**Decision.** `learning_events` is append-only, partitioned monthly, and is the source of truth for derived state (streaks, skill scores, progress percentages). Derived state is materialized, not computed on read.

**Why.** 182M rows/year makes retrofitting partitioning a painful migration. Append-only gives auditability and lets skill-scoring algorithms be rerun over history when they change, which they will. Computing a skill map from raw events on every dashboard load would blow the latency budget.

**Rejected:** mutable progress rows only (loses history, makes scoring changes destructive); event sourcing for everything (complexity unjustified outside this one domain).

### 3.7 ADR-007: Money is never in the application's head

**Decision.** The payment provider is the source of truth for subscription state. We store a projection updated by webhooks, reconciled nightly. We never compute entitlement from our own inference about payment success.

**Why.** Payment state is genuinely distributed and we are not the authority. Webhooks arrive out of order, duplicate, and occasionally not at all. A nightly reconciliation job against the provider's API is the safety net that makes the projection trustworthy.

---

## 4. Data architecture

### 4.1 Conventions

- UUIDv7 primary keys (`id uuid primary key default uuid_generate_v7()`). Time-ordered, so index locality is preserved without exposing sequential counts.
- `created_at`, `updated_at` as `timestamptz`, always UTC, trigger-maintained.
- Soft delete via `deleted_at timestamptz` only where recovery matters (users, content). Elsewhere hard delete. Soft delete everywhere is a common mistake that turns every query into a filter you will eventually forget.
- Money as `integer` in paise, never floating point. Currency stored explicitly.
- Enums as Postgres `enum` types where the set is stable, `text` with a `check` constraint where it may grow.
- **Constraints live in the database.** Application validation is a UX affordance and is never the only guard. See §4.5.

### 4.2 Core schema

```sql
-- ============ identity ============
create table users (
  id                uuid primary key default uuid_generate_v7(),
  email             citext not null,
  email_verified_at timestamptz,
  password_hash     text,                        -- null for OAuth-only accounts
  name              text not null check (length(trim(name)) between 1 and 100),
  avatar_url        text,
  plan              text not null default 'free' check (plan in ('free','pro')),
  status            text not null default 'active'
                      check (status in ('active','suspended','deletion_scheduled')),
  timezone          text not null default 'Asia/Kolkata',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz
);
-- Uniqueness must ignore soft-deleted rows, or deletion blocks re-signup forever.
create unique index users_email_active_uq on users (email) where deleted_at is null;
create index users_status_idx on users (status) where deleted_at is null;

create table oauth_identities (
  id           uuid primary key default uuid_generate_v7(),
  user_id      uuid not null references users(id) on delete cascade,
  provider     text not null check (provider in ('google','apple')),
  subject      text not null,
  created_at   timestamptz not null default now(),
  unique (provider, subject)
);

create table sessions (
  id                 uuid primary key default uuid_generate_v7(),
  user_id            uuid not null references users(id) on delete cascade,
  refresh_token_hash text not null unique,       -- store the hash, never the token
  device_label       text,
  ip                 inet,
  expires_at         timestamptz not null,
  revoked_at         timestamptz,
  created_at         timestamptz not null default now(),
  check (expires_at > created_at)
);
create index sessions_user_active_idx on sessions (user_id) where revoked_at is null;

-- ============ content ============
create type content_status as enum ('draft','in_review','published','archived');

create table tracks (
  id           uuid primary key default uuid_generate_v7(),
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name         text not null,
  icon_key     text not null,
  position     integer not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table lessons (
  id                 uuid primary key default uuid_generate_v7(),
  track_id           uuid not null references tracks(id) on delete restrict,
  slug               text not null check (slug ~ '^[a-z0-9-]+$'),
  title              text not null check (length(trim(title)) > 0),
  summary            text not null check (length(summary) between 1 and 500),
  body               jsonb not null default '[]'::jsonb,   -- ordered content blocks
  difficulty         text not null check (difficulty in ('beginner','intermediate','advanced')),
  duration_minutes   integer not null check (duration_minutes between 1 and 480),
  position           integer not null,
  status             content_status not null default 'draft',
  current_version    integer not null default 1,
  published_at       timestamptz,
  search_vector      tsvector generated always as (
                       setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
                       setweight(to_tsvector('english', coalesce(summary,'')), 'B')
                     ) stored,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  deleted_at         timestamptz,
  -- A published lesson must have a publish timestamp. Enforced, not assumed.
  constraint published_has_timestamp
    check (status <> 'published' or published_at is not null)
);
create unique index lessons_slug_uq on lessons (slug) where deleted_at is null;
create index lessons_track_position_idx on lessons (track_id, position) where deleted_at is null;
-- Partial index: the learner-facing query only ever wants published rows.
create index lessons_published_idx on lessons (track_id, position)
  where status = 'published' and deleted_at is null;
create index lessons_search_idx on lessons using gin (search_vector);

create table lesson_versions (
  id           uuid primary key default uuid_generate_v7(),
  lesson_id    uuid not null references lessons(id) on delete cascade,
  version      integer not null,
  snapshot     jsonb not null,                  -- full immutable lesson state
  author_id    uuid not null references users(id) on delete restrict,
  reviewer_id  uuid references users(id) on delete restrict,
  note         text,
  created_at   timestamptz not null default now(),
  unique (lesson_id, version),
  -- The rule that prevents self-approval, enforced in the database.
  constraint reviewer_differs_from_author check (reviewer_id is null or reviewer_id <> author_id)
);

-- ============ learning (progress + derived state) ============
create table lesson_progress (
  user_id        uuid not null references users(id) on delete cascade,
  lesson_id      uuid not null references lessons(id) on delete cascade,
  status         text not null check (status in ('started','completed')),
  seconds_spent  integer not null default 0 check (seconds_spent >= 0),
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (user_id, lesson_id),
  constraint completed_has_timestamp
    check (status <> 'completed' or completed_at is not null)
);
create index lesson_progress_user_recent_idx on lesson_progress (user_id, updated_at desc);

-- Append-only. Partitioned monthly. Source of truth for all derived state.
create table learning_events (
  id           uuid not null default uuid_generate_v7(),
  user_id      uuid not null,
  event_type   text not null,       -- lesson.started, lesson.completed, problem.attempted, ...
  subject_type text not null,
  subject_id   uuid,
  payload      jsonb not null default '{}'::jsonb,
  occurred_at  timestamptz not null default now(),
  primary key (id, occurred_at)
) partition by range (occurred_at);
create index learning_events_user_time_idx on learning_events (user_id, occurred_at desc);
-- Partitions created 3 months ahead by scheduled job; retained 25 months then archived to
-- object storage as Parquet. Never let partition creation depend on a human remembering.

create table user_skills (
  user_id      uuid not null references users(id) on delete cascade,
  skill_id     uuid not null references skills(id) on delete cascade,
  score        numeric(5,2) not null default 0 check (score between 0 and 100),
  confidence   numeric(3,2) not null default 0 check (confidence between 0 and 1),
  computed_at  timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table streaks (
  user_id            uuid primary key references users(id) on delete cascade,
  current_days       integer not null default 0 check (current_days >= 0),
  longest_days       integer not null default 0 check (longest_days >= 0),
  last_active_date   date,
  timezone_at_update text not null,
  check (longest_days >= current_days)
);

-- ============ ai ============
create table ai_sessions (
  id           uuid primary key default uuid_generate_v7(),
  user_id      uuid not null references users(id) on delete cascade,
  kind         text not null check (kind in ('mentor','evaluator','interviewer')),
  context_hash text,                              -- cache key for assembled context
  created_at   timestamptz not null default now(),
  closed_at    timestamptz
);

create table ai_messages (
  id            uuid primary key default uuid_generate_v7(),
  session_id    uuid not null references ai_sessions(id) on delete cascade,
  role          text not null check (role in ('system','user','assistant','tool')),
  content       text not null,
  token_count   integer,
  created_at    timestamptz not null default now()
);
create index ai_messages_session_idx on ai_messages (session_id, created_at);

-- Every model call, one row. Feeds cost dashboards, budgets, and anomaly alerts.
create table ai_usage (
  id             uuid primary key default uuid_generate_v7(),
  user_id        uuid references users(id) on delete set null,
  session_id     uuid references ai_sessions(id) on delete set null,
  feature        text not null,
  provider       text not null,
  model          text not null,
  input_tokens   integer not null check (input_tokens >= 0),
  output_tokens  integer not null check (output_tokens >= 0),
  cost_paise     integer not null check (cost_paise >= 0),
  latency_ms     integer not null,
  ttft_ms        integer,
  outcome        text not null check (outcome in ('ok','error','timeout','filtered','budget_denied')),
  created_at     timestamptz not null default now()
);
create index ai_usage_user_day_idx on ai_usage (user_id, created_at desc);
create index ai_usage_cost_idx on ai_usage (created_at, feature);

-- ============ billing (projection of provider truth) ============
create table subscriptions (
  id                    uuid primary key default uuid_generate_v7(),
  user_id               uuid not null references users(id) on delete restrict,
  provider              text not null,
  provider_subscription_id text not null,
  plan                  text not null check (plan in ('pro_monthly','pro_annual')),
  status                text not null check (status in
                          ('active','past_due','cancelled','paused','expired')),
  amount_paise          integer not null check (amount_paise > 0),
  currency              char(3) not null default 'INR',
  current_period_end    timestamptz not null,
  cancel_at_period_end  boolean not null default false,
  provider_synced_at    timestamptz not null default now(),
  created_at            timestamptz not null default now(),
  unique (provider, provider_subscription_id)
);
-- One active subscription per user, enforced by the database rather than by hope.
create unique index subscriptions_one_active_uq on subscriptions (user_id)
  where status in ('active','past_due');

create table webhook_events (
  id            uuid primary key default uuid_generate_v7(),
  provider      text not null,
  provider_event_id text not null,
  event_type    text not null,
  payload       jsonb not null,
  processed_at  timestamptz,
  attempts      integer not null default 0,
  last_error    text,
  received_at   timestamptz not null default now(),
  unique (provider, provider_event_id)     -- idempotency for duplicate webhook delivery
);

-- ============ audit ============
create table audit_events (
  id           uuid primary key default uuid_generate_v7(),
  actor_id     uuid references users(id) on delete set null,
  actor_role   text not null,
  action       text not null,
  target_type  text not null,
  target_id    uuid,
  before       jsonb,
  after        jsonb,
  reason       text,
  ip           inet,
  request_id   text not null,
  environment  text not null,
  created_at   timestamptz not null default now()
);
create index audit_actor_idx on audit_events (actor_id, created_at desc);
create index audit_target_idx on audit_events (target_type, target_id, created_at desc);
-- Append-only enforced by role grants: the application role has INSERT and SELECT, no
-- UPDATE or DELETE. A permission model is stronger than a trigger here.
```

### 4.3 Derived state strategy

Streaks, skill scores, and track percentages are **materialized on write**, not computed on read.

- On `lesson.completed`, a transactional handler updates `lesson_progress`, appends to `learning_events`, and enqueues recomputation of the affected skills and streak.
- Skill recomputation is idempotent and reads from `learning_events`, so the scoring algorithm can change and be backfilled without data loss.
- A nightly job recomputes all derived state for users active in the last 24h and alerts on any drift between materialized and recomputed values. Drift means a bug in the incremental path, and finding it in a nightly job is far better than finding it in a support ticket.

### 4.4 Migrations

Expand-contract, always. No migration both adds and removes in one deploy.

1. **Expand:** add the new nullable column or table. Deploy. Old and new code both work.
2. **Backfill:** batched job, throttled, resumable, safe to rerun.
3. **Migrate:** switch reads to the new shape. Deploy.
4. **Contract:** drop the old column in a later deploy.

Rules: no `ALTER TABLE` that takes an exclusive lock on a large table during business hours. Indexes on populated tables use `CREATE INDEX CONCURRENTLY`. Every migration is tested against a restored production-shaped dataset, not an empty schema. Every migration is reversible or explicitly documented as one-way with a written recovery plan.

### 4.5 Where validation lives

Three layers, each with a distinct job. All three are required.

| Layer | Job | Example |
|---|---|---|
| Client | Immediate feedback | Email format, password strength, required fields |
| API | Authoritative business rules, structure, authorization | Zod/Pydantic schema, ownership checks, state transition legality |
| Database | Invariants that must hold regardless of code path | `check (score between 0 and 100)`, partial unique indexes, FK integrity |

The database layer exists because migrations, admin scripts, and future services all write to these tables. Any invariant enforceable in the schema **is** enforced in the schema.

### 4.6 Module seams

Foreign keys that cross module boundaries, documented so a future extraction knows what to break:

| From | To | Seam |
|---|---|---|
| `lesson_progress.lesson_id` | content | Would become an ID reference plus event sync |
| `subscriptions.user_id` | identity | Would become a user-id reference with eventual consistency |
| `ai_sessions.user_id` | identity | Same |
| `audit_events.actor_id` | identity | Already nullable, already tolerant |

---

## 5. API layer

### 5.1 Conventions

- REST over HTTPS, `/api/v1`. Version in the path; breaking changes mean `v2` running alongside `v1` for a documented deprecation window.
- Cursor pagination for feeds and event lists (stable under insert), offset pagination for admin tables (page numbers matter to humans).
- All mutating endpoints accept `Idempotency-Key`. The server stores key → response for 24h and replays the stored response on retry. This is the mechanism that makes mobile retry-on-flaky-network safe, and without it a double-tapped "complete lesson" on a train produces duplicate events.
- Every response carries `X-Request-Id`, propagated into logs, traces, and audit records.

### 5.2 Error taxonomy

```json
{ "error": {
    "code": "LESSON_NOT_PUBLISHED",
    "message": "This lesson isn't available yet.",
    "requestId": "req_01HX...",
    "details": [{ "field": "difficulty", "issue": "must be one of beginner|intermediate|advanced" }],
    "retryable": false
}}
```

Clients branch on `code`, display `message`, log `requestId`, and use `retryable` to decide on automatic retry. Never parse `message`.

| Class | HTTP | Retryable | Notes |
|---|---|---|---|
| Validation | 400 | no | `details` lists offending fields |
| Unauthenticated | 401 | no | Triggers one silent refresh, then logout |
| Forbidden | 403 | no | No detail about what exists |
| Not found | 404 | no | Also returned for resources the caller may not see |
| Conflict | 409 | no | Stale version, illegal state transition |
| Rate limited | 429 | yes | `Retry-After` header required |
| Upstream failure | 502/503 | yes | AI provider down, payment provider down |
| Timeout | 504 | yes | Backend exceeded its budget |

### 5.3 Rate limiting

Token bucket in Redis, keyed by user for authenticated routes and by IP for anonymous.

| Route class | Limit | Rationale |
|---|---|---|
| Auth (login, reset) | 5/min per IP, 10/hour per email | Credential stuffing |
| Read (dashboard, lessons) | 120/min per user | Generous; protects against client bugs |
| Write (progress) | 60/min per user | Well above legitimate use |
| **AI (mentor, evaluator)** | **20/hour free, 200/hour pro, per user** | Cost control, the real reason limits exist here |
| Search | 30/min per user | Debounced client-side already |
| Admin | 300/min per admin | Compromised admin account containment |

AI limits are enforced **before** the provider call, and the denial is a first-class response (`budget_denied`), not an error. The client shows a clear "you've reached today's mentor limit" state rather than a failure.

### 5.4 The dashboard endpoint

The one endpoint worth specifying in detail, because it carries the latency budget.

```
GET /api/v1/dashboard
```

Internal fan-out with a **per-section timeout and a total budget of 400ms server-side**:

| Section | Source | Timeout | On timeout |
|---|---|---|---|
| user, streak | cache → db | 50ms | Fail whole request (cheap, must succeed) |
| continueLearning | `lesson_progress` | 80ms | Omit section |
| dailyGoal | derived, cached | 50ms | Omit section |
| path | `tracks` + progress, cached 5m | 80ms | Omit section |
| recommendations | recommender, cached 1h | 150ms | Omit section |
| skills | `user_skills` | 80ms | Omit section |
| dailyChallenge | cached daily | 50ms | Omit section |
| mentorInsight | **precomputed nightly, never live** | 30ms | Omit section |

`mentorInsight` is precomputed deliberately. Generating it live would put a model call on the critical path of the most-loaded screen in the product, which is the single easiest way to blow both the latency budget and the token budget at once.

Response includes `partial: true` and a `degraded: ["recommendations"]` array when sections are omitted, so clients render empty states knowingly and the fact shows up in metrics.

---

## 6. AI architecture

This is where the product's differentiation and its financial risk both live.

### 6.1 Gateway

```
Feature module → AIGateway → [ policy → context → cache → router → provider ] → stream
```

Every stage is mandatory and ordered:

1. **Policy.** Rate limit check, budget check (user, feature, global), plan entitlement. Denials return before any token is spent.
2. **Context assembly.** Builds the prompt from retrieved learner state (§6.2). Bounded token budget, enforced by truncation with explicit priority ordering.
3. **Cache.** Semantic cache on `(feature, context_hash, normalized_prompt)` for cacheable features. Evaluator rubric explanations and lesson summaries cache well; mentor conversation does not. Even a 15% hit rate on 1.8B monthly input tokens is material.
4. **Router.** Model selection by feature and by tier. Cheap fast model for classification, summarization, and hint selection; strong model for evaluation and open mentor dialogue. **Most AI calls in this product do not need the strongest model,** and routing is where the cost curve is bent.
5. **Provider.** Streams, with timeout, retry, and failover.

### 6.2 Context assembly

What makes the mentor say "you struggled with consistency in your last two designs" is retrieval, not a canned string.

Assembled context, in priority order with a hard token ceiling (~2,000 input tokens):

| Priority | Content | Budget |
|---|---|---|
| 1 | System prompt: role, pedagogy rules, refusal rules | 400 |
| 2 | Learner profile: track, level, goals | 150 |
| 3 | Weak topics: bottom 3 skills with scores | 150 |
| 4 | Recent activity: last 5 completions, last 3 failed attempts | 300 |
| 5 | Conversation history: most recent turns, oldest dropped first | 800 |
| 6 | Retrieved lesson snippets (`pgvector`), only when the question is topical | 200 |

The **pedagogy rule is enforced in the system prompt and verified by evals**: the mentor teaches through hints and questions, and does not hand over the answer on a first attempt. This is a product requirement expressed as a prompt constraint, which means it needs a regression test (§6.5), because prompt behavior drifts across model versions.

### 6.3 Cost governance

Four independent controls, because any single one fails.

1. **Per-user quotas** by plan, enforced pre-call.
2. **Per-feature daily budget.** Mentor, evaluator, and interviewer each have a ceiling. One runaway feature cannot consume the whole budget.
3. **Global monthly budget** with graduated response: 75% consumed triggers an alert; 90% routes non-critical features to the cheap model; 100% disables non-essential AI with a graceful learner-facing message.
4. **Anomaly detection.** Any user exceeding 3× their trailing-7-day average is flagged. Any single request exceeding 10k input tokens is rejected and logged as a likely injection or a context-assembly bug.

Cost is recorded per call in `ai_usage` with the model's price captured **at call time**, so historical cost stays accurate when vendor pricing changes.

### 6.4 Prompt injection and abuse

Threats, ordered by likelihood:

| Threat | Control |
|---|---|
| Learner instructs the mentor to reveal system prompt or grant Pro | Instruction/data separation; user content never concatenated into the instruction region; refusal rules in system prompt; output filter for known leak patterns |
| Injection via **content authored in the CMS** (an editor's lesson body flows into context) | Content is treated as untrusted input to the model. Admin-authored content passes the same filter as user input. This is the seam people forget. |
| Injection via retrieved lesson snippets | Snippets wrapped in explicit delimiters and labeled as reference material, never as instructions |
| Token exhaustion attack | Input token cap per request, rate limits, anomaly detection |
| PII leakage into provider logs | Prompts carry user IDs, never names/emails; zero-retention provider settings where available |
| Model output rendered as HTML in the client | Output rendered as plain text or sanitized markdown; never `innerHTML` |

### 6.5 Evaluation harness

Non-negotiable, and the thing most AI products skip. A fixed golden set of at least 100 cases per feature, scored automatically on every model change, prompt change, or provider switch:

- **Mentor:** does it hint rather than answer? Does it use retrieved learner context? Does it refuse off-topic and unsafe requests?
- **Evaluator:** does scoring correlate with expert labels? Is it stable across repeated runs of the same submission? Score variance above a threshold on identical input is a release blocker, because a learner who resubmits the same design and gets 62 then 81 loses all trust in the number.
- **Regression gate:** no prompt or model change ships if the golden set score drops beyond tolerance.

### 6.6 Failure and degradation

| Failure | Behavior |
|---|---|
| Primary provider timeout | Retry once with jitter, then fail over to secondary provider |
| Both providers down | Feature returns a clear unavailable state; the rest of the app is unaffected. AI is never on the critical path of core learning. |
| Stream breaks mid-response | Partial content preserved and marked incomplete; client offers retry; user message never lost |
| Budget exhausted | `budget_denied`, explained clearly, with reset time |
| Latency above p99 | Circuit breaker opens, cheap-model fallback engages, alert fires |

---

## 7. Asynchronous processing

Redis Streams for the job queue. Not Kafka, and the reason belongs in a document about a platform that teaches Kafka: at 500k events/day with no multi-consumer replay requirement, Kafka's operational cost exceeds its benefit. Revisit at sustained >10k events/minute or when independent consumer groups with replay become a genuine requirement.

| Job | Trigger | Idempotency | Failure |
|---|---|---|---|
| `skill.recompute` | lesson/problem completion | Keyed on `(user, skill, event_id)` | Retry ×3, then DLQ + alert |
| `streak.update` | daily at user's local midnight | Keyed on `(user, date)` | Retry; nightly reconciliation is the backstop |
| `mentor_insight.generate` | nightly per active user | Keyed on `(user, date)` | Skip; the dashboard omits the section |
| `webhook.process` | payment webhook | Keyed on `provider_event_id` | Retry with backoff ×5, then manual queue |
| `subscription.reconcile` | nightly | Naturally idempotent | Alert on any mismatch |
| `email.send` | various | Keyed on `(user, template, dedupe_window)` | Retry ×3 |
| `partition.create` | monthly, 3 months ahead | Naturally idempotent | **Page immediately.** A missing partition breaks all event writes. |
| `derived_state.verify` | nightly | Read-only | Alert on drift |

Every job is idempotent, every job has a dead letter queue, and every DLQ has an owner and an alert. A DLQ nobody watches is just a place data goes to disappear.

---

## 8. Caching

Four layers, each with an explicit invalidation strategy. Cache without a written invalidation strategy is a bug scheduled for later.

| Layer | Contents | TTL | Invalidation |
|---|---|---|---|
| CDN | Static assets, published lesson media, OG images | 1 year (content-hashed filenames) | Filename change |
| Application (Redis) | Published lesson bodies, track trees | 30 min | Explicit purge on publish/archive |
| Application (Redis) | Dashboard sections, skill maps | 5 min | Explicit purge on completion events |
| Application (Redis) | Semantic AI cache | 24h | Key includes context hash |
| Client | Cache-then-network per `IMPLEMENTATION_SPEC.md` §5.5 | varies | Pull-to-refresh bypasses |

**Cache stampede protection** on published content: single-flight locking, so a purge on a popular lesson does not send a thousand concurrent requests to Postgres. Fitting, given the platform teaches this exact failure mode.

---

## 9. Security architecture

### 9.1 Authentication

- Argon2id password hashing (memory 64MB, iterations 3, parallelism 4). Not bcrypt, not PBKDF2.
- Access tokens: JWT, 15-minute expiry, asymmetric signing (RS256) so verification does not require the signing key.
- Refresh tokens: opaque, random, **stored hashed**, 30-day expiry, **rotated on every use with reuse detection**. A reused refresh token means theft: revoke the entire session family and force re-auth.
- Mobile stores tokens in Keystore/Keychain. Web uses httpOnly, Secure, SameSite=Strict cookies.
- OAuth (Google, Apple) via authorization code with PKCE. Never implicit flow.

### 9.2 Authorization

Permission checks at the API boundary, in middleware, declared per route. Resource ownership verified in the query itself (`where user_id = $current_user`), not as a separate check after fetching, which is how IDOR bugs get written.

The admin permission matrix in `ADMIN_SPEC.md` §1 is the authoritative model. The table-driven authorization test suite there is a merge gate.

### 9.3 Threat model, ranked

| Threat | Likelihood | Impact | Control |
|---|---|---|---|
| Credential stuffing | High | High | Rate limits, breach-password check at signup, 2FA for admin |
| IDOR on learner resources | Medium | High | Ownership in query, authorization tests per endpoint |
| Prompt injection | High | Medium | §6.4 |
| AI cost attack | Medium | High | §6.3 |
| Compromised admin account | Low | Critical | Mandatory 2FA, separate subdomain, full audit, IP allowlist option |
| Payment webhook forgery | Medium | Critical | Signature verification, idempotency, nightly reconciliation |
| PII exposure via logs | Medium | High | Structured logging with a redaction allowlist, never a denylist |
| Content XSS via CMS | Medium | High | Sanitize on render, CSP, no raw HTML blocks in the editor |

### 9.4 Secrets and data protection

- Secrets from a managed secret store, injected at runtime, never in images or repos. Rotation runbook per secret with a documented interval.
- TLS 1.3 everywhere. Encryption at rest for database and object storage. Certificate pinning on mobile.
- PII is minimized in analytics: user IDs, never names or emails. Prompt content is retained only in `ai_messages` and is excluded from log shipping.
- Data subject requests (DPDP Act, GDPR): export and deletion implemented as first-class jobs, not manual database work.

---

## 10. Observability

### 10.1 The three signals, with what actually matters

**Structured logs.** JSON, one event per line, always carrying `request_id`, `user_id` (never PII), `module`, `duration_ms`. Sampled at 100% for errors, 10% for successful reads. Redaction is an allowlist of permitted fields, because a denylist eventually misses one.

**Metrics (RED per endpoint, USE per resource):**
- Rate, errors, duration for every route, tagged by module.
- Postgres: connection pool saturation, slow query count, replication lag, longest transaction.
- Redis: hit rate per cache class, evictions, memory.
- Queue: depth, oldest message age, DLQ size per job type.
- **AI: tokens in/out, cost, TTFT, total latency, failover rate, cache hit rate, budget consumed. Per feature, per model.** This dashboard is the one an on-call engineer looks at first, because it is the one that maps to money.

**Traces.** OpenTelemetry, sampled at 10% plus 100% of errors and of any request over 1s. AI calls are always traced with the model, token counts, and cache outcome as span attributes.

### 10.2 Alerting

Alert on symptoms users feel and on budget, not on causes. Every alert has a runbook link and a named owner. An alert nobody can act on gets deleted.

| Alert | Condition | Severity |
|---|---|---|
| Core learning error rate | >1% over 5m | Page |
| Dashboard p95 | >1.5s over 10m | Page |
| Missing event partition | Next month's partition absent | Page |
| Progress write failures | Any sustained failure | Page |
| AI daily burn | >125% of daily budget pace | Page |
| Both AI providers failing | Failover exhausted | Page |
| DLQ depth | >100 on any job | Ticket |
| Derived state drift | Any mismatch in nightly verify | Ticket |
| Error budget | 75% consumed | Ticket, triggers feature freeze |

### 10.3 Business telemetry

Activation, engagement, retention, and conversion (per the product spec's success metrics) computed from `learning_events` in the warehouse, not from ad-hoc application queries. Aggregate only in analytics surfaces; individual behavior lives behind the separately permissioned Users screen.

---

## 11. Infrastructure and delivery

### 11.1 Environments

Three: `development` (local, Docker Compose, seeded), `staging` (production-shaped, anonymized data restore, real provider sandboxes), `production` (single region `ap-south-1`, multi-AZ).

Production topology: containerized app behind a load balancer, minimum 2 instances across AZs for rolling deploys rather than for load. Managed Postgres with a synchronous standby and one async read replica for analytics. Managed Redis with persistence. Object storage plus CDN.

Cost note: at 46 rps peak this footprint is modest, and infrastructure will be a minority of spend next to AI tokens. Size accordingly and resist over-provisioning compute to feel safe.

### 11.2 Pipeline

```
lint → typecheck → unit → integration (ephemeral pg+redis) → build →
SAST + dependency audit → container scan → migration dry-run against prod-shaped restore →
deploy staging → smoke + e2e → manual gate → canary 10% → monitor 15m → full rollout
```

Rules: no secrets in the repo, ever, with a pre-commit scanner as a backstop. Migrations run as a separate step before app deploy, and are always backward compatible with the currently running version (§4.4). Canary aborts automatically on error-rate or latency regression. Rollback is a documented, rehearsed procedure, not an improvisation.

### 11.3 Backup and recovery

- **RPO 5 minutes** (continuous WAL archiving), **RTO 1 hour**.
- Automated daily full backup, 30-day retention, plus monthly archives at 12 months.
- **Restores are tested monthly.** An untested backup is a belief, not a backup.
- Documented and rehearsed runbooks for: full region loss, database corruption, accidental mass deletion (point-in-time restore to a parallel instance, then selective repair), and AI provider total outage.

---

## 12. Scaling path

Stated so nobody builds stage 4 during stage 1.

| Stage | Trigger | Action |
|---|---|---|
| 1. Current | <100 rps | Single app tier, one primary Postgres, Redis. Vertical scaling only. |
| 2. | >200 rps sustained | Horizontal app instances, read replica for heavy reads, CDN for all static |
| 3. | >1k rps or DB CPU >60% sustained | Connection pooling (PgBouncer), aggressive query optimization, split analytics to the warehouse |
| 4. | AI latency profile diverges from the rest | Extract the `ai` module as the first service |
| 5. | >10M events/day | Move events to a dedicated store; consider a real log-based broker |
| 6. | Multi-region demand | Regional read replicas, geo-routing; multi-region writes only if genuinely required |

**Do not skip stages.** Each is justified by a measurement, not an aspiration.

---

## 13. Failure modes and degradation

Designed degradation, so that the system fails in an order we chose.

| Component down | Learner experience | Design requirement |
|---|---|---|
| AI providers | Lessons, problems, progress all work. Mentor and evaluator show a clear unavailable state. | AI never on the critical path of core learning |
| Redis | Slower responses, cache misses to Postgres. Queues pause. | App must run without Redis, degraded |
| Queue workers | Progress writes still succeed; skill scores and streaks update late | Derived state is eventually consistent by design |
| Payment provider | Existing Pro users unaffected; new checkouts show a retry state | Entitlement read from local projection, not live provider calls |
| Read replica | Analytics degraded; learner paths unaffected | Learner reads never depend on the replica |
| Primary database | Full outage | The one true single point of failure. Multi-AZ standby, automated failover, tested quarterly. |

The last row is deliberate. At this scale, a multi-AZ managed Postgres with tested failover is the right trade against the complexity of eliminating it.

---

## 14. Testing strategy

| Layer | Scope | Gate |
|---|---|---|
| Unit | Scoring algorithms, streak logic (timezone and DST boundaries), state machines, permission resolution | 80% on business logic |
| Integration | Every endpoint against real Postgres and Redis, including 401/403/404/409/429/5xx | All endpoints covered |
| **Authorization** | Every endpoint × every role, asserted against the permission matrix | **Merge gate. New endpoint without a row fails CI.** |
| Contract | Client-server schemas verified both directions | Breaking change fails CI |
| Migration | Every migration against a production-shaped restore, forward and back | Merge gate |
| AI evaluation | Golden sets per §6.5 | Merge gate on prompt/model change |
| Load | Critical paths at 10× expected peak; AI paths at budget limits | Pre-release |
| Chaos | Provider failure, Redis loss, replica lag, queue backlog | Quarterly game day |
| Security | SAST, dependency audit, container scan per build; external pen test annually | Build gate |

Notable specifics worth calling out: **streak logic across timezones and DST is the most bug-prone business logic in this product** and deserves exhaustive table-driven tests. So does idempotency, which should be tested by actually replaying every mutating request twice and asserting a single effect.

---

## 15. Build sequence

Ordered by risk retirement, not by feature visibility.

| Phase | Deliverable | Why here |
|---|---|---|
| 0 | Repo, CI, environments, migrations framework, observability skeleton, error taxonomy | Everything after this inherits it. Retrofitting observability is how you end up blind. |
| 1 | Identity: auth, sessions, OAuth, RBAC, authorization test suite | Security foundation before anything touches user data |
| 2 | Content model, versioning, workflow state machine, seed content | The product has nothing to teach without it |
| 3 | Learning: progress, events with partitioning, derived state, `/dashboard` | Core learner loop, and the latency budget proven early |
| 4 | Mobile client shell + Home, Learn, Practice against real APIs | First end-to-end vertical slice |
| 5 | **AI gateway: policy, context, routing, streaming, cost tracking, eval harness** | The highest-risk component. Built as infrastructure before any AI feature depends on it. |
| 6 | Mentor on top of the gateway | First AI feature, now with governance already in place |
| 7 | Admin console per `ADMIN_SPEC.md` build order | Content operations at scale |
| 8 | Billing: provider abstraction, webhooks, reconciliation, entitlement | Revenue, once there is something to sell |
| 9 | Practice, evaluation, incident simulator | Product depth |
| 10 | Hardening: load, chaos, pen test, restore drill, runbooks | Before meaningful traffic, not after an incident |

The sequencing decision worth defending: **the AI gateway is built before the first AI feature.** Every product that builds the feature first ends up with model calls scattered across the codebase, no cost visibility, and a rewrite six months later when the bill arrives.

---

## 16. Open questions

Honest gaps. Each needs a decision before the phase that depends on it.

1. **Skill scoring algorithm.** Materialized scores are specified; the actual function (Elo-style, Bayesian knowledge tracing, weighted recency) is not. Needs a data-informed decision before Phase 3, and the append-only event log exists precisely so this can change later.
2. **Recommendation strategy.** Rules-based to start, but the boundary between rules and a model needs deciding before Phase 3, since it affects the dashboard latency budget.
3. **Content authoring at scale.** Who writes 12 levels of System Design curriculum, and at what rate? This is the real constraint on launch date, and no architecture fixes it.
4. **Listen Mode audio pipeline.** TTS provider, pre-generation vs. on-demand, storage, and cost model are entirely unspecified. Pre-generating audio for published lessons is almost certainly correct, but needs its own document.
5. **Diagram editor persistence format.** Needs a schema that both the client renders and the AI evaluator reads. Design before Phase 9.
6. **Interview mode session state.** Long-lived, stateful, voice-capable sessions have a different architecture from request-response mentor chat. Needs its own design.
