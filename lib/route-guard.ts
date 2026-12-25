import { redirect } from "next/navigation";
import { getSessionUser, hasRole } from "./auth";
import type { PublicUser } from "./users";

/**
 * Requires an authenticated session (re-validated against the live user store).
 */
export async function requireSession(nextPath: string): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(`/Login?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

/**
 * Requires an authenticated user who has completed first-time /Personalinfo onboarding.
 */
export async function requireOnboardedUser(
  nextPath: string
): Promise<PublicUser> {
  const user = await requireSession(nextPath);
  if (!user.onboardingCompleted) {
    redirect("/Personalinfo");
  }
  return user;
}

/**
 * Requires an authenticated user with the "admin" role (re-validated live).
 */
export async function requireAdminUser(nextPath = "/Admin"): Promise<PublicUser> {
  const user = await requireSession(nextPath);
  if (!hasRole(user, ["admin"])) {
    redirect("/Dashboard?error=forbidden");
  }
  return user;
}
