import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";

const tracks = [
  { name: "System Design", desc: "From CAP theorem to multi-region architecture." },
  { name: "AI Engineering", desc: "RAG, agents, tool calling, production LLM systems." },
  { name: "Backend Engineering", desc: "APIs, databases, queues, distributed systems." },
  { name: "Production Debugging", desc: "Real incidents. Real metrics. Real root causes." },
];

const hookExamples = [
  {
    concept: "Load Balancing",
    hook: "Big Billion Days Sale",
    detail:
      "10x traffic in sixty seconds. One server can't take the hit — so how do a hundred servers share it without anyone noticing?",
  },
  {
    concept: "Payments & Idempotency",
    hook: "Justin Bieber's Ticket Drop",
    detail:
      "Two million fans hit ‘Buy’ in the same second. Some double-click. Some retry on timeout. How do you charge each fan exactly once?",
  },
];

const faqs = [
  {
    q: "Is this just another video course platform?",
    a: "No. Every concept is taught through a relatable real-world scenario, then you practice it, build it, break it, and get evaluated by AI — not just watch and move on.",
  },
  {
    q: "Do I need prior system design experience?",
    a: "No. The curriculum starts from fundamentals and adapts to your onboarding answers — your experience level, goals, and available time.",
  },
  {
    q: "What does Pro include?",
    a: "The complete curriculum, AI Mentor, Listen Mode, the System Design Evaluator, projects, mock interviews, and advanced challenges.",
  },
  {
    q: "Is my progress private?",
    a: "Yes. We only collect what's needed to personalize your learning path — see our privacy controls in Settings.",
  },
];

export default function Home() {
  return (
    <main className="flex-1">
      {/* ---------------------------------------------------------------- */}
      {/* Nav */}
      {/* ---------------------------------------------------------------- */}
      <header className="border-b border-border">
        <Container className="flex h-16 items-center justify-between">
          <span className="text-lg font-semibold tracking-tight">5pctclub</span>
          <nav className="hidden items-center gap-8 text-sm text-text-muted md:flex">
            <a href="#curriculum" className="hover:text-text">Curriculum</a>
            <a href="#how-we-teach" className="hover:text-text">How we teach</a>
            <a href="#pricing" className="hover:text-text">Pricing</a>
            <a href="#faq" className="hover:text-text">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Button href="/login" variant="ghost" size="sm">Log in</Button>
            <Button href="/signup" size="sm">Start Learning</Button>
          </div>
        </Container>
      </header>

      {/* ---------------------------------------------------------------- */}
      {/* Hero */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-b border-border">
        <Container className="flex flex-col items-start gap-6 py-24 md:py-32">
          <Badge>An AI engineering learning environment — not a course platform</Badge>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-6xl">
            Learn to Build Real Software.
          </h1>
          <p className="max-w-xl text-lg text-text-muted">
            Master system design, backend engineering, AI development and
            production engineering through interactive learning and
            AI-powered practice.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button href="/signup" size="lg">Start Learning</Button>
            <Button href="#curriculum" variant="secondary" size="lg">
              Explore Curriculum
            </Button>
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How we teach — the hook-first pedagogy, made visible */}
      {/* ---------------------------------------------------------------- */}
      <section id="how-we-teach" className="border-b border-border bg-bg-subtle">
        <Container className="py-20">
          <div className="mb-12 max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              We never open with a diagram.
            </h2>
            <p className="mt-3 text-text-muted">
              Every concept starts with a scenario you already understand —
              then we build the theory to explain it.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {hookExamples.map((ex) => (
              <div
                key={ex.concept}
                className="rounded-[var(--radius-lg)] border border-border bg-surface p-6"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-accent">
                  {ex.concept}
                </p>
                <p className="mt-2 font-serif text-xl italic">&ldquo;{ex.hook}&rdquo;</p>
                <p className="mt-3 text-sm leading-relaxed text-text-muted">
                  {ex.detail}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Curriculum preview */}
      {/* ---------------------------------------------------------------- */}
      <section id="curriculum" className="border-b border-border">
        <Container className="py-20">
          <h2 className="mb-10 text-2xl font-semibold tracking-tight md:text-3xl">
            One connected learning journey.
          </h2>
          <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {tracks.map((t) => (
              <div key={t.name} className="bg-surface p-6">
                <h3 className="font-medium">{t.name}</h3>
                <p className="mt-2 text-sm text-text-muted">{t.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Practice loop */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-b border-border bg-bg-subtle">
        <Container className="py-20">
          <h2 className="mb-10 text-2xl font-semibold tracking-tight md:text-3xl">
            Learn → Practice → Build → Break → Debug → Improve.
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
              <h3 className="font-medium">AI Mentor</h3>
              <p className="mt-2 text-sm text-text-muted">
                Knows what you struggled with last time and brings it back
                until it sticks.
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
              <h3 className="font-medium">System Design Evaluator</h3>
              <p className="mt-2 text-sm text-text-muted">
                Draw your architecture. Get scored on scalability,
                availability, and failure handling — with hints, not answers.
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
              <h3 className="font-medium">Listen Mode</h3>
              <p className="mt-2 text-sm text-text-muted">
                Hear a concept explained, then answer follow-up questions out
                loud — built for your commute.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Pricing */}
      {/* ---------------------------------------------------------------- */}
      <section id="pricing" className="border-b border-border">
        <Container className="py-20">
          <h2 className="mb-10 text-2xl font-semibold tracking-tight md:text-3xl">
            Pricing
          </h2>
          <div className="grid gap-6 md:grid-cols-2 md:max-w-2xl">
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
              <h3 className="font-medium">Free</h3>
              <p className="mt-1 text-2xl font-semibold">₹0</p>
              <p className="mt-2 text-sm text-text-muted">Limited access to the curriculum.</p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-accent bg-surface p-6">
              <h3 className="font-medium">Pro</h3>
              <p className="mt-1 text-2xl font-semibold">₹499<span className="text-sm font-normal text-text-muted">/month</span></p>
              <p className="mt-2 text-sm text-text-muted">
                Full curriculum, AI Mentor, Listen Mode, System Design
                Evaluator, projects, and mock interviews.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* FAQ */}
      {/* ---------------------------------------------------------------- */}
      <section id="faq" className="border-b border-border bg-bg-subtle">
        <Container className="py-20">
          <h2 className="mb-10 text-2xl font-semibold tracking-tight md:text-3xl">
            Frequently asked questions
          </h2>
          <div className="max-w-2xl divide-y divide-border">
            {faqs.map((f) => (
              <div key={f.q} className="py-5">
                <p className="font-medium">{f.q}</p>
                <p className="mt-2 text-sm text-text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Footer */}
      {/* ---------------------------------------------------------------- */}
      <footer>
        <Container className="flex flex-col items-start justify-between gap-4 py-10 text-sm text-text-muted md:flex-row md:items-center">
          <span>© {new Date().getFullYear()} 5pctclub</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-text">Privacy</a>
            <a href="#" className="hover:text-text">Terms</a>
            <a href="#" className="hover:text-text">Contact</a>
          </div>
        </Container>
      </footer>
    </main>
  );
}
