import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { NoPermission } from "@/components/admin/NoPermission";
import { Card } from "@/components/ui/Card";

export const metadata = { title: "Admin · Analytics" };

function since(d: number) {
  return new Date(Date.now() - d * 86_400_000);
}

export default async function AdminAnalyticsPage() {
  const admin = await getAdminUser();
  if (!hasPermission(admin.role, "analytics.read")) return <NoPermission />;

  const [learners, activated, activeWeekUsers, proCount, lessonsWeek, challengesWeek] =
    await Promise.all([
      prisma.user.count({ where: { role: "LEARNER" } }),
      prisma.user.count({
        where: { role: "LEARNER", lessonProgress: { some: { status: "COMPLETED" } } },
      }),
      prisma.lessonProgress
        .findMany({
          where: { updatedAt: { gte: since(7) } },
          select: { userId: true },
          distinct: ["userId"],
        })
        .then((r) => r.length),
      prisma.subscription.count({ where: { plan: "PRO", status: "ACTIVE" } }),
      prisma.lessonProgress.count({
        where: { status: "COMPLETED", completedAt: { gte: since(7) } },
      }),
      prisma.challengeAttempt.count({
        where: { status: "PASSED", updatedAt: { gte: since(7) } },
      }),
    ]);

  const activationRate = learners ? Math.round((activated / learners) * 100) : 0;
  const conversionRate = learners ? Math.round((proCount / learners) * 100) : 0;

  const metrics = [
    { label: "Registered learners", value: learners },
    { label: "Activation (first lesson done)", value: `${activationRate}%` },
    { label: "Weekly active learners", value: activeWeekUsers },
    { label: "Free → Pro conversion", value: `${conversionRate}%` },
    { label: "Lessons completed (7d)", value: lessonsWeek },
    { label: "Challenges solved (7d)", value: challengesWeek },
  ];

  return (
    <div className="max-w-3xl">
      <h1 className="t-display-lg mb-1">Analytics</h1>
      <p className="t-body-sm mb-5 text-text-faint">
        Aggregate only — no individual learner behaviour here (that&apos;s the
        separately-permissioned Users screen). Cohort comparison and CSV export
        are follow-ups.
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        {metrics.map((m) => (
          <Card key={m.label} variant="list">
            <p className="font-[var(--font-display)] text-[22px] font-semibold">{m.value}</p>
            <p className="mt-1 text-[11px] text-text-faint">{m.label}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
