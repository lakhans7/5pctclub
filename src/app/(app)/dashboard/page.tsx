import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboard } from "@/lib/learning/dashboard";
import { greeting } from "@/lib/skill";
import { Card } from "@/components/ui/Card";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button } from "@/components/ui/Button";
import { Tag, difficultyTone } from "@/components/ui/Tag";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";

export const metadata = { title: "Home" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const d = await getDashboard(session.user.id);
  const timeOfDay = greeting();

  return (
    <main className="anim-view-enter mx-auto w-full max-w-3xl px-5 py-8">
      {/* App bar */}
      <div className="mb-7">
        <p className="t-body-sm text-text-faint">
          Good {timeOfDay}
        </p>
        <h1 className="t-display-lg">{d.user.name ?? "Learner"}</h1>
      </div>

      <div className="space-y-8">
        {/* Continue Learning */}
        <section>
          <SectionLabel action={{ label: "All tracks", href: "/learn" }}>
            Continue learning
          </SectionLabel>
          {d.continueLearning ? (
            <Card>
              <h2 className="t-display-md">{d.continueLearning.title}</h2>
              <p className="t-body mt-1 text-text-muted">{d.continueLearning.summary}</p>
              <div className="mt-4">
                <ProgressBar value={d.continueLearning.pct} tone="teal" />
                <div className="mt-1.5 flex justify-between">
                  <span className="t-mono-data text-text-faint">
                    Step {d.continueLearning.stepIndex} of {d.continueLearning.stepTotal}
                  </span>
                  <span className="t-mono-data text-text-faint">
                    {d.continueLearning.pct}%
                  </span>
                </div>
              </div>
              <Button href={d.continueLearning.href} size="sm" className="mt-4 w-full sm:w-auto">
                Resume lesson
              </Button>
            </Card>
          ) : (
            <Card>
              <h2 className="t-display-md">Start your first lesson</h2>
              <p className="t-body mt-1 text-text-muted">
                Begin with Level 1 — the fundamentals every later topic builds on.
              </p>
              <Button href="/learn" size="sm" className="mt-4">
                Browse the curriculum
              </Button>
            </Card>
          )}
        </section>

        {/* Today's Goal */}
        <section>
          <SectionLabel>Today&apos;s goal</SectionLabel>
          <Card className="flex items-center gap-5">
            <ProgressRing
              current={d.dailyGoal.completedMinutes}
              target={d.dailyGoal.targetMinutes}
            />
            <p className="t-body text-text-muted">
              Complete{" "}
              <span className="font-semibold text-text">
                {d.dailyGoal.targetMinutes} min
              </span>{" "}
              of {d.dailyGoal.subject} today to keep your streak alive.
            </p>
          </Card>
        </section>

        {/* Your Path */}
        {d.path.length > 0 && (
          <section>
            <SectionLabel>Your path · System Design</SectionLabel>
            <div className="-mx-5 overflow-x-auto px-5">
              <ol className="flex min-w-max items-start gap-0">
                {d.path.map((node, i) => (
                  <li key={node.id} className="flex items-center">
                    <div className="flex w-24 flex-col items-center gap-2 text-center">
                      <span
                        className="flex h-3 w-3 items-center justify-center rounded-full"
                        style={{
                          background:
                            node.status === "done"
                              ? "var(--color-teal)"
                              : node.status === "current"
                                ? "var(--color-indigo)"
                                : "var(--color-border)",
                          boxShadow:
                            node.status === "current"
                              ? "0 0 0 4px var(--color-indigo-soft)"
                              : undefined,
                        }}
                        aria-hidden
                      />
                      <span
                        className={
                          "t-body-sm leading-tight " +
                          (node.status === "locked" ? "text-text-faint" : "text-text-muted")
                        }
                      >
                        {node.name}
                      </span>
                      <span className="sr-only">
                        {node.name}: {node.status}
                      </span>
                    </div>
                    {i < d.path.length - 1 && (
                      <span
                        className="mt-1.5 h-0.5 w-6 shrink-0"
                        style={{
                          background:
                            node.status === "done"
                              ? "var(--color-teal)"
                              : "var(--color-border)",
                        }}
                        aria-hidden
                      />
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* Recommended */}
        {d.recommendations.length > 0 && (
          <section>
            <SectionLabel>Recommended for you</SectionLabel>
            <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
              {d.recommendations.map((r) => (
                <Link
                  key={r.id}
                  href={r.href}
                  className="w-52 shrink-0 rounded-[var(--radius-xl)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
                >
                  <Tag
                    tone={
                      r.reason === "weak_area"
                        ? "warning"
                        : r.reason === "keep_going"
                          ? "done"
                          : "info"
                    }
                  >
                    {r.reason === "weak_area"
                      ? "Weak area"
                      : r.reason === "keep_going"
                        ? "Keep going"
                        : "Next up"}
                  </Tag>
                  <p className="t-label-md mt-2">{r.title}</p>
                  <p className="t-body-sm mt-1 text-text-muted">{r.rationale}</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Skill Map */}
        {d.skills.length > 0 && (
          <section>
            <SectionLabel action={{ label: "Full map", href: "/profile" }}>
              Skill map
            </SectionLabel>
            <Card className="space-y-3">
              {d.skills.slice(0, 5).map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 truncate text-[13px] text-text-muted">
                    {s.name}
                  </span>
                  <ProgressBar value={s.score} skillName={s.name} showValue />
                </div>
              ))}
            </Card>
          </section>
        )}

        {/* Daily Challenge */}
        {d.dailyChallenge && (
          <section>
            <SectionLabel>Daily challenge</SectionLabel>
            <Card>
              <div className="mb-2">
                <Tag tone={difficultyTone(d.dailyChallenge.difficulty)}>
                  {d.dailyChallenge.difficulty}
                </Tag>
              </div>
              <h3 className="t-display-sm">{d.dailyChallenge.title}</h3>
              <p className="t-body mt-1 text-text-muted">
                {d.dailyChallenge.hookQuestion}
              </p>
              <Button
                href={`/practice/${d.dailyChallenge.slug}`}
                variant="outline"
                size="sm"
                className="mt-4"
              >
                Start challenge
              </Button>
            </Card>
          </section>
        )}

        {/* Mentor strip */}
        {d.mentorInsight && (
          <Link
            href="/mentor"
            className="block rounded-[var(--radius-xl)] bg-indigo-soft p-4 transition-opacity hover:opacity-90"
          >
            <p className="t-mono-label mb-1 text-indigo">AI Mentor</p>
            <p className="t-body text-text">{d.mentorInsight}</p>
          </Link>
        )}
      </div>
    </main>
  );
}
