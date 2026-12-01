import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ProgressBar } from "@/components/ui/Progress";
import { ProfileSettings } from "@/components/app/ProfileSettings";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user, lessonsDone, problemsSolved, skills] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        image: true,
        profile: { select: { streakCount: true, targetRole: true } },
        subscription: { select: { plan: true } },
      },
    }),
    prisma.lessonProgress.count({
      where: { userId: session.user.id, status: "COMPLETED" },
    }),
    prisma.challengeAttempt.count({
      where: { userId: session.user.id, status: "PASSED" },
    }),
    prisma.userSkill.findMany({
      where: { userId: session.user.id },
      include: { skill: true },
      orderBy: { score: "desc" },
    }),
  ]);

  if (!user) redirect("/login");

  const plan = user.subscription?.plan === "PRO" ? "Pro" : "Free";
  const track = user.profile?.targetRole ?? "Software Engineer";

  const stats = [
    { label: "Lessons", value: lessonsDone },
    { label: "Problems", value: problemsSolved },
    { label: "Day streak", value: user.profile?.streakCount ?? 0 },
  ];

  return (
    <main className="anim-view-enter mx-auto w-full max-w-3xl px-5 py-8">
      <div className="mb-8 flex items-center gap-4">
        <Avatar name={user.name ?? user.email} src={user.image} size={72} />
        <div>
          <h1 className="t-display-md">{user.name ?? "Learner"}</h1>
          <p className="t-body-sm text-text-faint">
            {track} track · {plan}
          </p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <Card key={s.label} variant="list" className="text-center">
            <p className="font-[var(--font-display)] text-[18px] font-semibold">
              {s.value}
            </p>
            <p className="mt-0.5 text-[10.5px] text-text-faint">{s.label}</p>
          </Card>
        ))}
      </div>

      {skills.length > 0 && (
        <section className="mb-8">
          <SectionLabel>Skill map</SectionLabel>
          <Card className="space-y-3">
            {skills.map((s) => (
              <div key={s.id} className="flex items-center gap-3">
                <span className="w-36 shrink-0 truncate text-[13px] text-text-muted">
                  {s.skill.name}
                </span>
                <ProgressBar value={s.score} skillName={s.skill.name} showValue />
              </div>
            ))}
          </Card>
        </section>
      )}

      <section>
        <SectionLabel>Settings</SectionLabel>
        <ProfileSettings />
      </section>
    </main>
  );
}
