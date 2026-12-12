import { prisma } from "@/lib/db/prisma";
import { formatPrice } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { adminInbox, sendMail, siteUrl } from "@/lib/mail/send";
import { fill } from "@/lib/mail/template";
import { getPanelLocale } from "@/features/admin/queries";

/** Statuses the customer hears about. The rest are internal steps. */
const customerStatuses = new Set(["SHIPPED", "DELIVERED", "CANCELLED"]);

async function loadOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: { items: { select: { name: true, quantity: true, lineTotalMinor: true } } },
  });
}

function itemLines(order: NonNullable<Awaited<ReturnType<typeof loadOrder>>>, locale: Locale) {
  const later = getDictionary(locale).mail.priceLater;
  return order.items.map((item) => `• ${item.name} × ${item.quantity} — ${formatPrice(item.lineTotalMinor, locale, later)}`).join("\n");
}

async function adminLocale(): Promise<Locale> {
  const value = await getPanelLocale().catch(() => "pl");
  return typeof value === "string" && isLocale(value) ? value : "pl";
}

/** Confirmation to the customer and a heads-up to the admin. */
export async function mailNewOrder(orderId: string) {
  const order = await loadOrder(orderId);
  if (!order) return;
  const locale = isLocale(order.locale) ? order.locale : "pl";
  const copy = getDictionary(locale).mail;
  const values = {
    number: order.number,
    name: order.customerName,
    email: order.email,
    items: itemLines(order, locale),
    total: formatPrice(order.totalMinor, locale, copy.priceLater),
    link: siteUrl(`/${locale}/order-confirmation/${order.id}`),
  };
  const jobs = [sendMail({ to: order.email, subject: fill(copy.orderSubject, values), text: fill(copy.orderBody, values) })];

  const inbox = adminInbox();
  if (inbox) {
    const panel = await adminLocale();
    const admin = getDictionary(panel).mail;
    const adminValues = { ...values, items: itemLines(order, panel), link: siteUrl(`/${panel}/admin/orders/${order.id}`) };
    jobs.push(sendMail({ to: inbox, subject: fill(admin.adminOrderSubject, adminValues), text: fill(admin.adminOrderBody, adminValues) }));
  }
  await Promise.all(jobs);
}

export async function mailStatusChange(orderId: string, status: string) {
  if (!customerStatuses.has(status)) return;
  const order = await loadOrder(orderId);
  if (!order) return;
  const locale = isLocale(order.locale) ? order.locale : "pl";
  const dict = getDictionary(locale);
  const values = {
    number: order.number,
    name: order.customerName,
    status: dict.admin.statuses[status as keyof typeof dict.admin.statuses] ?? status,
    link: siteUrl(`/${locale}/order-confirmation/${order.id}`),
  };
  await sendMail({ to: order.email, subject: fill(dict.mail.statusSubject, values), text: fill(dict.mail.statusBody, values) });
}

export async function mailNewChat(author: string | null, message: string) {
  const inbox = adminInbox();
  if (!inbox) return;
  const locale = await adminLocale();
  const copy = getDictionary(locale).mail;
  const values = { author: author || copy.guest, message: message.slice(0, 1000), link: siteUrl(`/${locale}/admin/support`) };
  await sendMail({ to: inbox, subject: copy.chatSubject, text: fill(copy.chatBody, values) });
}
