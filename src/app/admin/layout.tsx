import { getAdminUser } from "@/lib/admin/guard";
import { permissionsFor, ROLE_LABEL } from "@/lib/admin/permissions";
import { AdminChrome } from "@/components/admin/AdminChrome";

/**
 * Admin console shell (ADMIN_SPEC §2). Guards every /admin route (deny by
 * default), renders the fixed sidebar, top bar, and the mandatory environment
 * banner. Role is re-resolved per request in getAdminUser().
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAdminUser();
  const environment = (process.env.APP_ENV ?? process.env.NODE_ENV ?? "development").toUpperCase();

  return (
    <AdminChrome
      permissions={permissionsFor(user.role)}
      roleLabel={ROLE_LABEL[user.role]}
      name={user.name ?? user.email}
      environment={environment}
    >
      {children}
    </AdminChrome>
  );
}
