import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { NoPermission } from "@/components/admin/NoPermission";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/Progress";

export const metadata = { title: "Admin · AI Usage" };

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}

export default async function AdminAiUsagePage() {
  const admin = await getAdminUser();
  if (!hasPermission(admin.role, "ai.read")) return <NoPermission />;

  const since7 = daysAgo(7);
  const [byModel, topUsers, total] = await Promise.all([
    prisma.aiMessage.groupBy({
      by: ["model"],
      where: { role: "ASSISTANT", createdAt: { gte: since7 } },
      _sum: { tokenCount: true },
      _count: true,
    }),
    prisma.aiMessage.groupBy({
      by: ["sessionId"],
      where: { role: "USER", createdAt: { gte: since7 } },
      _count: true,
      orderBy: { _count: { sessionId: "desc" } },
      take: 10,
    }),
    prisma.aiMessage.aggregate({
      where: { role: "ASSISTANT", createdAt: { gte: since7 } },
      _sum: { tokenCount: true },
      _count: true,
    }),
  ]);

  const tokens = total._sum.tokenCount ?? 0;
  const costUsd = (tokens / 1_000_000) * 3;
  const monthlyBudget = 7500;
  const pct = Math.min(100, Math.round((costUsd / monthlyBudget) * 100));

  return (
    <div className="max-w-3xl">
      <h1 className="t-display-lg mb-1">AI Usage</h1>
      <p className="t-body-sm mb-5 text-text-faint">
        Last 7 days. Cost is estimated from token counts (the dev provider does
        not bill). Controls — per-user limits, model routing, and the kill
        switch — are Super Admin and not yet wired in this build.
      </p>

      <Card className="mb-6">
        <p className="t-mono-label text-text-faint">Estimated spend vs monthly budget</p>
        <p className="mt-1 font-[var(--font-display)] text-[24px] font-semibold">
          ${costUsd.toFixed(2)} <span className="text-[13px] text-text-faint">/ ${monthlyBudget}</span>
        </p>
        <ProgressBar
          className="mt-3"
          value={pct}
          tone={pct >= 90 ? "danger" : pct >= 75 ? "amber" : "teal"}
        />
        <p className="mt-1 t-body-sm text-text-faint">
          {total._count} completions · {tokens.toLocaleString()} tokens
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="t-mono-label mb-2 text-text-faint">By model</p>
          <ul className="space-y-1 text-[13px] text-text-muted">
            {byModel.map((m) => (
              <li key={m.model ?? "?"} className="flex justify-between">
                <span>{m.model ?? "unknown"}</span>
                <span>{(m._sum.tokenCount ?? 0).toLocaleString()} tok</span>
              </li>
            ))}
            {byModel.length === 0 && <li className="text-text-faint">No usage yet.</li>}
          </ul>
        </Card>
        <Card>
          <p className="t-mono-label mb-2 text-text-faint">Most active sessions</p>
          <ul className="space-y-1 text-[13px] text-text-muted">
            {topUsers.map((u) => (
              <li key={u.sessionId} className="flex justify-between">
                <span className="font-mono">{u.sessionId.slice(0, 10)}</span>
                <span>{u._count} messages</span>
              </li>
            ))}
            {topUsers.length === 0 && <li className="text-text-faint">No usage yet.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
