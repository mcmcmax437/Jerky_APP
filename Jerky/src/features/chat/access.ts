import { cookies } from "next/headers";
import { getSession, type CurrentUser } from "@/features/auth/session";
import { prisma } from "@/lib/db/prisma";

const cookieName = "jerky_chat";
const lifetimeSeconds = 60 * 24 * 60 * 60;
const idPattern = /^[0-9a-z]{20,40}$/;

export function threadIdIsValid(value: string) {
  return idPattern.test(value);
}

/** Remembers a guest's thread in an httpOnly cookie. The id in the URL alone gives no access. */
export async function rememberGuestThread(threadId: string) {
  const jar = await cookies();
  jar.set(cookieName, threadId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: lifetimeSeconds,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function guestThreadId() {
  const value = (await cookies()).get(cookieName)?.value ?? "";
  return threadIdIsValid(value) ? value : "";
}

/**
 * A thread is open to the admin, to the user who started it, and, for a thread
 * started without an account, to the browser holding its cookie.
 */
export function mayUseThread(
  thread: { id: string; userId: string | null },
  session: CurrentUser | null,
  cookieThread: string,
) {
  if (session?.role === "ADMIN") return true;
  if (thread.userId) return session?.id === thread.userId;
  return cookieThread !== "" && cookieThread === thread.id;
}

/** The thread id if the current visitor may read and write it, otherwise null. */
export async function accessibleThread(threadId: string): Promise<string | null> {
  if (!threadIdIsValid(threadId)) return null;
  const thread = await prisma.chatThread.findUnique({
    where: { id: threadId },
    select: { id: true, userId: true },
  });
  if (!thread) return null;
  const [session, cookieThread] = await Promise.all([getSession(), guestThreadId()]);
  return mayUseThread(thread, session, cookieThread) ? thread.id : null;
}
