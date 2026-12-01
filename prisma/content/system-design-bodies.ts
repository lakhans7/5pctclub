import type { QuizItem } from "./types";

/**
 * Full lesson bodies for System Design lessons that shipped with only a hook +
 * keyIdeas. Merged onto the manifest in system-design.ts. Written to the same
 * bar as the flagship `content` fields: expand the hand-written keyIdeas into
 * real teaching prose, tie every claim back to the lesson's own hook, keep the
 * numbers concrete. Grounded in docs/System Design (Parts 1–3).
 *
 * Coverage: Level 1 (Fundamentals), Level 2 (Networking), Level 3 (API Design).
 * Levels 4–12 are being filled in the same way.
 */
export const SD_BODIES: Record<string, { content: string; quiz?: QuizItem[] }> = {
  // ===================================================================
  // LEVEL 1 — FUNDAMENTALS
  // ===================================================================
  "what-is-system-design": {
    content: `## The code didn't change. The load did.

On Sunday your side project served maybe 200 people a day and the database
sat at 1% CPU. On Monday it served 50,000 and fell over. Not one line of
code is different. That gap — same system, 250x the traffic, completely
different behaviour — is the whole subject.

System design is the set of decisions that determine what happens to your
system as load, data, and failures grow. It is **not** the box-drawing.
Boxes are how you communicate a design; they are not the design. The design
is the answers to questions like: when this tier is saturated, does the
system slow down, shed load, or crash? When the database is unreachable for
30 seconds, do writes queue, fail fast, or corrupt? Where does a retry go?

## Almost every scaling problem is one resource hitting a ceiling

Under the incident, there is usually a single saturated resource:

| Resource | How it runs out | Typical symptom |
|---|---|---|
| CPU | Too much work per request, or too many requests | High load average, slow everything |
| Memory | Working set > RAM, or a leak | Swapping, OOM kills, GC pauses |
| Connections | Pool or file-descriptor limit reached | "too many connections", timeouts on connect |
| Disk I/O | Reads/writes exceed the disk's IOPS | High IO wait, queue depth climbing |
| Network | Bandwidth or packets-per-second ceiling | Latency up, retransmits, drops |

Your Postgres at 100% CPU is the ceiling. Every other number is downstream of
it: requests time out *because* the database can't answer them fast enough.

## The first move is to measure, not to guess

The instinct under pressure is to reach for a fix you've heard of — "add a
cache", "put a queue in front", "throw more servers at it". Sometimes that's
right. But if you don't know which resource is saturated, you're as likely to
make it worse (see the next lesson but one). The first decision the HN
scenario forces is boring and correct: **find the constraint.** Look at CPU,
memory, connection count, and IO wait at each tier. The database is pinned;
the web server probably isn't. That tells you the fix lives at the data tier
— a read replica, a cache in front of the hot query, an index that's
missing — not at the web tier.

## "It worked yesterday" is the normal case

Every system has limits it has simply never reached. Yesterday's 200 users
never made the database work hard enough to expose that the hottest query
does a full table scan. Load didn't create the problem; it revealed one that
was always there. Good system design is largely the practice of finding those
latent limits *before* a Hacker News post does.`,
    quiz: [
      {
        question:
          "The site is timing out and Postgres is at 100% CPU. The web servers are at 15% CPU. What is the best first action?",
        options: [
          "Add three more web servers to handle the traffic",
          "Identify why the database is CPU-bound (slow query? missing index? too many connections?)",
          "Put a message queue in front of the API to smooth the spike",
          "Increase the web server thread pool so more requests can be in flight",
        ],
        correctIndex: 1,
        explanation:
          "The constraint is the database, not the web tier. Adding web servers or threads pushes *more* load onto the saturated resource. Smoothing with a queue delays requests but the DB still can't answer them. Diagnose the DB's ceiling first — it's usually a single hot query missing an index.",
      },
      {
        question: "\"Nothing about our code changed, so this can't be our fault.\" What's wrong with this reasoning?",
        options: [
          "Nothing — if the code is unchanged, the bug must be in the infrastructure",
          "Load exposes limits that were always present but never reached; the design had this failure mode on day one",
          "Code always changes; someone must have deployed something",
          "The database vendor must have pushed an update",
        ],
        correctIndex: 1,
        explanation:
          "A system's behaviour under 50,000 users was decided when it was built with one database and no caching — that capacity ceiling existed on the quiet Sunday too. Traffic revealed it; it didn't cause it.",
      },
      {
        question: "Which statement best describes what \"system design\" is?",
        options: [
          "Producing an accurate architecture diagram with all components labelled",
          "Choosing the right cloud provider and instance types",
          "Deciding where load goes and how the system behaves when parts saturate or fail",
          "Writing clean, well-tested application code",
        ],
        correctIndex: 2,
        explanation:
          "Diagrams communicate a design; they aren't it. The design is the set of decisions about load distribution and failure behaviour — what happens at 10x traffic, or when a dependency is down.",
      },
    ],
  },

  "availability-and-the-nines": {
    content: `## What a nine actually costs

"Availability" is the fraction of time the system is up and serving. Each
extra nine cuts the allowed downtime by ~10x — and roughly multiplies the
engineering and operational effort by the same:

| Target | Downtime / year | Downtime / month | Feels like |
|---|---|---|---|
| 99% | 3.65 days | 7.2 hours | A hobby project |
| 99.9% | 8.8 hours | 43 minutes | A competent SaaS |
| 99.99% | 52 minutes | 4.3 minutes | Serious infra + on-call |
| 99.999% | 5.3 minutes | 26 seconds | Telco / payments-grade |

The leadership question in the scenario — "why aren't we four nines?" —
skips the cost side. Going from 99.5% to 99.99% for a self-paced course
platform means roughly 10x the redundancy, multi-AZ or multi-region
failover, zero-downtime deploys, aggressive health checking, and an on-call
rotation that actually gets paged and responds in minutes. For commute-time
video lessons, the value of that last hour of yearly uptime is close to
zero.

## Availability multiplies down a chain

If a request must pass through ten services in series, each 99.9% available,
the end-to-end availability is:

\`0.999^10 ≈ 0.990\` → **99%**, i.e. ~3.6 days/year of downtime.

Serial dependencies *stack their failure probability*. This is why "our
service is 99.95%" is meaningless in isolation — what matters is the
availability of the full path the user depends on, including DNS, the CDN,
the load balancer, the auth service, and every downstream call.

## Redundancy adds nines because parallel paths multiply *failures*

Put two independent instances behind a load balancer, each with a 0.1%
chance of being down. The chance *both* are down at once is
\`0.001 × 0.001 = 0.000001\` — six nines for that tier, from two
three-nine parts. That only holds if the failures are independent: shared
power, a shared deploy, a shared bad config, or a shared database defeats
it. Real redundancy means separate failure domains.

## Pick the number from impact, then let it drive the design

The right process is:

1. Estimate the cost of a minute of downtime — lost revenue, blocked users,
   contractual penalties, reputation.
2. Choose the availability target that makes that cost acceptable.
3. Derive the architecture from the target: 99.9% might be one region done
   well; 99.99% forces multi-AZ, fast failover, and deploy safety.

Defaulting to "as high as possible" inverts this — you build gold-plated
infrastructure for a workload that didn't need it, and the complexity itself
becomes a source of outages.

## Most downtime is self-inflicted

Hardware is reliable. The usual causes of missed availability targets are
**planned changes gone wrong** (bad deploys, migrations, config pushes) and
**dependency failures** (a cloud provider AZ, an expired certificate, a
third-party API). A safe deployment pipeline — canaries, fast rollback,
feature flags — buys more nines than a bigger server ever will.`,
    quiz: [
      {
        question:
          "A user request passes through 8 internal services in series, each independently 99.95% available. Roughly what is the end-to-end availability?",
        options: ["99.95%", "About 99.6%", "99.99%", "It stays 99.95% because they're all the same"],
        correctIndex: 1,
        explanation:
          "Serial availability is the product: 0.9995^8 ≈ 0.996, about 99.6% — worse than any single hop. Every dependency on the critical path drags the number down.",
      },
      {
        question: "Two identical app servers sit behind a load balancer, each 99.9% available. What most threatens the assumption that the pair is ~99.9999% available?",
        options: [
          "The load balancer adds latency",
          "Correlated failure: shared deploy, shared config, or shared database means they fail together",
          "99.9% is already too high to improve on",
          "Load balancers can only track two backends",
        ],
        correctIndex: 1,
        explanation:
          "The math (0.001 × 0.001) only works if failures are independent. A bad deploy or config that hits both instances at once collapses the redundancy. Real redundancy needs separate failure domains.",
      },
      {
        question: "For a self-paced course platform, which is the sounder way to set the availability target?",
        options: [
          "Match the highest number any competitor advertises",
          "Always aim for 99.999% — more uptime is always better",
          "Estimate the user/revenue impact of downtime, pick the target that makes it acceptable, then design to it",
          "Let the infrastructure team pick based on what the cloud provider offers",
        ],
        correctIndex: 2,
        explanation:
          "Nines cost ~10x each. The target should come from what an outage actually costs this product, and then drive the architecture — not be chosen by aspiration and worked backwards from.",
      },
    ],
  },

  "back-of-envelope-estimation": {
    content: `## Two minutes, one number

Your lead doesn't want a capacity plan. They want an order of magnitude: is
the ticket drop a handful of servers or a fleet? Back-of-the-envelope
estimation is the skill of answering that in your head, before any design
exists, so the design starts from the right scale.

## Step 1: convert everything to per-second

Requirements arrive as totals over a window. Turn them into a rate first.

- Two million requests in ten minutes → \`2,000,000 / 600 ≈ 3,300 req/s\`
  average.
- Assume **peak = 2–5x average**. Traffic is spiky; a launch is spikier.
  Call it \`~10,000 req/s\` at peak.

For daily numbers, divide by 86,400 (seconds in a day) and keep the same
peak multiplier. Memorise: 1 million/day ≈ 12/s average; 100 million/day ≈
1,160/s.

## Step 2: know the latency ladder

You cannot reason about a design without rough costs of the operations in it:

| Operation | Rough time |
|---|---|
| L1/L2 cache reference | ~1 ns |
| Main memory reference | ~100 ns |
| SSD random read | ~100 µs (0.1 ms) |
| Round trip within a datacentre | ~500 µs |
| Round trip, same continent | ~10–30 ms |
| Round trip, cross-continent | ~50–150 ms |
| HDD seek | ~10 ms |

The takeaways: memory is ~1000x faster than SSD; a cross-region call costs as
much as ~1000 SSD reads. If a request makes one cross-region hop, nothing
you do locally will matter next to it.

## Step 3: know a few throughput anchors

- One modern CPU core: **~10k–50k simple requests/s** if they stay in
  memory and don't block on I/O.
- A single well-tuned Postgres/MySQL instance: **low thousands of write
  transactions/s**; tens of thousands of simple indexed reads/s.
- A Redis instance: **~100k ops/s** for simple GET/SET.
- Network: a 10 Gbps link ≈ 1.25 GB/s.

So 10,000 req/s of mostly-cached reads is a few app cores and one Redis. If
each of those requests is a write to Postgres, one instance won't do it —
now you're thinking about sharding or a write buffer, and the design
changes.

## Step 4: size storage and bandwidth

- **Storage** = rows × bytes/row × replication factor × growth headroom.
  10 million tickets × 500 bytes × 3 replicas ≈ 15 GB — trivial. But add
  an audit row per state change and a few years of growth and it's a
  different conversation.
- **Bandwidth** = requests/s × payload size. 10,000 req/s × 4 KB ≈ 40 MB/s
  ≈ 320 Mbps — comfortably within one link, but worth checking before you
  assume it.

## The point is the order of magnitude

You are trying to land on "3 servers" vs "30" vs "300", and to notice when a
number is scary (every request is a write; the payload is 2 MB; it's
cross-region). Precision comes later, from load tests. The estimate exists to
make sure the design you draw is in the right universe.`,
    quiz: [
      {
        question: "A feature will handle 50 million events per day. What's a reasonable peak requests-per-second figure to design against?",
        options: [
          "~580/s — just divide by 86,400",
          "~1,700–2,900/s — average ~580/s, then apply a 3–5x peak factor",
          "50 million/s",
          "You can't estimate without a load test",
        ],
        correctIndex: 1,
        explanation:
          "50,000,000 / 86,400 ≈ 580/s average. Real traffic peaks well above average, so design for 3–5x — roughly 1,700–2,900/s. Using the raw average under-provisions for the times that actually matter.",
      },
      {
        question: "A request does one in-memory lookup (~100 ns) and one cross-continent API call (~120 ms). Where should optimisation effort go?",
        options: [
          "The memory lookup — it runs on every request",
          "The cross-continent call — it dominates wall-clock time by a factor of ~1,000,000",
          "Split evenly; both contribute",
          "Neither; 120 ms is fine",
        ],
        correctIndex: 1,
        explanation:
          "120 ms vs 100 ns is a millionfold difference. The remote round trip is essentially the entire latency budget — cache its result, colocate the services, or remove the hop. Nothing you do to the memory access is measurable next to it.",
      },
      {
        question: "Every one of ~8,000 req/s must be a durable write. Your first instinct is 'one Postgres instance'. Why reconsider?",
        options: [
          "Postgres can't do writes at all under load",
          "A single instance tops out at low thousands of write TPS — 8,000 sustained writes/s needs sharding, batching, or a write buffer",
          "Postgres is read-only by default",
          "8,000 writes/s is trivial for any database",
        ],
        correctIndex: 1,
        explanation:
          "A single relational instance handles low-thousands of write transactions per second. 8,000/s sustained exceeds that, so the estimate itself tells you the design must include partitioning or a queue in front of the writes.",
      },
    ],
  },

  "bottlenecks-and-tradeoffs": {
    content: `## You optimised the wrong tier

Dinner rush is slow, so you triple the app servers. An hour later p99 is
worse and the database is logging "too many connections" for the first time
ever. What happened: the app tier was never the constraint. By adding 3x the
app servers, you created 3x the database connections — and pushed the real
bottleneck, the database, past a limit it had always had room under.

## A system's throughput is set by its tightest constraint

This is the Theory of Constraints, and Amdahl's law is the same idea with
maths: the maximum speedup from parallelising a workload is capped by the
part you *didn't* speed up. If 20% of every request is serialised through one
shared resource (a lock, a single primary database, one partition), then no
amount of app-server scaling takes the system past 5x that resource's
capacity.

Concretely: if the database can serve 2,000 queries/s and each user request
makes one query, the system does ~2,000 req/s no matter how many app servers
you run. More app servers past that point just means more requests *queued*
in front of the database — which is why p99 went **up**.

## Relieving a bottleneck moves it; it doesn't delete it

Every scaling action relocates the constraint:

| You do this | The bottleneck moves to |
|---|---|
| Add app servers | Database connections / query capacity |
| Add read replicas | Replication lag; the primary's write capacity |
| Add a cache | Cache invalidation correctness; the origin on a cache miss storm |
| Shard the database | Cross-shard queries; the rebalancing operation |
| Add a queue | Consumer throughput; queue backlog and staleness |

The work is never "remove the bottleneck" — it's "move the bottleneck to a
place where it's cheaper to widen, and know where it landed."

## Every capacity change is a trade

- More app servers → more DB connections, more deploy surface, more cost.
- More caching → faster reads, but stale-data risk and a nastier failure
  mode when the cache is cold or down.
- A queue → absorbs spikes, but adds latency and a new component that can
  back up.

There is no free scaling move. The question is always "what am I trading,
and is that trade good *here*?"

## How you'd have known before deploying

Measure **saturation at every tier** before changing anything:

- App servers: CPU, request queue depth, thread-pool utilisation.
- Database: active connections vs max, slow-query count, lock wait time,
  IO wait, replication lag.
- Cache: hit ratio, evictions, memory pressure.
- Between tiers: connection-pool wait time.

In the dinner-rush case, the app CPU would have been moderate while the
database's active-connection count sat near its ceiling and lock waits were
climbing. That's the tell: the constraint was the database, and the fix was
connection pooling + a read replica + caching the hot query — not more app
servers.`,
    quiz: [
      {
        question:
          "Tripling the app servers made p99 latency worse and produced 'too many connections' errors from the database. Why?",
        options: [
          "The new servers had a bad build",
          "The database was the real constraint; 3x app servers meant 3x DB connections and more requests queued behind the same DB capacity",
          "Load balancers can't handle that many backends",
          "The app servers are now fighting each other for CPU",
        ],
        correctIndex: 1,
        explanation:
          "Throughput is capped by the tightest resource — here, the database. Adding app servers past that point only increases connection pressure and queueing in front of the DB, which raises the tail.",
      },
      {
        question: "You add read replicas to relieve a read-heavy primary. Where does the bottleneck most likely move?",
        options: [
          "It disappears — reads are now unlimited",
          "To replication lag and the primary's remaining write capacity",
          "To the load balancer",
          "To the application's JSON serialisation",
        ],
        correctIndex: 1,
        explanation:
          "Replicas absorb read load but introduce lag (and the 'read your own write' problem), and every write still goes through the single primary. The constraint relocates; it isn't removed.",
      },
      {
        question: "Before scaling a tier under load, the most useful thing to measure is:",
        options: [
          "Total requests per second across the whole system",
          "Saturation signals per tier — connection counts vs limits, queue depth, IO wait, lock waits — to find which resource is actually at its ceiling",
          "The number of lines of code in the hot path",
          "Average CPU across all machines combined",
        ],
        correctIndex: 1,
        explanation:
          "A single blended number hides which tier is constrained. Per-tier saturation (is *this* resource near *its* limit?) points at the real bottleneck so you widen the right thing.",
      },
    ],
  },

  // ===================================================================
  // LEVEL 2 — NETWORKING & COMMUNICATION
  // ===================================================================
  "how-a-request-travels": {
    content: `## The 200ms budget, itemised

A rider taps "Book" and wants a driver before the screen locks — call it
200ms. Here is where those milliseconds go on a fresh connection over 4G:

| Step | Typical cost (mobile) | Notes |
|---|---|---|
| DNS resolution | 0–100 ms | Free if cached; a full lookup on a cold resolver is expensive |
| TCP handshake | 1 RTT (~40–120 ms) | SYN / SYN-ACK / ACK |
| TLS handshake | 1 RTT in TLS 1.3 (~40–120 ms) | 2 RTT in TLS 1.2 |
| Request upload | a few ms | Small JSON |
| Load balancer → server | <1 ms | Same datacentre |
| Server work (matching + DB) | 20–60 ms | Your actual logic |
| Response download | a few ms | |

On that cold connection you've spent **~120–350 ms on network setup before
your code runs**. The server work — the part you usually optimise — is a
minority of the wall-clock time.

## The round trip is the unit of cost

On a wired connection an RTT is ~1–10 ms; on mobile it's often 40–120 ms and
spikes higher in rain, in a lift, or at a stadium. So the highest-leverage
optimisation is almost always **remove a round trip**, not shave server CPU.

- DNS: one lookup per hostname per TTL window. Cached after that.
- TCP + TLS: one handshake **per connection**, not per request.
- The request/response itself: one RTT of data transfer.

## Which hop to attack first

To cut 80ms, in order of leverage:

1. **Reuse the connection.** Keep-alive / connection pooling means the second
   request onward skips DNS, TCP, and TLS entirely — you go straight to
   "send request". This is the single biggest win and the subject of the
   HTTP-connections lesson.
2. **Terminate TLS at the edge.** A CDN/edge PoP near the user does the
   handshake over a short RTT, then rides a warm long-haul connection to
   your origin.
3. **Collapse server-side calls.** If the matching service and the database
   are two sequential network hops inside your datacentre, that's 1 ms each
   — cheap. If one of them is in another region, it's 50–150 ms — the whole
   budget. Colocate, or cache.
4. **Only then** optimise the handler.

## The mental model

Every request is: *resolve a name → establish a secure channel → exchange
one round trip of data → do the work → send it back.* The first two are
one-time costs you amortise with connection reuse; the last three are
per-request. When a screen feels slow, walk the hops and find the one that
got expensive.`,
    quiz: [
      {
        question: "On a fresh mobile connection, a simple API call takes ~260 ms although the server handler runs in 30 ms. Where did the rest go?",
        options: [
          "The database is slow",
          "Connection setup — DNS + TCP handshake + TLS handshake — each costs roughly one mobile RTT (~40–120 ms)",
          "JSON parsing on the client",
          "The load balancer is overloaded",
        ],
        correctIndex: 1,
        explanation:
          "A cold connection pays DNS, then a TCP round trip, then a TLS round trip before the request is even sent. On mobile that's easily 150–300 ms of pure setup, dwarfing a fast handler.",
      },
      {
        question: "Which change most reliably removes latency from a chatty mobile client hitting the same API repeatedly?",
        options: [
          "Rewrite the handler in a faster language",
          "Reuse one persistent (keep-alive) connection so requests after the first skip DNS, TCP, and TLS",
          "Increase the server's thread pool",
          "Add more app servers",
        ],
        correctIndex: 1,
        explanation:
          "DNS/TCP/TLS are paid once per connection. Keeping the connection open amortises them across many requests — the classic biggest win for repeated calls.",
      },
      {
        question: "A server-side request makes two internal calls: one to a service in the same datacentre (~0.5 ms RTT) and one to a database in another region (~90 ms RTT). What's the priority?",
        options: [
          "Optimise the same-datacentre call; it happens first",
          "Remove or cache the cross-region hop — it is ~180x more expensive and likely the whole latency problem",
          "Parallelise both calls and move on",
          "Neither; 90 ms is acceptable",
        ],
        correctIndex: 1,
        explanation:
          "One cross-region round trip can consume the entire user-facing latency budget. Colocating the services or caching that result matters far more than anything done to the sub-millisecond local call.",
      },
    ],
  },

  "tcp-vs-udp": {
    content: `## Two protocols, opposite promises

On the same congested stadium network during the final:

- The **live video** stutters and drops resolution for a second, then
  recovers. It never shows a corrupted frame.
- The **highlights download** is byte-perfect. When the network was bad, the
  progress bar simply paused, then continued.

That's TCP and UDP making deliberately different trades.

## TCP: reliable, ordered, congestion-controlled

TCP guarantees that every byte you send arrives, exactly once, in order. To
do that it:

- **Retransmits** lost segments. The receiver won't hand byte 1,001 to the
  application until byte 1,000 has arrived — this is **head-of-line
  blocking**.
- **Acknowledges** received data and infers loss from missing ACKs.
- **Backs off** its sending rate when it detects loss (congestion control).

For a file, that's exactly right: a download that's missing 40 bytes in the
middle is useless, so waiting is correct. The cost is that one lost packet
stalls *everything queued behind it* until the retransmit lands — which is
why the download bar pauses.

## UDP: unreliable, unordered, no retransmit

UDP sends datagrams and forgets them. No handshake, no ACKs, no ordering, no
congestion control built in. A lost packet is simply gone; the application
decides what that means.

For live video, that's the right trade: a video frame that's 200 ms late is
worthless — the moment it depicts has already passed on screen. Waiting for
a retransmit would freeze the stream to deliver a frame nobody needs.
Instead the decoder skips it, maybe shows a brief artefact or drops
resolution, and stays in sync with real time.

## The rule

| Property | TCP | UDP |
|---|---|---|
| Lost data | retransmitted (blocks later data) | gone; app decides |
| Order | guaranteed | not guaranteed |
| Congestion control | built in | app's problem |
| Setup | 1-RTT handshake | none |
| Use it for | APIs, web pages, file transfer, anything where every byte matters | live audio/video, games, VoIP, DNS queries, telemetry |

The deciding question: **is stale data worth waiting for?** For a bank
transfer, yes — every byte, in order, or fail. For a live frame, no — drop
it and keep going.

## QUIC / HTTP/3: reliability on top of UDP

TCP's head-of-line blocking hurts even for web traffic: on HTTP/2, many
streams share one TCP connection, so one lost packet stalls *all* of them.
QUIC rebuilds reliable, ordered delivery **per stream** on top of UDP, so a
loss on one stream doesn't block the others. It also folds the transport and
TLS handshakes into one round trip. HTTP/3 is HTTP over QUIC — reliable
delivery, but escaping the specific way TCP blocks.`,
    quiz: [
      {
        question: "Why is dropping a late packet the right behaviour for a live video call but wrong for downloading a document?",
        options: [
          "Video packets are smaller",
          "A video frame that arrives late is useless because its moment has passed; a document is worthless if any bytes are missing, so waiting is correct",
          "UDP is faster than TCP for all payloads",
          "TCP can't carry video at all",
        ],
        correctIndex: 1,
        explanation:
          "Real-time media values timeliness over completeness — a stale frame adds nothing, so skip it and stay in sync. Bulk data values completeness over timeliness — every byte matters, so TCP retransmits and the transfer just waits.",
      },
      {
        question: "What is TCP head-of-line blocking?",
        options: [
          "The load balancer sending all requests to one server",
          "The receiver withholding already-arrived data from the application until an earlier lost segment is retransmitted",
          "A firewall blocking the first packet of each connection",
          "The sender refusing to start until the receiver is ready",
        ],
        correctIndex: 1,
        explanation:
          "TCP delivers bytes strictly in order, so a single lost segment stalls every byte queued behind it until the retransmit arrives — even if that later data is already sitting in the receiver's buffer.",
      },
      {
        question: "What does QUIC (HTTP/3) change relative to HTTP/2 over TCP?",
        options: [
          "It removes encryption to go faster",
          "It provides reliable, ordered delivery per stream on top of UDP, so one lost packet doesn't stall unrelated streams",
          "It makes all traffic unreliable like raw UDP",
          "It only works on private networks",
        ],
        correctIndex: 1,
        explanation:
          "QUIC keeps reliability but scopes ordering to each stream, avoiding TCP's cross-stream head-of-line blocking, and merges transport + TLS setup into one round trip.",
      },
    ],
  },

  "dns-the-phonebook": {
    content: `## Healthy everywhere, unreachable anyway

At 2 AM the page says "site is completely down." You check: load balancer
healthy, every app server responding, database fine, error rate zero. You
load the site yourself and it works. A colleague in another city says it's
dead. The requests that are failing **never reach your infrastructure**, so
none of your monitoring sees them. That's the signature of a DNS problem.

## What DNS does, and where it's cached

DNS turns a name (\`api.example.com\`) into an IP address. A lookup can be
answered from any of several caches on the way:

1. The browser's own cache
2. The operating system's resolver cache
3. Your router / corporate resolver
4. The ISP's recursive resolver
5. Only if all of those miss: the authoritative servers for your domain

Each cached answer carries a **TTL** — how many seconds it may be reused.
Until that TTL expires, that cache keeps handing out the old answer,
regardless of what you've changed upstream.

## A DNS change is not atomic

When you update a record, the new value is authoritative immediately — but
every resolver that cached the old value keeps serving it until *its* copy
expires. With a 3600-second TTL, for up to an hour some users get the new
IP and some get the old one. If the old IP was decommissioned, that fraction
of users gets connection failures while your servers sit idle and green.

This is why the runbook for an IP migration is: **lower the TTL well in
advance** (e.g. to 60s a day before), make the change, wait out the old
TTL, confirm, then raise the TTL back.

## The TTL trade-off

| Low TTL (e.g. 30–60s) | High TTL (e.g. 1–24h) |
|---|---|
| Changes and failovers propagate fast | Changes take hours to fully roll out |
| More lookups → more latency, more load on authoritative servers | Cheap; most lookups served from cache |
| Good for records you may need to move quickly | Good for stable records |

DNS-based failover (health-checked records that swing traffic to another
region) only works if the TTL is low enough that clients notice the swing in
seconds, not hours.

## Why DNS is a top outage cause

DNS sits **before** the request your systems can observe. A bad record, an
expired domain, a misconfigured resolver, or a DDoS on your DNS provider
takes you offline while every internal dashboard stays green. Treat DNS
changes with the same care as a deploy: small steps, low TTL, verify from
multiple networks, and keep the old target alive until caches have drained.`,
    quiz: [
      {
        question: "The load balancer, app servers, and database are all healthy and error rate is zero, yet some users report the site is completely down. What's the most likely cause?",
        options: [
          "A slow database query",
          "A DNS issue — stale cached records point some users at a wrong or dead IP, so their requests never reach your infrastructure",
          "The app servers are out of memory",
          "A bug in the login flow",
        ],
        correctIndex: 1,
        explanation:
          "If failing requests never arrive, your monitoring can't see them. DNS resolves before the request is made, so a bad or stale record produces exactly this 'everything is green but users can't connect' pattern.",
      },
      {
        question: "You change an A record that currently has a TTL of 3600s. What actually happens?",
        options: [
          "All clients switch to the new IP instantly",
          "For up to an hour, resolvers that cached the old value keep returning it, so old and new answers coexist",
          "Nothing until you restart the DNS server",
          "The domain goes down until propagation completes",
        ],
        correctIndex: 1,
        explanation:
          "The new value is authoritative immediately, but cached copies live until their TTL expires. A safe migration lowers the TTL beforehand, makes the change, and waits out the old TTL before decommissioning the old target.",
      },
      {
        question: "You want DNS-based failover to redirect traffic to a backup region within about a minute of an outage. What must be true?",
        options: [
          "The TTL must be high so records are stable",
          "The TTL must be low (tens of seconds) so clients re-resolve quickly after the record changes",
          "Failover works regardless of TTL",
          "You must disable caching on every client",
        ],
        correctIndex: 1,
        explanation:
          "Clients only pick up the swung record after their cached copy expires. A 1-hour TTL means up to an hour of failover delay; tens of seconds is the price of fast DNS failover, paid in extra lookups.",
      },
    ],
  },

  "tls-and-the-handshake": {
    content: `## A shared secret, built in public

A payment request leaves a phone in Pune and crosses a dozen routers, an
ISP, and a cloud network before it reaches the bank. Every hop can read the
bytes. Yet the card number is safe, because before any payment data moves,
the client and server run a **handshake over that same readable wire** that
leaves both holding a key nobody in between could derive.

## What TLS actually gives you

Three properties, not one:

1. **Confidentiality** — eavesdroppers see ciphertext, not content.
2. **Integrity** — tampering in transit is detected and the connection
   fails.
3. **Authenticity** — the client verifies it's really talking to the bank,
   via a **certificate** the bank presents, signed by a Certificate
   Authority the client already trusts.

Encryption without authenticity is close to useless: you'd have a private
channel to an attacker.

## How you agree a secret in front of eavesdroppers

The trick is asymmetric cryptography / Diffie-Hellman. Two parties can
exchange public values in the open and each combine them with a private
value to compute the *same* shared number — while an observer who saw only
the public exchange cannot. That's used **once** to establish a symmetric
session key. Everything after that uses fast symmetric encryption (AES),
which is orders of magnitude cheaper per byte.

Rough shape of a TLS 1.3 handshake:

1. Client → server: "here's my key share and the ciphers I support"
2. Server → client: "here's mine, here's my certificate, and a signature
   proving I hold the private key for it"
3. Both sides derive the session key; the client validates the certificate
   chain up to a trusted root.
4. Encrypted application data flows.

## Why it costs round trips

- **TLS 1.2**: 2 RTT of handshake before the first byte of your request.
- **TLS 1.3**: 1 RTT.
- **Session resumption / 0-RTT**: a client that connected recently can skip
  straight to sending data, at some replay-safety cost for 0-RTT.

On mobile, one RTT is 40–120 ms. That's why **connection reuse is a
performance feature**: the handshake is paid once per connection, so a
pooled or kept-alive connection amortises it across every subsequent
request. Opening a new TLS connection per request (see the HTTP-connections
lesson) means paying this tax over and over.

## What this means for design

- Terminate TLS close to the user (CDN/edge) so the handshake RTT is short,
  then ride warm connections to the origin.
- Keep connections alive; pool server-to-server connections.
- Keep certificates monitored and auto-renewed — an expired cert is a
  self-inflicted outage that looks exactly like "the site is down."`,
    quiz: [
      {
        question: "TLS encrypts the channel. Why is the server's certificate still essential?",
        options: [
          "It makes the handshake faster",
          "It provides authenticity — without verifying identity you might have an encrypted channel straight to an attacker",
          "It compresses the traffic",
          "It's only needed for TLS 1.2",
        ],
        correctIndex: 1,
        explanation:
          "Confidentiality without authenticity is a private line to whoever answered. The CA-signed certificate lets the client confirm it's really talking to the intended server before sending anything sensitive.",
      },
      {
        question: "Why does TLS use asymmetric crypto (or Diffie-Hellman) only during the handshake and symmetric crypto for the actual data?",
        options: [
          "Symmetric crypto is insecure, so it's only used for bulk data",
          "Asymmetric operations are expensive per byte; they're used once to agree a symmetric key, then fast symmetric encryption protects the stream",
          "Asymmetric crypto can't encrypt large messages at all",
          "It's a historical accident with no real reason",
        ],
        correctIndex: 1,
        explanation:
          "Public-key operations are costly. The handshake uses them once to establish a shared session key over the open wire; the rest of the connection uses cheap symmetric crypto (e.g. AES).",
      },
      {
        question: "A service opens a brand-new TLS connection for every outbound API call. What's the main cost?",
        options: [
          "Nothing measurable — TLS setup is free",
          "Each call pays a full handshake (1–2 RTT) before the request; pooling/keep-alive would amortise it across many requests",
          "It uses too much disk",
          "The certificate expires faster",
        ],
        correctIndex: 1,
        explanation:
          "The handshake cost is per connection. Per-call connections pay it every time — on mobile or cross-region that can exceed the request's own latency. A connection pool pays it once and reuses the warm channel.",
      },
    ],
  },

  "http-and-keep-alive": {
    content: `## The CPU graph is high; almost none of it is your code

During the HN spike you profile the web server and find it's spending more
time opening and closing TCP/TLS connections than running handlers. Each
visitor's browser makes ~12 requests, and your config closes the connection
after each one — so you pay the TCP + TLS handshake tax **twelve times per
visitor** instead of once.

## Keep-alive: one connection, many requests

HTTP/1.0 closed the connection after every response. HTTP/1.1 defaults to
**persistent connections** (keep-alive): after a response, the connection
stays open for the next request. One handshake, then dozens of
request/response pairs over the same pipe.

Turning this off (or setting an aggressively short keep-alive timeout) is a
common self-inflicted wound: you convert cheap reused connections back into
expensive fresh ones, and your handshake CPU explodes under load — exactly
the scenario's symptom. Re-enabling keep-alive with a sane timeout is the
single config change that gives most of that CPU back.

## Server-to-server: always pool

An internal service that calls another service should hold a **connection
pool** — a fixed set of pre-established, kept-warm connections — not open a
new one per call. Sizing matters:

- Too small: calls queue waiting for a free connection; latency spikes under
  load.
- Too large: you can exhaust the *callee's* connection limit or its
  file descriptors, and idle connections still cost memory on both sides.

The pool size should be derived from \`concurrency = throughput × latency\`
(Little's Law): 500 req/s at 40 ms each ≈ 20 in flight, so ~20–40
connections, not 2 and not 2,000.

## HTTP/1.1's limit, and what HTTP/2 fixes

On HTTP/1.1 a connection carries **one request at a time**. Browsers work
around this by opening ~6 parallel connections per host — more handshakes,
more server sockets. And within one connection, a slow response blocks the
next request (HTTP-layer head-of-line blocking).

**HTTP/2** multiplexes many concurrent requests (streams) over a **single**
connection: one handshake, no per-connection browser limit, and slow
responses don't block others at the HTTP layer. (A packet loss can still
stall all streams because it's one TCP connection underneath — which is what
HTTP/3 / QUIC addresses.)

## Idle connections aren't free

Every open connection consumes a file descriptor and some kernel + app
memory, even when idle. Under a spike you can run out of file descriptors
purely from idle keep-alive connections. Tune:

- **keep-alive timeout** — how long an idle connection is held (a few
  seconds to tens of seconds).
- **max connections** per worker, and OS \`ulimit -n\`.
- **max requests per connection** before forced close (bounds memory
  leaks).`,
    quiz: [
      {
        question: "Under load, a web server's CPU is dominated by connection setup, not handler code. Each browser makes ~12 requests. What's the fix?",
        options: [
          "Add more app servers",
          "Enable HTTP keep-alive with a sane timeout so each visitor's ~12 requests share one connection and one handshake",
          "Switch the handler to a compiled language",
          "Disable TLS",
        ],
        correctIndex: 1,
        explanation:
          "Without keep-alive, every request pays a fresh TCP+TLS handshake. Persistent connections amortise that setup across all of a visitor's requests — the biggest single win for handshake-bound CPU.",
      },
      {
        question: "A service handles 500 req/s to a downstream, each call taking ~40 ms. Roughly how many pooled connections does it need?",
        options: [
          "1–2; connections are cheap",
          "About 20–40 — concurrency ≈ throughput × latency = 500 × 0.04 = 20 in flight, plus headroom",
          "500 — one per request per second",
          "As many as the OS allows",
        ],
        correctIndex: 1,
        explanation:
          "By Little's Law the number of in-flight calls is throughput × latency ≈ 20. Size the pool near that with some headroom. Too few queues calls; too many can exhaust the callee's limits.",
      },
      {
        question: "What does HTTP/2 change versus HTTP/1.1 for a browser loading many assets from one host?",
        options: [
          "It encrypts the connection for the first time",
          "It multiplexes many concurrent requests over a single connection, removing the ~6-connections-per-host workaround and HTTP-layer head-of-line blocking",
          "It makes each request open its own connection for isolation",
          "It removes the need for a server entirely",
        ],
        correctIndex: 1,
        explanation:
          "HTTP/1.1 carries one request per connection, so browsers open several. HTTP/2 runs many streams over one connection — one handshake, no per-host connection cap, and a slow response no longer blocks the others at the HTTP layer.",
      },
    ],
  },

  "websockets-and-long-polling": {
    content: `## The same traffic, calm or self-DDoS

400 students in one group after a result drops, everyone typing. Your first
version **polled**: each client asked "anything new?" every 2 seconds. That's
200 requests/second from one group, almost all answered "no". Across 10,000
active groups that's 2 million requests/second to deliver mostly nothing.
Switch to a **push** transport and the same activity becomes a trickle: the
server speaks only when there's something to say.

## The three approaches

| Approach | How it works | Cost profile |
|---|---|---|
| **Short polling** | Client requests on a fixed interval | 1 request per interval per client, most empty. Cost = clients × frequency, independent of how much data there is |
| **Long polling** | Client requests; server holds it open until there's data or a timeout, then client immediately re-requests | Far fewer empty responses; still one request cycle per message delivered; holds a connection per waiting client |
| **WebSocket / SSE** | One persistent connection stays open; server pushes messages as they occur | Near-zero overhead when idle; one open connection per client; lowest latency |

**WebSocket** is bidirectional. **SSE (Server-Sent Events)** is
server→client only, over plain HTTP, with automatic reconnection — simpler,
and enough for live scores, notifications, feeds.

## When a persistent connection earns its cost

Push transports aren't free: each open connection holds memory and a slot
against a per-server connection ceiling (often tens to low hundreds of
thousands per node). Use them when:

- Updates are **frequent** (chat, live scores, collaborative editing,
  trading).
- Latency tolerance is **low** (sub-second).
- Fan-out is **high** — many clients care about the same event.

Stick with **polling** when updates are rare or a latency of seconds-to-
minutes is fine (a dashboard that refreshes every 30s, a "new version
available" check). Polling's simplicity — stateless, cache-friendly, no
special infra — is worth a lot when you don't need real-time.

## The fan-out problem push creates

With persistent connections, the 400 members of a group are spread across
many app servers. When one message arrives, every server holding a member of
that group must be told. That needs a **pub/sub layer** (Redis pub/sub,
NATS, a message bus): the ingesting server publishes to a channel; every
server subscribed to that group's channel pushes to its local connections.
Without it, servers can only notify the clients they personally hold.

## Rule of thumb

Start with polling. Move to long-polling when empty responses dominate your
traffic. Move to WebSocket/SSE when you need low-latency, high-frequency
fan-out — and budget for the connection ceiling and a pub/sub backbone when
you do.`,
    quiz: [
      {
        question: "A chat group of 400 uses 2-second short polling. Why does this scale badly?",
        options: [
          "Polling can't carry text messages",
          "It generates ~200 requests/second per group regardless of activity, and almost all responses are empty — cost scales with clients × frequency, not with messages",
          "2 seconds is too fast for any server",
          "Polling requires WebSockets underneath",
        ],
        correctIndex: 1,
        explanation:
          "Short polling pays a request per interval per client whether or not there's data. Multiply across many groups and you spend most of your capacity answering 'nothing new'. Push transports invert this: cost tracks real events.",
      },
      {
        question: "When is short polling still the right choice?",
        options: [
          "Never — always use WebSockets",
          "When updates are infrequent or a latency of seconds-to-minutes is acceptable, so the simplicity (stateless, cache-friendly, no special infra) outweighs the waste",
          "Only for binary data",
          "Only when you have fewer than 10 clients",
        ],
        correctIndex: 1,
        explanation:
          "If you don't need real-time, polling's operational simplicity is a real advantage. Reserve persistent connections for frequent, low-latency, high-fan-out updates.",
      },
      {
        question: "You move a chat app to WebSockets. Members of a group are connected to different app servers. What extra component do you now need?",
        options: [
          "Nothing — each server can already reach all clients",
          "A pub/sub layer so the server that receives a message can notify every server holding a group member, which then pushes to its local connections",
          "A second database",
          "A CDN",
        ],
        correctIndex: 1,
        explanation:
          "A server can only push to connections it personally holds. Delivering a message to a group spread across the fleet requires publishing to a shared channel that every relevant server subscribes to.",
      },
    ],
  },

  // ===================================================================
  // LEVEL 3 — API DESIGN
  // ===================================================================
  "rest-resources-and-verbs": {
    content: `## When the action doesn't fit CRUD

"Book a ride" is a clean \`POST /rides\` — it creates a ride. "Cancel my
ride" is where the team argues, because cancellation isn't create, read,
update, or delete:

- \`DELETE /rides/123\` implies the ride is gone. It isn't — there's a
  cancellation fee, a record for support, a driver to notify, analytics.
- \`POST /rides/123/cancel\` works and is widely used, but puts a verb in
  the URL.

Both ship real products. The useful reframing: **model the thing, not the
remote procedure call.**

## Two good models for a state-changing action

1. **State transition on the resource.** A ride has a \`status\`
   (\`requested\` → \`accepted\` → \`in_progress\` → \`completed\` /
   \`cancelled\`). Cancelling is
   \`PATCH /rides/123 { "status": "cancelled" }\`, and the server enforces
   which transitions are legal (you can't cancel a completed ride). Clean
   when the action is fundamentally "change this field, with rules."

2. **The action as its own resource.** A cancellation *is* an entity — it
   has a time, a reason, a fee, an actor. \`POST /rides/123/cancellations\`
   creates one, returns \`201\` with its representation, and the ride's
   status changes as a side effect. Clean when the action carries data worth
   storing and querying ("show me all cancellations with a fee waived").

\`POST /rides/123/cancel\` is the pragmatic middle — a named action endpoint.
It's fine. Consistency across your API matters more than which of these you
pick.

## Status codes are part of the interface

Each code tells the client something it should act on differently:

| Code | Meaning | Client should |
|---|---|---|
| 200 / 201 / 204 | success (with body / created / no body) | proceed |
| 400 | malformed request | fix the request; do **not** retry unchanged |
| 401 | not authenticated | refresh credentials, re-auth |
| 403 | authenticated but not allowed | stop; show a permissions error |
| 404 | no such resource | stop; the ID is wrong |
| 409 | conflict with current state (e.g. already cancelled) | reconcile, maybe refetch |
| 422 | well-formed but semantically invalid | fix the values |
| 429 | rate limited | back off, honour \`Retry-After\` |
| 5xx | server failed | retry idempotent calls with backoff |

Returning \`200\` with \`{"error": "..."}\` breaks every client's ability to
branch on the status line.

## Design for the client you'll never meet

Third parties and your own future mobile builds consume this API. So:

- Responses should carry enough to **render** without a follow-up call
  (embed the driver's name and photo URL in the ride, don't force
  \`GET /drivers/:id\`).
- Errors should carry enough to **decide** (a stable code, whether it's
  retryable — see the errors lesson).
- Naming, pagination, and error shape should be **identical** across
  endpoints. A consistent boring API beats a clever inconsistent one.`,
    quiz: [
      {
        question: "Which is a sound way to model 'cancel a ride', where the ride still exists with a fee and a record?",
        options: [
          "DELETE /rides/123 — cancelling is a deletion",
          "A state transition (PATCH status to 'cancelled', server enforces legal transitions) or a cancellation sub-resource (POST /rides/123/cancellations)",
          "GET /rides/123/cancel so it can be cached",
          "There is no valid REST way; use GraphQL",
        ],
        correctIndex: 1,
        explanation:
          "DELETE implies the resource is gone. Cancellation is a state change (model it as a transition) or an entity in its own right (model it as a sub-resource). A named action endpoint like POST /rides/123/cancel is also acceptable.",
      },
      {
        question: "An endpoint returns HTTP 200 with body {\"error\": \"invalid card\"} on failure. Why is this a problem?",
        options: [
          "200 responses can't have a body",
          "Clients branch on the status code; a 200 tells every generic client and proxy the call succeeded, so error handling and retries misbehave",
          "The error message is too short",
          "It should be 500, not 400",
        ],
        correctIndex: 1,
        explanation:
          "The status line is machine-readable contract. Signalling failure only in the body forces every consumer to special-case your API and defeats standard client/proxy behaviour. Use an appropriate 4xx/5xx.",
      },
      {
        question: "A client sends a request your server rejects as malformed (HTTP 400). What should the client do?",
        options: [
          "Retry immediately",
          "Retry with exponential backoff",
          "Not retry the unchanged request — a 400 means the client must change something",
          "Escalate to a 500 handler",
        ],
        correctIndex: 2,
        explanation:
          "4xx means the request itself is wrong; retrying it verbatim will fail forever. Retries with backoff are for transient conditions (429, 503, 504) and idempotent 5xx.",
      },
    ],
  },

  "pagination-that-survives-writes": {
    content: `## Page 2 shows a row from page 1

A user scrolls up through a busy group. The API uses \`?page=2&limit=20\` →
\`OFFSET 20 LIMIT 20\`. Between loading page 1 and page 2, 15 new messages
arrived. \`OFFSET 20\` now counts to a *different* row than it did a second
ago — everything shifted down by 15. The user sees a few messages twice and
misses several. They don't report a bug; they just decide the app is janky.

## Why offset pagination corrupts itself

\`OFFSET N\` means "skip N rows *of the current result set*." It has no memory
of what you saw last time. If rows are inserted before your position, the
window slides and you get **duplicates**. If rows are deleted before your
position, the window jumps and you get **gaps**. Under any write traffic,
deep offset paging is unstable by construction.

It's also **slow on deep pages**: the database must generate and count
through N rows to discard them before returning the next page. \`OFFSET
100000 LIMIT 20\` reads 100,020 rows to return 20.

## Cursor (keyset) pagination

Sort by a **stable, unique key** — a monotonic ID, or \`(created_at, id)\`
to break ties — and ask for "rows *after* the last one I saw":

\`\`\`sql
-- first page
SELECT * FROM messages
WHERE group_id = $1
ORDER BY id DESC
LIMIT 20;

-- next page: pass the last id from the previous page as the cursor
SELECT * FROM messages
WHERE group_id = $1 AND id < $cursor
ORDER BY id DESC
LIMIT 20;
\`\`\`

Now inserts and deletes elsewhere don't matter — you're anchored to a
specific row, not a count. And with an index on \`(group_id, id)\` the
database jumps straight to the cursor position; performance is flat
regardless of depth. This is why every large feed (social timelines, chat
history, activity logs) uses cursors.

## Make the cursor opaque

Return the cursor as a base64 token, not a raw \`id\` or timestamp. Clients
then can't build logic on its internal shape, and you're free to change what
it encodes (add a secondary sort key, switch columns) without breaking them.

## What you give up

- **No "jump to page 47."** Cursors are inherently sequential — next/prev,
  not random access. For infinite-scroll feeds that's exactly the access
  pattern anyway.
- **Total counts get awkward.** If you must show "1,204 results", compute it
  separately (and accept it's approximate under writes).

For anything time-ordered and actively written — which is most feeds —
cursor pagination is the default, and offset is the thing you reach for only
on small, static datasets where "go to page N" is a real requirement.`,
    quiz: [
      {
        question: "A chat history API uses OFFSET/LIMIT. Users scrolling back see some messages twice and miss others. Why?",
        options: [
          "The LIMIT is too small",
          "New messages inserted before the current position shift what OFFSET N points to, so the page window slides between requests",
          "The database is corrupt",
          "OFFSET only works on primary keys",
        ],
        correctIndex: 1,
        explanation:
          "OFFSET counts rows in the current result set with no memory of prior pages. Inserts before your position cause duplicates; deletes cause gaps. Under writes, offset paging is unstable.",
      },
      {
        question: "How does cursor (keyset) pagination stay correct while rows are being inserted and deleted?",
        options: [
          "It locks the table during pagination",
          "It anchors to a specific row via a stable sort key ('give me rows after id = X') instead of a positional count, so shifts elsewhere don't move the window",
          "It caches the entire result set on the first request",
          "It disables writes while a user is paging",
        ],
        correctIndex: 1,
        explanation:
          "Keyset pagination asks for rows beyond the last key you saw. That anchor doesn't move when unrelated rows are added or removed, so no duplicates or gaps — and with an index it's also fast at any depth.",
      },
      {
        question: "Why return the pagination cursor as an opaque base64 token rather than a raw timestamp or ID?",
        options: [
          "To encrypt user data",
          "So clients can't build assumptions on its structure, leaving you free to change what it encodes without breaking them",
          "Base64 is faster to parse",
          "It's required by the HTTP spec",
        ],
        correctIndex: 1,
        explanation:
          "An opaque token is an implementation-hiding boundary. If clients parse a raw id/timestamp, you can never change the sort key or add a tie-breaker without a breaking change.",
      },
    ],
  },

  "rate-limiting-basics": {
    content: `## One client, 4,000 req/s, everyone else suffering

Ten minutes into the sale, a single IP is pulling every product price at
4,000 req/s to feed a competitor's price-comparison site. It's crowding real
shoppers off the same servers. You need to throttle that one client hard,
now, without adding latency or a single false positive for three million
humans.

## Token bucket: the workhorse

A bucket holds up to **B** tokens (the burst size) and refills at **R**
tokens per second (the sustained rate). Each request removes one token; if
the bucket is empty, the request is rejected (or queued).

- Allows short bursts up to \`B\` — good, because real traffic is bursty.
- Enforces an average of \`R\` over time.
- Cheap: one counter and a last-refill timestamp per key.

Example: \`R = 100/s, B = 200\`. A client can spike to 200 requests
instantly, then is held to 100/s. The 4,000 req/s scraper drains its bucket
in 50 ms and gets \`429\` for everything after — while a shopper making 3
requests never comes close to the limit.

## Sliding window: smoother edges

A **fixed-window** counter ("max 100 per minute") has an edge bug: a client
can send 100 at 11:00:59 and 100 at 11:01:00 — 200 in two seconds — because
the window resets. A **sliding-window** counter weights the previous
window's count by how much of it still overlaps, smoothing that boundary
burst at the cost of a little more state.

## Where to enforce it

At the **edge** — the API gateway or load balancer — so rejected traffic
never reaches your app servers or database. Rate limiting at the app tier
still burns app capacity on requests you're going to refuse.

**Key** the limit by:

- **User / API key** for authenticated routes — fair per-account limits.
- **IP** (or IP + route) for anonymous traffic — blunt, but it's what you
  have. Watch for shared NATs (a whole office behind one IP).

## Respond so clients can cooperate

Return \`429 Too Many Requests\` with a \`Retry-After\` header. Make the
rejection **cheap and fast** — no database call, minimal work — so an
attacker can't turn your rate limiter into an amplification vector by
forcing expensive denials.

## The distributed catch

If you run ten gateway nodes, each with its own local bucket, the effective
limit is 10x what you configured. Enforcing one global limit needs **shared
state** — typically a Redis counter with atomic increment-and-check, or a
coordinated token allocation. That coordination has its own cost and failure
modes; the Level 12 rate-limiter design lesson works through it.`,
    quiz: [
      {
        question: "You configure token bucket with R = 100/s and B = 300. A client sends a burst of 500 requests instantly. What happens?",
        options: [
          "All 500 are rejected",
          "All 500 are allowed",
          "About 300 are allowed immediately (the burst capacity), then the rest are throttled to 100/s",
          "The bucket refills to 500 to accommodate them",
        ],
        correctIndex: 2,
        explanation:
          "The bucket holds up to B = 300 tokens, so ~300 go through at once; after that the client is limited to the refill rate of 100/s. Token bucket permits bursts up to B while enforcing an average of R.",
      },
      {
        question: "Why enforce rate limits at the API gateway / load balancer rather than inside the application?",
        options: [
          "The gateway has more CPU",
          "So rejected traffic is dropped before it consumes app-server and database capacity",
          "Applications can't return 429",
          "It's the only place you can read the client IP",
        ],
        correctIndex: 1,
        explanation:
          "Limiting at the edge means an abusive client's excess requests never reach your expensive tiers. Enforcing in the app still spends app capacity deciding to reject.",
      },
      {
        question: "You run 8 gateway nodes, each with an independent local token bucket set to 100 req/s per client. What's the real limit a client experiences?",
        options: [
          "100 req/s — the config value",
          "Up to ~800 req/s, because each node enforces its own bucket independently; a true global limit needs shared state (e.g. Redis)",
          "12.5 req/s — the limit is divided across nodes",
          "Unlimited",
        ],
        correctIndex: 1,
        explanation:
          "Independent per-node buckets multiply by the node count. A single global limit requires coordination through shared state, which adds latency and a dependency — the core problem the distributed rate-limiter design addresses.",
      },
    ],
  },

  "api-versioning-without-breaking-clients": {
    content: `## One-fifth of your users will never update

Analytics say 22% of active riders run an app build from 14 months ago.
Some can't update (old OS), some won't. You need to reshape the \`/rides\`
response: \`fare\` becomes an object with a breakdown, \`driver_name\` splits
into \`driver_first_name\` / \`driver_last_name\`. Ship it as a hard
replacement and 22% of riders can't book tomorrow morning.

## The core rule: additive, never destructive

Backwards-compatible changes:

- **Add** a new field to a response. Old clients ignore it.
- **Add** a new optional request field with a safe default.
- **Add** a new endpoint.
- **Add** a new enum value **only if** old clients handle unknown values
  gracefully (many don't — check).

Breaking changes (need a version bump or a migration window):

- **Removing** or **renaming** a field.
- **Changing a field's type** (\`fare\` string → object).
- **Changing the meaning** of an existing field.
- **Making an optional request field required**, or **tightening
  validation**.

So for the fare change: keep \`fare\` populated as it was **and** add
\`fare_breakdown\` as a new object. Keep \`driver_name\` **and** add the
split fields. New clients read the new shape; the 14-month-old build keeps
working untouched. You remove the old fields only after a measured
deprecation window.

## Where the version lives

| Strategy | Looks like | Notes |
|---|---|---|
| URL path | \`/v2/rides\` | Most visible, easiest to route and cache; version is coarse (whole API) |
| Header | \`Accept: application/vnd.api+json; version=2\` | Clean URLs; harder to eyeball; needs proxy/cache awareness of the header |
| Query param | \`/rides?version=2\` | Simple; easy to leave off by accident |

Pick one and be consistent. Most large public APIs use the URL path for
major versions and additive changes within a version for everything else.

## The deprecation discipline

1. **Measure** real usage per client/version before touching anything. You
   cannot deprecate what you can't see.
2. **Announce** with a date. Add a \`Deprecation\` / \`Sunset\` header to
   responses on the old version.
3. **Warn** loudly as the date approaches — dashboards, emails, maybe
   brownouts (short deliberate failures) to surface silent dependents.
4. **Remove** on the date, not before.

## Catch breaks before they ship

**Contract tests** in CI assert the response shape against a recorded
schema. If a code change would remove or retype a field, the test fails in
the pipeline — not in a rider's hands the next morning.`,
    quiz: [
      {
        question: "You must change `fare` from a string to an object, and 22% of clients will never update. What's the compatible approach?",
        options: [
          "Change `fare` to an object and tell users to update",
          "Keep `fare` populated in its old form and add a new `fare_breakdown` object; remove the old field only after a measured deprecation window",
          "Return an error to old clients so they're forced to upgrade",
          "Silently return the object and hope old clients cope",
        ],
        correctIndex: 1,
        explanation:
          "Retyping a field in place is a breaking change. Add the new structure alongside the old, keep both working, measure usage, then sunset the old field on an announced date.",
      },
      {
        question: "Which of these is a safe, backwards-compatible change to a JSON API response?",
        options: [
          "Renaming `user_id` to `userId`",
          "Adding a new `loyalty_tier` field that old clients will simply ignore",
          "Changing `created_at` from a Unix timestamp to an ISO string",
          "Making the previously-optional `currency` field required",
        ],
        correctIndex: 1,
        explanation:
          "Adding a field is additive — existing clients don't read it and are unaffected. Renaming, retyping, or tightening requirements all break clients that depend on the current contract.",
      },
      {
        question: "Before removing a deprecated API version, the essential first step is:",
        options: [
          "Delete it and wait for bug reports",
          "Measure real traffic per client/version so you know who still depends on it, then announce a sunset date and warn",
          "Rename it so callers get a 404",
          "Increase its latency until nobody uses it",
        ],
        correctIndex: 1,
        explanation:
          "You can't safely deprecate what you can't see. Usage telemetry tells you the blast radius; a clear sunset date, deprecation headers, and escalating warnings give dependents time to migrate.",
      },
    ],
  },

  "error-responses-clients-can-act-on": {
    content: `## A client retried a 400 fifty times

An incident trace shows a mobile client hitting an endpoint 50 times in 20
seconds during an outage. The server returned \`400 Bad Request\` every time
— a malformed field that will *never* succeed. But the client's retry logic
only checked "did I get a 2xx?", so it treated the 400 as a transient blip
and kept hammering: draining the user's battery and adding load mid-incident.

Whose fault? Both. The client shouldn't retry a 4xx. But the error response
also didn't give it what it needed to decide.

## What every error response should carry

\`\`\`json
{
  "error": {
    "code": "card_declined",
    "message": "Your card was declined. Try another payment method.",
    "retryable": false,
    "requestId": "req_8f2a19c4"
  }
}
\`\`\`

- **\`code\`** — a stable, machine-readable string. Clients branch on this.
  It never changes wording; \`invalid_email\` stays \`invalid_email\`
  forever.
- **\`message\`** — human-readable, safe to show a user (or safe to log).
  Wording *can* change; nothing branches on it.
- **\`retryable\`** — an explicit boolean so the client doesn't have to
  encode HTTP-status knowledge. Belt and braces alongside the status code.
- **\`requestId\`** — echoes a server-generated ID (also in a response
  header). The user reads it to support; support greps logs for it. This one
  field collapses hours of "can you reproduce it?".

## The retry rule, by status class

| Status | Meaning | Retry? |
|---|---|---|
| 400, 422 | request is malformed / semantically invalid | **No.** It will never succeed unchanged |
| 401 | not authenticated | No — refresh credentials first, then retry once |
| 403 | authenticated, not permitted | **No.** Retrying won't grant permission |
| 404 | no such resource | **No** (usually) |
| 409 | conflict with current state | No — refetch and reconcile |
| 429 | rate limited | **Yes**, after \`Retry-After\` |
| 500, 502, 503, 504 | server-side failure | **Yes** if the operation is idempotent, with exponential backoff + jitter |

## Never parse the message string

The anti-pattern: \`if (error.message.includes("not found"))\`. Message text
is for humans and will change — a copy edit, a translation, a punctuation
fix — and every client that string-matched it breaks silently. Branch on
\`code\`; display \`message\`; log \`requestId\`.

## Make the envelope universal

The same error shape on **every** endpoint is part of the API contract. If
\`/payments\` returns \`{error: {code, message, ...}}\` and \`/rides\`
returns \`{err: "..."}\` and \`/users\` returns a bare string, every consumer
needs three code paths. One envelope, everywhere, documented.`,
    quiz: [
      {
        question: "A client retried an HTTP 400 fifty times during an incident. What should the design have done differently?",
        options: [
          "The server should have returned 200 to stop the retries",
          "The client should not retry 4xx (the request itself is wrong), and the error body should carry an explicit `retryable: false` plus a stable `code`",
          "The server should have rate-limited the client to 1 request",
          "Nothing — 50 retries in 20 seconds is acceptable",
        ],
        correctIndex: 1,
        explanation:
          "4xx means the request must change; retrying it verbatim fails forever. A well-formed error response makes retryability explicit and gives a stable `code` so the client can branch correctly instead of guessing from the status class.",
      },
      {
        question: "Why should clients branch on a `code` field rather than matching text in the `message`?",
        options: [
          "`message` is always null in production",
          "Message wording is for humans and will change (edits, translations); string-matching it breaks clients silently, whereas `code` is a stable contract",
          "`code` is faster to compare",
          "HTTP forbids reading the response body",
        ],
        correctIndex: 1,
        explanation:
          "The message is presentation; the code is contract. Any client that parses message text breaks the day someone fixes a typo or adds a locale.",
      },
      {
        question: "Which response is safe to retry with exponential backoff for an idempotent operation?",
        options: ["400 Bad Request", "403 Forbidden", "409 Conflict", "503 Service Unavailable"],
        correctIndex: 3,
        explanation:
          "5xx (and 429) are transient server-side conditions worth retrying with backoff for idempotent calls. 400/403/409 all mean the client must change something — retrying unchanged won't help.",
      },
    ],
  },
};
