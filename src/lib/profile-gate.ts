import "server-only";

/**
 * Profile-completion gate (now disabled).
 *
 * Previously this shared gate returned `403 PROFILE_INCOMPLETE` for the
 * roadmap, skill-test, skills and aptitude endpoints until the Settings
 * profile was 100% complete. Per the updated product flow, users may freely
 * navigate to every feature immediately after login, so the gate now always
 * allows the request through.
 *
 * Authentication is still enforced upstream by `getSessionUser` in every
 * route that calls this helper.
 */
export async function profileIncompleteResponse(_req: Request, _session: { id: number; role: string }) {
  return null;
}
