import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, isAdminRole, type Permission } from "./permissions";
import type { User } from "@prisma/client";

/**
 * Server-side admin authorization. Role is re-checked per request against the
 * database (ADMIN_SPEC §1: "don't trust a long-lived claim in the token").
 */
export class AdminForbiddenError extends Error {
  constructor(public permission?: Permission) {
    super("Forbidden");
  }
}

export async function getAdminUser(): Promise<User> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !isAdminRole(user.role)) redirect("/dashboard");
  return user;
}

/** Page-level: returns the admin user or renders the no-permission state. */
export async function requirePermission(permission: Permission): Promise<User> {
  const user = await getAdminUser();
  if (!hasPermission(user.role, permission)) {
    throw new AdminForbiddenError(permission);
  }
  return user;
}

/** API-level: returns { user } or a 401/403 Response (never leaks 404 vs 403). */
export async function assertApiPermission(
  permission: Permission,
): Promise<{ user: User } | Response> {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in." } },
      { status: 401 },
    );
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !isAdminRole(user.role) || !hasPermission(user.role, permission)) {
    return Response.json(
      { error: { code: "FORBIDDEN", message: "You don't have access to this." } },
      { status: 403 },
    );
  }
  return { user };
}

export async function requestMeta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent") ?? null,
    requestId:
      h.get("x-request-id") ??
      `req_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    environment: process.env.APP_ENV ?? process.env.NODE_ENV ?? "development",
  };
}
