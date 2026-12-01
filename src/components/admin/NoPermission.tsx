/** Rendered in place of screen content when the role lacks the permission
 *  (ADMIN_SPEC §4 "you don't have permission" state). */
export function NoPermission() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <p className="t-display-sm">You don&apos;t have access to this</p>
      <p className="t-body-sm mt-2 text-text-muted">
        Your role doesn&apos;t include permission for this area. If you need it,
        ask a Super Admin.
      </p>
    </div>
  );
}
