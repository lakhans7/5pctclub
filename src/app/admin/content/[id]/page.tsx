import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminUser } from "@/lib/admin/guard";
import { hasPermission } from "@/lib/admin/permissions";
import { prisma } from "@/lib/prisma";
import { missingFieldsForReview } from "@/lib/admin/content-workflow";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { NoPermission } from "@/components/admin/NoPermission";
import type { ContentStatus } from "@/components/ui/StatusPill";

export const metadata = { title: "Admin · Edit content" };

export default async function AdminContentEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAdminUser();
  if (!hasPermission(user.role, "content.read")) return <NoPermission />;

  const { id } = await params;
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: {
      module: { include: { course: true } },
      versions: {
        orderBy: { version: "desc" },
        take: 5,
        include: { reviewer: { select: { name: true, email: true } } },
      },
    },
  });
  if (!lesson) notFound();

  return (
    <div className="max-w-6xl">
      <nav className="mb-4 flex items-center gap-2 text-[12.5px] text-text-faint">
        <Link href="/admin/content" className="hover:text-text-muted">Content</Link>
        <span>/</span>
        <span>{lesson.module.course.title}</span>
        <span>/</span>
        <span>{lesson.module.title.replace(/^Level \d+ · /, "")}</span>
      </nav>

      <ContentEditor
        lesson={{
          id: lesson.id,
          status: lesson.status as ContentStatus,
          version: lesson.currentVersion,
          title: lesson.title,
          summary: lesson.summary,
          difficulty: lesson.difficulty,
          estimatedMinutes: lesson.estimatedMinutes,
          hookTitle: lesson.hookTitle,
          hookScenario: lesson.hookScenario,
          hookQuestion: lesson.hookQuestion,
          content: lesson.content,
          rejectionReason: lesson.rejectionReason,
        }}
        canWrite={hasPermission(user.role, "content.write")}
        canPublish={hasPermission(user.role, "content.publish")}
        missingFields={missingFieldsForReview(lesson)}
      />

      {lesson.versions.length > 0 && (
        <div className="mt-8 max-w-2xl">
          <p className="t-mono-label mb-2 text-text-faint">Version history</p>
          <ul className="divide-y divide-border rounded-[var(--radius-xl)] border border-border text-[13px]">
            {lesson.versions.map((v) => (
              <li key={v.id} className="flex justify-between px-4 py-2.5">
                <span>
                  v{v.version} · reviewed by {v.reviewer?.name ?? v.reviewer?.email ?? "—"}
                </span>
                <span className="text-text-faint">
                  {v.createdAt.toISOString().slice(0, 10)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
