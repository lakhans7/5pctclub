# Content Guidelines

## The one non-negotiable rule

**Every piece of teaching content opens with a relatable, concrete scenario
before any theory.** No lesson, challenge, project, or debugging exercise
starts with a definition, a diagram, or an abstract statement of the
concept. It starts with a situation the learner immediately recognizes or
can picture — then the theory gets introduced *to explain that situation*.

This applies uniformly across every content type: lessons, challenges,
production-debugging scenarios, system design problems, project builders,
and the AI Mentor/Interviewer's own explanations. There is no section of
the product that gets to skip this.

### Why

Engineers remember concepts anchored to a story, not a definition. "A load
balancer distributes incoming requests across multiple servers using an
algorithm such as round robin or least connections" is forgettable. "It's
midnight, Big Billion Days just started, and three million people just
opened the app at once" is not — and by the time the theory shows up, the
learner already has a reason to care about it.

### Canonical examples (use these as the calibration bar)

| Concept | Hook | Why it works |
|---|---|---|
| Load Balancing | **Big Billion Days / Prime Day Sale** — 10x traffic in 60 seconds, one server can't take it | Everyone has refreshed a flash-sale page and hit an error. The pain is already felt before the lesson explains why. |
| Payments / Idempotency | **Justin Bieber's ticket drop** — two million fans click "Buy" simultaneously, retries and double-clicks overlap | Concert ticket chaos is a shared cultural memory; "how do you avoid charging someone twice" is an immediately obvious, high-stakes question. |

New content should find a hook of the same caliber: something the learner
has *personally experienced or vividly imagined* as a user, not just heard
about as an engineer. If you can't think of a scenario that good, that's a
signal to keep looking — not to fall back on a diagram.

### The pattern, structurally

This isn't just a writing style — it's enforced by the schema. `Lesson`,
`Challenge`, `Project`, and `SystemDesignProblem` (see
`prisma/schema.prisma`) all carry three required fields:

- **`hookTitle`** — a short name for the scenario (e.g. `"Big Billion Days
  Sale"`).
- **`hookScenario`** — the narrative itself. Written in second/third person,
  present tense where it helps immediacy, concrete numbers over vague ones
  ("three million people," not "a lot of users").
- **`hookQuestion`** — the tension the scenario raises, phrased as the exact
  question the rest of the content answers.

The main `content` field is written *assuming the hook already
happened* — it should refer back to the scenario ("At midnight, the
platform didn't scramble to build faster hardware...") rather than existing
as a generic, interchangeable explanation that happens to have a scenario
bolted on top.

### Debugging / production-incident content specifically

For `ChallengeCategory.DEBUGGING` content, the hook scenario *is* the
incident — the metrics, the on-call page, the support queue lighting up.
There's no separate "theory first" step to skip; the incident narrative
itself is the hook, and the investigation is where the theory shows up
(inline, as the learner reasons through logs/metrics/traces). See
`debug-checkout-double-charge` in `prisma/seed.ts` for the reference
example: it reuses the *same* Bieber-ticket-drop world as the payments
lesson, which is deliberate — recurring worlds make the platform feel like
one connected universe of examples, not a new random scenario every time.

### Reusing worlds across concepts

Where it fits naturally, reuse a scenario across multiple concepts instead
of inventing a new one each time (e.g. the ticket-drop world covers
payments idempotency, rate limiting, queueing, and inventory locking — all
real problems in the same event). This reinforces that these concepts
aren't isolated trivia; they're all pieces of the same system.

### Reference implementation

`prisma/seed.ts` contains two fully-worked examples that meet this bar:
`load-balancing` (Big Billion Days) and `idempotency-in-payments` (Bieber
ticket drop), plus one debugging challenge reusing the same payments world.
Copy their structure and prose register for new content.

## Content quality bar

Before publishing any lesson/challenge/project, ask: *would a senior
engineer find this hook genuinely illuminating, or does it feel like
marketing dressing on a textbook definition?* If the latter, rewrite the
scenario, don't just polish the prose.
