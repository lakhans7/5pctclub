import type { CourseSpec } from "./types";
import { SD_BODIES } from "./system-design-bodies";

/**
 * System Design — Levels 1–12 (PRODUCT_SPEC §12).
 * Every lesson opens with a hook from a recurring world (see WORLDS).
 * Flagship lessons carry full `content`; lessons listed in SD_BODIES have
 * their full body + quiz merged in below; the remainder are still built by
 * the seed from `hook` + `keyIdeas`.
 */
export const systemDesign: CourseSpec = {
  slug: "system-design",
  title: "System Design",
  summary:
    "From the first server that fell over to multi-region architecture — taught through incidents you can picture.",
  modules: [
    // ===================================================================
    // LEVEL 1 — FUNDAMENTALS
    // ===================================================================
    {
      slug: "fundamentals",
      title: "Level 1 · Fundamentals",
      summary:
        "The vocabulary every design conversation assumes you already have: latency, throughput, availability, estimation, bottlenecks.",
      lessons: [
        {
          slug: "what-is-system-design",
          title: "What System Design Actually Is",
          summary:
            "It is not drawing boxes. It is the set of decisions that decide whether tonight's traffic spike is a good memory or a bad one.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "hnFrontPage",
            title: "The HN front page",
            scenario: `You built a side project on a weekend. One Postgres instance,
one web server, a Friday-evening deploy. Monday morning someone posts it to
Hacker News and it climbs to #1.

By 9 AM you have had 50,000 visitors. The site is timing out. The database
that was completely idle yesterday is pinned at 100% CPU. Nothing about your
code changed.`,
            question:
              "Nothing changed except the number of people — so what is the first decision you actually have to make?",
          },
          keyIdeas: [
            "System design is choosing where load goes and what happens when a part fails — not diagram aesthetics.",
            "Almost every scaling problem is one resource hitting a ceiling: CPU, memory, connections, disk I/O, or network.",
            "The right first move is usually to measure which resource is saturated, not to add a cache or a queue on instinct.",
            "'It worked yesterday' is normal: load exposes limits that were always there but never reached.",
          ],
        },
        {
          slug: "latency-vs-throughput",
          title: "Latency, Throughput, and the Number Users Actually Feel",
          summary:
            "Your p50 is 40ms and users still call the app slow. This is why averages lie and tail latency is the real story.",
          difficulty: "BEGINNER",
          estimatedMinutes: 14,
          hook: {
            world: "dinnerRush",
            title: "“It feels slow” with a great average",
            scenario: `It is 8:15 PM. Your food-delivery app's dashboard looks healthy:
average API response time is 45ms, request rate is steady, error rate is near
zero. But the support channel is filling up: "app is laggy", "took forever to
load my cart", "spinner for 10 seconds then it worked."

You pull the numbers again. Mean: 45ms. p95: 380ms. p99: 4.2 seconds. p99.9:
19 seconds. One in a thousand requests is a disaster — and every user makes
hundreds of requests a night.`,
            question:
              "The average says fast, the users say slow. Which number is telling the truth, and why?",
          },
          keyIdeas: [
            "Latency is time per request; throughput is requests per second. They trade off and must be discussed together.",
            "The mean hides the tail. Report percentiles (p50/p95/p99/p99.9) — the tail is what users remember.",
            "A page that makes 100 calls inherits the p99 of the slowest one: tail latency compounds across a request.",
            "Queueing is the usual cause of a bad tail: once utilisation passes ~70–80%, wait time climbs non-linearly.",
            "Fix the tail by removing head-of-line blocking, adding timeouts + hedged requests, and shedding load early.",
          ],
          content: `## The average is the wrong tool

At 8:15 PM your mean response time is 45ms. That number is technically true
and completely useless, because no user experiences the mean. A user
experiences *their* requests — and a single app screen in your delivery app
fires 40–100 API calls to render.

If any one of those calls lands in your p99 (4.2 seconds), the whole screen
waits 4.2 seconds. With 100 calls per screen, the chance that *at least one*
hits the p99 is about \`1 - 0.99^100 ≈ 63%\`. So roughly two out of every
three screen loads feel broken, while your dashboard proudly reports 45ms.

**Report percentiles, always.** p50 tells you the typical case, p95 tells you
what your unlucky users see every session, p99 and p99.9 tell you what your
angriest users see. "Average latency" on a status page is a red flag.

## Latency vs throughput

- **Latency** — how long one request takes. Measured in milliseconds.
- **Throughput** — how many requests you finish per second. Measured in RPS.

They are not the same knob and they fight each other. Batching work raises
throughput (fewer round trips, better cache locality) but raises latency for
the first item in the batch. Adding a queue in front of a slow service
protects throughput but *adds* latency. You cannot optimise one without
stating what you will accept for the other.

## Why the tail goes bad: queueing

Your services are queues. Requests arrive, wait for a worker, get processed.
Queueing theory has one brutal result you need in your bones: as utilisation
\`ρ\` approaches 1, waiting time approaches infinity. Concretely, average wait
scales roughly with \`ρ / (1 - ρ)\`:

| Utilisation | Relative wait time |
|---|---|
| 50% | 1x |
| 70% | 2.3x |
| 90% | 9x |
| 95% | 19x |

At 8 PM your workers hit 92% utilisation. That is why p99 exploded from
"fine" to 4 seconds with no code change — you crossed the knee of the curve.

## What actually fixes a bad tail

1. **Timeouts on every downstream call.** A call with no timeout is a call
   that can hang forever and take a worker with it. Set them aggressively —
   at your p99.9, not your p50.
2. **Hedged requests.** For read-only calls, if the first attempt hasn't
   answered by p95, fire a second one to another replica and take whichever
   returns first. Google's Dapper work showed this cuts the tail hard for a
   few percent extra load.
3. **Remove head-of-line blocking.** One slow request should not hold up the
   ten behind it. Separate pools for slow and fast work (see bulkheads,
   Level 7).
4. **Load-shed early.** At 92% utilisation, returning a fast \`503\` to 5% of
   traffic keeps the other 95% fast. A slow answer for everyone is worse
   than a quick "try again" for a few.

## Back to the dinner rush

The app didn't get slow because the code changed. It got slow because 8 PM
pushed worker utilisation past 90%, the queue grew, and the tail — which was
always there — became the common case. The dashboard's mean never noticed.
Your users noticed immediately.`,
          quiz: [
            {
              question:
                "A screen makes 50 independent API calls. Each call has a 1% chance of taking >2s. Roughly how often does the screen have at least one >2s call?",
              options: ["1%", "About 40%", "About 2%", "50%"],
              correctIndex: 1,
              explanation:
                "1 - 0.99^50 ≈ 0.39. Tail latency compounds across the calls that make up one screen, which is why per-call p99 matters so much.",
            },
            {
              question:
                "Worker utilisation rises from 70% to 90%. What happens to average queue wait time?",
              options: [
                "It rises a little, roughly linearly",
                "It roughly quadruples (the ρ/(1-ρ) knee)",
                "It stays flat until 100%",
                "It falls — more workers are busy so throughput is higher",
              ],
              correctIndex: 1,
              explanation:
                "Wait time scales with ρ/(1-ρ): 0.7/0.3 ≈ 2.3 vs 0.9/0.1 = 9. Crossing ~80% utilisation is where tails go bad.",
            },
          ],
        },
        {
          slug: "availability-and-the-nines",
          title: "The Nines: What “99.9%” Costs and When to Stop",
          summary:
            "Every nine you add multiplies cost and complexity. Here is how to pick the right number instead of defaulting to 'as high as possible'.",
          difficulty: "BEGINNER",
          estimatedMinutes: 11,
          hook: {
            world: "thePage",
            title: "“Why aren't we four nines?”",
            scenario: `In the incident review, someone from leadership asks why the
learning platform isn't "four nines like the big companies." The honest
answer nobody wants to say out loud: four nines means 52 minutes of downtime
per year, total, including deploys, cloud-provider blips, and that certificate
that expired last March.

Your current target is 99.5% — about 3.6 hours a month. For self-paced
courses that people watch on their commute, is the jump to 99.99% — roughly
10x the infrastructure and on-call load — actually worth it?`,
            question:
              "How do you decide how many nines you need, instead of chasing 'as many as possible'?",
          },
          keyIdeas: [
            "99% = 3.65 days/yr down. 99.9% = 8.8 hrs. 99.99% = 52 min. 99.999% = 5 min. Each nine is ~10x harder.",
            "Availability of a chain = product of the parts. Ten 99.9% services in series ≈ 99% end-to-end.",
            "Redundancy adds nines (parallel paths multiply the failure probabilities, not the successes).",
            "Pick the target from user impact and revenue per minute, then let it drive the architecture — not the reverse.",
            "Most 'downtime' is planned changes and dependency failures, not hardware. Deploy safety buys more nines than bigger servers.",
          ],
        },
        {
          slug: "back-of-envelope-estimation",
          title: "Back-of-the-Envelope: Sizing Before You Design",
          summary:
            "Two million requests in ten minutes — is that 5 servers or 500? Learn the handful of numbers that let you answer in your head.",
          difficulty: "BEGINNER",
          estimatedMinutes: 12,
          hook: {
            world: "ticketDrop",
            title: "Sizing the ticket drop",
            scenario: `Tickets go live at 10:00 AM. Marketing expects two million
people in the first ten minutes. Before you draw a single box, your lead asks:
"Roughly how much do we need to provision? Give me a number in two minutes."

You cannot design capacity you haven't estimated. Two million requests over
ten minutes is ~3,300 requests/second average, with a peak maybe 3x that.
Each request might touch 4KB of data. Is that a laptop or a fleet?`,
            question:
              "What are the few numbers you should have memorised so you can size a system in your head?",
          },
          keyIdeas: [
            "Convert everything to per-second first: X per day ÷ 86,400; assume peak is 2–5x average.",
            "Know the latency ladder: memory ~100ns, SSD read ~100µs, intra-DC round trip ~500µs, cross-region ~50–150ms.",
            "One modern core does ~10k–50k simple requests/sec if they don't hit disk; a single Postgres does low-thousands of write TPS.",
            "Storage: rows × bytes/row × replication × growth factor. Bandwidth: RPS × payload size.",
            "The goal is the right order of magnitude (is it 3 servers or 300?), not a precise number.",
          ],
        },
        {
          slug: "bottlenecks-and-tradeoffs",
          title: "Where the Bottleneck Moves When You “Fix” It",
          summary:
            "You added servers and the system got slower. This lesson is about how a bottleneck relocates rather than disappears.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "dinnerRush",
            title: "More servers, slower app",
            scenario: `The app is slow at dinner rush, so you triple the number of
application servers. Deploy goes out at 7 PM. By 8 PM it is *worse* — p99 is
up, and now the database is throwing "too many connections" errors it never
threw before.

You added capacity to the layer that wasn't the problem, and in doing so you
pushed 3x the connection load onto the layer that was.`,
            question:
              "If adding servers made it worse, where was the real limit — and how would you have known before deploying?",
          },
          keyIdeas: [
            "A system's throughput is set by its single tightest constraint (Theory of Constraints / Amdahl's law).",
            "Relieving the bottleneck moves it somewhere else — often to a shared resource like the database or a lock.",
            "Every capacity change is a trade-off: more app servers = more DB connections, more cache = more invalidation risk.",
            "Find the constraint by measuring saturation (queue depth, connection count, CPU, IO wait) at each tier before changing anything.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 2 — NETWORKING
    // ===================================================================
    {
      slug: "networking",
      title: "Level 2 · Networking & Communication",
      summary:
        "What actually happens between a tap and a response: DNS, TCP/UDP, TLS, HTTP connections, and real-time transports.",
      lessons: [
        {
          slug: "how-a-request-travels",
          title: "Anatomy of a Request: Where 200ms Goes",
          summary:
            "Tap 'Book' and 200ms later you have a driver. Follow every hop those milliseconds are spent on.",
          difficulty: "BEGINNER",
          estimatedMinutes: 12,
          hook: {
            world: "rideHailing",
            title: "The 200ms between tap and driver",
            scenario: `A rider taps "Book" and expects a driver assigned before they
can lock their phone. That is a ~200ms budget. In that window: the phone
resolves your API hostname, opens (or reuses) a TCP connection, completes a
TLS handshake if it's new, sends the HTTP request over the mobile network,
your load balancer picks a server, the server calls the matching service and
a database, and the response travels all the way back.

Every one of those steps has a cost, and on a rainy evening on a 4G network,
some of them cost a lot more than you think.`,
            question:
              "If you had to cut 80ms out of that path, which hop would you attack first?",
          },
          keyIdeas: [
            "The path: DNS → TCP handshake (1 RTT) → TLS handshake (1–2 RTT) → request → server work → response.",
            "On mobile, RTT is often 40–120ms, so every avoidable round trip is the easy win — reuse connections.",
            "DNS and TLS costs are paid once per connection; connection pooling / keep-alive amortises them.",
            "Server work is usually a small slice of wall-clock time for a fast endpoint — the network dominates.",
          ],
        },
        {
          slug: "tcp-vs-udp",
          title: "TCP vs UDP: Why Your Video Call Stutters but Never Corrupts",
          summary:
            "One protocol guarantees delivery and order; the other guarantees neither — on purpose. When you want which.",
          difficulty: "BEGINNER",
          estimatedMinutes: 11,
          hook: {
            world: "streamingNight",
            title: "Stutter vs corruption",
            scenario: `During the final, two things are happening on the same network.
The live video feed occasionally stutters or drops to a lower resolution for
a second, then recovers. Meanwhile, the highlights clip a user downloaded is
byte-perfect — it either arrived complete or the download bar just waited.

Same congested network, two completely different behaviours. That is TCP and
UDP making opposite promises.`,
            question:
              "Why is 'drop the late packet and move on' the right choice for live video but catastrophic for a file?",
          },
          keyIdeas: [
            "TCP: reliable, ordered, congestion-controlled — retransmits lost data, so late data blocks everything after it.",
            "UDP: unreliable, unordered, no retransmit — a lost packet is simply gone; the app decides what to do.",
            "Real-time media (calls, live video, games) prefers UDP: a 200ms-old frame is useless, so don't wait for it.",
            "Bulk transfer, APIs, anything where every byte matters uses TCP (and HTTP/1.1, HTTP/2 on top of it).",
            "QUIC/HTTP3 is reliable delivery built on UDP to escape TCP head-of-line blocking.",
          ],
        },
        {
          slug: "dns-the-phonebook",
          title: "DNS: How Everything Can Be Up and Users Still Get Nothing",
          summary:
            "Your servers are healthy, your dashboards are green, and the site is 'down'. DNS is where that paradox lives.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "thePage",
            title: "“The site is down” — but it isn't",
            scenario: `Your phone lights up at 2 AM: "site is completely down." You
check: load balancer healthy, all app servers responding, database fine,
error rate zero. You open the site yourself — it loads.

Then a colleague in another city says it's dead for them. Turns out a DNS
change from yesterday propagated to some resolvers and not others, and a
stale record is pointing a fraction of users at an IP that was
decommissioned last week.`,
            question:
              "How can a system be perfectly healthy and still be unreachable for a chunk of the internet?",
          },
          keyIdeas: [
            "DNS translates names to IPs and is cached at many layers (OS, resolver, ISP) governed by the record's TTL.",
            "A DNS change is not atomic — it rolls out over the TTL window, so old and new answers coexist.",
            "Low TTLs make changes fast but add lookup latency and load; high TTLs are cheap but slow to correct.",
            "DNS is a common outage cause precisely because it sits before your monitoring can see the request.",
          ],
        },
        {
          slug: "tls-and-the-handshake",
          title: "TLS: Agreeing on a Secret Over a Wire Everyone Can Read",
          summary:
            "The mechanics of the handshake, why it costs round trips, and what session resumption buys you.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "paymentsRail",
            title: "A secret in public",
            scenario: `A payment request leaves a phone in Pune and travels through
a dozen routers, an ISP, and a cloud provider's network before it reaches the
bank's API. Every one of those hops can read what passes through it.

Yet the card number is safe. Before any payment data moves, the phone and the
server run a handshake — over that same readable wire — that leaves them both
holding a shared key nobody in between could compute.`,
            question:
              "How do two parties who have never met establish a shared secret in front of eavesdroppers?",
          },
          keyIdeas: [
            "TLS gives confidentiality, integrity, and server authenticity (via certificates signed by a trusted CA).",
            "The handshake uses asymmetric crypto (or Diffie-Hellman) once to agree a symmetric key, then fast symmetric crypto for the data.",
            "TLS 1.3 handshake is 1 RTT; session resumption / 0-RTT removes even that for repeat connections.",
            "Handshake cost is why connection reuse matters — you pay it once per connection, not once per request.",
          ],
        },
        {
          slug: "http-and-keep-alive",
          title: "HTTP Connections: Stop Paying the Setup Cost Every Request",
          summary:
            "Keep-alive, connection pools, HTTP/2 multiplexing — how to stop your server drowning in idle connection churn.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 11,
          hook: {
            world: "hnFrontPage",
            title: "Busy doing nothing",
            scenario: `The HN spike is on. You profile the web server and find it is
spending more time opening and closing TCP/TLS connections than running your
actual handler code. Each visitor's browser makes a dozen requests and, with
your current config, tears down the connection after each one — so you pay
the handshake tax twelve times per visitor.

The CPU graph is high, but almost none of it is your business logic.`,
            question:
              "Where is all that CPU going, and what single config change gives most of it back?",
          },
          keyIdeas: [
            "Without keep-alive, every request pays TCP + TLS setup; with it, one connection serves many requests.",
            "Server-to-server calls should always go through a connection pool, sized deliberately, not opened per call.",
            "HTTP/2 multiplexes many requests over one connection, removing HTTP/1.1's per-connection limit and head-of-line blocking at the HTTP layer.",
            "Idle connections still cost memory and file descriptors — tune keep-alive timeouts and max connections.",
          ],
        },
        {
          slug: "websockets-and-long-polling",
          title: "Real-Time Without Hammering: WebSockets vs Polling",
          summary:
            "400 people typing in one group. The difference between a push transport and polling is the difference between calm and a DDoS on yourself.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "groupChat",
            title: "400 people, one group, everyone typing",
            scenario: `A board exam result just dropped. In the class group of 400
students, everyone is typing at once. Your first version polled: each client
asked "anything new?" every 2 seconds. That is 200 requests/second from one
group, almost all of them answered with "no". Multiply by 10,000 active
groups and your servers are melting to deliver mostly nothing.

You switch to a push transport and the same traffic becomes a trickle:
servers speak only when there is something to say.`,
            question:
              "When is a persistent connection worth its cost, and when is polling actually fine?",
          },
          keyIdeas: [
            "Polling wastes a request per interval per client; most return empty. Cost scales with clients × frequency.",
            "Long-polling holds the request open until there's data — fewer empty responses, still one connection per message cycle.",
            "WebSockets / SSE keep one connection open and push — best for high-frequency, low-latency fan-out like chat and live scores.",
            "Persistent connections cost memory and a connection-count ceiling per server; you need a way to broadcast across servers (pub/sub).",
            "If updates are rare or latency tolerance is high (minutes), simple polling is the pragmatic choice.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 3 — API DESIGN
    // ===================================================================
    {
      slug: "api-design",
      title: "Level 3 · API Design",
      summary:
        "Designing interfaces other people build on: resources, idempotency, pagination, rate limits, versioning, errors.",
      lessons: [
        {
          slug: "rest-resources-and-verbs",
          title: "REST: Nouns, Verbs, and Why “Cancel” Is Hard",
          summary:
            "Modelling actions as resources, choosing status codes that mean something, and designing for the client you can't see.",
          difficulty: "BEGINNER",
          estimatedMinutes: 11,
          hook: {
            world: "rideHailing",
            title: "Is “cancel my ride” a DELETE?",
            scenario: `You are designing the ride API. "Book a ride" is clearly a
POST that creates a ride. But "cancel my ride" is where the team argues for
an hour. Is it \`DELETE /rides/123\`? The ride still exists — it has a
cancellation fee, a record, a driver who needs to be told. Is it
\`POST /rides/123/cancel\`? Now you have a verb in your URL and the REST
purists are unhappy.

Meanwhile the mobile team just needs something that works offline-first and
is safe to retry.`,
            question:
              "How do you model an action that changes state but doesn't fit create/read/update/delete?",
          },
          keyIdeas: [
            "Model the thing, not the RPC: a cancellation is often its own resource or a state transition, not a DELETE.",
            "Status codes are an API: 200/201/204 vs 400/401/403/404/409/422/429 each tell the client something specific.",
            "Design responses for clients you'll never meet — include enough for them to render and to decide on retry.",
            "Consistency across endpoints (naming, errors, pagination) matters more than winning a REST purity debate.",
          ],
        },
        {
          slug: "idempotency-in-payments",
          title: "Idempotency in Payment Systems",
          summary:
            "How to charge a card exactly once, even under retries and double-clicks.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 15,
          hook: {
            world: "ticketDrop",
            title: "Justin Bieber's Ticket Drop",
            scenario: `Tickets for the show go live at 10:00 AM sharp.

Two million fans are refreshing the page. At 10:00:00, they all click "Buy"
within the same few seconds. The payment API gets hammered — and under
that load, two things happen constantly:

1. A fan's request times out on their end (the page just spins), so they
   click "Buy" again. Their first request is still processing on the
   server — it didn't actually fail.
2. The payment gateway itself times out talking to the bank, so *your*
   backend retries the charge automatically, assuming it "didn't go
   through."

In both cases, the same purchase intent now exists as two (or more)
in-flight requests. Without a safeguard, that fan gets charged twice for
one ticket — and your support queue fills up with chargebacks by 10:05.`,
            question:
              "Two million fans click 'Buy' in the same second. How do you guarantee each one is charged exactly once?",
          },
          keyIdeas: [
            "A timeout is not a failure signal: the request may have succeeded and only the response was lost.",
            "The client generates one idempotency key per purchase intent; every retry reuses it.",
            "The server stores key → result and returns the stored result on any repeat, instead of re-charging.",
            "The key store must be shared across servers and claimed atomically (unique constraint or SET NX).",
            "Idempotency keys solve 'same intent retried'; distributed locks / atomic decrements solve 'different intents racing'.",
          ],
          content: `## The double-charge problem

A retry is supposed to be safe — "try the operation again if you're not
sure it worked." But a payment charge is not naturally safe to repeat:
running it twice means charging the fan twice. The network doesn't know
the difference between "my request never arrived" and "my request arrived,
succeeded, but the response got lost on the way back to me." From the
client's point of view, both look identical: no response. So it retries.
That's the overlap — two requests for one intent.

## Idempotency keys

The fix: the client generates a unique **idempotency key** for each
*purchase intent* (not per request-attempt) — typically a UUID created the
moment the fan clicks "Buy." Every retry of that same purchase reuses the
same key.

The server keeps a record of idempotency keys it has seen, alongside the
result of processing them:

- First time it sees a key: process the charge, store the result against
  that key.
- Sees the *same* key again (a retry): don't charge again — return the
  stored result from the first attempt.

This turns "charge this card" from an operation that's dangerous to repeat
into one that's safe to repeat as many times as the network requires.

## Where the record has to live

The idempotency record can't just live in memory on one server — if the
retry lands on a *different* server (very likely, behind a load balancer
under this kind of load), that server has never seen the key and would
process the charge again. The record has to live somewhere every server
can check: a shared database or a distributed cache like Redis, written
with a strong enough consistency guarantee that two near-simultaneous
requests with the same key can't both "win" and both charge the card.

That's usually done with a unique constraint or a compare-and-set (CAS)
write: the *first* request to insert a given key succeeds; the second
fails the insert and instead reads back the first attempt's result.

## Distributed locks as a complementary tool

Idempotency keys solve "the same intent, retried." A related but different
problem is "two different intents, racing over the same resource" — e.g.
the last ticket in inventory, being bought by two fans in the same
millisecond. That's solved with a **distributed lock** or an atomic
decrement in the database (\`UPDATE inventory SET count = count - 1 WHERE
count > 0\`), so only one of the two requests actually succeeds in
reserving the seat, and the other gets a clean "sold out" instead of also
succeeding and overselling the show.

## Bringing it back to the ticket drop

At 10:00:00, two million retrying, double-clicking requests hit the
payment API. Each purchase intent carries an idempotency key generated
once, client-side. The payment service checks that key against a
shared store before charging anything — first attempt processes and
charges, every retry after it just returns the same result, no card is
charged twice. Ticket inventory is decremented atomically so two fans
can't both win the same seat. That's "how we avoid payments overlap,"
end to end.`,
          quiz: [
            {
              question:
                "A fan's checkout request times out and their browser automatically retries with the same idempotency key. What should the server do?",
              options: [
                "Charge the card again — the first attempt failed",
                "Look up the key, and return the result of the original attempt without charging again",
                "Reject the retry entirely",
              ],
              correctIndex: 1,
              explanation:
                "A timeout doesn't mean the first attempt failed — it may have succeeded. Idempotency keys let the server return the original result safely instead of guessing.",
            },
          ],
        },
        {
          slug: "pagination-that-survives-writes",
          title: "Pagination That Doesn't Skip or Repeat Rows",
          summary:
            "Offset pagination breaks the moment data is being written. Cursor pagination and why feeds use it.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "groupChat",
            title: "Page 2 shows a row from page 1",
            scenario: `A user scrolls up through a busy group to read what they
missed. Your API uses \`?page=2&limit=20\` → \`OFFSET 20 LIMIT 20\`. But
between them loading page 1 and page 2, 15 new messages arrived. Now
"OFFSET 20" points at a different row than it did a second ago. The user
sees three messages twice and misses five entirely.

They don't file a bug. They just quietly decide your app is janky.`,
            question:
              "Why does offset pagination corrupt itself under writes, and what do you use instead?",
          },
          keyIdeas: [
            "OFFSET N counts from the current state of the table; inserts/deletes shift what N points to.",
            "Cursor (keyset) pagination sorts by a stable key and asks for 'rows after <last-seen key>' — immune to shifts.",
            "Cursors also scale better: no scanning-and-discarding N rows on deep pages.",
            "Expose the cursor as an opaque token so clients don't build assumptions on its shape.",
          ],
        },
        {
          slug: "rate-limiting-basics",
          title: "Rate Limiting: Slow the Abuser, Spare the Crowd",
          summary:
            "Token bucket, sliding window, and where to enforce limits so one script doesn't degrade three million real users.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "flashSale",
            title: "One script, every price",
            scenario: `Ten minutes into the sale, one client IP is making 4,000
requests/second — a scraper pulling every product price to feed a competitor's
"cheapest deal" site. It is crowding out real shoppers on the same servers.

You need to throttle that one client hard, right now, without adding a
millisecond of latency or a single false positive for the three million
humans trying to buy a phone.`,
            question:
              "How do you enforce 'this client gets 100 req/s, everyone else is untouched' cheaply and instantly?",
          },
          keyIdeas: [
            "Token bucket: refill R tokens/sec up to burst B; each request spends one; empty = reject/queue. Simple and allows bursts.",
            "Sliding-window counters give smoother limits without the fixed-window edge burst.",
            "Enforce at the edge (gateway/LB) so rejected traffic never reaches app servers; key by user for auth'd routes, IP for anon.",
            "Return 429 with Retry-After; make the denial cheap and fast so it can't be used as an amplification vector.",
            "Distributed limits need shared state (Redis) — see Level 12's rate limiter design for the coordination problem.",
          ],
        },
        {
          slug: "api-versioning-without-breaking-clients",
          title: "Changing an API Without Bricking Last Year's App",
          summary:
            "Additive change, versioning strategies, and the discipline of never removing a field clients might still read.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "rideHailing",
            title: "The users who never update",
            scenario: `Analytics say 22% of active riders are on an app build from
14 months ago. They will never update — some can't, some won't. You need to
restructure the \`/rides\` response: \`fare\` becomes an object with
breakdown, \`driver_name\` splits into first/last.

Ship it wrong and one-fifth of your riders can't book a cab tomorrow
morning.`,
            question:
              "You must change the response shape. How do you do it without a flag day?",
          },
          keyIdeas: [
            "Prefer additive changes: add new fields, keep old ones populated. Never repurpose or remove a field in place.",
            "Version via URL (/v2), header, or media type — pick one and hold the old version for a documented deprecation window.",
            "Measure real client usage before deprecating anything; sunset with warnings, dashboards, and a hard date.",
            "Contract tests catch breaking changes in CI before they reach a client.",
          ],
        },
        {
          slug: "error-responses-clients-can-act-on",
          title: "Errors Clients Can Actually Handle",
          summary:
            "A stable error code, a human message, a retryable flag, a request ID. Why parsing error strings is a bug.",
          difficulty: "BEGINNER",
          estimatedMinutes: 9,
          hook: {
            world: "thePage",
            title: "The client retried a 400 fifty times",
            scenario: `An incident trace shows a mobile client hammering an endpoint
50 times in 20 seconds. The server returned \`400 Bad Request\` every time —
a malformed field that will never succeed. But the client's retry logic only
checked "did I get a 2xx?", so it treated the 400 like a network blip and
kept going, draining the user's battery and adding load during an incident.`,
            question:
              "Whose fault is the retry storm — and what should the error response have told the client?",
          },
          keyIdeas: [
            "Every error: a stable machine `code`, a human `message`, a `requestId`, and whether it is `retryable`.",
            "Clients branch on `code` and `retryable`, display `message`, log `requestId` — never parse message text.",
            "4xx = client must change something (don't retry); 429/503/504 = transient (retry with backoff).",
            "A consistent error envelope across every endpoint is part of the API contract, not an afterthought.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 4 — LOAD BALANCING
    // ===================================================================
    {
      slug: "load-balancing",
      title: "Level 4 · Load Balancing",
      summary:
        "Spreading traffic across a fleet: L4 vs L7, algorithms, health checks, and not becoming the bottleneck yourself.",
      lessons: [
        {
          slug: "load-balancing",
          title: "Load Balancing",
          summary:
            "Why one server is never enough, and how traffic gets shared without anyone noticing.",
          difficulty: "BEGINNER",
          estimatedMinutes: 15,
          hook: {
            world: "flashSale",
            title: "Big Billion Days Sale",
            scenario: `It's 12:00 AM. Big Billion Days just started.

In the next sixty seconds, three million people open the app at the same
moment to grab a phone at 70% off. Your normal traffic is 5,000 requests
per second. It just became 50,000.

One server — however powerful — has a ceiling on how many connections,
how much CPU, and how much memory it can hand out at once. Push past that
ceiling and requests start queueing, then timing out, then failing outright.
Customers see a spinner, then an error, then they leave.

The site did not add a faster server at midnight. It added *more* servers,
and something in front of them decided which server each request should go
to. That "something" is a load balancer — and everything in this lesson is
about how it makes that decision correctly, fast, and without becoming the
next bottleneck itself.`,
            question:
              "How does an e-commerce site take 10x its normal traffic in sixty seconds without falling over?",
          },
          keyIdeas: [
            "A single server has hard ceilings (CPU, memory, connections, IO); scaling out means many identical servers behind a distributor.",
            "L4 routes on IP/port (fast, content-blind); L7 reads the HTTP request and can route by path, header, cookie.",
            "Algorithms: round robin (equal servers), least connections (uneven request cost), consistent hashing (session/cache affinity).",
            "Health checks pull unhealthy servers out of rotation automatically; the user's next request just lands elsewhere.",
            "The load balancer itself must be redundant, or you've just moved the single point of failure.",
          ],
          content: `## Why load balancers exist

A single server has a hard capacity limit — CPU, memory, open connections,
disk I/O. During Big Billion Days, demand blows past any one server's
ceiling in seconds. The fix is horizontal: run many identical servers
behind a component that spreads incoming requests across them.

That component is the **load balancer**. It sits between your users and
your fleet of servers, and for every request it answers one question:
*which server should handle this one?*

## L4 vs L7

- **L4 (transport layer)**: routes based on IP and port, without looking at
  the request content. Fast, cheap, but "dumb" — it can't route
  \`/checkout\` differently from \`/search\`.
- **L7 (application layer)**: reads the actual HTTP request — path,
  headers, cookies — and can route \`/checkout\` to a beefier pool of
  servers than \`/product-listing\`. More flexible, slightly more overhead.

During the sale, most platforms use L7 so that checkout — the path that
makes money — can be isolated and protected even if browsing traffic
spikes harder.

## How the load balancer picks a server

- **Round robin** — server 1, then 2, then 3, then back to 1. Simple, and
  fine when every server is equally powerful and every request is equally
  cheap.
- **Least connections** — send the request to whichever server currently
  has the fewest open connections. Better when some requests (like
  checkout) take much longer than others (like browsing).
- **Consistent hashing** — route based on a hash of something like user ID,
  so the same user tends to land on the same server. Useful when a server
  holds something in memory (like a shopping cart) that you don't want to
  re-fetch on every request.

## Health checks and failover

At 3x normal load, some servers *will* struggle — high CPU, slow disk,
occasional crashes. The load balancer pings each server on a short
interval (a **health check**). A server that stops responding, or responds
too slowly, gets pulled out of rotation immediately. When it recovers, it's
added back. Users never see the failure — their next request just lands on
a healthy server.

## The load balancer as a single point of failure

Here's the trap: if there's only *one* load balancer, you've just moved
the bottleneck, not removed it. Production systems run load balancers in
pairs (or more), often behind a DNS-level or cloud-provider-level layer
that itself distributes traffic across load balancer instances — so there
is no single choke point anywhere in the path from user to server.

## Bringing it back to Big Billion Days

At midnight, the platform didn't scramble to build faster hardware. It
already had the fleet sized (or auto-scaled) for the expected spike, a
load balancer routing checkout traffic to a dedicated pool with least
connections, health checks pulling out any server that started throwing
errors under load, and no single load balancer instance that could itself
become the new bottleneck. That's the whole lesson, applied.`,
          quiz: [
            {
              question:
                "During a flash sale, checkout requests are slow but browsing is fast. Which load balancing strategy handles this best?",
              options: ["Round robin", "Least connections", "Random selection"],
              correctIndex: 1,
              explanation:
                "Least connections accounts for servers already tied up with slow requests (like checkout), instead of blindly cycling through servers regardless of how busy they are.",
            },
          ],
        },
        {
          slug: "l4-vs-l7",
          title: "L4 vs L7: Protecting Checkout While Browsing Burns",
          summary:
            "Content-aware routing lets you isolate the requests that make money from the requests that don't.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "flashSale",
            title: "Save the checkout, sacrifice the search",
            scenario: `Fifteen minutes into the sale, search traffic is 40x normal
and checkout is 8x normal. Something has to give. The business call is easy:
a slow search is annoying, a failed checkout is lost revenue and a lost
customer. So you want search requests to degrade first and checkout to stay
fast no matter what.

Your L4 load balancer can't tell them apart — it only sees IPs and ports.`,
            question:
              "How do you route \`/checkout\` to a protected pool while \`/search\` takes the damage?",
          },
          keyIdeas: [
            "L4 (transport) is fast and content-blind; L7 (application) parses HTTP and routes on path/host/header/cookie.",
            "L7 enables per-route pools, per-route rate limits, canary routing, and header-based A/B — at a small CPU cost.",
            "Common pattern: L4 for raw throughput at the edge, L7 behind it for smart routing.",
            "Isolating critical paths into their own pool is a cheap, high-leverage resilience move.",
          ],
        },
        {
          slug: "health-checks-and-failover",
          title: "Health Checks: Stop Sending Traffic to a Server That's “Up”",
          summary:
            "Liveness vs readiness, why a passing TCP check isn't enough, and how bad nodes get evicted fast.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "dinnerRush",
            title: "One bad node, one-eighth of the orders",
            scenario: `You run 8 app servers behind a load balancer. At 8 PM, one of
them has a wedged database connection pool — it accepts requests, then hangs
for 30 seconds and returns 500s. The load balancer's health check is a bare
TCP connect, which still succeeds. So it keeps sending that node one-eighth
of all traffic, and one-eighth of your city's dinner orders fail.`,
            question:
              "The server is 'up' by the check you have — how do you detect that it's actually broken and evict it?",
          },
          keyIdeas: [
            "TCP connect success ≠ healthy. Use an HTTP health endpoint that exercises real dependencies (DB, cache).",
            "Liveness (is the process alive?) vs readiness (can it serve right now?) are different checks with different actions.",
            "Fast eviction needs a short interval + low unhealthy threshold, balanced against flapping on transient blips.",
            "Outlier detection (eject a node throwing disproportionate 5xx/latency) catches 'up but broken' that health checks miss.",
          ],
        },
        {
          slug: "sticky-sessions-and-consistent-hashing",
          title: "Session Affinity Without Hotspots",
          summary:
            "Sticky sessions, consistent hashing, and why the naive `hash(userId) % N` breaks every time you add a server.",
          difficulty: "ADVANCED",
          estimatedMinutes: 12,
          hook: {
            world: "ticketDrop",
            title: "Your seat-hold vanished",
            scenario: `A fan selects two seats. The server puts a 5-minute hold in
its local memory and shows a countdown. The fan clicks "Pay" — that request
lands on a *different* server, which has never heard of this hold. "Seats no
longer available." The fan refreshes in a panic; now the first server's hold
expires and someone else grabs them.

The team's first fix — \`hash(userId) % serverCount\` — works until the
autoscaler adds three servers and suddenly almost everyone's hash maps to a
new server and every in-memory hold is orphaned at once.`,
            question:
              "How do you keep a user pinned to the server that remembers them, without a thundering remap when the fleet size changes?",
          },
          keyIdeas: [
            "`hash(key) % N` remaps almost all keys when N changes — catastrophic for in-memory state and caches.",
            "Consistent hashing places servers and keys on a ring; adding/removing a node only moves keys near that node (~1/N).",
            "Virtual nodes even out the distribution so one server doesn't get an oversized arc.",
            "Better still: don't keep session state on the app server. Put holds in a shared store (Redis) and any server can serve any request.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 5 — CACHING
    // ===================================================================
    {
      slug: "caching",
      title: "Level 5 · Caching",
      summary:
        "Serving reads without touching the database: patterns, invalidation, stampedes, and hot keys.",
      lessons: [
        {
          slug: "why-caching-works",
          title: "Why Caching Works: The 20k vs 2M Read Gap",
          summary:
            "Your database does 20k reads/sec. The final needs 2M. Caching is how the other 1.98M never reach it.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "streamingNight",
            title: "The same highlight, five crore times",
            scenario: `A wicket falls. In the next 30 seconds, five crore viewers'
apps all request the same scorecard update and the same 10-second replay
clip metadata. That is the exact same handful of rows and objects, requested
millions of times a second.

Your primary database comfortably serves ~20,000 reads/second. You need
~2,000,000. The maths doesn't work — unless almost none of those reads
actually reach the database.`,
            question:
              "If the database can serve 1% of the read volume you need, where does the other 99% come from?",
          },
          keyIdeas: [
            "Caching exploits skew: a tiny fraction of keys get the overwhelming majority of reads (Zipf distribution).",
            "A cache hit is served from memory in microseconds and never touches the DB — that's the whole win.",
            "Hit ratio is the metric: at 99% hit ratio, the DB sees 1% of read traffic. Small ratio changes = huge DB load changes.",
            "Cache layers stack: client → CDN → edge → application cache (Redis) → DB. Each absorbs what it can.",
          ],
        },
        {
          slug: "cache-aside-write-through-write-back",
          title: "Cache Patterns: Who Fills It, and What Happens on a Write",
          summary:
            "Cache-aside, read-through, write-through, write-back — each makes a different promise about staleness and durability.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "rideHailing",
            title: "Driver location, three seconds old",
            scenario: `The rider's map shows the driver's car. That position comes
from a cache — hitting the database for every driver's location on every map
refresh would be millions of reads a second. But drivers move. If the cache
is 3 seconds stale the car "jumps"; if you write every GPS ping straight
through to the database you're back to the write load you were trying to
avoid.`,
            question:
              "Who is responsible for putting data in the cache, and what should happen the instant that data changes?",
          },
          keyIdeas: [
            "Cache-aside: app checks cache, on miss reads DB and populates it. Simple, resilient, but first request pays the miss.",
            "Read-through: cache library loads from DB on miss. Write-through: writes go to cache + DB synchronously (consistent, slower writes).",
            "Write-back: write to cache, flush to DB asynchronously (fast writes, risk of loss on cache failure).",
            "Choose per data type: driver location tolerates staleness (short TTL, cache-aside); account balance does not.",
          ],
        },
        {
          slug: "cache-stampede",
          title: "Cache Stampede: One Expired Key Took Down the Database",
          summary:
            "A popular key expires at the worst moment and a million requests all miss at once. Locks, early recompute, and stale-while-revalidate.",
          difficulty: "ADVANCED",
          estimatedMinutes: 14,
          hook: {
            world: "streamingNight",
            title: "Kickoff, and the key expired",
            scenario: `The "live match state" object is cached with a 60-second TTL.
At 7:29:00 PM it was cached. At 7:30:00 PM — the exact second the match goes
live and traffic peaks at five crore concurrent viewers — it expires.

Now every one of those requests misses the cache in the same 200ms window.
All of them fall through to the database to recompute the same object. The
database goes from 2% load to 100% instantly, every query slows, the
recompute that would have taken 15ms takes 9 seconds, and by the time the
key is finally repopulated, thousands of requests have already timed out and
retried — piling on more load.`,
            question:
              "One key expired. Why did that collapse the entire database, and how do you make expiry a non-event?",
          },
          keyIdeas: [
            "Stampede (a.k.a. dogpile / thundering herd): simultaneous misses on a hot key all recompute at once.",
            "Per-key recompute lock: the first miss takes a lock and recomputes; everyone else waits or serves stale.",
            "Stale-while-revalidate: serve the expired value and refresh in the background — the user never waits.",
            "Early / probabilistic expiry: start refreshing before the TTL hits, so it never fully expires under load.",
            "Add jitter to TTLs so a batch of keys cached together doesn't expire together.",
          ],
          content: `## What a stampede is

A cache stampede (also "dogpile" or "thundering herd") happens when a single
hot key expires and many concurrent requests miss it at the same instant.
Each miss independently decides "I'll recompute this from the database" — so
instead of one recompute, you get thousands, all hitting the DB in the same
few hundred milliseconds.

The failure is non-linear. The recompute query that normally takes 15ms now
contends with thousands of copies of itself; each one slows down; slower
recomputes mean the key stays missing longer; longer missing means more
requests pile in; those time out and *retry*. The database goes from bored
to saturated in one TTL tick, and it doesn't recover on its own.

## Fix 1: per-key recompute lock (single-flight)

When a request misses, it tries to acquire a short-lived lock for that key
(e.g. \`SET stampede:live-match NX EX 10\` in Redis).

- **Won the lock:** recompute from the DB, write the value back, release.
- **Didn't get the lock:** wait briefly and re-read the cache, or serve the
  last known value.

Now exactly one request per key touches the database, no matter how many
missed. This is the highest-leverage fix and the one to reach for first.

## Fix 2: stale-while-revalidate

Store the value with two timestamps: a *soft* TTL and a *hard* TTL. On a
read between soft and hard expiry, return the stale value immediately **and**
kick off an async refresh. Users never block on a recompute; the value is at
most a few seconds old. Only past the hard TTL does anyone actually wait.

## Fix 3: early probabilistic expiry

Instead of expiring exactly at the TTL, each read recomputes with a
probability that grows as the TTL approaches — so the refresh happens a
little early, spread across requests, and the key is never simultaneously
missing for everyone. (This is the "XFetch" approach.)

## Fix 4: jitter

If you warm 10,000 keys in a loop at deploy time with \`TTL = 3600\`, they
all expire in the same second an hour later — a self-inflicted stampede.
Always set \`TTL = base + random(0, spread)\`.

## Back to kickoff

The right design for the live-match key: a 60-second soft TTL with a
10-second serve-stale window, a per-key recompute lock so only one request
rebuilds it, and TTL jitter across the other match objects. At 7:30:00 the
key "expires", one request quietly refreshes it in 15ms, and five crore
viewers get a value that is at most a few seconds stale. Nobody notices —
which is the goal.`,
          quiz: [
            {
              question:
                "A single hot key expires under peak load and the database immediately saturates. What is the most direct fix?",
              options: [
                "Increase the database's connection pool size",
                "A per-key recompute lock so only one request rebuilds the value",
                "Lower the TTL so it refreshes more often",
                "Add more application servers",
              ],
              correctIndex: 1,
              explanation:
                "The problem is N simultaneous recomputes. A single-flight lock collapses them to one. Lowering the TTL makes stampedes more frequent, not less.",
            },
            {
              question: "Why add random jitter to cache TTLs?",
              options: [
                "It improves the cache hit ratio directly",
                "So keys warmed together don't all expire in the same second",
                "It reduces memory usage in Redis",
                "It makes cache keys harder to guess",
              ],
              correctIndex: 1,
              explanation:
                "Identical TTLs on a batch of keys create a synchronised expiry — a stampede you scheduled yourself. Jitter spreads expiry over a window.",
            },
          ],
        },
        {
          slug: "ttl-and-invalidation",
          title: "Invalidation: Knowing When Cached Data Is Wrong",
          summary:
            "TTL vs event-based invalidation, the write-then-invalidate race, and why this is famously one of the hard problems.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 11,
          hook: {
            world: "flashSale",
            title: "The price changed ten minutes ago",
            scenario: `A merchant drops a product's price at 12:10 AM. The product
page is cached with a 15-minute TTL. For the next 15 minutes, some shoppers
see the old price, add to cart at the old price, and hit checkout — where the
real price is different. Support tickets: "the price changed at checkout,
this is a scam."

Shorten the TTL and you lose the caching benefit exactly when you need it
most.`,
            question:
              "How do you decide, precisely, when a cached value has become a lie?",
          },
          keyIdeas: [
            "Two strategies: expiry (TTL — simple, bounded staleness) and invalidation (delete/update on write — fresh, but you must catch every write path).",
            "Write-then-invalidate has a race: a concurrent read can repopulate the stale value between your DB write and your cache delete.",
            "Mitigations: delete-after-write with a short lock, versioned keys, or write-through so cache and DB move together.",
            "Match TTL to the data's tolerance for being wrong: prices near checkout = seconds or event-based; a blog post = hours.",
          ],
        },
        {
          slug: "hot-keys-and-sharding-the-cache",
          title: "Hot Keys: When Sharding the Cache Isn't Enough",
          summary:
            "One key gets 100% of the writes and no amount of horizontal scaling helps that one node. Replication and key-splitting.",
          difficulty: "ADVANCED",
          estimatedMinutes: 11,
          hook: {
            world: "ticketDrop",
            title: "Twenty cache nodes, one on fire",
            scenario: `Your Redis cluster has 20 nodes, keys sharded by hash. During
the ticket drop, the key \`event:42:remaining_seats\` takes essentially every
inventory read and write for the whole event. Hashing sends that one key to
one node. That node is at 100% CPU while the other 19 sit at 5%.

Adding a 21st node changes nothing — the hot key still lands on exactly one.`,
            question:
              "Horizontal sharding assumes load spreads across keys. What do you do when one key *is* the load?",
          },
          keyIdeas: [
            "Sharding balances load only if access is spread across many keys; a single hot key defeats it.",
            "Read hotspots: replicate the key to multiple nodes / add a local in-process cache in front of Redis.",
            "Write hotspots: split the counter into N sub-keys (`remaining_seats:{0..9}`), write to a random one, sum on read.",
            "Or move the contended operation to a system built for it: an atomic DB counter, or a dedicated in-memory service.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 6 — DATABASES
    // ===================================================================
    {
      slug: "databases",
      title: "Level 6 · Databases & Storage",
      summary:
        "The store under everything: SQL vs NoSQL, indexes, transactions, replication, sharding, and the N+1 trap.",
      lessons: [
        {
          slug: "picking-sql-or-nosql",
          title: "SQL or NoSQL: The Question That Should Decide It",
          summary:
            "It isn't 'how big will it get'. It's the shape of your access patterns and whether you need joins and transactions.",
          difficulty: "BEGINNER",
          estimatedMinutes: 12,
          hook: {
            world: "hnFrontPage",
            title: "“We chose Mongo for scale”",
            scenario: `Eighteen months ago the founding engineer picked a document
database "because it scales." The product now needs a simple report: revenue
by plan by month, joined against refunds. In a relational database that is
one query. Here it is a weekend of application code fanning out reads,
joining in memory, and getting the numbers slightly wrong each time.

The data is only 40GB. It would fit in RAM on a mid-range Postgres box.`,
            question:
              "What question should have driven this decision — because it wasn't 'how big'?",
          },
          keyIdeas: [
            "Ask: do my access patterns need ad-hoc joins, multi-row transactions, and strong constraints? If yes, relational.",
            "NoSQL shines for known, simple access patterns at extreme scale, or genuinely schemaless / hierarchical data.",
            "Modern Postgres/MySQL scale to terabytes and huge RPS on one primary — 'won't scale' is usually premature.",
            "You can always add a specialised store later; starting relational keeps your options open cheaply.",
          ],
        },
        {
          slug: "indexing",
          title: "Indexing: How a Missing Index Took the Whole Site Down",
          summary:
            "One query went from 8ms to 8s overnight with no deploy. B-trees, selectivity, composite indexes, and reading a query plan.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 15,
          hook: {
            world: "hnFrontPage",
            title: "8ms yesterday, 8 seconds today",
            scenario: `Your app has a query: "get this user's recent orders,"
\`WHERE user_id = ? ORDER BY created_at DESC LIMIT 20\`. It has always been
instant. Overnight, after the traffic spike brought a wave of signups and
orders, that query is taking 8 seconds and the database CPU is pinned.

Nothing was deployed. The query is byte-for-byte identical. The only thing
that changed is the \`orders\` table went from 200,000 rows to 4 million.`,
            question:
              "Why does a query that was fine at 200k rows fall over at 4M — and why is one index the fix?",
          },
          keyIdeas: [
            "Without a usable index, the DB scans every row (O(n)). That's invisible at 200k rows and fatal at 4M.",
            "A B-tree index turns 'find matching rows' into O(log n) + a bounded range read.",
            "Composite index column order matters: `(user_id, created_at DESC)` serves the filter AND the sort AND the limit.",
            "Selectivity: index columns that narrow the result a lot. Indexing a boolean rarely helps.",
            "Indexes cost write throughput and storage — every insert updates every index. Don't index everything.",
            "Always read the query plan (`EXPLAIN ANALYZE`): 'Seq Scan' on a big table under a hot query is the smell.",
          ],
          content: `## The cliff you can't see coming

At 200,000 rows, a full table scan of \`orders\` reads maybe 20MB. That fits
in the database's page cache, finishes in single-digit milliseconds, and
never shows up on a graph. So the missing index costs you nothing —
until it costs you everything.

At 4 million rows the same scan reads ~400MB per execution, from disk,
while dozens of concurrent requests each do their own copy. CPU pins, the
page cache thrashes, every other query slows because they're all fighting
for the same I/O, and the 8ms query is now 8 seconds. No deploy required —
just growth.

## What an index actually is

A B-tree index on \`orders(user_id)\` is a separate, sorted structure that
maps each \`user_id\` to the locations of its rows. Looking up one user is a
tree descent — \`O(log n)\`, a handful of page reads — instead of a scan of
the whole table. At 4M rows that's ~22 comparisons versus 4,000,000.

## Make the index serve the whole query

The query isn't just a filter. It's:

\`\`\`sql
WHERE user_id = ?
ORDER BY created_at DESC
LIMIT 20
\`\`\`

A single-column index on \`user_id\` finds the user's rows, but the database
still has to sort them by \`created_at\` to honour the \`ORDER BY\`. For a
user with 5,000 orders, that's a sort of 5,000 rows to return 20.

A **composite index on \`(user_id, created_at DESC)\`** stores that user's
rows *already in \`created_at\` order*. The database seeks to the user's
section, walks 20 entries backwards, and stops. The \`LIMIT\` becomes real
work saved, not just rows discarded.

Column order is the rule to remember: **equality columns first, then the
range/sort column.** \`(created_at, user_id)\` would be nearly useless for
this query.

## The cost side

Indexes aren't free:

- Every \`INSERT\`/\`UPDATE\`/\`DELETE\` must update every index on the table.
  Ten indexes means a write does 11x the structural work.
- Each index is more storage and more of the page cache spent on index
  pages instead of data pages.

So index the columns your hot queries filter and sort on — not every column
"just in case."

## Reading the plan

Never guess. Run \`EXPLAIN ANALYZE\` on the real query against
production-shaped data:

- \`Seq Scan\` on a large table inside a frequent query → you're missing an
  index (or the planner thinks the index isn't worth it).
- \`Index Scan\` / \`Index Only Scan\` → good.
- A \`Sort\` node consuming most of the time → your index doesn't cover the
  \`ORDER BY\`.

## Back to the incident

The fix is one line:

\`\`\`sql
CREATE INDEX CONCURRENTLY idx_orders_user_recent
  ON orders (user_id, created_at DESC);
\`\`\`

\`CONCURRENTLY\` so it builds without locking writes on the now-critical
table. The 8-second query drops back under 10ms, CPU falls, and the
unrelated queries that were starving for I/O recover too. The lesson isn't
"add indexes" — it's "know which queries are hot, and check their plans
before growth makes the decision for you."`,
          quiz: [
            {
              question:
                "Query: `WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`. Which index best serves it?",
              options: [
                "(created_at)",
                "(user_id)",
                "(user_id, created_at DESC)",
                "(created_at, user_id)",
              ],
              correctIndex: 2,
              explanation:
                "Equality column first (user_id), then the sort column (created_at DESC). This satisfies the filter, the sort, and lets the LIMIT stop early without a separate sort step.",
            },
            {
              question:
                "A read-heavy query was fine at 100k rows and is now slow at 5M rows, with no code change. Most likely cause?",
              options: [
                "The database version changed",
                "A full table scan that was cheap at 100k rows is now expensive at 5M",
                "The network between app and DB got slower",
                "Connection pool exhaustion",
              ],
              correctIndex: 1,
              explanation:
                "Seq scans scale linearly with row count. Cheap and invisible on a small table, they become the bottleneck as the table grows past what fits comfortably in cache.",
            },
          ],
        },
        {
          slug: "transactions-and-isolation-levels",
          title: "Isolation Levels: What READ COMMITTED Quietly Allows",
          summary:
            "Dirty reads, non-repeatable reads, phantoms, write skew — and the ₹40,000 bug that 'both transactions succeeded'.",
          difficulty: "ADVANCED",
          estimatedMinutes: 14,
          hook: {
            world: "paymentsRail",
            title: "Two transfers, one balance, both succeed",
            scenario: `An account has ₹50,000. Two withdrawal requests for ₹40,000
each arrive within 10ms of each other. Both transactions read the balance
(₹50,000), both check "is 40,000 ≤ 50,000?" (yes), both write the new
balance (₹10,000), both commit. The account is now at ₹10,000 having paid
out ₹80,000.

Nobody threw an error. Both transactions did exactly what the code said.
The default isolation level let both of them believe they were alone.`,
            question:
              "Both transactions were 'correct' in isolation. What did the database allow, and which isolation level stops it?",
          },
          keyIdeas: [
            "ACID's 'I' is isolation: how much concurrent transactions can see each other's in-progress work.",
            "Levels trade correctness for concurrency: READ UNCOMMITTED → READ COMMITTED (default in Postgres) → REPEATABLE READ → SERIALIZABLE.",
            "READ COMMITTED still allows non-repeatable reads and write skew — the balance bug is write skew.",
            "Fixes: SERIALIZABLE isolation, `SELECT ... FOR UPDATE` to lock the row, or an atomic conditional `UPDATE ... WHERE balance >= amount`.",
            "Know your database's default — it is usually not SERIALIZABLE.",
          ],
        },
        {
          slug: "replication-and-read-replicas",
          title: "Read Replicas: Why Users See Their Own Writes Disappear",
          summary:
            "You scaled reads with replicas and introduced replication lag. Read-your-writes, and where to route which query.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 14,
          hook: {
            world: "flashSale",
            title: "“My order isn't there” — a second after placing it",
            scenario: `To handle the sale's read load, you added three read replicas
and pointed all \`SELECT\`s at them, keeping writes on the primary. It works
beautifully for browsing.

Then: a customer places an order (write → primary), the app redirects to
"My Orders" (read → replica), and the order isn't there. The replica is
400ms behind the primary. The customer refreshes, panics, places the order
again. Now they have two.`,
            question:
              "Replicas fixed read capacity. Why did they break the guarantee that you can see what you just wrote?",
          },
          keyIdeas: [
            "Async replication: the primary commits and returns before replicas have the change — that gap is replication lag.",
            "Reads from a replica are eventually consistent; lag spikes exactly when write volume spikes (the sale).",
            "Read-your-writes fix: route a user's reads to the primary for a few seconds after they write, or until the replica catches up (LSN check).",
            "Classify queries: 'must be fresh' (primary), 'can be slightly stale' (replica). Analytics and browsing → replica; post-write confirmation → primary.",
            "Synchronous replication removes lag but adds write latency and couples primary availability to a replica.",
          ],
          content: `## Why you reached for replicas

During the sale, reads outnumber writes maybe 50:1 — product pages, search,
"my orders", recommendations. A single primary can't serve all of it. Read
replicas are the standard answer: the primary streams its changes to N
copies, and you send \`SELECT\`s to those copies. Read capacity now scales
by adding replicas.

## The guarantee you gave up

Replication is **asynchronous** by default. The sequence for a write is:

1. Primary applies the change and \`COMMIT\` returns to your app. ✅
2. Primary ships the change to replicas over the network.
3. Each replica applies it. ⏳

Between 1 and 3 there's a window — **replication lag** — where the replica
genuinely does not have the row. Normally that's a few milliseconds. Under
the sale's write load, replicas fall behind: 200ms, 2s, sometimes more,
precisely when it matters most.

So "place order" writes to the primary, "my orders" reads from a replica
that's 400ms behind, and the order the user just created does not exist yet
from the replica's point of view. This breaks **read-your-writes
consistency** — the weakest guarantee users intuitively expect.

## Fixes, cheapest first

**1. Sticky reads after a write.** When a user performs a write, set a flag
(cookie or session) for the next ~5 seconds that routes *their* reads to the
primary. Everyone else still hits replicas. Simple, covers the "confirmation
screen" case, which is where users notice.

**2. Wait for the replica's position.** On write, capture the primary's log
position (LSN / GTID). On a subsequent read, pick a replica that has applied
at least that position, or briefly wait for one. Precise, more plumbing.

**3. Route by query class.** Tag each query: \`FRESH\` → primary,
\`STALE_OK\` → replica. Browsing, search, analytics, and dashboards are
\`STALE_OK\`. Anything a user will immediately verify — order confirmation,
profile edit, "did my comment post" — is \`FRESH\`.

**4. Synchronous replication** for the subset that truly needs it: the
primary waits for at least one replica to acknowledge before returning.
Lag goes to zero for those writes, but write latency rises and the primary
now depends on a replica being reachable. Use it surgically, not globally.

## The design that would have avoided the double order

Order placement writes to the primary. The redirect to "My Orders" is
marked \`FRESH\` for that user for 5 seconds, so it reads from the primary
and shows the order immediately. Every other read on the page —
recommendations, "customers also bought", the cart badge — stays
\`STALE_OK\` on replicas. The user is never told their order vanished, so
they never place it twice.`,
          quiz: [
            {
              question:
                "A user updates their profile, the app immediately reads it back from a read replica, and shows the old value. What is this called and what's the simplest fix?",
              options: [
                "A cache bug; clear the cache on write",
                "Replication lag breaking read-your-writes; route that user's reads to the primary briefly after a write",
                "A transaction isolation problem; use SERIALIZABLE",
                "A sharding problem; co-locate the rows",
              ],
              correctIndex: 1,
              explanation:
                "Async replicas lag the primary. Sending the writing user's reads to the primary for a few seconds restores the read-your-writes guarantee without giving up replica read scaling for everyone else.",
            },
          ],
        },
        {
          slug: "partitioning-and-sharding",
          title: "Sharding: Cutting One Table Into Fifty",
          summary:
            "When vertical scaling runs out: shard keys, routing, cross-shard queries, and the re-sharding problem.",
          difficulty: "ADVANCED",
          estimatedMinutes: 14,
          hook: {
            world: "groupChat",
            title: "One messages table, four terabytes",
            scenario: `The \`messages\` table is 4TB and growing 20GB a day. It no
longer fits in memory, every index is enormous, backups take half a day, and
you have bought the biggest database instance the cloud provider sells.
There is no bigger box.

You have to split it — but every feature in the app queries messages, and a
bad shard key will turn every one of those queries into a scatter-gather
across 50 machines.`,
            question:
              "You've run out of vertical headroom. How do you split one table across many machines without breaking every query?",
          },
          keyIdeas: [
            "Partitioning splits one table within a DB; sharding spreads it across independent DBs. Both need a partition/shard key.",
            "Pick the shard key from your dominant access pattern: chat messages by `conversation_id` keeps a chat on one shard.",
            "A bad key causes scatter-gather (query all shards) or hotspots (one shard gets all the traffic).",
            "Cross-shard transactions and joins are hard — design so they're rare.",
            "Re-sharding is painful; consistent hashing or a lookup table (directory-based sharding) makes it survivable.",
          ],
        },
        {
          slug: "the-n-plus-one-and-connection-pools",
          title: "N+1 Queries and Connection Pool Exhaustion",
          summary:
            "200 tiny queries to render one page, and 'too many connections' at 30% DB CPU. Two of the most common real-world DB bugs.",
          difficulty: "BEGINNER",
          estimatedMinutes: 11,
          hook: {
            world: "hnFrontPage",
            title: "30% CPU and still the bottleneck",
            scenario: `The feed page renders 50 posts. For each post the ORM lazily
loads the author, then the author's avatar, then the post's tag list — three
more queries each. That's \`1 + 50 × 4 = 201\` queries to draw one page.
Each is fast, but they run in series, and every one checks out a connection
from the pool.

Under the HN spike the pool (size 20) is permanently empty, requests queue
for a connection, and the app logs "too many connections" — while the
database itself sits at 30% CPU, bored.`,
            question:
              "The database has spare capacity. Why is it still the thing stopping you?",
          },
          keyIdeas: [
            "N+1: one query for a list, then one query per item for its relations. Fix with a join or a batched `WHERE id IN (...)` / eager load.",
            "Round-trip cost dominates: 200 sequential 1ms queries = 200ms of pure latency before any rendering.",
            "The connection pool, not the DB's raw capacity, is often the real limit — sized too small, or held too long per request.",
            "Right-size the pool (roughly cores × 2–4 per app instance), keep transactions short, and never do slow work while holding a connection.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 7 — DISTRIBUTED SYSTEMS
    // ===================================================================
    {
      slug: "distributed-systems",
      title: "Level 7 · Distributed Systems",
      summary:
        "What changes once state lives on more than one machine: CAP, consistency, retries, idempotency, circuit breakers, consensus.",
      lessons: [
        {
          slug: "cap-in-practice",
          title: "CAP in Practice: The Link Between Regions Just Died",
          summary:
            "Not a theorem to recite — a decision you make per feature when a partition happens: refuse writes, or risk divergence?",
          difficulty: "ADVANCED",
          estimatedMinutes: 15,
          hook: {
            world: "paymentsRail",
            title: "Two data centres, one severed cable",
            scenario: `Your payments service runs active-active across Mumbai and
Chennai for resilience. At 3:14 AM the network link between them drops. Each
side is now up, serving traffic, and completely unable to see the other.

A customer's account balance lives on both sides. A withdrawal comes in to
Mumbai. Mumbai can't check with Chennai whether a competing withdrawal is
happening there. Two choices, right now: (a) Mumbai refuses the withdrawal
until the link is back — the customer is stuck; or (b) Mumbai allows it and
hopes Chennai isn't doing the same thing — risking a double-spend you'll
have to claw back.`,
            question:
              "During a partition you can have consistency or availability, not both. Which do you pick for a bank balance — and which for a 'like' count?",
          },
          keyIdeas: [
            "CAP: when the network partitions, a system must choose Consistency (refuse to serve possibly-stale/conflicting data) or Availability (serve anyway).",
            "It's a per-operation choice, not a whole-system label: balance writes choose C, feed reads choose A.",
            "No partition? You can have both — CAP only bites during the partition. PACELC adds: even without a partition, you trade latency vs consistency.",
            "CP systems (e.g. quorum stores for critical data) reject writes they can't confirm. AP systems accept and reconcile later (CRDTs, last-write-wins, manual merge).",
            "Design: put money/inventory on CP paths; put counters, presence, and recommendations on AP paths.",
          ],
          content: `## CAP, minus the folklore

The useful statement: **when the network between your nodes fails (a
partition), each reachable node must choose between staying consistent and
staying available.**

- **Choose consistency (CP):** a node that can't confirm it has the latest
  state refuses the request. No wrong answers; some requests fail.
- **Choose availability (AP):** every node answers from what it has. No
  failures; some answers are stale or will later conflict.

When there's no partition — the normal case — this is a non-choice. You get
both. CAP only forces your hand during the split.

## It's per operation, not per system

"Is DynamoDB AP or CP?" is the wrong question. The right one is: *for this
operation, what happens if two partitioned nodes both accept it?*

| Operation | If both sides accept during a partition | Choice |
|---|---|---|
| Withdraw from a balance | Double-spend, real money lost | **CP** — refuse |
| Reserve the last concert seat | Oversold, angry customer | **CP** — refuse |
| Increment a video's view count | Count is off by a few for a minute | **AP** — accept |
| Update "user is online" presence | Slightly wrong dot colour | **AP** — accept |
| Post a chat message | Messages merge when link heals | **AP** — accept, reconcile |

The payments withdrawal is unambiguously CP. Refuse it. A stuck customer at
3 AM is a support ticket; a double-spend is a loss and a compliance
problem.

## How CP is actually implemented

Critical state lives behind a **quorum**. With N replicas, a write must be
acknowledged by a majority (⌊N/2⌋ + 1) before it's considered done, and
reads consult a majority too. During a partition, the side with the
majority can still make progress; the minority side *cannot form a quorum*
and correctly refuses writes. This is what Raft/Paxos-based stores
(etcd, ZooKeeper, Spanner-likes) give you.

## How AP is implemented

The AP side accepts writes on both partitions and needs a merge rule for
when they meet again:

- **Last-write-wins** with synchronised clocks — simple, silently drops the
  losing write.
- **CRDTs** (counters, sets) — mathematically merge without conflict; great
  for view counts, carts, presence.
- **Application merge** — keep both versions (siblings) and let code or the
  user resolve, e.g. concurrent edits to a doc.

## PACELC: the part CAP leaves out

Even with no partition (the "**E**lse" in PACELC), you still trade
**L**atency vs **C**onsistency. A globally strongly-consistent write has to
talk to a quorum that may be across oceans — tens of milliseconds minimum.
If you want single-digit-ms writes, you accept weaker consistency. That
trade is live every day, not just during outages.

## Back to 3:14 AM

The withdrawal to Mumbai during the partition should **fail fast** with a
clear "try again shortly" — Mumbai is on the minority side and can't form a
quorum for the balance. Meanwhile the same outage should *not* stop users
seeing their transaction history (serve stale from the replica), or the
marketing banner, or anything that can be a few minutes wrong. You degrade
the AP surfaces and protect the CP one.`,
          quiz: [
            {
              question:
                "During a network partition, which operation should choose availability over consistency?",
              options: [
                "Debiting a bank account balance",
                "Reserving the last item in inventory",
                "Incrementing a 'likes' counter on a post",
                "Confirming a completed payment",
              ],
              correctIndex: 2,
              explanation:
                "A likes counter can be off by a few for a minute and reconciled (it's a CRDT-friendly value). The others cause real, hard-to-reverse harm if two partitioned nodes both accept them.",
            },
            {
              question: "What does PACELC add to CAP?",
              options: [
                "That consistency is impossible in distributed systems",
                "That even without a partition, you trade latency against consistency",
                "That availability always wins in practice",
                "A formal proof of the CAP theorem",
              ],
              correctIndex: 1,
              explanation:
                "PACELC: if Partition then Availability-vs-Consistency; Else, Latency-vs-Consistency. The everyday trade-off is the latency cost of strong consistency even when nothing is broken.",
            },
          ],
        },
        {
          slug: "eventual-consistency-you-can-live-with",
          title: "Deciding What's Allowed to Be Wrong for Three Seconds",
          summary:
            "Mapping your product surface to consistency requirements so you don't pay for strong consistency where nobody needs it.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "groupChat",
            title: "The like count disagrees with itself",
            scenario: `A popular message has "47 likes" on one person's phone and
"49 likes" on another's, for about three seconds, then they converge. A
product manager files it as a bug. An engineer wants to add distributed
locking to make the count exact.

Making that count strongly consistent would add latency to every like, on
every message, forever — to fix something no user has ever actually been
harmed by.`,
            question:
              "Which parts of a product genuinely require exactness, and which are fine being briefly wrong?",
          },
          keyIdeas: [
            "Strong consistency has a permanent latency and availability cost. Spend it only where wrong answers cause harm.",
            "Build a table: per feature, what's the cost of a stale/duplicated/reordered value? Money and inventory = high; counts, feeds, presence = low.",
            "'Eventually consistent' is a design choice you communicate, not a failure — pair it with a visible convergence time budget.",
            "Users tolerate a lot of eventual consistency if the UI doesn't lie confidently (optimistic UI, 'updating…' states).",
          ],
        },
        {
          slug: "retries-backoff-and-the-retry-storm",
          title: "The Retry Storm: Everyone Retried Politely and It Caused the Outage",
          summary:
            "A 2-second downstream blip becomes a 40-minute outage because every client retried in lockstep. Backoff, jitter, and retry budgets.",
          difficulty: "ADVANCED",
          estimatedMinutes: 13,
          hook: {
            world: "dinnerRush",
            title: "A 2-second blip, a 40-minute outage",
            scenario: `At 8:03 PM the restaurant-search service GCs for 2 seconds and
returns a few hundred timeouts. Every caller does the sensible thing: retry.
But they all retry immediately, and they all retry again 1 second later, and
again. The service comes back from its GC pause into a wall of retries plus
new traffic — 4x normal load — and falls over for real. Now the retries are
against a service that's actually down, so they keep coming, and it can't
recover. 40 minutes later someone manually sheds load to let it breathe.`,
            question:
              "Every client did 'the right thing'. Why did well-behaved retries turn a hiccup into an outage?",
          },
          keyIdeas: [
            "Immediate, synchronised retries multiply load exactly when the system is weakest — a self-reinforcing storm.",
            "Exponential backoff spreads retries out over time; jitter de-synchronises clients so they don't retry in waves.",
            "Cap retries (2–3) and use a retry budget: if >10% of calls are retries, stop retrying — the system is overloaded, not flaky.",
            "Only retry idempotent operations, and only retryable errors (429/503/timeout), never 4xx.",
            "Pair with circuit breakers so callers stop hammering a service that's clearly down.",
          ],
        },
        {
          slug: "idempotency-keys-and-dedup",
          title: "At-Least-Once Means Duplicates: Where You Stop Them",
          summary:
            "Webhooks, queue redelivery, and client retries all produce duplicates. Dedup strategies and the idempotent consumer.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 11,
          hook: {
            world: "paymentsRail",
            title: "The webhook that fired three times",
            scenario: `The payment provider sends your \`/webhooks/payment\`
endpoint a "payment.succeeded" event. Your handler credits the user's
wallet. The provider's delivery guarantee is *at least once* — and today,
because your endpoint was briefly slow to \`200\`, they delivered the same
event three times. The user's wallet is credited ₹1,500 instead of ₹500.`,
            question:
              "You can't stop the duplicates arriving. Where and how do you make processing them harmless?",
          },
          keyIdeas: [
            "Almost every real messaging/webhook system is at-least-once; exactly-once delivery is largely a myth (see delivery semantics).",
            "Make the consumer idempotent: dedupe on a stable event ID before doing side effects.",
            "Store processed event IDs (with a TTL) and check-and-set atomically, or use a unique constraint on `(event_id)` in the effect table.",
            "Idempotency must wrap the *side effect* (the wallet credit), not just the HTTP 200.",
          ],
        },
        {
          slug: "circuit-breakers-and-bulkheads",
          title: "Circuit Breakers and Bulkheads: Walling Off a Failure",
          summary:
            "A non-critical dependency took down checkout. Fail fast, isolate resource pools, and degrade gracefully.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "dinnerRush",
            title: "Recommendations died, so checkout died",
            scenario: `The "you might also like" service — purely cosmetic — starts
timing out at 8 PM. The checkout page calls it synchronously to show a
carousel. Every checkout request now blocks for the full 10-second timeout
waiting for recommendations, holding a worker thread the whole time. Threads
run out. Checkout — the thing that makes money — is now down because a
carousel is down.`,
            question:
              "How do you stop a slow, unimportant dependency from consuming the resources your critical path needs?",
          },
          keyIdeas: [
            "Circuit breaker: after N consecutive failures, stop calling the dependency for a cooldown and fail fast (or serve a fallback).",
            "Bulkhead: give each dependency its own bounded resource pool (threads/connections) so one can't starve the others.",
            "Aggressive timeouts: a cosmetic call should time out in 200ms, not 10s.",
            "Design explicit fallbacks: no recommendations → render the page without the carousel, don't fail the page.",
          ],
        },
        {
          slug: "leader-election-and-split-brain",
          title: "Leader Election: Agreeing on One Boss You Can't Fully Trust",
          summary:
            "Why 'just pick a leader' is hard across an unreliable network, quorums, fencing tokens, and split-brain.",
          difficulty: "ADVANCED",
          estimatedMinutes: 12,
          hook: {
            world: "streamingNight",
            title: "Two nodes, both sure they're primary",
            scenario: `A 5-node cluster coordinates who writes the authoritative
"live match state". Node A is the leader. A brief network glitch makes the
other four unable to reach A, so they elect Node B. The glitch clears — and
now A still thinks it's leader (it never saw a problem) and B thinks it's
leader. Both accept writes. The match score forks.`,
            question:
              "How do multiple servers agree on exactly one leader when the network can lie to them about who's reachable?",
          },
          keyIdeas: [
            "A leader must be elected by a quorum (majority) so two leaders can't both have majority support at once.",
            "The minority side of a partition must step down — it cannot form a quorum, so it must stop acting as leader.",
            "Fencing tokens: each leadership term has an increasing number; downstream systems reject writes carrying an old token, neutralising a zombie ex-leader.",
            "Consensus algorithms (Raft, Paxos) package election + log replication; use a library/system (etcd, ZooKeeper), don't hand-roll it.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 8 — MESSAGE QUEUES
    // ===================================================================
    {
      slug: "message-queues",
      title: "Level 8 · Message Queues & Streaming",
      summary:
        "Decoupling producers from consumers: why queues, delivery semantics, ordering, consumer lag, and dead-letter queues.",
      lessons: [
        {
          slug: "why-a-queue",
          title: "Why a Queue: Absorbing a Spike a Downstream Can't Take",
          summary:
            "Accepting 50k orders/sec when the warehouse system does 500/sec — buffering, load-levelling, and decoupling.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "flashSale",
            title: "50,000 orders a second into a 500/second pipe",
            scenario: `Checkout can accept 50,000 orders/second at peak. But each
order also has to: reserve warehouse stock, generate an invoice, notify the
courier partner, and send a confirmation email. The warehouse API does 500
requests/second and cannot be made faster tonight.

If checkout calls the warehouse synchronously, checkout is now capped at
500/second too.`,
            question:
              "How do you let customers check out at full speed when a step behind checkout is 100x slower?",
          },
          keyIdeas: [
            "A queue decouples producer rate from consumer rate: checkout writes an event and returns; consumers drain at their own pace.",
            "Load-levelling: the spike fills the queue, consumers process steadily, the queue drains after the peak.",
            "It also decouples failure: the warehouse being down means a growing backlog, not failed checkouts.",
            "The trade: the work is now asynchronous — the user gets 'order placed', not 'invoice generated'. Design the UX for that.",
          ],
        },
        {
          slug: "delivery-semantics",
          title: "At-Most-Once, At-Least-Once, and the Exactly-Once Myth",
          summary:
            "A payout job ran twice after a redeploy. What each guarantee really means and how 'effectively exactly once' is built.",
          difficulty: "ADVANCED",
          estimatedMinutes: 14,
          hook: {
            world: "paymentsRail",
            title: "The payout that ran twice",
            scenario: `A nightly job reads "pending payouts" from a queue and sends
money. During a deploy, a consumer processed a batch, sent the payouts, and
was killed before it could acknowledge the messages. The queue, seeing no
ack, redelivered them to another consumer. The payouts went out again.

Someone says "just switch the queue to exactly-once delivery." Is that a
real setting?`,
            question:
              "Can a distributed system actually deliver a message exactly once — and if not, what do you build instead?",
          },
          keyIdeas: [
            "At-most-once: ack before processing. Fast, but a crash loses the message. OK for metrics, not money.",
            "At-least-once: ack after processing. A crash between work and ack causes redelivery — you WILL see duplicates.",
            "Exactly-once *delivery* across a network is impossible (two-generals). What's achievable is exactly-once *effect*.",
            "Build it: at-least-once delivery + an idempotent consumer that dedupes on message ID before doing the side effect.",
            "Transactional outbox / dedup table ties 'mark processed' and 'do the effect' into one atomic step.",
          ],
          content: `## The three guarantees

When a queue hands a message to a consumer, there are two events: the
consumer **does the work**, and the consumer **acknowledges** the message so
the queue stops tracking it. The order you put those in is the whole game.

**At-most-once** — ack *first*, then work.
If the consumer crashes after the ack but before finishing, the message is
gone. No duplicates, but you can silently lose messages. Acceptable for
fire-and-forget telemetry; never for money or orders.

**At-least-once** — work *first*, then ack.
If the consumer crashes after the work but before the ack (a deploy killing
it mid-batch, exactly the payout scenario), the queue sees no ack and
**redelivers**. The work happens again. This is the default of Kafka, SQS,
RabbitMQ, and essentially every durable queue — because losing messages is
usually worse than repeating them.

## Why "exactly-once delivery" isn't a real thing

To deliver exactly once, the sender and receiver would need to agree,
with certainty, on whether a specific message was received — over a network
that can drop any message including the acknowledgement. That's the
Two Generals Problem; it has no solution. Any product that says
"exactly-once" is doing something more specific.

## What you actually build: exactly-once *effect*

Accept at-least-once delivery. Make processing a message **idempotent** so a
duplicate delivery has no additional effect.

\`\`\`
on message(m):
  begin transaction
    if exists(processed_messages where id = m.id):
      commit; ack; return          -- already done, do nothing
    insert into processed_messages(id) values (m.id)
    perform the side effect (send the payout, write the row)
  commit
  ack
\`\`\`

The dedup insert and the side effect commit **together**. If the consumer
dies before \`commit\`, nothing happened and redelivery reprocesses cleanly.
If it dies after \`commit\` but before \`ack\`, redelivery hits the
\`if exists\` guard and just acks. Either way: one payout.

## Kafka's "exactly-once semantics"

Kafka EOS is real but narrow: it gives exactly-once for
**consume-transform-produce entirely within Kafka** (idempotent producer +
transactions across topic writes and offset commits). The moment your side
effect is an external system — a bank API, a third-party email — you're back
to needing an idempotent consumer. EOS doesn't reach outside Kafka.

## Back to the payout job

The fix isn't a queue setting. It's a \`payouts\` table with a unique
constraint on \`(payout_id)\`, the "insert the payout row" and "call the
bank" wrapped so a redelivery either sees the row already exists or safely
retries a bank call that itself carries an idempotency key. The deploy can
kill a consumer mid-batch as often as it likes; nobody gets paid twice.`,
          quiz: [
            {
              question:
                "Your queue is at-least-once and a consumer occasionally sees the same message twice. What is the correct fix?",
              options: [
                "Switch the queue to at-most-once delivery",
                "Make the consumer idempotent — dedupe on message ID within the same transaction as the side effect",
                "Add a 5-second delay before acknowledging",
                "Increase the visibility timeout so redelivery never happens",
              ],
              correctIndex: 1,
              explanation:
                "You can't eliminate redelivery in a durable system. You make it harmless by deduping on a stable ID atomically with the effect, achieving exactly-once effect on top of at-least-once delivery.",
            },
          ],
        },
        {
          slug: "ordering-and-partitions",
          title: "Ordering: You Sharded the Topic and the Messages Scrambled",
          summary:
            "Global order vs per-key order, partition keys, and why 'ordered' and 'parallel' pull against each other.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 11,
          hook: {
            world: "groupChat",
            title: "“ok” before the question it answered",
            scenario: `To handle volume you split the chat topic into 12 partitions
and run 12 consumers in parallel. Throughput is great. But users start
seeing replies before the message they replied to, and "haha" landing above
the joke. Messages within a single conversation are now processed by
different partitions with no ordering between them.`,
            question:
              "How do you keep messages in one conversation ordered while still processing different conversations in parallel?",
          },
          keyIdeas: [
            "Total ordering across a whole topic requires a single partition / single consumer — no parallelism.",
            "Partition by a key (e.g. `conversation_id`) to guarantee order *within* that key while parallelising across keys.",
            "All messages for one key must go to one partition; choose a key with enough distinct values to spread load.",
            "If a key is a hotspot (one giant group), you're back to a single-partition bottleneck for that key.",
          ],
        },
        {
          slug: "consumer-groups-and-lag",
          title: "Consumer Lag: Healthy Consumers, Growing Backlog",
          summary:
            "What lag means, why it grows even when nothing is erroring, and how to scale consumers against partitions.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "streamingNight",
            title: "Analytics is 40 minutes behind live",
            scenario: `The real-time analytics dashboard that shows concurrent
viewers is 40 minutes behind and falling further back every minute. The
consumers are all up, CPU is fine, no errors in the logs. The producer is
just writing events faster than the consumers drain them, and the gap —
the lag — keeps growing.`,
            question:
              "Nothing is broken and the backlog keeps growing. What's the actual constraint, and how do you add capacity?",
          },
          keyIdeas: [
            "Lag = latest offset produced − latest offset committed by the consumer group. Growing lag = consume rate < produce rate.",
            "You can only parallelise a consumer group up to the number of partitions — more consumers than partitions just sit idle.",
            "Fixes: add partitions (needs rebalancing + a good key), make per-message processing faster, or batch writes downstream.",
            "Lag is the key health metric for a streaming pipeline — alert on lag trend, not just consumer liveness.",
          ],
        },
        {
          slug: "dead-letter-queues",
          title: "Dead-Letter Queues: One Poison Message Stalled 12,000 Good Ones",
          summary:
            "Retry limits, quarantining un-processable messages, and keeping the pipeline flowing.",
          difficulty: "BEGINNER",
          estimatedMinutes: 9,
          hook: {
            world: "dinnerRush",
            title: "The order that couldn't be parsed",
            scenario: `One order event has a malformed address field that throws in
your consumer. The consumer retries it — fails — retries — fails, forever,
because the message will never parse. It's at the head of the partition, so
the 12,000 valid orders queued behind it never get processed. The whole
city's deliveries stall on one bad record.`,
            question:
              "A message that can never succeed is blocking every message behind it. Where should it go?",
          },
          keyIdeas: [
            "After N failed attempts, move the message to a dead-letter queue (DLQ) and advance past it.",
            "The DLQ preserves the message + failure metadata for inspection, replay, or manual fix — nothing is silently dropped.",
            "Every DLQ needs an owner and an alert on depth; an unwatched DLQ is where data goes to disappear.",
            "Distinguish transient failures (retry) from permanent ones (straight to DLQ) where you can.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 9 — MICROSERVICES
    // ===================================================================
    {
      slug: "microservices",
      title: "Level 9 · Microservices & Service Boundaries",
      summary:
        "When to split, where the seams go, sync vs async, the gateway, and finding a slow hop across services.",
      lessons: [
        {
          slug: "when-not-to-split",
          title: "When Not to Split: 5 Engineers, 14 Services, Nothing Ships",
          summary:
            "The costs microservices add up front, and why a modular monolith is the right default until something forces the split.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "hnFrontPage",
            title: "Netflix's architecture at 0.1% of Netflix",
            scenario: `The team read that Netflix runs hundreds of microservices, so
they built 14 for a product with five engineers and 10,000 users. Now: a
one-line feature touches three services and needs three coordinated deploys.
Local dev needs Docker Compose with 14 containers. Nobody can debug a request
end-to-end. Velocity has collapsed and the infra bill tripled.`,
            question:
              "Microservices solved real problems at Netflix's scale. What did copying them cost a five-person team?",
          },
          keyIdeas: [
            "Microservices trade in-process calls for network calls: partial failure, latency, serialization, versioning, distributed debugging.",
            "They're an org-scaling tool (independent teams shipping independently), not a performance tool.",
            "A modular monolith with enforced internal boundaries gets you most of the design benefit with none of the ops tax.",
            "Split when a real, measured pressure demands it: a module needs independent scaling, or teams are blocking each other on deploys.",
          ],
        },
        {
          slug: "service-boundaries-and-data-ownership",
          title: "Who Owns 'An Order'? Data Ownership and Seams",
          summary:
            "Three services writing one table is a distributed monolith. Drawing boundaries around data, not just code.",
          difficulty: "ADVANCED",
          estimatedMinutes: 12,
          hook: {
            world: "flashSale",
            title: "Three services, one orders table",
            scenario: `Checkout writes new orders. Fulfilment updates their status.
Support edits addresses. All three reach into the same \`orders\` table
directly. A schema change now needs all three teams to agree and deploy
together. A bug in support's code corrupts data checkout relies on. You have
three services and one database — the worst of both worlds.`,
            question:
              "If every service can write the orders table, who actually owns an order — and why is 'everyone' a failure?",
          },
          keyIdeas: [
            "One service owns each piece of data and its schema; others go through its API or subscribe to its events.",
            "Shared database tables across services recreate tight coupling with added network latency — a 'distributed monolith'.",
            "Draw boundaries around business capabilities (Ordering, Fulfilment, Support) and the data each genuinely owns.",
            "Cross-boundary consistency becomes eventual (events, sagas) — design features to tolerate that.",
          ],
        },
        {
          slug: "sync-vs-async-communication",
          title: "99.9% Each, 99.4% Together: The Cost of a Call Chain",
          summary:
            "Synchronous dependency chains multiply failure and latency. When to make a call async or remove it.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 11,
          hook: {
            world: "dinnerRush",
            title: "Checkout calls six services in a row",
            scenario: `Placing an order synchronously calls: user service, cart
service, pricing, inventory, payments, notifications — one after another. Each
is independently 99.9% available. Checkout's availability is the product:
\`0.999^6 ≈ 0.994\` — 99.4%, or about 4 hours of checkout downtime a month
purely from the chain, before any of its own bugs.`,
            question:
              "Every dependency is 'three nines'. Why is the thing that depends on all of them barely two-and-a-half?",
          },
          keyIdeas: [
            "Availability of a synchronous chain = product of each link; latency = sum of each link.",
            "Reduce the chain: make non-critical calls async (fire an event), cache stable data, or fold services together.",
            "Critical-path calls need tight timeouts, circuit breakers, and fallbacks; non-critical calls shouldn't be on the path at all.",
            "Parallelise independent calls instead of chaining them to cut latency (not failure probability).",
          ],
        },
        {
          slug: "the-api-gateway-and-bff",
          title: "One Screen, Nine Calls: The Gateway and Backend-for-Frontend",
          summary:
            "Aggregating and shaping calls at the edge so clients stay simple without a monolith behind them.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "rideHailing",
            title: "Nine round trips to draw the home screen",
            scenario: `The rider home screen shows: profile, saved places, nearby
drivers, surge status, promotions, wallet balance, ongoing trip, ratings
prompt. With one service per concern, the app makes nine calls on cold
start — nine round trips over 4G, plus nine auth checks — and the screen
takes 3 seconds to populate.`,
            question:
              "How do you give the mobile app one fast call for a screen without merging all your services back together?",
          },
          keyIdeas: [
            "An API gateway centralises cross-cutting concerns: auth, rate limiting, TLS, routing, request logging.",
            "A Backend-for-Frontend (BFF) is a thin per-client layer that aggregates and reshapes downstream calls into one screen-shaped response.",
            "Server-side composition against a fast internal network beats the client making N calls over mobile RTT.",
            "Keep the BFF thin — orchestration and shaping only, no business logic; that stays in the owning services.",
          ],
        },
        {
          slug: "distributed-tracing",
          title: "Distributed Tracing: Which of the Eight Services Was Slow?",
          summary:
            "Trace IDs, spans, and context propagation — turning 'it's slow somewhere' into a flame graph.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "thePage",
            title: "“Took 4 seconds” in five different logs",
            scenario: `A user reports a 4-second page load. You check the gateway
log: 4 seconds. The order service log: also logs 4 seconds. Payments: 3.8
seconds. Every service along the path reports "slow" because they're all
waiting on the next one. You have eight sets of logs and no way to line them
up into a single story.`,
            question:
              "Every service says 'I was slow'. How do you find the one that actually was?",
          },
          keyIdeas: [
            "A trace follows one request across services; each service's work is a span with start/end and metadata.",
            "A trace ID is generated at the edge and propagated in headers to every downstream call (W3C Trace Context / OpenTelemetry).",
            "The trace view (flame graph) shows exactly which span's self-time — not wait-time — dominates.",
            "Sample smartly: 100% of errors and slow requests, a small % of the rest, to control cost.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 10 — OBSERVABILITY
    // ===================================================================
    {
      slug: "observability",
      title: "Level 10 · Observability & Reliability",
      summary:
        "Knowing what your system is doing: logs, metrics, traces, the golden signals, SLOs, and alerts that mean something.",
      lessons: [
        {
          slug: "logs-metrics-traces",
          title: "Logs, Metrics, Traces: Three Tools, Three Jobs",
          summary:
            "Which of the three answers 'is it broken', 'how broken', and 'why' — and why you need all three.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "thePage",
            title: "Two million log lines, three that matter",
            scenario: `The alert says error rate is up. You open the logs: two
million lines from the last hour, most of them routine. Somewhere in there
are the three lines that explain what broke. Grepping blind at 2 AM, you burn
25 minutes before you find them — and only because you guessed the right
substring.`,
            question:
              "With millions of log lines, how do you go from 'something's wrong' to the root cause without guessing?",
          },
          keyIdeas: [
            "Metrics: cheap, aggregated numbers over time — best for 'is it broken' and 'how broken', and for alerting.",
            "Traces: the path of one request across services — best for 'where is the latency / error'.",
            "Logs: detailed per-event records — best for 'why', once metrics+traces have narrowed it down.",
            "Structure logs as JSON with a request ID so you can pivot from a trace to exactly the relevant lines.",
          ],
        },
        {
          slug: "slos-and-error-budgets",
          title: "SLOs and Error Budgets: Ending the 'Ship vs Stop' Fight",
          summary:
            "Turn reliability from an argument into a number: define an SLO, derive a budget, and let the budget decide.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 13,
          hook: {
            world: "thePage",
            title: "“Ship the feature” vs “fix the reliability”",
            scenario: `Every planning meeting has the same standoff. Product wants
the next feature shipped this week. The on-call engineers, who were paged
twice last week, want a sprint to fix the flakiness. Both sides have a point,
neither has a number, and it gets settled by whoever argues hardest or has
the most seniority in the room.`,
            question:
              "How do you make 'are we reliable enough to keep shipping?' a measurement instead of a shouting match?",
          },
          keyIdeas: [
            "SLI: a measured indicator (e.g. % of dashboard requests served <800ms without a 5xx).",
            "SLO: the target for that SLI over a window (e.g. 99.9% over 28 days).",
            "Error budget = 100% − SLO. 99.9% over 28 days ≈ 40 minutes of 'allowed' failure.",
            "Budget remaining → ship features. Budget exhausted → freeze features, spend the sprint on reliability. The rule is agreed in advance.",
            "Set the SLO from what users actually need, not 'as high as possible' — every extra nine slows delivery.",
          ],
          content: `## The problem with "be reliable"

"Reliable enough" with no number is unwinnable. One side feels the pages,
the other feels the roadmap pressure, and the decision goes to whoever is
more senior or more stubborn that day. SLOs replace the argument with
arithmetic.

## The three terms

**SLI — Service Level Indicator.** A thing you actually measure, expressed
as a ratio of good events to total events. Good SLIs are user-centric:

> proportion of \`/dashboard\` requests that return in <800ms with a non-5xx
> status

**SLO — Service Level Objective.** Your target for that SLI over a rolling
window:

> 99.9% of such requests, measured over the trailing 28 days

**SLA — Service Level Agreement.** A contractual SLO with penalties. Internal
teams usually have SLOs, not SLAs. Keep your internal SLO stricter than any
external SLA so you find out first.

## The error budget

If your SLO is 99.9%, then **0.1% of requests are allowed to fail** and
you're still meeting your objective. That 0.1% is a budget you can spend.

Over 28 days, 0.1% is roughly **40 minutes** of total downtime-equivalent —
covering deploys, dependency blips, bad config, everything.

| SLO | Error budget / 28 days |
|---|---|
| 99% | ~6.7 hours |
| 99.9% | ~40 minutes |
| 99.95% | ~20 minutes |
| 99.99% | ~4 minutes |

## The rule that ends the fight

Decide this **before** the incident, when nobody's adrenaline is up:

- **Budget remaining** (you're comfortably meeting the SLO): ship features.
  Take reasonable risks. Move fast. The budget exists to be spent.
- **Budget exhausted** (you've burned the 40 minutes): automatic feature
  freeze. The next sprint is reliability work — the flaky dependency, the
  missing timeout, the deploy that needs a canary. Features resume when the
  budget recovers.

Now "should we ship or stabilise?" has an answer that isn't about
personalities. Product doesn't have to trust engineering's vibe;
engineering doesn't have to win a debate. The burn-down chart decides.

## Burn rate alerts

You don't want to discover on day 28 that you blew the budget on day 3.
Alert on **burn rate** — how fast you're consuming budget:

- Burning 14x normal rate → you'll exhaust a 28-day budget in 2 days →
  page someone now.
- Burning 2x normal → ticket, look at it this week.

## Picking the number

Resist "99.99% because that sounds serious." Ask what the user genuinely
needs. Self-paced course content that people consume on a commute? 99.9%
is plenty, and the jump to 99.99% would cost roughly 10x the engineering
effort for 36 minutes less downtime a month that almost nobody would feel.
The SLO is a product decision wearing an ops costume.`,
          quiz: [
            {
              question: "An SLO of 99.9% over 28 days gives an error budget of roughly:",
              options: [
                "40 minutes",
                "7 hours",
                "4 minutes",
                "There is no downtime allowance",
              ],
              correctIndex: 0,
              explanation:
                "0.1% of 28 days ≈ 40 minutes. That budget covers everything: deploys, dependency failures, bad config — not just unplanned outages.",
            },
            {
              question: "The error budget for the period is exhausted. What does the pre-agreed policy say?",
              options: [
                "Nothing changes; keep shipping features",
                "Freeze feature work and spend the next sprint on reliability until the budget recovers",
                "Immediately raise the SLO to 99.99%",
                "Page the entire team regardless of severity",
              ],
              correctIndex: 1,
              explanation:
                "The point of the budget is that the ship-vs-stabilise decision is made in advance and driven by the number: budget gone → features pause, reliability work takes priority.",
            },
          ],
        },
        {
          slug: "the-four-golden-signals",
          title: "The Four Golden Signals: If You Only Had Four Graphs",
          summary:
            "Latency, traffic, errors, saturation — the minimal set that catches most incidents early.",
          difficulty: "BEGINNER",
          estimatedMinutes: 9,
          hook: {
            world: "dinnerRush",
            title: "Forty dashboards, missed it anyway",
            scenario: `Your team has 40 Grafana dashboards. When the 8 PM slowdown
hit, the signal was buried three dashboards deep and nobody was looking at
the right one. The post-mortem action item everyone agrees on: "we need
better dashboards" — which usually means dashboard #41.`,
            question:
              "If you could pin only four numbers to the wall, which four would have caught this the fastest?",
          },
          keyIdeas: [
            "Latency: how long requests take (split success vs error latency; watch percentiles).",
            "Traffic: demand on the system (RPS, concurrent users).",
            "Errors: rate of failed requests (explicit 5xx and implicit — wrong content, slow enough to be useless).",
            "Saturation: how full the most constrained resource is (CPU, memory, connection pool, queue depth) — the leading indicator.",
            "These four per service catch a large majority of incidents; add specifics only where they've proven necessary.",
          ],
        },
        {
          slug: "alerting-that-doesnt-cry-wolf",
          title: "Alerts That Mean Something: Page on Symptoms, Not Causes",
          summary:
            "37 alerts fired and the real one was #34. Alert on user pain, tie every alert to a runbook, delete the rest.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 10,
          hook: {
            world: "thePage",
            title: "The real alert was number 34 of 37",
            scenario: `At 2:11 AM your phone gets 37 alerts in six minutes: high CPU
on node 7, elevated GC on node 3, cache hit ratio dropped, queue depth up,
disk I/O high... Somewhere in there, alert #34 was "checkout success rate
below 95%" — the only one a user would feel. By the time you found it you'd
already spent 15 minutes chasing a CPU graph that was just a symptom.`,
            question:
              "How do you build an alert set where every page is real and points you at the problem?",
          },
          keyIdeas: [
            "Page on symptoms users feel (success rate, latency SLO burn), not on causes (CPU, GC) — causes become dashboards, not pages.",
            "Every alert must have: a runbook link, a clear owner, and an action. If there's no action, it's not an alert.",
            "Tune for signal: an alert that's ignored or muted is worse than no alert. Delete noisy ones.",
            "Use severities: page for 'users are hurting now', ticket for 'will hurt if ignored', log for everything else.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 11 — CLOUD & INFRASTRUCTURE
    // ===================================================================
    {
      slug: "cloud-infrastructure",
      title: "Level 11 · Cloud & Infrastructure",
      summary:
        "Where it runs: containers, scaling directions, autoscaling latency, CDNs, and storage types.",
      lessons: [
        {
          slug: "containers-and-why-they-exist",
          title: "Containers: What They Freeze and What They Don't",
          summary:
            "'Works on my machine' and the dependency/runtime isolation containers actually provide — and their limits.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "hnFrontPage",
            title: "“Works on my machine”, not in prod",
            scenario: `The deploy that was fine in staging fails in production with a
missing shared library. Staging had it installed months ago by hand; nobody
remembered. Three hours of an outage window go to reproducing an environment
that only ever existed in one person's memory.`,
            question:
              "What exactly does packaging the app in a container guarantee — and what does it still not?",
          },
          keyIdeas: [
            "A container image freezes the filesystem: your app, its libraries, the runtime, system packages — one artifact, same everywhere.",
            "It does NOT freeze: the kernel, the host's resources, network conditions, clock, or anything you fetch at runtime.",
            "Same image runs in dev, CI, staging, prod — reproducibility is the main win, isolation is second.",
            "Containers share the host kernel (lighter than VMs, weaker isolation boundary).",
          ],
        },
        {
          slug: "horizontal-vs-vertical-scaling",
          title: "Scale Up or Scale Out: When 'Bigger Box' Stops Working",
          summary:
            "The ceiling on vertical scaling, what going horizontal demands of your app, and stateless design.",
          difficulty: "BEGINNER",
          estimatedMinutes: 10,
          hook: {
            world: "flashSale",
            title: "Maxed out the biggest instance at 2 AM",
            scenario: `Each spike, the fix has been "move to a bigger instance."
Tonight you moved to the largest one the provider offers — 128 vCPUs, 1TB
RAM — and at 12:30 AM it's at 100% again. There is no bigger box to buy.
The app was never built to run as more than one process against one local
cache and one set of in-memory sessions.`,
            question:
              "Vertical scaling just hit its literal ceiling. What does 'scale out instead' require you to have already done?",
          },
          keyIdeas: [
            "Vertical (bigger machine): zero app changes, but a hard ceiling and a single failure domain, and price scales worse than linearly.",
            "Horizontal (more machines): near-limitless and fault-tolerant, but requires the app to be stateless and coordinated externally.",
            "Stateless = no session/state on the instance; push it to Redis/DB so any instance serves any request.",
            "Go horizontal early enough that the migration isn't a crisis; keep instances cattle, not pets.",
          ],
        },
        {
          slug: "autoscaling-that-keeps-up",
          title: "Autoscaling: Correct Policy, Still Too Slow",
          summary:
            "Reaction lag, warm pools, predictive scaling, and load-shedding for the minutes before capacity arrives.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 11,
          hook: {
            world: "ticketDrop",
            title: "10x in 60 seconds, scale-up in 4 minutes",
            scenario: `Your autoscaler is configured correctly: target 60% CPU, add
instances when exceeded. The ticket drop takes traffic from 2,000 to 20,000
RPS in 60 seconds. The autoscaler notices, requests instances, they boot,
they pull the container image, the app warms up, health checks pass — total
4 minutes. For those 4 minutes you're running at 10x load on 1x capacity.`,
            question:
              "The scaling policy is right and it still can't react in time. What do you do about the gap?",
          },
          keyIdeas: [
            "Reactive autoscaling always lags: detect → provision → boot → warm → healthy is minutes, spikes are seconds.",
            "Pre-scale for known events (ticket drops, sales) on a schedule; don't rely on reaction.",
            "Keep a warm pool / over-provision headroom so the first wave has somewhere to go.",
            "For the unavoidable gap: load-shed (fast 503 / queue) to protect the capacity you have rather than collapsing all of it.",
          ],
        },
        {
          slug: "cdns-and-the-edge",
          title: "CDNs: Serving 5 Crore Streams Without Melting One Data Centre",
          summary:
            "Edge caching, origin shielding, and why static and cacheable content should never reach your origin.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "streamingNight",
            title: "Origin in Mumbai, viewers in 40 countries",
            scenario: `The video origin lives in one Mumbai data centre. During the
final, five crore viewers worldwide pull the same video segments. If every
request goes to Mumbai, the origin's bandwidth and every intercontinental
link saturate, and viewers in São Paulo are fetching each 4-second segment
from the other side of the planet.`,
            question:
              "How do you serve the same bytes to five crore people globally without every request reaching your origin?",
          },
          keyIdeas: [
            "A CDN caches content at hundreds of edge POPs near users; a cache hit never touches your origin.",
            "Video segments, images, JS/CSS, and any cacheable API response should be served from the edge.",
            "Origin shielding: edges pull through a mid-tier so a cold cache causes one origin fetch, not thousands.",
            "Cache-Control headers are the contract; content-hashed filenames let you cache 'forever' and bust by URL.",
            "The edge also terminates TLS close to the user, cutting handshake RTT.",
          ],
        },
        {
          slug: "object-storage-vs-block-storage",
          title: "Why Not Just Put the Videos in Postgres",
          summary:
            "Object vs block vs file storage, and matching the storage type to access pattern, size, and durability needs.",
          difficulty: "BEGINNER",
          estimatedMinutes: 9,
          hook: {
            world: "streamingNight",
            title: "10 million uploads a day",
            scenario: `Creators upload 10 million videos a day, average 40MB. A
junior engineer suggests storing them as \`BYTEA\` columns in Postgres "so
it's all in one place." Do the maths out loud: that's 400TB/day into a
transactional database that also has to serve every other query, back
itself up, and replicate.`,
            question:
              "Spell out exactly what breaks if large binary blobs go into your primary database.",
          },
          keyIdeas: [
            "Object storage (S3-like): cheap, effectively infinite, HTTP API, high durability, great for large immutable blobs (media, backups, logs).",
            "Block storage (EBS-like): a virtual disk attached to one machine — low latency, for databases and filesystems.",
            "File storage (NFS-like): shared POSIX filesystem across machines — for legacy apps needing a mounted path.",
            "Blobs in the primary DB bloat backups, replication, and cache; store the blob in object storage and just the URL/key in the DB.",
          ],
        },
      ],
    },

    // ===================================================================
    // LEVEL 12 — ADVANCED SYSTEM DESIGN
    // ===================================================================
    {
      slug: "advanced-system-design",
      title: "Level 12 · Advanced System Design",
      summary:
        "Putting it together: rate limiters, notifications, feeds, payments, multi-region, and the classic warm-ups.",
      lessons: [
        {
          slug: "designing-a-rate-limiter",
          title: "Designing a Distributed Rate Limiter",
          summary:
            "Enforce one global limit per user across 40 servers that each see only a slice of that user's traffic.",
          difficulty: "ADVANCED",
          estimatedMinutes: 15,
          hook: {
            world: "flashSale",
            title: "100 req/s per user, across 40 servers",
            scenario: `Product rule: any single user gets 100 requests/second to the
API; beyond that, 429. Your API runs on 40 servers behind a load balancer
that spreads each user's requests across all of them. So server 12 might see
7 of a user's requests this second and server 30 sees 6 — no single server
can tell whether the user is at 13 req/s or 130.`,
            question:
              "Each server sees only part of a user's traffic. How do 40 of them enforce one shared limit accurately and fast?",
          },
          keyIdeas: [
            "Local-only counters can't see the global rate; a shared store (Redis) holds the authoritative count per key.",
            "Token bucket in Redis: one atomic script per request updates tokens + timestamp — O(1), allows bursts, cheap.",
            "The Redis call is on the hot path: pipeline it, keep it in-region, and fail open (allow) if Redis is briefly down.",
            "Reduce load with local pre-checks: each server tracks its own recent count and only consults Redis when plausibly near the limit.",
            "Sliding-window-log is accurate but memory-heavy; sliding-window-counter is the usual production compromise.",
          ],
          content: `## Why the obvious approach fails

Put a counter in each server's memory: \`requests[userId]++\`, reset every
second, 429 past 100. On one server this is perfect. On 40 servers behind a
round-robin load balancer, each server sees ~1/40th of a user's traffic, so
the *effective* limit is 100 × 40 = 4,000 req/s. The limit you configured
and the limit you enforce are off by the size of your fleet.

## The authoritative counter lives in Redis

All 40 servers share one counter per user in Redis. Every request runs a
small atomic update and reads back whether the user is over the limit.

### Token bucket, as one atomic operation

State per user: \`tokens\` (how many requests they may make right now) and
\`last_refill\` (when we last topped up).

On each request, atomically (a Lua script, so it's one round trip and no
race):

\`\`\`
now        = current time
elapsed    = now - last_refill
tokens     = min(burst, tokens + elapsed * refill_rate)   -- refill
if tokens >= 1:
    tokens = tokens - 1
    last_refill = now
    allow
else:
    last_refill = now
    deny (429, Retry-After = (1 - tokens) / refill_rate)
\`\`\`

\`refill_rate = 100/sec\`, \`burst = 100\` (or 200 to tolerate bursts). This
is O(1) time and space per user, allows short bursts, and smooths out
afterwards.

## It's on the hot path — treat it that way

Every single API request now does a Redis call before it does anything
useful. So:

- **Keep Redis in the same region/AZ** as the API. A cross-region hop here
  adds tens of ms to *every* request.
- **Pipeline / co-locate** the rate-limit check with other Redis work the
  request already does.
- **Fail open.** If Redis times out, *allow* the request. A rate limiter
  that takes your API down when it hiccups is worse than a rate limiter
  that occasionally lets a burst through. (Money-movement endpoints may
  choose fail-closed — decide per route.)

## Cutting the Redis load

At high RPS, one Redis call per request is itself a lot of load. Two common
optimisations:

1. **Local shortcut.** Each server keeps a rough local count of a user's
   recent requests. If the user is nowhere near 100/s locally, skip Redis
   entirely; only consult it when the local view says "getting close." Most
   users are never close, so most requests skip the shared call.
2. **Batch reservations.** A server asks Redis for a block of, say, 10
   tokens at once and hands them out locally. Fewer round trips, slightly
   less precise at the boundary.

## Algorithm choices, quickly

| Algorithm | Accuracy | Cost | Notes |
|---|---|---|---|
| Fixed window | Low (2x burst at edges) | Cheapest | A user can send 100 at 0:59.9 and 100 at 1:00.0 |
| Sliding window log | Exact | High memory (timestamp per request) | Only when you must be precise |
| Sliding window counter | Good | Low | Weighted blend of current + previous window — the usual pick |
| Token bucket | Good, allows bursts | Low | Two numbers per user; the default for APIs |

## The design in one paragraph

Token-bucket state per user in a same-AZ Redis, updated by one atomic Lua
script on each request, with each API server doing a local near-limit
pre-check to avoid the Redis call for the 95% of users nowhere near their
limit, failing open on Redis errors for normal routes, and returning
\`429\` with \`Retry-After\` when a bucket is empty.`,
          quiz: [
            {
              question:
                "Why can't each API server just keep its own in-memory request counter to enforce a per-user rate limit?",
              options: [
                "In-memory counters are too slow",
                "Each server sees only a fraction of the user's traffic, so the enforced limit is multiplied by the number of servers",
                "Memory counters can't be reset every second",
                "It would violate the token bucket algorithm",
              ],
              correctIndex: 1,
              explanation:
                "With N servers load-balanced, each sees ~1/N of a user's requests, so a local limit of L enforces an effective L×N. You need a shared authoritative counter.",
            },
            {
              question:
                "The Redis holding your rate-limit counters times out briefly. For a normal read API, what should the limiter do?",
              options: [
                "Fail closed — reject all requests until Redis recovers",
                "Fail open — allow requests through rather than take the API down",
                "Buffer all requests in memory until Redis returns",
                "Immediately shed 50% of traffic",
              ],
              correctIndex: 1,
              explanation:
                "For most routes, availability beats perfect limiting: fail open. A limiter that hard-fails your whole API when its datastore hiccups has become the outage. Money-movement routes may choose otherwise.",
            },
          ],
        },
        {
          slug: "designing-a-notification-system",
          title: "Designing a Notification System",
          summary:
            "Fan out 50M pushes in two minutes, across channels, without re-sending to people who already got it.",
          difficulty: "ADVANCED",
          estimatedMinutes: 13,
          hook: {
            world: "streamingNight",
            title: "“Match starting” to five crore devices",
            scenario: `Ninety seconds before the first ball, product wants a "match
starting now" push sent to every subscriber — about five crore devices —
delivered within two minutes so it's still relevant. Halfway through the
send, a deploy restarts the sender service. It must resume without
re-pushing the three crore devices that already got it (and annoying them).`,
            question:
              "How do you fan out 50M notifications fast, across channels, exactly once per user, and resume cleanly after a crash?",
          },
          keyIdeas: [
            "Pipeline: trigger → audience resolution → per-user preference & dedup check → channel routing (push/SMS/email) → provider adapters → delivery tracking.",
            "Fan out through a queue with many workers; partition the audience so work is resumable and parallel.",
            "Idempotency: a (notification_id, user_id) dedup record written before send makes crash-resume safe.",
            "Respect preferences and quiet hours at send time; suppress duplicates and rate-limit per user.",
            "Track delivery/open async via provider webhooks; retry failures with backoff, DLQ the permanently undeliverable.",
          ],
        },
        {
          slug: "designing-a-newsfeed",
          title: "Designing a News Feed: Fan-out on Write vs Read",
          summary:
            "The celebrity problem — precompute everyone's feed, or assemble on read, or both.",
          difficulty: "ADVANCED",
          estimatedMinutes: 13,
          hook: {
            world: "groupChat",
            title: "A five-crore-follower account just posted",
            scenario: `Your feed precomputes: when someone posts, you push that post
into every follower's feed list (fan-out on write). Reads are then instant.
It works great — until an account with five crore followers posts, and your
system has to do five crore writes for one action, and the celebrity's every
post causes a write storm.`,
            question:
              "Precomputing feeds makes reads fast but makes a celebrity's post catastrophically expensive. What's the way out?",
          },
          keyIdeas: [
            "Fan-out on write (push): cheap reads, expensive writes, terrible for high-follower accounts.",
            "Fan-out on read (pull): cheap writes, expensive reads (gather from everyone you follow at read time).",
            "Hybrid: push for normal accounts, pull for a small set of celebrities, merge at read time.",
            "Feeds are eventually consistent and can be approximate/ranked — you don't need every post instantly.",
          ],
        },
        {
          slug: "designing-a-payment-system",
          title: "Designing a Payment System",
          summary:
            "Move money exactly once across systems you don't control, keep a ledger, and be able to prove it later.",
          difficulty: "ADVANCED",
          estimatedMinutes: 15,
          hook: {
            world: "paymentsRail",
            title: "Exactly once, across banks you don't own",
            scenario: `A user pays a merchant. The flow touches your service, a
payment gateway, the user's bank, and the merchant's bank — none of which you
control, all of which can time out, and any of which can succeed while
telling you nothing. At the end of the day, finance must be able to
reconcile every paisa and explain any discrepancy.`,
            question:
              "How do you move money exactly once through systems that fail independently — and prove correctness afterward?",
          },
          keyIdeas: [
            "Double-entry ledger as the source of truth: every movement is two immutable, balanced entries. Never mutate; only append.",
            "State machine per payment (created → authorized → captured → settled / failed / refunded) with idempotent transitions.",
            "Idempotency keys end-to-end; treat every provider call as retryable and every provider response as possibly-lost.",
            "Reconcile nightly against each provider's report; the provider is the source of truth for its own leg.",
            "Webhooks are hints, not truth — verify signatures, dedupe, and confirm via a pull API before acting on money.",
          ],
        },
        {
          slug: "multi-region-and-disaster-recovery",
          title: "Multi-Region & Disaster Recovery: Pick RPO and RTO First",
          summary:
            "The Mumbai region went dark. What you can recover, how fast, and the architecture each target forces.",
          difficulty: "ADVANCED",
          estimatedMinutes: 13,
          hook: {
            world: "thePage",
            title: "The region just went dark",
            scenario: `At 4:52 AM, your entire cloud region — every AZ — becomes
unreachable. Provider status page confirms it. Everything you run is in that
one region. Leadership's first two questions: "How much data did we lose?"
and "When are we back?" You realise nobody ever wrote down the answers you're
now committing to live.`,
            question:
              "Before the outage, what two numbers should you have chosen — and what does each one force you to build?",
          },
          keyIdeas: [
            "RPO (Recovery Point Objective): how much data loss is acceptable — drives replication strategy.",
            "RTO (Recovery Time Objective): how long to be back — drives standby architecture.",
            "RPO ~0 needs synchronous cross-region replication (latency cost); RPO 5min is async WAL shipping.",
            "RTO minutes needs warm/hot standby with automated failover; RTO hours can restore from backup.",
            "Test failover on a schedule — an untested DR plan is a hypothesis, and regional failover is genuinely hard.",
          ],
        },
        {
          slug: "designing-a-url-shortener",
          title: "Designing a URL Shortener (The Warm-up, Done Right)",
          summary:
            "Key generation, read-heavy scaling, and what actually gets hard once one short link goes viral.",
          difficulty: "INTERMEDIATE",
          estimatedMinutes: 12,
          hook: {
            world: "flashSale",
            title: "One link, an SMS to two crore people",
            scenario: `Marketing shortens one campaign URL and blasts it via SMS to
two crore customers at 10:00 AM. Over the next hour, a large fraction tap it.
That's one row in your database — the mapping for that short code — being
read millions of times, plus every tap wanting a redirect in under 50ms, plus
analytics on every click.`,
            question:
              "It's the classic interview warm-up — so what part actually gets hard when a single code goes viral?",
          },
          keyIdeas: [
            "Short code: base62 of an incrementing ID, or a random 7-char code with a uniqueness check. ~62^7 ≈ 3.5 trillion codes.",
            "Overwhelmingly read-heavy: redirects are a cache lookup (the mapping is immutable), so hit ratio approaches 100%.",
            "A viral code is a hot key — replicate it / serve from CDN edge / local cache; don't let it hammer one shard.",
            "Click analytics must be async (fire an event, aggregate offline) so it never slows the redirect.",
            "301 vs 302: 301 is cached by browsers (fewer hits, less analytics fidelity); 302 keeps control. Usually 302.",
          ],
        },
      ],
    },
  ],
};

// Merge full lesson bodies + quizzes for lessons that shipped with only a
// hook + keyIdeas. Keeps this manifest readable while the prose lives in its
// own file. A lesson that already defines `content` inline is left untouched.
for (const mod of systemDesign.modules) {
  for (const lesson of mod.lessons) {
    const body = SD_BODIES[lesson.slug];
    if (!body) continue;
    if (!lesson.content) lesson.content = body.content;
    if (body.quiz && !lesson.quiz) lesson.quiz = body.quiz;
  }
}
