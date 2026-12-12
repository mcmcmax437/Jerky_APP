import Link from "next/link";
import { submitReview } from "@/features/reviews/actions";
import type { ReviewFormState } from "@/features/reviews/queries";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

type Review = { id: string; rating: number; body: string; displayName: string; createdAt: Date };

const fieldClass =
  "mt-2 w-full rounded-xl border border-ink-800/15 bg-white px-3 py-3 text-base text-text-dark outline-none focus-visible:border-ink-800";
const labelClass = "text-[13px] font-semibold uppercase tracking-[1.5px]";

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span aria-label={label} className="tracking-[2px] text-[#b8863b]">
      {"★".repeat(value)}
      <span className="text-text-dark/25">{"★".repeat(5 - value)}</span>
    </span>
  );
}

/** Approved reviews plus the form, rendered on the server and shown in the reviews tab. */
export function ReviewSection({
  locale,
  dict,
  slug,
  reviews,
  state,
  notice,
  defaultName,
}: {
  locale: Locale;
  dict: Dictionary;
  slug: string;
  reviews: Review[];
  state: ReviewFormState;
  notice: string | null;
  defaultName: string;
}) {
  const copy = dict.reviews;
  const star = (value: number) => copy.star.replace("{n}", String(value));

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
      <div>
        {reviews.length === 0 ? <p className="text-lg text-text-dark/80">{dict.product.reviewsEmpty}</p> : null}
        <ul className="grid gap-6">
          {reviews.map((review) => (
            <li key={review.id} className="border-b border-ink-800/10 pb-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Stars value={review.rating} label={star(review.rating)} />
                <span className="font-semibold">{review.displayName}</span>
                <span className="text-text-dark/60">{formatDate(review.createdAt, locale)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{review.body}</p>
            </li>
          ))}
        </ul>
      </div>

      <div id="review-form" className="rounded-2xl border border-ink-800/10 bg-white/70 p-5">
        <h2 className="font-display text-[28px] leading-none font-medium">{copy.formTitle}</h2>
        <p className="mt-2 text-sm text-text-dark/70">{copy.formHint}</p>
        {notice ? <p className="mt-4 text-sm font-semibold">{notice}</p> : null}
        {state === "login" ? (
          <Link
            href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/product/${slug}`)}`}
            className="mt-4 inline-block text-sm font-semibold underline underline-offset-4"
          >
            {copy.login}
          </Link>
        ) : null}
        {state === "pending" ? <p className="mt-4 text-sm">{copy.pending}</p> : null}
        {state === "closed" ? <p className="mt-4 text-sm text-text-dark/70">{copy.notEligible}</p> : null}
        {state === "open" ? (
          <form action={submitReview} className="relative mt-4 grid gap-4">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="slug" value={slug} />
            <fieldset>
              <legend className={labelClass}>{copy.rating}</legend>
              <div className="mt-2 flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value} className="cursor-pointer">
                    <input type="radio" name="rating" value={value} required className="peer sr-only" />
                    <span
                      aria-hidden="true"
                      className="grid h-10 w-10 place-items-center rounded-lg border border-ink-800/15 text-lg peer-checked:border-[#b8863b] peer-checked:bg-[#b8863b] peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2"
                    >
                      {value}
                    </span>
                    <span className="sr-only">{star(value)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className={labelClass}>
              {copy.body}
              <textarea name="body" required minLength={10} maxLength={2000} rows={5} className={fieldClass} />
              <span className="mt-1 block text-xs font-normal normal-case tracking-normal text-text-dark/60">{copy.bodyHint}</span>
            </label>
            <label className={labelClass}>
              {copy.displayName}
              <input name="displayName" maxLength={80} defaultValue={defaultName} className={fieldClass} />
            </label>
            <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
              <label>
                Company
                <input name="company" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <button
              type="submit"
              className="w-fit rounded-xl bg-ink-950 px-6 py-3 text-[13px] font-semibold uppercase tracking-[1.5px] text-text-light"
            >
              {copy.send}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
