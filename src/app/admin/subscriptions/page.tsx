import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { maskEmail } from "@/lib/admin/mask";
import { NoPermission } from "@/components/admin/NoPermission";
import { Card } from "@/components/ui/Card";

export const metadata = { title: "Admin · Subscriptions" };

export default async function AdminSubscriptionsPage() {
  const admin = await getAdminUser();
  if (!hasPermission(admin.role, "billing.read")) return <NoPermission />;

  const [subs, active, pastDue] = await Promise.all([
    prisma.subscription.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: { user: { select: { email: true, name: true } } },
    }),
    prisma.subscription.count({ where: { plan: "PRO", status: "ACTIVE" } }),
    prisma.subscription.count({ where: { status: "PAST_DUE" } }),
  ]);

  const mrrUsd = active * 6; // ₹499 ≈ $6

  return (
    <div className="max-w-4xl">
      <h1 className="t-display-lg mb-1">Subscriptions</h1>
      <p className="t-body-sm mb-5 text-text-faint">
        Refunds and comps go through the payment provider abstraction — not a
        direct SDK call. Card details are never stored or shown.
      </p>

      <div className="mb-6 grid grid-cols-3 gap-3">
        <Card variant="list" className="text-center">
          <p className="font-[var(--font-display)] text-[20px] font-semibold">{active}</p>
          <p className="mt-0.5 text-[10.5px] text-text-faint">Active Pro</p>
        </Card>
        <Card variant="list" className="text-center">
          <p className="font-[var(--font-display)] text-[20px] font-semibold">${mrrUsd}</p>
          <p className="mt-0.5 text-[10.5px] text-text-faint">Est. MRR</p>
        </Card>
        <Card variant="list" className="text-center">
          <p
            className="font-[var(--font-display)] text-[20px] font-semibold"
            style={{ color: pastDue > 0 ? "var(--color-danger)" : undefined }}
          >
            {pastDue}
          </p>
          <p className="mt-0.5 text-[10.5px] text-text-faint">Past due</p>
        </Card>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border bg-bg text-left text-text-faint">
              <th className="px-4 py-2.5 font-semibold">User</th>
              <th className="px-4 py-2.5 font-semibold">Plan</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 font-semibold">Renews</th>
            </tr>
          </thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-0">
                <td className="px-4 py-2.5">
                  {s.user.name ?? "—"}{" "}
                  <span className="text-text-faint">{maskEmail(s.user.email)}</span>
                </td>
                <td className="px-4 py-2.5 text-text-muted">{s.plan}</td>
                <td className="px-4 py-2.5 text-text-muted">{s.status}</td>
                <td className="px-4 py-2.5 text-text-faint">
                  {s.currentPeriodEnd?.toISOString().slice(0, 10) ?? "—"}
                </td>
              </tr>
            ))}
            {subs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-text-muted">
                  No subscriptions.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
