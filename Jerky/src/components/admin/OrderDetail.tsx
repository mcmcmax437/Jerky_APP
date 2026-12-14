"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/brand/Icon";
import { OrderLines } from "@/components/admin/OrderLines";
import { moveOrder, readOrderPopup, saveOrderNote, type OrderPopupData } from "@/features/admin/actions";
import { orderStatuses, isOrderStatus, type OrderStatusName } from "@/features/admin/order-status";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

/** The order's path from new to delivered; cancelled stands outside it. */
export const orderStages: readonly OrderStatusName[] = orderStatuses.filter((status) => status !== "CANCELLED");

export function nextStatus(status: OrderStatusName): OrderStatusName | null {
  const index = orderStages.indexOf(status);
  return index < 0 || index === orderStages.length - 1 ? null : orderStages[index + 1];
}

const fieldClass =
  "block w-full rounded-xl border border-linen/15 bg-transparent px-3.5 py-3 text-base text-linen placeholder:text-linen/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";

/**
 * One order, read from the server: stages, the single next step, items, client, notes, history.
 * On wide screens it is the right half of the orders page; on phones it fills the screen.
 */
export function OrderDetail({
  id,
  locale,
  dict,
  onStatus,
  onClose,
}: {
  id: string;
  locale: Locale;
  dict: Dictionary;
  onStatus: (status: OrderStatusName) => void;
  /** Given on phones, where the detail covers the list and needs a way back. */
  onClose?: () => void;
}) {
  const [detail, setDetail] = useState<OrderPopupData | null>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState(false);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const copy = dict.admin;
  const ui = dict.adminUi;

  useEffect(() => {
    let live = true;
    readOrderPopup(id, locale).then((next) => {
      if (live) setDetail(next);
    });
    return () => {
      live = false;
    };
  }, [id, locale, reload]);

  // A different order must not show the previous one's data while it loads.
  const [shownId, setShownId] = useState(id);
  if (shownId !== id) {
    setShownId(id);
    setDetail(null);
    setNote("");
    setNoteError(false);
  }

  useEffect(() => {
    if (!onClose) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  async function chooseStatus(status: OrderStatusName) {
    if (!detail || detail.status === status || busy) return;
    setBusy(true);
    const saved = await moveOrder(id, status);
    setBusy(false);
    if (!saved) return;
    setDetail({ ...detail, status });
    onStatus(status);
    setReload((value) => value + 1);
  }

  async function addNote() {
    const saved = await saveOrderNote(id, note);
    if (!saved) {
      setNoteError(true);
      return;
    }
    setNote("");
    setNoteError(false);
    setReload((value) => value + 1);
  }

  const next = detail ? nextStatus(detail.status) : null;
  const stageIndex = detail ? orderStages.indexOf(detail.status) : -1;

  const actions = detail ? (
    <div className="flex flex-wrap items-center gap-2">
      <label className="min-w-0 flex-1 sm:flex-none">
        <span className="sr-only">{ui.changeStatus}</span>
        <select
          value={detail.status}
          disabled={busy}
          onChange={(event) => {
            const value = event.target.value;
            if (isOrderStatus(value)) chooseStatus(value);
          }}
          className="h-12 w-full rounded-xl border border-linen/20 bg-graphite px-3 text-base text-linen sm:h-11 sm:text-sm"
        >
          {orderStatuses.map((status) => (
            <option key={status} value={status}>
              {copy.statuses[status]}
            </option>
          ))}
        </select>
      </label>
      {next ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => chooseStatus(next)}
          className="press h-12 flex-[2] rounded-xl bg-amber px-5 text-base font-semibold text-graphite disabled:opacity-60 sm:h-11 sm:flex-none sm:text-sm"
        >
          {ui.next.replace("{status}", copy.statuses[next])}
        </button>
      ) : (
        <p className="text-sm text-linen/60">{ui.finished}</p>
      )}
    </div>
  ) : null;

  const body = (
    <div className="grid gap-7">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-linen/60">{copy.testBanner}</p>
          <h2 id="order-detail-title" className="mt-1 text-3xl font-semibold break-words sm:text-[34px]">
            {detail?.number ?? "…"}
          </h2>
        </div>
        {onClose ? null : actions}
      </header>

      {detail ? (
        <>
          {detail.status === "CANCELLED" ? (
            <p className="w-fit rounded-full px-3 py-1 text-sm text-linen/60 ring-1 ring-linen/20">{copy.statuses.CANCELLED}</p>
          ) : (
            <ol aria-label={copy.status} className="grid grid-cols-6 gap-1 text-xs sm:gap-2 sm:text-[13px]">
              {orderStages.map((status, index) => {
                const done = index <= stageIndex;
                return (
                  <li
                    key={status}
                    aria-current={index === stageIndex ? "step" : undefined}
                    className={`min-w-0 border-t-2 pt-2 ${done ? "border-linen" : "border-linen/15 text-linen/50"} ${index === stageIndex ? "font-semibold" : ""}`}
                  >
                    <span className="hidden sm:inline">{index + 1} </span>
                    <span className={index === stageIndex ? "" : "max-sm:sr-only"}>{copy.statuses[status]}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="grid gap-8 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-8">
              <section className="grid gap-3">
                <h3 className="text-base font-semibold">{copy.detail}</h3>
                <OrderLines lines={detail.lines} dict={dict} />
              </section>
              <section className="grid gap-3">
                <h3 className="text-base font-semibold">{copy.notes}</h3>
                {noteError ? <p className="text-sm text-danger">{copy.errors.note}</p> : null}
                {detail.notes.length ? (
                  <ul className="grid gap-2">
                    {detail.notes.map((item) => (
                      <li key={item.id} className="rounded-xl border border-linen/10 px-4 py-3">
                        <p>{item.body}</p>
                        <p className="mt-1 text-sm text-linen/55">{item.at}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <label className="grid gap-2">
                  <span className="sr-only">{copy.noteLabel}</span>
                  <textarea value={note} rows={3} placeholder={copy.noteExample} onChange={(event) => setNote(event.target.value)} className={fieldClass} />
                </label>
                <button
                  type="button"
                  onClick={addNote}
                  disabled={!note.trim()}
                  className="press h-11 w-fit rounded-xl border border-linen/25 px-4 text-sm font-medium disabled:opacity-40"
                >
                  {copy.addNote}
                </button>
              </section>
            </div>

            <div className="grid content-start gap-8">
              <section className="grid gap-3">
                <h3 className="text-base font-semibold">{copy.customer}</h3>
                <p className="leading-relaxed">
                  {detail.customerName}
                  <br />
                  <span className="text-linen/60 [overflow-wrap:anywhere]">{detail.email}</span>
                  {detail.address ? (
                    <>
                      <br />
                      <span className="text-linen/60">{detail.address}</span>
                    </>
                  ) : null}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {detail.phone ? (
                    <a
                      href={`tel:${detail.phone.replace(/[^+\d]/g, "")}`}
                      className="press flex h-11 items-center justify-center gap-2 rounded-xl border border-linen/25 text-sm"
                    >
                      <Icon name="call" size={16} />
                      {ui.call}
                    </a>
                  ) : null}
                  <a
                    href={`mailto:${detail.email}`}
                    className={`press flex h-11 items-center justify-center gap-2 rounded-xl border border-linen/25 text-sm ${detail.phone ? "" : "col-span-2"}`}
                  >
                    <Icon name="mail-01" size={16} />
                    {ui.write}
                  </a>
                </div>
              </section>
              <section className="grid gap-3">
                <h3 className="text-base font-semibold">{copy.history}</h3>
                <ol className="grid gap-3 text-sm">
                  {detail.events.map((event) => (
                    <li key={event.id}>
                      <span className="block">
                        {event.fromStatus ? `${copy.statuses[event.fromStatus]} → ` : ""}
                        {copy.statuses[event.toStatus]}
                      </span>
                      <span className="text-linen/55">{event.at}</span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );

  if (!onClose) return body;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
      className="fixed inset-0 z-[80] flex flex-col bg-graphite text-linen animate-[fade-in_160ms_ease-out]"
    >
      <div className="flex items-center gap-2 border-b border-linen/10 px-2 py-1.5">
        <button type="button" onClick={onClose} className="press flex h-11 items-center gap-1 rounded-lg px-2 text-base">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5">
            <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {ui.backToList}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">{body}</div>
      <div className="border-t border-linen/10 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{actions}</div>
    </div>
  );
}
