"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { useTheme, type ThemeChoice } from "@/components/providers/ThemeProvider";

interface NavUser {
  name: string | null;
  email: string;
  image: string | null;
  streakDays: number;
  isAdmin: boolean;
}

const LINKS = [
  { href: "/dashboard", label: "Home", icon: IconHome },
  { href: "/learn", label: "Learn", icon: IconLearn },
  { href: "/practice", label: "Practice", icon: IconPractice },
  { href: "/profile", label: "Profile", icon: IconProfile },
];

function isActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname.startsWith(href);
}

export function AppNav({ user }: { user: NavUser }) {
  const pathname = usePathname();

  return (
    <>
      {/* ---- Desktop: top bar ---- */}
      <header className="sticky top-0 z-30 hidden border-b border-border bg-surface/95 backdrop-blur md:block">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
          <Link href="/dashboard" className="font-[var(--font-display)] text-[15px] font-semibold">
            5pctclub
          </Link>
          <nav className="flex items-center gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-[var(--radius-md)] px-3 py-1.5 text-[13.5px] font-medium transition-colors",
                  isActive(pathname, l.href)
                    ? "bg-indigo-soft text-indigo"
                    : "text-text-muted hover:text-text",
                )}
              >
                {l.label}
              </Link>
            ))}
            {user.isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "rounded-[var(--radius-md)] px-3 py-1.5 text-[13.5px] font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-indigo-soft text-indigo"
                    : "text-text-muted hover:text-text",
                )}
              >
                Admin
              </Link>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/mentor"
              className="rounded-[var(--radius-md)] border border-border px-3 py-1.5 text-[13px] font-semibold text-text-muted hover:text-text"
            >
              AI Mentor
            </Link>
            {user.streakDays > 0 && (
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-amber-soft px-2.5 py-1 text-[12px] font-semibold text-amber">
                🔥 {user.streakDays}
              </span>
            )}
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      {/* ---- Mobile: bottom nav (IMPLEMENTATION_SPEC §2.10) ---- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {LINKS.slice(0, 2).map((l) => (
            <NavTab key={l.href} {...l} active={isActive(pathname, l.href)} />
          ))}
          <Link
            href="/mentor"
            aria-label="AI Mentor"
            className="flex items-center justify-center"
          >
            <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-[var(--radius-xl)] bg-indigo text-white shadow-[var(--shadow-fab)]">
              <IconMentor />
            </span>
          </Link>
          {LINKS.slice(2).map((l) => (
            <NavTab key={l.href} {...l} active={isActive(pathname, l.href)} />
          ))}
        </div>
      </nav>
    </>
  );
}

function NavTab({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: () => React.ReactNode;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[10.5px] font-semibold",
        active ? "text-indigo" : "text-text-faint",
      )}
      aria-current={active ? "page" : undefined}
    >
      <Icon />
      {label}
    </Link>
  );
}

function UserMenu({ user }: { user: NavUser }) {
  const [open, setOpen] = useState(false);
  const { choice, setChoice } = useTheme();

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo"
      >
        <Avatar name={user.name ?? user.email} src={user.image} size={32} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute right-0 z-50 mt-2 w-56 rounded-[var(--radius-xl)] border border-border bg-surface p-1.5 shadow-[var(--shadow-md)]"
          >
            <div className="px-2.5 py-2">
              <p className="t-label-md truncate">{user.name ?? "Learner"}</p>
              <p className="t-body-sm truncate text-text-faint">{user.email}</p>
            </div>
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block rounded-[var(--radius-md)] px-2.5 py-2 text-[13.5px] hover:bg-border-soft"
            >
              Profile &amp; settings
            </Link>
            <div className="my-1 border-t border-border" />
            <p className="px-2.5 pb-1 pt-1.5 t-mono-label text-text-faint">Theme</p>
            <div className="flex gap-1 px-1.5 pb-1.5">
              {(["light", "dark", "system"] as ThemeChoice[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setChoice(c)}
                  className={cn(
                    "flex-1 rounded-[var(--radius-sm)] px-2 py-1.5 text-[12px] font-semibold capitalize",
                    choice === c
                      ? "bg-text text-bg"
                      : "border border-border text-text-muted hover:text-text",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="my-1 border-t border-border" />
            <button
              role="menuitem"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="block w-full rounded-[var(--radius-md)] px-2.5 py-2 text-left text-[13.5px] text-danger hover:bg-danger-soft"
            >
              Log out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---- icons (inline, 20px, currentColor) ---- */
function IconHome() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3v-4H7v4H4a1 1 0 0 1-1-1V9.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function IconLearn() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M3 5.5A1.5 1.5 0 0 1 4.5 4H9v12H4.5A1.5 1.5 0 0 1 3 14.5v-9ZM17 5.5A1.5 1.5 0 0 0 15.5 4H11v12h4.5a1.5 1.5 0 0 0 1.5-1.5v-9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function IconPractice() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="m7 10 2 2 4-4M4 4h12v12H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function IconProfile() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <circle cx="10" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 16c1.5-3 4-4.5 6-4.5S14.5 13 16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function IconMentor() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
      <path d="M4 5h14v9H9l-4 3v-3H4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
