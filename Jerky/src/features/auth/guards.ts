import { redirect } from "next/navigation";
import { getSession, type CurrentUser } from "@/features/auth/session";

function loginUrl(next: string) {
  return `/pl/login?next=${encodeURIComponent(next)}`;
}

/** Every admin server action and admin-only route must call this first. */
export async function requireAdmin(next = "/pl/admin"): Promise<CurrentUser> {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect(loginUrl(next));
  return session;
}

export async function requireUser(next = "/pl/account"): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) redirect(loginUrl(next));
  return session;
}

/** For route handlers, which must answer with a status instead of a redirect. */
export async function adminOrNull(): Promise<CurrentUser | null> {
  const session = await getSession();
  return session?.role === "ADMIN" ? session : null;
}
