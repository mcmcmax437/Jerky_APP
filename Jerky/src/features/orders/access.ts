import { cookies } from "next/headers";
import type { CurrentUser } from "@/features/auth/session";

const cookieName = "jerky_orders";
const lifetimeSeconds = 24 * 60 * 60;
const maxRemembered = 5;
const idPattern = /^[0-9a-z]{20,40}$/;

function parse(value: string | undefined) {
  return (value ?? "").split(".").filter((id) => idPattern.test(id));
}

/**
 * Lets the browser that placed a guest order see its personal details for 24 hours.
 * Called right after checkout; keeps the last few orders.
 */
export async function rememberGuestOrder(orderId: string) {
  const jar = await cookies();
  const ids = [orderId, ...parse(jar.get(cookieName)?.value).filter((id) => id !== orderId)].slice(0, maxRemembered);
  jar.set(cookieName, ids.join("."), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: lifetimeSeconds,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function rememberedGuestOrders() {
  return parse((await cookies()).get(cookieName)?.value);
}

/**
 * Name, e-mail, phone and address are shown to the admin, to the account that
 * placed the order, and, for a guest order, to the browser that placed it.
 * Everyone else with the link sees only the number, status and items.
 */
export function mayViewOrderDetails(
  order: { id: string; userId: string | null },
  session: CurrentUser | null,
  rememberedIds: string[],
) {
  if (session?.role === "ADMIN") return true;
  if (order.userId) return session?.id === order.userId;
  return rememberedIds.includes(order.id);
}
