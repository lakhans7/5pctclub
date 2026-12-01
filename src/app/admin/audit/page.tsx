import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { NoPermission } from "@/components/admin/NoPermission";

export const metadata = { title: "Admin · Audit Log" };

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; actor?: string }>;
}) {
  const admin = await getAdminUser();
  if (!hasPermission(admin.role, "audit.read")) return <NoPermission />;

  const { action, actor } = await searchParams;

  const events = await prisma.auditEvent.findMany({
    where: {
      ...(action ? { action: { contains: action } } : {}),
      ...(actor ? { actor: { email: actor } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { name: true, email: true } } },
  });

  return (
    <div className="max-w-5xl">
      <h1 className="t-display-lg mb-1">Audit Log</h1>
      <p className="t-body-sm mb-5 text-text-faint">
        Append-only. Every mutation, plus PII reveals and exports. Never editable.
      </p>

      <form className="mb-4 flex gap-2" action="/admin/audit">
        <input
          name="action"
          defaultValue={action}
          placeholder="action contains… (e.g. content.publish)"
          className="w-64 rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-[13px] outline-none focus:border-indigo"
        />
        <input
          name="actor"
          defaultValue={actor}
          placeholder="actor email (exact)"
          className="w-56 rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-[13px] outline-none focus:border-indigo"
        />
        <button className="rounded-[var(--radius-md)] bg-text px-4 py-2 text-[13px] font-semibold text-bg">
          Filter
        </button>
      </form>

      <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="border-b border-border bg-bg text-left text-text-faint">
              <th className="px-3 py-2.5 font-semibold">Time (UTC)</th>
              <th className="px-3 py-2.5 font-semibold">Actor</th>
              <th className="px-3 py-2.5 font-semibold">Action</th>
              <th className="px-3 py-2.5 font-semibold">Target</th>
              <th className="px-3 py-2.5 font-semibold">Reason</th>
              <th className="px-3 py-2.5 font-semibold">Env</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-border last:border-0">
                <td className="whitespace-nowrap px-3 py-2 text-text-faint">
                  {e.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                </td>
                <td className="px-3 py-2">
                  {e.actor?.name ?? e.actor?.email ?? "system"}
                  <span className="ml-1 text-text-faint">({e.actorRole})</span>
                </td>
                <td className="px-3 py-2 font-mono">{e.action}</td>
                <td className="px-3 py-2 text-text-muted">
                  {e.targetType}
                  {e.targetId ? `:${e.targetId.slice(0, 8)}` : ""}
                </td>
                <td className="px-3 py-2 text-text-muted">{e.reason ?? "—"}</td>
                <td className="px-3 py-2 text-text-faint">{e.environment}</td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-12 text-center text-text-muted">
                  No audit events match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
