import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission, ROLE_LABEL } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { maskEmail } from "@/lib/admin/mask";
import { NoPermission } from "@/components/admin/NoPermission";
import { UserActions } from "@/components/admin/UserActions";
import { Card } from "@/components/ui/Card";

export const metadata = { title: "Admin · User" };

export default async function AdminUserDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await getAdminUser();
  if (!hasPermission(admin.role, "users.read")) return <NoPermission />;

  const { id } = await params;
  const [user, lessonsDone, problemsSolved, recentAudit] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        subscription: true,
      },
    }),
    prisma.lessonProgress.count({ where: { userId: id, status: "COMPLETED" } }),
    prisma.challengeAttempt.count({ where: { userId: id, status: "PASSED" } }),
    prisma.auditEvent.findMany({
      where: { targetType: "user", targetId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { actor: { select: { name: true, email: true } } },
    }),
  ]);
  if (!user) notFound();

  return (
    <div className="max-w-3xl">
      <nav className="mb-4 text-[12.5px] text-text-faint">
        <Link href="/admin/users" className="hover:text-text-muted">Users</Link> / {user.id}
      </nav>

      <h1 className="t-display-md mb-1">{user.name ?? "Learner"}</h1>
      <p className="t-body-sm mb-6 text-text-faint">
        {ROLE_LABEL[user.role]} · joined {user.createdAt.toISOString().slice(0, 10)}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="t-mono-label mb-2 text-text-faint">Account</p>
          <UserActions
            userId={user.id}
            maskedEmail={maskEmail(user.email)}
            status={user.status}
          />
          {user.suspendedReason && (
            <p className="mt-3 rounded-[var(--radius-md)] bg-danger-soft p-2.5 text-[12.5px] text-danger">
              Suspended: {user.suspendedReason}
            </p>
          )}
        </Card>

        <Card>
          <p className="t-mono-label mb-2 text-text-faint">Plan &amp; progress</p>
          <ul className="space-y-1 text-[13px] text-text-muted">
            <li>Plan: {user.subscription?.plan === "PRO" ? "Pro" : "Free"} ({user.subscription?.status ?? "—"})</li>
            <li>Lessons completed: {lessonsDone}</li>
            <li>Problems solved: {problemsSolved}</li>
            <li>Streak: {user.profile?.streakCount ?? 0} days</li>
            <li>Experience: {user.profile?.experienceLevel ?? "—"}</li>
          </ul>
        </Card>
      </div>

      <div className="mt-6">
        <p className="t-mono-label mb-2 text-text-faint">Recent admin activity on this account</p>
        {recentAudit.length === 0 ? (
          <p className="t-body-sm text-text-faint">None.</p>
        ) : (
          <ul className="divide-y divide-border rounded-[var(--radius-xl)] border border-border text-[12.5px]">
            {recentAudit.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 px-4 py-2.5">
                <span>
                  <span className="font-mono text-text-muted">{a.action}</span>
                  {a.reason && <span className="text-text-faint"> — {a.reason}</span>}
                </span>
                <span className="shrink-0 text-text-faint">
                  {a.actor?.name ?? a.actor?.email ?? "system"} ·{" "}
                  {a.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
