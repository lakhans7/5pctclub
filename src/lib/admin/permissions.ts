import type { UserRole } from "@prisma/client";

/**
 * Admin permission matrix (ADMIN_SPEC §1). Deny by default: an affordance or
 * endpoint is unavailable unless a permission explicitly grants it. Server
 * enforcement is authoritative — hiding a button is UX, never the control.
 */
export type Permission =
  | "users.read"
  | "users.pii"
  | "users.suspend"
  | "users.delete"
  | "content.read"
  | "content.write"
  | "content.publish"
  | "billing.read"
  | "billing.write"
  | "analytics.read"
  | "ai.read"
  | "ai.write"
  | "admin.manage"
  | "audit.read";

type AdminRole = "SUPPORT" | "CONTENT_EDITOR" | "ANALYST" | "SUPER_ADMIN";

const MATRIX: Record<AdminRole, Permission[]> = {
  SUPPORT: ["users.read", "users.pii", "users.suspend", "content.read", "billing.read", "billing.write"],
  CONTENT_EDITOR: ["content.read", "content.write"],
  ANALYST: ["users.read", "content.read", "billing.read", "analytics.read", "ai.read"],
  SUPER_ADMIN: [
    "users.read", "users.pii", "users.suspend", "users.delete",
    "content.read", "content.write", "content.publish",
    "billing.read", "billing.write",
    "analytics.read", "ai.read", "ai.write",
    "admin.manage", "audit.read",
  ],
};

/** `ADMIN` (legacy) is treated as `SUPER_ADMIN`. */
export function normalizeRole(role: UserRole): AdminRole | "LEARNER" {
  if (role === "ADMIN") return "SUPER_ADMIN";
  if (role === "LEARNER") return "LEARNER";
  return role;
}

export function isAdminRole(role: UserRole): boolean {
  return normalizeRole(role) !== "LEARNER";
}

export function permissionsFor(role: UserRole): Permission[] {
  const r = normalizeRole(role);
  return r === "LEARNER" ? [] : MATRIX[r];
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}

/** Human labels for the sidebar / role chips. */
export const ROLE_LABEL: Record<UserRole, string> = {
  LEARNER: "Learner",
  SUPPORT: "Support",
  CONTENT_EDITOR: "Content Editor",
  ANALYST: "Analyst",
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Super Admin",
};
