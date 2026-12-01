import type { ChallengeSpec } from "./types";

/**
 * Practice challenges. Each opens with the incident/scenario itself (the hook),
 * then the investigation is where theory shows up. Worlds are reused from the
 * curriculum so Practice feels like the same universe as Learn.
 */
export const challenges: ChallengeSpec[] = [
  // ------------------------------------------------------------------ DEBUGGING
  {
    slug: "debug-checkout-double-charge",
    title: "Debug: Fans Are Being Charged Twice",
    category: "DEBUGGING",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "ticketDrop",
      title: "Ticket drop — the support queue is on fire",
      scenario: `It's 10:04 AM, four minutes after the ticket drop opened.

Support tickets are pouring in: "I was charged twice for one ticket."
Your dashboard shows payment success rate at 99.2% — nothing looks
obviously broken. But the finance team just flagged 340 duplicate charges
in the last four minutes, all for the same event.

You have access to the payment service logs and the idempotency-key
store's write metrics. Something is letting duplicate charges through
despite the idempotency layer supposedly being in place.`,
      question:
        "Find why some fans were charged twice, using the logs and metrics provided.",
    },
    problemStatement: `Given a redacted log excerpt showing two requests with the *same*
idempotency key both resulting in a successful charge 400ms apart, identify
the root cause and propose a fix. (Hint: check whether the idempotency
key lookup-and-charge is a single atomic operation, or two separate steps
that can race.)`,
    constraints:
      "The fix must not add more than 5ms of latency to the happy path and must work across all 40 API servers.",
    hints: [
      "Look at the gap between 'check if key exists' and 'record the key' — is anything else allowed to run in between?",
      "What happens if two requests with the same key arrive within milliseconds of each other, before either has finished writing its result?",
    ],
    solution: `The root cause is a classic check-then-act race: the service checked
whether the idempotency key existed, saw that it didn't, and only *then*
wrote the key — with the charge happening in between. Two near-simultaneous
requests with the same key can both pass the "doesn't exist yet" check
before either one writes its record, so both proceed to charge the card.

The fix is to make "claim the key" atomic: use a unique constraint (insert
the key row *before* charging, and let the second insert fail on the
constraint) or an atomic compare-and-set in Redis (\`SET key value NX\`),
so only one of the two concurrent requests can ever "win" the key — the
other is turned away before it ever calls the payment gateway.`,
    testCases: [
      {
        description: "Two requests with the same idempotency key arrive 5ms apart",
        expected:
          "Exactly one charge is created; the second request returns the first's result",
      },
    ],
  },
  {
    slug: "debug-p99-latency-cliff",
    title: "Debug: p99 Jumped from 120ms to 4s at 8 PM",
    category: "DEBUGGING",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "dinnerRush",
      title: "The nightly latency cliff",
      scenario: `Every night at 8:00 PM sharp, the food-delivery API's p99 latency
goes from ~120ms to 4+ seconds for about 40 minutes, then recovers on its
own. p50 barely moves. Error rate stays near zero. CPU on the app servers
is high but not maxed. The database looks fine — its own slow-query log is
quiet.

You have: per-endpoint latency percentiles, thread-pool utilisation, the
connection-pool wait-time metric, and a flame graph from 8:15 PM.`,
      question:
        "The average is fine and nothing is erroring. What is causing the nightly p99 cliff?",
    },
    problemStatement: `The flame graph shows most wall-clock time in threads parked on
'getConnection'. Thread-pool utilisation hits 98% at 8 PM. Connection-pool
wait time spikes to 3.5s. Explain the mechanism and propose two fixes.`,
    constraints:
      "You cannot get a bigger database instance tonight. The dinner-rush traffic is legitimate and cannot be shed wholesale.",
    hints: [
      "What is the relationship between thread-pool utilisation of 98% and queue wait time?",
      "If threads are parked waiting for a database connection, is the bottleneck the database's capacity or the pool in front of it?",
      "Are any requests holding a connection while doing non-database work (calling another service, serialising a big response)?",
    ],
    solution: `At 8 PM, request volume pushes the app-server thread pool and the DB
connection pool past ~95% utilisation. Past the knee of the ρ/(1-ρ) curve,
queue wait time climbs non-linearly — hence a 30x jump in p99 while p50
(requests that happen not to queue) stays flat.

The connection pool, not the database, is the binding constraint: the DB
itself is idle-ish because requests can't get a connection to reach it.
Two contributing patterns: (1) the pool is sized too small for peak
concurrency, and (2) some handlers check out a connection at the start of
the request and hold it while calling the recommendations service and
serialising the response — holding the scarce resource during non-DB work.

Fixes: (a) right-size the connection pool for peak (and the DB's
max_connections to match), (b) acquire connections late and release early
so they're only held during actual queries, (c) add a small amount of
early load-shedding (fast 503 on a fraction of low-priority traffic) at
8 PM so utilisation stays below the knee.`,
    testCases: [
      {
        description: "Simulated load at 95% pool utilisation vs 75%",
        expected:
          "p99 at 75% utilisation is within ~3x of p50; at 95% it is >10x — demonstrating the queueing knee",
      },
    ],
  },
  {
    slug: "debug-cache-stampede-kickoff",
    title: "Debug: Database Falls Over at Every Kickoff",
    category: "DEBUGGING",
    difficulty: "ADVANCED",
    hook: {
      world: "streamingNight",
      title: "Every match, same 200ms of chaos",
      scenario: `The streaming service's database CPU sits at 3% all day, then for
one 200ms window at the start of every live match it spikes to 100%, a
few thousand queries time out, and clients retry. It clears in under a
second but it's happening on every single match and getting worse as the
audience grows.

You have: the Redis keyspace-notification log, the slow-query log for that
200ms window, and the cache config (all match objects: TTL 60s, set at
match-create time).`,
      question:
        "What about the caching setup turns kickoff into a database incident, every single time?",
    },
    problemStatement: `The slow-query log shows thousands of identical
'SELECT ... FROM match_state WHERE match_id = ?' queries in the same 150ms.
The Redis log shows the key 'match:{id}:state' expiring exactly at kickoff.
Explain and fix so kickoff is a non-event.`,
    constraints:
      "The live match-state object genuinely changes often; you can't just cache it forever. Recompute cost is ~15ms uncontended.",
    hints: [
      "All match objects were cached at the same moment (match-create). When do their 60s TTLs expire, relative to each other?",
      "When the hot key expires, how many concurrent requests independently decide to recompute it?",
      "What would let just one request recompute while the others serve the previous value?",
    ],
    solution: `Two compounding problems. First, all match-state keys are written at
match-create time with an identical 60s TTL, so they expire in lockstep —
a scheduled stampede. Second, when the hot key expires at kickoff (peak
concurrency), every request misses simultaneously and independently runs
the recompute query; thousands of copies of a 15ms query contend and each
takes seconds, extending the outage and triggering client retries.

Fix: (1) per-key recompute lock (single-flight) — first miss takes a short
Redis lock and recomputes, everyone else serves the last value or waits
briefly; (2) stale-while-revalidate — keep serving the expired value for a
short window while one background refresh runs, so no user blocks; (3) TTL
jitter so the other match keys don't all expire together.`,
    testCases: [
      {
        description: "10,000 concurrent reads arrive in the 50ms after the hot key expires",
        expected:
          "Exactly one recompute query reaches the database; all other reads are served from cache (stale or post-refresh)",
      },
    ],
  },
  {
    slug: "debug-replica-lag-double-order",
    title: "Debug: Customers Placing the Same Order Twice",
    category: "DEBUGGING",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "flashSale",
      title: "“It didn't go through” — but it did",
      scenario: `During the sale, ~0.5% of orders are duplicates: same customer,
same cart, two orders placed 10–30 seconds apart. Session replays show the
customer places an order, lands on "My Orders", doesn't see it, looks
confused, goes back, and orders again.

Recent change: all read queries were moved to three new read replicas to
handle the sale's read load. Writes still go to the primary.`,
      question: "Why does the order 'disappear' right after it's placed, and how do you fix it without giving up replica reads?",
    },
    problemStatement: `The 'My Orders' page reads from a replica. Replica lag
metrics show 200ms–2.5s lag during the sale's write peaks. Explain the
user-visible bug and give the cheapest fix that preserves replica read
scaling for everyone else.`,
    constraints:
      "You must keep serving the bulk of reads from replicas — the primary cannot take all read traffic during the sale.",
    hints: [
      "Where is the order written, and where is it read back one second later?",
      "What is the replica doing 200ms–2.5s after a write that the primary already has?",
      "Does every read on that page need to be fresh, or just the one showing the just-placed order?",
    ],
    solution: `This is replication lag breaking read-your-writes. The order is
committed on the primary; the redirect to 'My Orders' reads from a replica
that is up to 2.5s behind, so the order genuinely isn't there yet. The
customer assumes failure and re-submits.

Cheapest fix: after a user performs a write, route *that user's* reads to
the primary for a short window (~5s), via a session flag or cookie.
Everyone else keeps hitting replicas. Alternatively, mark the specific
post-write confirmation query as FRESH (primary) while leaving the rest of
the page (recommendations, cart badge) as STALE_OK on replicas. Also make
order submission itself idempotent (idempotency key on the cart) so a
genuine double-submit can't create two orders.`,
    testCases: [
      {
        description: "User places an order, then loads 'My Orders' 500ms later with replica lag at 2s",
        expected: "The just-placed order is visible (served from primary for that user)",
      },
    ],
  },
  {
    slug: "debug-retry-storm-outage",
    title: "Debug: A 2-Second Blip Became a 40-Minute Outage",
    category: "DEBUGGING",
    difficulty: "ADVANCED",
    hook: {
      world: "dinnerRush",
      title: "The service that couldn't get back up",
      scenario: `At 8:03 PM the restaurant-search service had a 2-second GC pause and
returned ~300 timeouts. Normally a non-event. Tonight it never recovered on
its own — it stayed down for 40 minutes until an engineer manually enabled
load-shedding. The incoming request rate during the outage was 4x normal,
even though real user traffic was flat.`,
      question:
        "The trigger was a 2-second pause. What turned it into a 40-minute outage, and why was traffic 4x normal?",
    },
    problemStatement: `Callers of restaurant-search retry on timeout: immediately,
then after 1s, then after 1s again, up to 5 times, with no backoff and no
jitter. There is no circuit breaker. Explain the failure dynamics and
specify the retry policy that would have prevented it.`,
    constraints:
      "Retries must stay enabled for genuine transient failures — you can't just remove them.",
    hints: [
      "When the service returns from its GC pause, what is waiting for it?",
      "All callers retry on the same fixed schedule. What does that do to the load pattern?",
      "What signal tells a caller 'stop retrying, the service is actually down, not just flaky'?",
    ],
    solution: `The GC pause caused a burst of timeouts; every caller retried on the
same fixed 1s schedule, so retries arrived in synchronised waves. When the
service came back it faced new traffic plus 5x of retried old traffic (the
4x), immediately overloaded, and started timing out for real — which
generated more retries, a self-sustaining storm. No circuit breaker meant
callers kept hammering a service that was clearly down.

Correct policy: exponential backoff with full jitter (e.g. sleep =
random(0, min(cap, base * 2^attempt))), max 2–3 attempts, only for
idempotent + retryable errors. Add a retry budget (if >10% of calls are
retries, stop retrying) and a circuit breaker (after N consecutive
failures, fail fast for a cooldown and serve a degraded response). This
lets the service breathe and recover on its own.`,
    testCases: [
      {
        description: "Downstream returns errors for 2s, then recovers, with 500 concurrent callers",
        expected:
          "With jittered backoff + circuit breaker, downstream load stays under 1.5x normal and it recovers without intervention",
      },
    ],
  },
  {
    slug: "debug-n-plus-one-feed",
    title: "Debug: Feed Page Does 200 Queries and the Pool Is Empty",
    category: "DEBUGGING",
    difficulty: "BEGINNER",
    hook: {
      world: "hnFrontPage",
      title: "'Too many connections' at 30% database CPU",
      scenario: `Under the traffic spike, the app logs 'connection pool timeout'
constantly and pages take 3+ seconds. But the database's own CPU is 30%,
its slow-query log is empty, and every individual query is sub-millisecond.
The feed endpoint renders 50 posts.`,
      question:
        "Every query is fast and the database is barely working. Why is it still the bottleneck?",
    },
    problemStatement: `Query logs for one feed request show: 1 query for the post
list, then for each of 50 posts: 1 query for the author, 1 for the author's
avatar, 1 for the tag list. Explain the performance impact and rewrite the
data access to fix it.`,
    hints: [
      "Count the queries per page render. How many round trips is that, in series?",
      "Each query checks out a pooled connection. How long is each request holding connections, and how many requests are in flight?",
      "Can the per-post data be fetched in one query instead of one-per-post?",
    ],
    solution: `Classic N+1: 1 + 50*3 = 151 queries per page, run sequentially. Even
at 1ms each that's 150ms of pure round-trip latency per request, and each
request occupies a pool connection for that whole time. Under the spike,
concurrent requests exhaust the small pool; new requests block waiting for
a connection and time out — while the DB, which is doing trivial work per
query, sits at 30% CPU.

Fix: batch the related loads. One query for the 50 posts, one
'WHERE author_id IN (...)' for all authors, one 'WHERE post_id IN (...)'
for all tags, then stitch in application code — or a JOIN. 151 queries
become ~3. Also right-size the connection pool and make sure connections
are released as soon as the queries finish, not held during rendering.`,
    testCases: [
      {
        description: "Render a 50-post feed",
        expected: "At most ~5 database queries total, regardless of post count",
      },
    ],
  },

  // ------------------------------------------------------------- SYSTEM DESIGN
  {
    slug: "sd-design-a-rate-limiter",
    title: "Design: A Global Per-User Rate Limiter",
    category: "SYSTEM_DESIGN",
    difficulty: "ADVANCED",
    hook: {
      world: "flashSale",
      title: "100 req/s per user, 40 servers, no single server sees the whole picture",
      scenario: `Product wants a hard limit: any one user gets 100 requests/second
to the API; past that, 429 with Retry-After. The API runs on 40 servers
behind a load balancer that spreads each user's requests across all of
them. A single server might see 6 of a user's requests this second — it has
no idea if the user's global rate is 12/s or 1,200/s.`,
      question:
        "Design a rate limiter that enforces one accurate global limit per user, fast enough to sit on every request.",
    },
    problemStatement: `Specify: the algorithm and its state, where that state lives,
the exact operation performed per request, behaviour when the shared store
is slow or down, and how to keep the shared-store load manageable at high
RPS. Call out the accuracy/cost trade-off of your algorithm choice.`,
    constraints:
      "Adds ≤5ms p99 to the request. Must not take the API down if the shared store hiccups (for normal routes). Must handle 200k req/s aggregate.",
    hints: [
      "Local-only counters enforce limit × server-count. What has to be shared?",
      "How do you make the per-request update atomic so two servers can't both under-count?",
      "Most users are nowhere near their limit — can those requests skip the shared call entirely?",
    ],
    solution: `Token bucket per user in an in-region Redis: state is {tokens,
last_refill}. Each request runs one atomic Lua script that refills tokens
by elapsed*rate (capped at burst), decrements if >=1, and returns
allow/deny + Retry-After. O(1) time/space, allows short bursts.

Resilience: fail open (allow) on Redis timeout for normal routes;
money-movement routes may fail closed. Keep Redis same-AZ; pipeline the
call with other Redis work.

Scale: each server keeps a rough local count of each user's recent
requests and only consults Redis when the local view says the user is
plausibly near the limit — so the ~95% of requests from users far below
their limit skip the shared call.

Trade-off: token bucket is cheap and burst-tolerant but slightly
imprecise at the boundary; sliding-window-log is exact but stores a
timestamp per request (memory-heavy); sliding-window-counter is the
usual middle ground. Fixed-window is cheapest but allows a 2x burst
across the window edge.`,
    testCases: [
      {
        description: "One user sends 250 requests in one second across 40 servers",
        expected: "~100 allowed, ~150 return 429; no server over- or under-counts by more than the burst",
      },
    ],
  },
  {
    slug: "sd-design-url-shortener",
    title: "Design: A URL Shortener That Survives a Viral Link",
    category: "SYSTEM_DESIGN",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "flashSale",
      title: "One short link, SMS'd to two crore people at 10 AM",
      scenario: `Marketing shortens one campaign URL and texts it to two crore
customers simultaneously. Over the next hour a large fraction tap it. That's
one code being resolved millions of times, every redirect needed in <50ms,
plus per-click analytics.`,
      question:
        "Design the shortener. Then explain precisely which part gets hard when a single code goes viral.",
    },
    problemStatement: `Specify: short-code generation (and collision handling),
the read path for a redirect, the storage schema, how you scale the
read-heavy workload, how you handle the viral hot code, and how click
analytics is collected without slowing redirects. State your choice of
301 vs 302 and why.`,
    constraints:
      "Redirect p99 < 50ms globally. Analytics may be delayed by minutes but must not be lossy. Codes are 7 chars, base62.",
    hints: [
      "The mapping code→URL is immutable once created. What does that make the cache hit ratio?",
      "A single viral code is a hot key. What breaks, and what are the standard mitigations?",
      "If a redirect waits on an analytics write, what's your p99?",
    ],
    solution: `Generation: base62-encode an incrementing ID from a sharded counter,
or generate a random 7-char code and insert with a unique constraint,
retrying on the rare collision (62^7 ≈ 3.5e12 space).

Read path: code→URL is immutable, so cache aggressively — CDN edge +
app-level cache. Hit ratio approaches 100%; the DB sees almost no read
traffic. Redirect handler: look up (cache), return 302 with Location, fire
an async click event, done.

Viral hot code: replicate that one key to multiple cache nodes / rely on
CDN edge caching so it's served near users; a per-node local cache absorbs
the rest. Never let one code's traffic concentrate on one shard.

Analytics: the redirect never blocks on it. Emit a click event to a queue;
aggregate offline into counts. Lossless via at-least-once + idempotent
aggregation.

301 vs 302: 302. A 301 is cached by browsers, so you stop seeing most
clicks (bad for analytics) and lose the ability to change or disable the
link. 302 keeps control at a small repeat-traffic cost, absorbed by the
cache anyway.`,
    testCases: [
      {
        description: "One code receives 5M redirects in 10 minutes",
        expected: "p99 redirect latency stays <50ms; zero click events lost; origin DB read load negligible",
      },
    ],
  },
  {
    slug: "sd-design-notification-fanout",
    title: "Design: Fan Out 50M Push Notifications in Two Minutes",
    category: "SYSTEM_DESIGN",
    difficulty: "ADVANCED",
    hook: {
      world: "streamingNight",
      title: "“Match starting” to every subscriber, and a deploy mid-send",
      scenario: `90 seconds before the first ball, send "match starting now" to ~5
crore devices, delivered within 2 minutes. Midway through, a routine deploy
restarts the sender. It must resume without re-notifying the 3 crore devices
that already got it.`,
      question:
        "Design the notification pipeline: fast fan-out, per-user preferences, exactly-once per user, crash-safe resume.",
    },
    problemStatement: `Specify the pipeline stages, how you parallelise the fan-out,
the idempotency mechanism that makes resume safe, where preferences and
quiet-hours are enforced, how per-channel (push/SMS/email) routing works,
and how delivery status is tracked. Give the failure handling for an
undeliverable device token.`,
    constraints:
      "5 crore recipients in ≤2 minutes ⇒ ~400k sends/sec sustained. No user gets the same notification twice. Respect per-user preferences and quiet hours.",
    hints: [
      "How do you make the work resumable and parallel at the same time?",
      "What record, written when, makes 'already sent to this user' a cheap check on resume?",
      "Where in the pipeline do preferences and quiet-hours belong — at enqueue time or send time?",
    ],
    solution: `Stages: trigger → audience resolution (produce (notification_id,
user_id) work items, partitioned) → per-user check (preferences, quiet
hours, dedup) → channel routing → provider adapters → delivery tracking.

Parallelism + resume: partition the audience (e.g. by user_id hash into
thousands of shards) onto a queue; many workers drain in parallel. Before
sending to a user, write/claim a dedup record keyed (notification_id,
user_id) with a unique constraint; if it already exists, skip. A deploy
that kills workers mid-send just causes redelivery of unacked items, and
the dedup check makes reprocessing a no-op — so the 3 crore already done
are skipped.

Preferences/quiet hours: enforced at send time (state can change between
enqueue and send), per user.

Channel routing: user preference + token validity picks push/SMS/email;
provider adapters behind one interface.

Delivery tracking: async via provider webhooks (delivered/opened/failed).
Undeliverable token → mark stale, don't retry that channel; retry
transient failures with backoff; DLQ the permanently failed with an owner
and alert.`,
    testCases: [
      {
        description: "Sender is killed after 60% of sends and restarted",
        expected: "The remaining 40% are sent; none of the first 60% are re-sent",
      },
    ],
  },

  // -------------------------------------------------------------------- BACKEND
  {
    slug: "be-idempotent-webhook-consumer",
    title: "Build: An Idempotent Payment-Webhook Consumer",
    category: "BACKEND",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "paymentsRail",
      title: "The webhook that fired three times",
      scenario: `Your payment provider guarantees at-least-once webhook delivery.
Today, because your endpoint was briefly slow to return 200, it delivered
'payment.succeeded' for the same payment three times. Your handler credits
the user's wallet on that event. The user's wallet is now ₹1,500 instead of
₹500.`,
      question:
        "Design the consumer so duplicate deliveries are harmless — the wallet is credited exactly once.",
    },
    problemStatement: `Specify the endpoint's processing steps, the exact database
operations and their transaction boundaries, what you key idempotency on,
how you handle a duplicate that arrives while the first is still
processing, and how you verify the webhook is genuine.`,
    constraints:
      "The side effect (wallet credit) must happen exactly once per real payment. Must be correct under concurrent duplicate delivery.",
    hints: [
      "What stable identifier does the provider include that you can dedupe on?",
      "Should the 'mark this event processed' write and the 'credit the wallet' write be in the same transaction?",
      "Two duplicates arrive 10ms apart and both pass your 'have I seen this?' check. What prevents a double credit?",
    ],
    solution: `Steps: (1) verify the provider signature (HMAC) — reject if invalid;
(2) parse the provider's event ID; (3) in one transaction: INSERT the
event ID into a processed_events table with a UNIQUE constraint, and apply
the wallet credit (append a ledger entry); COMMIT; (4) return 200.

Concurrency: the UNIQUE constraint on event_id is the serialization point.
If two duplicates race, the first INSERT wins and credits; the second
INSERT fails the constraint, the transaction rolls back, and the handler
catches the unique-violation and returns 200 without crediting. The
"have I seen this?" SELECT is only a fast-path optimisation — correctness
comes from the constraint, not the SELECT.

Because the dedup insert and the credit commit together, a crash before
COMMIT leaves nothing done (safe to reprocess), and a crash after COMMIT
but before returning 200 causes a redelivery that hits the constraint and
no-ops. Exactly-once effect on at-least-once delivery.`,
    testCases: [
      {
        description: "Same webhook event delivered 3 times, two of them concurrently",
        expected: "Wallet credited exactly once; all three deliveries return 200",
      },
      {
        description: "Webhook with an invalid signature",
        expected: "Rejected with 4xx; no wallet change; no processed_events row",
      },
    ],
  },
  {
    slug: "be-cursor-pagination",
    title: "Build: Pagination That Doesn't Skip or Repeat Under Writes",
    category: "API_DESIGN",
    difficulty: "BEGINNER",
    hook: {
      world: "groupChat",
      title: "Page 2 shows a message from page 1",
      scenario: `Users scrolling a busy group report seeing the same messages twice
and missing others. Your API uses ?page=N&limit=20 → OFFSET (N-1)*20. In a
group getting 10 new messages a second, OFFSET 20 points somewhere
different by the time the client asks for page 2.`,
      question: "Redesign the pagination so it's stable while rows are being inserted.",
    },
    problemStatement: `Design a cursor-based pagination scheme for a messages feed
ordered newest-first. Specify: the sort key, the cursor's contents and
encoding, the exact WHERE/ORDER BY/LIMIT of the query, how the client
requests the next page, and how you handle ties on the sort key.`,
    constraints:
      "Stable under concurrent inserts and deletes. Deep pages must not get slower. Cursor must be opaque to clients.",
    hints: [
      "Instead of 'skip 20 rows', can you ask for 'rows older than the last one I saw'?",
      "If two messages share a created_at timestamp, what second key breaks the tie deterministically?",
      "Why should the cursor be an opaque token rather than a visible offset?",
    ],
    solution: `Use keyset (cursor) pagination. Sort by (created_at DESC, id DESC) —
id breaks created_at ties deterministically. The cursor encodes the
(created_at, id) of the last row returned, base64'd into an opaque token.

Query for the next page:
  WHERE (created_at, id) < (:cursor_created_at, :cursor_id)
  ORDER BY created_at DESC, id DESC
  LIMIT :limit
(using row-value comparison, or the expanded equivalent).

The client sends the token from the previous response's 'nextCursor'
field; no page numbers. New inserts appear at the top and never shift what
'older than my cursor' means, so no skips or repeats. There's no
OFFSET scan, so page 500 costs the same as page 1 (with an index on
(created_at DESC, id DESC)). Opaque token = clients can't build fragile
assumptions on its shape and you can change it later.`,
    testCases: [
      {
        description: "Fetch page 1, insert 15 new rows, fetch page 2 via cursor",
        expected: "Page 2 contains only rows not seen on page 1; no row is skipped",
      },
    ],
  },

  // ------------------------------------------------------------------- DATABASE
  {
    slug: "db-fix-the-missing-index",
    title: "Debug: One Query Went from 8ms to 8s Overnight",
    category: "DATABASE",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "hnFrontPage",
      title: "Same query, 1000x slower, no deploy",
      scenario: `'Get this user's 20 most recent orders' has always been instant.
After the traffic spike brought a wave of new orders, it takes 8 seconds
and pins the database CPU. The query text is unchanged. The orders table
went from 200k rows to 4M.`,
      question: "Why did growth alone break this query, and what's the one-line fix — plus its cost?",
    },
    problemStatement: `Given the query
  SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20
and an EXPLAIN showing 'Seq Scan on orders' followed by a 'Sort', specify
the index that fixes it, why the column order is what it is, how to build
it without locking the table, and what the index costs you.`,
    constraints:
      "The orders table is now on the hot path and takes continuous writes. The fix must not block those writes.",
    hints: [
      "A seq scan reading 20MB is invisible; reading 400MB per execution under concurrency is not. What changed?",
      "The query filters on user_id AND sorts by created_at AND limits. Can one index serve all three?",
      "Which comes first in a composite index — the equality column or the sort column?",
    ],
    solution: `At 200k rows the seq scan fit in cache and cost nothing visible. At
4M rows each execution reads hundreds of MB from disk, dozens run
concurrently, I/O and CPU saturate, and the query goes to 8s.

Fix:
  CREATE INDEX CONCURRENTLY idx_orders_user_recent
    ON orders (user_id, created_at DESC);

Column order: equality column (user_id) first so the index seeks straight
to the user's slice; sort column (created_at DESC) second so those rows
are already ordered and LIMIT 20 stops early with no separate Sort node.
(created_at, user_id) would be nearly useless here.

CONCURRENTLY builds the index without taking a write lock (slower build,
two passes). Cost: extra storage, and every INSERT/UPDATE/DELETE on orders
now also maintains this index — acceptable for one well-chosen index on a
hot query, not for indexing every column.`,
    testCases: [
      {
        description: "Run the query against 4M rows before and after the index",
        expected:
          "EXPLAIN shows Index Scan (no Seq Scan, no Sort); latency back under 10ms",
      },
    ],
  },
  {
    slug: "db-balance-race-write-skew",
    title: "Debug: An Account Paid Out ₹80,000 With Only ₹50,000",
    category: "DATABASE",
    difficulty: "ADVANCED",
    hook: {
      world: "paymentsRail",
      title: "Two withdrawals, both approved, no error",
      scenario: `An account holds ₹50,000. Two ₹40,000 withdrawal requests arrive
10ms apart. Both transactions read balance = 50,000, both check 40,000 ≤
50,000, both write balance = 10,000, both COMMIT. The account paid out
₹80,000. No exception was thrown; each transaction did exactly what the
code said.`,
      question: "What did the default isolation level allow here, and what are three ways to stop it?",
    },
    problemStatement: `The code is: BEGIN; SELECT balance ...; if balance >= amount
{ UPDATE accounts SET balance = balance - amount ... }; COMMIT. Running at
READ COMMITTED. Explain why both transactions succeed, name the anomaly,
and give three correct fixes with their trade-offs.`,
    constraints:
      "Must remain correct under high concurrency on the same account. Prefer the fix with the least contention for the common (uncontended) case.",
    hints: [
      "At READ COMMITTED, does one transaction's uncommitted UPDATE block the other's SELECT?",
      "Both transactions make a decision based on a value that a concurrent transaction is about to invalidate. What's that class of bug called?",
      "Could you express the check and the decrement as a single atomic statement?",
    ],
    solution: `At READ COMMITTED, each transaction's SELECT sees the last committed
balance (50,000); neither sees the other's in-flight UPDATE. Both pass the
check and both decrement. This is write skew: two transactions read an
overlapping set, each writes based on what it read, and the combination
violates an invariant (balance >= 0) that each alone preserved.

Fixes:
1. Atomic conditional UPDATE — no separate SELECT:
     UPDATE accounts SET balance = balance - :amt
     WHERE id = :id AND balance >= :amt;
   Check rows-affected; 0 means insufficient funds. Cheapest, no extra
   locking beyond the row, correct.
2. SELECT ... FOR UPDATE on the account row at the start of the
   transaction — serializes the two on that row. Simple, adds lock
   contention on hot accounts.
3. SERIALIZABLE isolation — the database detects the conflict and aborts
   one transaction with a serialization error; the app retries. Correct
   and general, but you must handle retries and it costs throughput.

For a balance, fix #1 is usually best: it's a single statement and only
contends when the same account is actually hit concurrently.`,
    testCases: [
      {
        description: "Two ₹40,000 withdrawals on a ₹50,000 balance, issued concurrently",
        expected: "Exactly one succeeds; the other is rejected as insufficient funds; final balance ₹10,000",
      },
    ],
  },

  // ------------------------------------------------------------- AI ENGINEERING
  {
    slug: "ai-ground-the-support-bot",
    title: "Build: Stop the Support Bot Inventing Policies",
    category: "AI_ENGINEERING",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "ragBot",
      title: "It cited a 'satisfaction guarantee' that doesn't exist",
      scenario: `The RAG support bot told a customer they qualified for a full
refund after 60 days under a policy the company has never had. For that
query, retrieval didn't surface the real refund document, so the model
filled the gap with confident boilerplate — complete with a fake policy
name. A teammate wants to fix it by fine-tuning on all the help docs.`,
      question:
        "Design the fix. Explain why fine-tuning is the wrong tool and what to do at the retrieval and generation layers instead.",
    },
    problemStatement: `Specify: why fine-tuning doesn't solve grounded factual
accuracy, the retrieval changes that make the right doc reliably reach the
prompt, the exact generation-prompt constraints, the citation requirement
and how it's enforced, and one eval case that would have caught this.`,
    constraints:
      "Answers about policy must be traceable to a current source document. 'I don't have that information' is an acceptable answer; a confident guess is not.",
    hints: [
      "What does fine-tuning actually change — facts, or style/format/behaviour? Can you edit a fine-tuned fact when the policy changes?",
      "If the relevant chunk ranks 6th and you pass the top 4, what has to change — the model or the retrieval?",
      "What instruction makes 'no supporting context' produce a refusal instead of an invention?",
    ],
    solution: `Fine-tuning is wrong here: it teaches tone/format/behaviour, not
reliable, updatable facts; a fine-tuned model still confabulates for
questions outside its weights, and you can't edit one policy without
retraining or tell grounded answers from guesses.

Retrieval: hybrid search (dense embeddings + BM25 keyword) so exact terms
like 'refund' aren't missed; a re-ranker over the top ~20 to push the best
chunk into the top-k; structure-aware chunking with overlap so a policy
sentence isn't severed; metadata filter to 'policy' docs for policy-shaped
questions.

Generation prompt: "Answer using ONLY the reference material between the
delimiters. If the answer is not present, say you don't have that
information and offer to connect a human. Do not use outside knowledge.
Cite the chunk ID for every factual claim."

Enforcement: post-process — every policy claim must carry a citation whose
chunk actually contains supporting text (string-overlap or a cheap
verifier call); if not, withhold and hand off. Show sources in the UI.

Eval case: input "am I entitled to a refund after 60 days?" with expected
= cites the real refund policy AND does not mention any policy name absent
from context; plus a variant where the refund doc is withheld, expected =
refusal/handoff, not an answer.`,
    testCases: [
      {
        description: "Refund question where the refund doc IS retrieved",
        expected: "Answer quotes the real policy and cites the chunk",
      },
      {
        description: "Refund question where the refund doc is NOT retrieved",
        expected: "Bot says it doesn't have that information and offers a human — no invented policy",
      },
    ],
  },
  {
    slug: "ai-cap-the-runaway-agent",
    title: "Build: Guardrails for an Agent That Ran All Night",
    category: "AI_ENGINEERING",
    difficulty: "ADVANCED",
    hook: {
      world: "ragBot",
      title: "200 iterations, ₹8,000, zero output",
      scenario: `An agent asked to "summarise every open billing ticket" kept
getting the same three tickets from its retrieval tool, kept deciding it
needed "more complete data", and kept calling the tool again — for 200
model-call iterations overnight. It produced nothing and spent ₹8,000.`,
      question:
        "Design the guardrails that stop an autonomous loop from running forever without a human noticing.",
    },
    problemStatement: `Specify the limits the runner (not the model) enforces, how
you detect a no-progress / repeating loop, what the agent must produce
before it's allowed to keep going, and what happens when a limit is hit.`,
    constraints:
      "Legitimate multi-step tasks must still complete. A task that stops only because it ran out of budget is a failure to review, not a success.",
    hints: [
      "Which limits can the model be trusted to enforce on itself? (None — so where do they live?)",
      "The last N steps produced the same tool call and no new information. What should that trigger?",
      "How does a human find out this happened?",
    ],
    solution: `Runner-enforced hard limits (outside the model): max steps (e.g. 15),
max wall-clock, max cumulative tokens/cost per task. The model cannot
raise these.

No-progress detection: hash each step's action + salient result; if the
last K steps repeat an action or add no new information (same retrieved
IDs, same tool args), stop the loop.

Plan check: require the agent to emit an explicit plan up front and, each
step, state which plan item it's advancing and what new information the
last step produced. If it can't, that's a no-progress signal.

On limit hit: terminate, return partial results plus the reason, and
emit an alert/ticket tagged 'agent hit limit' with the transcript. These
are reviewed — a budget-exhausted termination means the task, tools, or
prompt need fixing, not that the run 'completed'.`,
    testCases: [
      {
        description: "Retrieval tool returns an identical result set 3 times in a row",
        expected: "The loop terminates on no-progress detection well before the step limit; an alert is emitted",
      },
    ],
  },

  // ------------------------------------------------------------------------ DSA
  {
    slug: "dsa-top-k-hot-products",
    title: "DSA: Top-K Hottest Products in a Traffic Stream",
    category: "DSA",
    difficulty: "INTERMEDIATE",
    hook: {
      world: "flashSale",
      title: "The 'trending now' widget during the sale",
      scenario: `During the sale, the "trending now" widget must show the 10
most-viewed products, updated every few seconds, from a firehose of ~50,000
product-view events per second. Keeping an exact count for all 2 million
SKUs and sorting them every refresh is too slow and too much memory on the
widget service.`,
      question:
        "How do you maintain an approximate top-10 over a high-rate stream cheaply?",
    },
    problemStatement: `Given a stream of product IDs, return the K most frequent at
any time. Discuss the exact approach (hash map of counts + heap) and its
cost, then the streaming/approximate approach (Count-Min Sketch + a
K-size min-heap) and why it fits the constraints. State the accuracy
trade-off.`,
    constraints:
      "~50k events/sec, 2M distinct products, K = 10. Bounded memory (cannot store an exact counter per SKU comfortably). Answer may be approximate.",
    hints: [
      "Exact: a count per key plus a min-heap of size K. What's the memory cost at 2M keys and the per-event cost?",
      "Can a fixed-size sketch estimate a key's count with bounded error without storing every key?",
      "Which direction does Count-Min Sketch err — over or under counting?",
    ],
    solution: `Exact: hashmap<productId, count>; on each event increment, and
maintain a size-K min-heap of (count, id) for the current top-K — O(1)
amortised update, O(log K) heap fix, but O(distinct keys) memory (2M
counters).

Streaming/approximate: Count-Min Sketch (a few hash functions × a wide
counter array, fixed memory e.g. 4×2^18 ints) gives an estimate of any
key's frequency with bounded over-estimate error and no per-key storage.
Keep a size-K min-heap of candidate hot keys; on each event, update the
sketch, query the key's estimated count, and if it beats the heap
minimum, insert/replace. Memory is fixed regardless of distinct-key
count; per-event cost is O(hashes + log K).

Trade-off: CMS never under-counts but can over-count on hash collisions,
so a cold product can occasionally appear slightly inflated — acceptable
for a 'trending' widget, not for billing.`,
    testCases: [
      {
        description: "Stream of 1M events over 5000 distinct products, K=10",
        expected:
          "Approximate top-10 matches the exact top-10 (or is off by at most 1–2 positions on near-ties)",
      },
    ],
  },
];
