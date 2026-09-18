import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";

export default async function LearnPage() {
  const courses = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { orderIndex: "asc" },
    include: {
      modules: {
        orderBy: { orderIndex: "asc" },
        include: {
          lessons: {
            where: { status: "PUBLISHED" },
            orderBy: { orderIndex: "asc" },
          },
        },
      },
    },
  });

  return (
    <Container className="py-12">
      <h1 className="mb-10 text-2xl font-semibold tracking-tight">Learn</h1>

      <div className="flex flex-col gap-10">
        {courses.map((course) => (
          <div key={course.id}>
            <h2 className="mb-1 text-lg font-semibold">{course.title}</h2>
            <p className="mb-4 text-sm text-text-muted">{course.summary}</p>

            <div className="flex flex-col gap-6">
              {course.modules.map((mod) => (
                <div key={mod.id}>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-text-faint">
                    {mod.title}
                  </p>
                  <div className="flex flex-col divide-y divide-border rounded-[var(--radius-lg)] border border-border bg-surface">
                    {mod.lessons.map((lesson) => (
                      <Link
                        key={lesson.id}
                        href={`/learn/${course.slug}/${mod.slug}/${lesson.slug}`}
                        className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-bg-subtle"
                      >
                        <div>
                          <p className="font-medium">{lesson.title}</p>
                          <p className="text-sm text-text-muted">{lesson.summary}</p>
                        </div>
                        <Badge>{lesson.estimatedMinutes} min</Badge>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {courses.length === 0 && (
          <p className="text-text-muted">
            No published courses yet — run{" "}
            <code className="rounded bg-bg-subtle px-1.5 py-0.5">npm run db:seed</code>.
          </p>
        )}
      </div>
    </Container>
  );
}
