import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getMentorContext } from "@/lib/ai/context";
import { MentorChat } from "@/components/app/MentorChat";

export const metadata = { title: "AI Mentor" };

export default async function MentorPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const ctx = await getMentorContext(session.user.id);

  return (
    <main className="anim-view-enter mx-auto flex h-[calc(100vh-3.5rem)] w-full max-w-2xl flex-col px-5 py-6">
      <div className="mb-4">
        <h1 className="t-display-lg">AI Mentor</h1>
        <p className="t-body-sm mt-1 text-text-faint">
          Knows your weak topics and recent work. Teaches with hints, not answers.
        </p>
      </div>
      <MentorChat opener={ctx.opener} />
    </main>
  );
}
