import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Tag, difficultyTone } from "@/components/ui/Tag";
import { LessonActions } from "@/components/app/LessonActions";

interface Props {
  params: Promise<{ courseSlug: string; moduleSlug: string; lessonSlug: string }>;
}

interface QuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export async function generateMetadata({ params }: Props) {
  const { lessonSlug } = await params;
  const lesson = await prisma.lesson.findFirst({
    where: { slug: lessonSlug },
    select: { title: true },
  });
  return { title: lesson?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { courseSlug, moduleSlug, lessonSlug } = await params;

  const lesson = await prisma.lesson.findFirst({
    where: {
      slug: lessonSlug,
      module: { slug: moduleSlug, course: { slug: courseSlug } },
    },
    include: { module: { include: { course: true } } },
  });
  if (!lesson) notFound();

  const progress = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: session.user.id, lessonId: lesson.id } },
  });

  // Record a visit as IN_PROGRESS (so "Continue learning" has a target).
  if (!progress) {
    await prisma.lessonProgress.create({
      data: { userId: session.user.id, lessonId: lesson.id, status: "IN_PROGRESS" },
    });
  }

  const quiz = (lesson.quiz as QuizItem[] | null) ?? null;
  const isComplete = progress?.status === "COMPLETED";

  return (
    <main className="anim-view-enter mx-auto w-full max-w-2xl px-5 py-10">
      <nav className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-text-faint">
        <Link href="/learn" className="hover:text-text-muted">
          Learn
        </Link>
        <span>/</span>
        <span>{lesson.module.course.title}</span>
        <span>/</span>
        <span>{lesson.module.title.replace(/^Level \d+ · /, "")}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Tag tone={difficultyTone(lesson.difficulty)}>{lesson.difficulty}</Tag>
        <span className="t-mono-data text-text-faint">{lesson.estimatedMinutes} min</span>
        {isComplete && <Tag tone="done">Completed</Tag>}
      </div>

      <h1 className="mb-8 font-[var(--font-display)] text-[28px] font-semibold leading-tight tracking-tight">
        {lesson.title}
      </h1>

      <article className="prose-article">
        <div className="hook">
          <p className="mb-1 t-mono-label text-indigo">{lesson.hookTitle}</p>
          <div className="whitespace-pre-line">{lesson.hookScenario}</div>
          <p className="mt-3 font-semibold">{lesson.hookQuestion}</p>
        </div>

        <ReactMarkdown remarkPlugins={[remarkGfm]}>{lesson.content}</ReactMarkdown>
      </article>

      <LessonActions lessonId={lesson.id} initiallyComplete={isComplete} quiz={quiz} />
    </main>
  );
}
