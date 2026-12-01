import Link from "next/link";
import { getAdminUser } from "@/lib/admin/guard";
import { prisma } from "@/lib/prisma";
import { permissionsFor } from "@/lib/admin/permissions";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/Progress";

export const metadata = { title: "Admin · Overview" };

function since(days: number) {
  return new Date(Date.now() - days * 86_400_000);
}

export default async function AdminOverview() {
  const user = await getAdminUser();
  const perms = permissionsFor(user.role);

  const [awaitingReview, signups24h, signups7d, activeSubs, aiSpend7d] = await Promise.all([
    prisma.lesson.count({ where: { status: "REVIEW" } }),
    prisma.user.count({ where: { createdAt: { gte: since(1) }, role: "LEARNER" } }),
    prisma.user.count({ where: { createdAt: { gte: since(7) }, role: "LEARNER" } }),
    prisma.subscription.count({ where: { plan: "PRO", status: "ACTIVE" } }),
    prisma.aiMessage.aggregate({
      _sum: { tokenCount: true },
      where: { createdAt: { gte: since(7) }, role: "ASSISTANT" },
    }),
  ]);

  // Rough cost model for the dev provider — replace with ai_usage cost_paise in prod.
  const tokens7d = aiSpend7d._sum.tokenCount ?? 0;
  const estCostUsd = (tokens7d / 1_000_000) * 3;
  const monthlyBudgetUsd = 7500;
  const budgetPct = Math.min(100, Math.round((estCostUsd / monthlyBudgetUsd) * 100));

  const cards: {
    label: string;
    value: string;
    sub?: string;
    href?: string;
    show: boolean;
    tone?: "amber" | "danger";
  }[] = [
    {
      label: "Content awaiting review",
      value: String(awaitingReview),
      sub: "In the review queue",
      href: "/admin/content?status=REVIEW",
      show: perms.includes("content.read"),
      tone: awaitingReview > 0 ? "amber" : undefined,
    },
    {
      label: "New signups",
      value: String(signups24h),
      sub: `${signups7d} in the last 7 days`,
      href: "/admin/users",
      show: perms.includes("users.read"),
    },
    {
      label: "Active Pro subscriptions",
      value: String(activeSubs),
      sub: "Currently billing",
      href: "/admin/subscriptions",
      show: perms.includes("billing.read"),
    },
    {
      label: "AI spend (est, 7d)",
      value: `$${estCostUsd.toFixed(2)}`,
      sub: `${budgetPct}% of monthly budget`,
      href: "/admin/ai-usage",
      show: perms.includes("ai.read"),
      tone: budgetPct >= 90 ? "danger" : budgetPct >= 75 ? "amber" : undefined,
    },
  ];

  return (
    <div className="max-w-4xl">
      <h1 className="t-display-lg mb-1">Overview</h1>
      <p className="t-body-sm mb-6 text-text-faint">Operational health — each card links to where you act on it.</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {cards.filter((c) => c.show).map((c) => {
          const inner = (
            <Card className="h-full">
              <p className="t-mono-label text-text-faint">{c.label}</p>
              <p
                className="mt-2 font-[var(--font-display)] text-[26px] font-semibold"
                style={{
                  color:
                    c.tone === "danger"
                      ? "var(--color-danger)"
                      : c.tone === "amber"
                        ? "var(--color-amber)"
                        : undefined,
                }}
              >
                {c.value}
              </p>
              {c.sub && <p className="t-body-sm mt-0.5 text-text-muted">{c.sub}</p>}
              {c.label.startsWith("AI spend") && (
                <ProgressBar
                  className="mt-3"
                  value={budgetPct}
                  tone={budgetPct >= 90 ? "danger" : budgetPct >= 75 ? "amber" : "teal"}
                />
              )}
            </Card>
          );
          return c.href ? (
            <Link key={c.label} href={c.href} className="block">
              {inner}
            </Link>
          ) : (
            <div key={c.label}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}
