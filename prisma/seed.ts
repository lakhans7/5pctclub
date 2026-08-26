/**
 * Demo content seed.
 *
 * These two lessons exist to encode the platform's core pedagogy pattern
 * as *working examples* future content (and future Claude sessions) should
 * copy: every lesson opens with a `hookScenario` — a concrete, relatable
 * situation — before any theory. See docs/CONTENT_GUIDELINES.md.
 */
import { PrismaClient, ChallengeCategory, Difficulty } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const course = await prisma.course.upsert({
    where: { slug: "system-design" },
    update: {},
    create: {
      slug: "system-design",
      title: "System Design",
      summary: "From fundamentals to multi-region architecture.",
      status: "PUBLISHED",
      orderIndex: 0,
    },
  });

  const fundamentals = await prisma.module.upsert({
    where: { courseId_slug: { courseId: course.id, slug: "fundamentals" } },
    update: {},
    create: {
      courseId: course.id,
      slug: "fundamentals",
      title: "Fundamentals",
      summary: "The building blocks every system design answer relies on.",
      orderIndex: 0,
    },
  });

  await prisma.lesson.upsert({
    where: { moduleId_slug: { moduleId: fundamentals.id, slug: "load-balancing" } },
    update: {},
    create: {
      moduleId: fundamentals.id,
      slug: "load-balancing",
      title: "Load Balancing",
      summary: "Why one server is never enough, and how traffic gets shared.",
      status: "PUBLISHED",
      difficulty: Difficulty.BEGINNER,
      orderIndex: 0,
      estimatedMinutes: 15,

      hookTitle: "Big Billion Days Sale",
      hookQuestion:
        "How does an e-commerce site take 10x its normal traffic in sixty seconds without falling over?",
      hookScenario: `It's 12:00 AM. Big Billion Days just started.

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
          options: [
            "Round robin",
            "Least connections",
            "Random selection",
          ],
          correctIndex: 1,
          explanation:
            "Least connections accounts for servers already tied up with slow requests (like checkout), instead of blindly cycling through servers regardless of how busy they are.",
        },
      ],
      relatedLessonIds: [],
    },
  });

  const paymentsModule = await prisma.module.upsert({
    where: { courseId_slug: { courseId: course.id, slug: "payments-and-consistency" } },
    update: {},
    create: {
      courseId: course.id,
      slug: "payments-and-consistency",
      title: "Payments & Consistency",
      summary: "Making sure money moves exactly once, even when everything retries.",
      orderIndex: 1,
    },
  });

  await prisma.lesson.upsert({
    where: {
      moduleId_slug: { moduleId: paymentsModule.id, slug: "idempotency-in-payments" },
    },
    update: {},
    create: {
      moduleId: paymentsModule.id,
      slug: "idempotency-in-payments",
      title: "Idempotency in Payment Systems",
      summary: "How to charge a card exactly once, even under retries and double-clicks.",
      status: "PUBLISHED",
      difficulty: Difficulty.INTERMEDIATE,
      orderIndex: 0,
      estimatedMinutes: 15,

      hookTitle: "Justin Bieber's Ticket Drop",
      hookQuestion:
        "Two million fans click 'Buy' in the same second. How do you guarantee each one is charged exactly once?",
      hookScenario: `Tickets for the show go live at 10:00 AM sharp.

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
one ticket — and your support queue fills up with chargebacks by 10:05.

This lesson is about the one concept that prevents that: **idempotency**,
and how "payments overlap" like this gets avoided in practice.`,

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
      relatedLessonIds: [],
    },
  });

  await prisma.challenge.upsert({
    where: { slug: "debug-checkout-double-charge" },
    update: {},
    create: {
      slug: "debug-checkout-double-charge",
      title: "Debug: Fans Are Being Charged Twice",
      category: ChallengeCategory.DEBUGGING,
      difficulty: Difficulty.INTERMEDIATE,
      status: "PUBLISHED",

      hookTitle: "Justin Bieber's Ticket Drop — Support queue is on fire",
      hookQuestion: "Find why some fans were charged twice, using the logs and metrics provided.",
      hookScenario: `It's 10:04 AM, four minutes after the ticket drop opened.

Support tickets are pouring in: "I was charged twice for one ticket."
Your dashboard shows payment success rate at 99.2% — nothing looks
obviously broken. But the finance team just flagged 340 duplicate charges
in the last four minutes, all for the same event.

You have access to the payment service logs and the idempotency-key
store's write metrics. Something is letting duplicate charges through
despite the idempotency layer supposedly being in place.`,

      problemStatement: `Given a redacted log excerpt showing two requests with the *same*
idempotency key both resulting in a successful charge 400ms apart, identify
the root cause and propose a fix. (Hint: check whether the idempotency
key lookup-and-charge is a single atomic operation, or two separate steps
that can race.)`,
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
          description:
            "Two requests with the same idempotency key arrive 5ms apart",
          expected: "Exactly one charge is created; the second request returns the first's result",
        },
      ],
    },
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
