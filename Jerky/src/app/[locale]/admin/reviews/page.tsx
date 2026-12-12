import type { Metadata } from "next";
import Link from "next/link";
import { AdminPage } from "@/components/admin/AdminPage";
import { Notice, quietButtonClass } from "@/components/admin/ui";
import { setReviewStatus } from "@/features/admin/review-actions";
import { listAdminReviews } from "@/features/admin/queries";
import { formatDate } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.terminal.reviews };
}

const statusTone = {
  PENDING: "text-[#e7d3bc]",
  APPROVED: "text-emerald-300",
  REJECTED: "text-chili",
  HIDDEN: "text-[#9c9186]",
} as const;

export default async function AdminReviewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const reviews = await listAdminReviews();
  const copy = dict.reviews.admin;

  return (
    <AdminPage title={dict.admin.terminal.reviews} lede={copy.lede}>
      {query.saved ? <Notice tone="ok">{dict.admin.saved}</Notice> : null}
      {reviews.length === 0 ? <p className="text-sm text-[#b7aa9d]">{copy.empty}</p> : null}
      {reviews.length > 0 ? (
        <ul className="grid gap-3">
          {reviews.map((review) => {
            const name = review.product.translations.find((item) => item.locale === locale)?.name ?? review.product.slug;
            const actions = (["APPROVED", "REJECTED", "HIDDEN"] as const).filter((status) => status !== review.status);
            return (
              <li key={review.id} className="grid gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-[#e7d3bc]">{name}</span>
                  <span className="tabular-nums text-[#f3efe6]">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                  <span>{review.displayName}</span>
                  <span className="text-[#9c9186]">{formatDate(review.createdAt, locale)}</span>
                  <span className={statusTone[review.status]}>{copy.statuses[review.status]}</span>
                  {review.order ? (
                    <Link href={`/${locale}/admin/orders/${review.order.id}`} className="text-[#9c9186] underline-offset-4 hover:underline">
                      {copy.order} {review.order.number}
                    </Link>
                  ) : null}
                </div>
                <p className="whitespace-pre-line text-[#f3efe6]/90">{review.body}</p>
                <div className="flex gap-4">
                  {actions.map((status) => (
                    <form key={status} action={setReviewStatus}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={review.id} />
                      <input type="hidden" name="status" value={status} />
                      <button type="submit" className={quietButtonClass}>
                        {status === "APPROVED" ? copy.approve : status === "REJECTED" ? copy.reject : copy.hide}
                      </button>
                    </form>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </AdminPage>
  );
}
