"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import type { Permission } from "@/lib/admin/permissions";

const PermCtx = createContext<Permission[]>([]);
export function useAdminPermissions() {
  return useContext(PermCtx);
}

/** Renders children only if the permission is held (ADMIN_SPEC §6.3). Pairs
 *  with a server check — the gate is a convenience, never the control. */
export function PermissionGate({
  need,
  children,
}: {
  need: Permission;
  children: React.ReactNode;
}) {
  const perms = useAdminPermissions();
  return perms.includes(need) ? <>{children}</> : null;
}

const NAV: { href: string; label: string; need?: Permission }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users", need: "users.read" },
  { href: "/admin/content", label: "Content", need: "content.read" },
  { href: "/admin/subscriptions", label: "Subscriptions", need: "billing.read" },
  { href: "/admin/ai-usage", label: "AI Usage", need: "ai.read" },
  { href: "/admin/analytics", label: "Analytics", need: "analytics.read" },
  { href: "/admin/audit", label: "Audit Log", need: "audit.read" },
];

export function AdminChrome({
  permissions,
  roleLabel,
  name,
  environment,
  children,
}: {
  permissions: Permission[];
  roleLabel: string;
  name: string;
  environment: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const env = environment.toLowerCase();
  const envTone =
    env === "production"
      ? "bg-danger text-white"
      : env === "staging"
        ? "bg-amber-soft text-amber"
        : "bg-border-soft text-text-faint";

  return (
    <PermCtx.Provider value={permissions}>
      {/* below 1024px: not a mobile surface (ADMIN_SPEC §2) */}
      <div className="flex min-h-screen items-center justify-center p-8 text-center lg:hidden">
        <p className="t-body text-text-muted">
          The admin console needs a larger screen (1024px+).
        </p>
      </div>

      <div className="hidden min-h-screen lg:flex">
        <aside className="flex w-[236px] shrink-0 flex-col border-r border-border bg-surface">
          <div className="flex h-[60px] items-center border-b border-border px-5 font-[var(--font-display)] text-[15px] font-semibold">
            5pctclub <span className="ml-1.5 text-text-faint">admin</span>
          </div>
          <nav className="flex-1 space-y-0.5 p-3">
            {NAV.filter((n) => !n.need || permissions.includes(n.need)).map((n) => {
              const active =
                n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    "block rounded-[var(--radius-md)] px-3 py-2 text-[13.5px] font-medium",
                    active
                      ? "bg-indigo-soft text-indigo"
                      : "text-text-muted hover:bg-border-soft hover:text-text",
                  )}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-3">
            <Link href="/dashboard" className="block px-3 py-1.5 text-[12.5px] text-text-faint hover:text-text">
              ← Back to app
            </Link>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="mt-1 block w-full px-3 py-1.5 text-left text-[12.5px] text-danger hover:underline"
            >
              Log out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[60px] shrink-0 items-center justify-between gap-4 border-b border-border bg-surface px-6">
            <span
              className={cn("t-mono-tag rounded-[var(--radius-sm)] px-2 py-1", envTone)}
            >
              {environment}
            </span>
            <span className="text-[13px] text-text-muted">
              {name} · <span className="text-text-faint">{roleLabel}</span>
            </span>
          </header>
          <main className="min-w-0 flex-1 overflow-x-auto p-6">{children}</main>
        </div>
      </div>
    </PermCtx.Provider>
  );
}
