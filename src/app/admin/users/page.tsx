import Link from "next/link";
import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission, ROLE_LABEL } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { maskEmail } from "@/lib/admin/mask";
import { NoPermission } from "@/components/admin/NoPermission";
import { Tag } from "@/components/ui/Tag";

export const metadata = { title: "Admin · Users" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const admin = await getAdminUser();
  if (!hasPermission(admin.role, "users.read")) return <NoPermission />;

  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  // Search by EXACT email or user id only — no partial-match browsing (§4.3).
  const users = query
    ? await prisma.user.findMany({
        where: { OR: [{ email: query }, { id: query }] },
        include: { subscription: { select: { plan: true } } },
        take: 20,
      })
    : await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        include: { subscription: { select: { plan: true } } },
        take: 25,
      });

  return (
    <div className="max-w-4xl">
      <h1 className="t-display-lg mb-1">Users</h1>
      <p className="t-body-sm mb-5 text-text-faint">
        Search by exact email or user ID. Identity is masked by default.
      </p>

      <form className="mb-5 flex gap-2" action="/admin/users">
        <input
          name="q"
          defaultValue={query}
          placeholder="exact@email.com or user id"
          className="w-80 rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-[13.5px] outline-none focus:border-indigo"
        />
        <button className="rounded-[var(--radius-md)] bg-text px-4 py-2 text-[13px] font-semibold text-bg">
          Search
        </button>
      </form>

      <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border bg-bg text-left text-text-faint">
              <th className="px-4 py-2.5 font-semibold">Identity</th>
              <th className="px-4 py-2.5 font-semibold">Plan</th>
              <th className="px-4 py-2.5 font-semibold">Role</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 font-semibold">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0 hover:bg-border-soft">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/users/${u.id}`} className="font-medium text-indigo hover:underline">
                    {u.name ?? "—"}
                  </Link>
                  <span className="ml-2 text-text-faint">{maskEmail(u.email)}</span>
                </td>
                <td className="px-4 py-2.5 text-text-muted">
                  {u.subscription?.plan === "PRO" ? "Pro" : "Free"}
                </td>
                <td className="px-4 py-2.5 text-text-muted">{ROLE_LABEL[u.role]}</td>
                <td className="px-4 py-2.5">
                  {u.status === "ACTIVE" ? (
                    <Tag tone="done">Active</Tag>
                  ) : (
                    <Tag tone="error">{u.status.replace("_", " ")}</Tag>
                  )}
                </td>
                <td className="px-4 py-2.5 text-text-faint">
                  {u.createdAt.toISOString().slice(0, 10)}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-text-muted">
                  {query ? "No user with that exact email or ID." : "No users."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
