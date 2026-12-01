import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppNav } from "@/components/app/AppNav";

/**
 * Authenticated app shell. Guards every route under (app), and renders the
 * persistent nav (top bar on desktop, bottom nav on mobile) — this is also
 * the only place logout is reachable, closing the Phase 1 gap.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      image: true,
      role: true,
      profile: { select: { streakCount: true } },
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="flex min-h-full flex-col">
      <AppNav
        user={{
          name: user.name,
          email: user.email,
          image: user.image,
          streakDays: user.profile?.streakCount ?? 0,
          isAdmin: user.role === "ADMIN",
        }}
      />
      <div className="flex-1 pb-24 md:pb-0">{children}</div>
    </div>
  );
}
