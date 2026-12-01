import Link from "next/link";
import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { StatusPill, type ContentStatus } from "@/components/ui/StatusPill";
import { NoPermission } from "@/components/admin/NoPermission";

export const metadata = { title: "Admin · Content" };

const STATUSES: (ContentStatus | "ALL")[] = ["ALL", "DRAFT", "REVIEW", "PUBLISHED", "ARCHIVED"];

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await getAdminUser();
  if (!hasPermission(user.role, "content.read")) return <NoPermission />;

  const { status } = await searchParams;
  const filter = STATUSES.includes(status as ContentStatus) ? (status as ContentStatus) : "ALL";

  const lessons = await prisma.lesson.findMany({
    where: filter === "ALL" ? {} : { status: filter },
    orderBy: { updatedAt: "desc" },
    include: {
      module: { include: { course: true } },
      lastEditor: { select: { name: true, email: true } },
    },
    take: 200,
  });

  return (
    <div className="max-w-5xl">
      <h1 className="t-display-lg mb-1">Content</h1>
      <p className="t-body-sm mb-5 text-text-faint">
        Courses → Modules → Lessons. {lessons.length} shown.
      </p>

      <div className="mb-4 flex gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "ALL" ? "/admin/content" : `/admin/content?status=${s}`}
            className={
              "rounded-[var(--radius-pill)] border px-3 py-1 text-[12.5px] font-semibold " +
              (filter === s
                ? "border-transparent bg-text text-bg"
                : "border-border text-text-muted hover:text-text")
            }
          >
            {s === "ALL" ? "All" : s}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-xl)] border border-border">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border bg-bg text-left text-text-faint">
              <th className="px-4 py-2.5 font-semibold">Title</th>
              <th className="px-4 py-2.5 font-semibold">Track</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 font-semibold">Last editor</th>
              <th className="px-4 py-2.5 font-semibold">v</th>
              <th className="px-4 py-2.5 font-semibold">Modified</th>
            </tr>
          </thead>
          <tbody>
            {lessons.map((l) => (
              <tr key={l.id} className="border-b border-border last:border-0 hover:bg-border-soft">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/content/${l.id}`} className="font-medium text-indigo hover:underline">
                    {l.title}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-text-muted">
                  {l.module.title.replace(/^Level \d+ · /, "")}
                </td>
                <td className="px-4 py-2.5">
                  <StatusPill status={l.status as ContentStatus} />
                </td>
                <td className="px-4 py-2.5 text-text-muted">
                  {l.lastEditor?.name ?? l.lastEditor?.email ?? "—"}
                </td>
                <td className="px-4 py-2.5 text-text-faint">{l.currentVersion}</td>
                <td className="px-4 py-2.5 text-text-faint">
                  {l.updatedAt.toISOString().slice(0, 10)}
                </td>
              </tr>
            ))}
            {lessons.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-text-muted">
                  {filter === "ALL" ? "No content yet." : `No ${filter.toLowerCase()} content.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
