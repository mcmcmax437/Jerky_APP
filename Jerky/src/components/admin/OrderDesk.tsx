"use client";

import { useCallback, useState, useSyncExternalStore, useTransition } from "react";
import { Icon } from "@/components/brand/Icon";
import { OrderDetail, nextStatus, orderStages } from "@/components/admin/OrderDetail";
import { moveOrder } from "@/features/admin/actions";
import type { OrderStatusName } from "@/features/admin/order-status";
import { formatPrice } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

export type OrderTicket = {
  id: string;
  number: string;
  status: OrderStatusName;
  customerName: string;
  phone: string | null;
  totalMinor: number | null;
  dateLabel: string;
};

type Tab = "open" | "shipped" | "closed";

const tabOf: Record<OrderStatusName, Tab> = {
  NEW: "open",
  IN_PROCESS: "open",
  READY: "open",
  PACKING: "open",
  SHIPPED: "shipped",
  DELIVERED: "closed",
  CANCELLED: "closed",
};

const wideQuery = "(min-width: 1024px)";

function subscribeWide(notify: () => void) {
  const list = window.matchMedia(wideQuery);
  list.addEventListener("change", notify);
  return () => list.removeEventListener("change", notify);
}

/** List of orders with the chosen one beside it; on phones the chosen one opens full screen. */
export function OrderDesk({ locale, orders, dict }: { locale: Locale; orders: OrderTicket[]; dict: Dictionary }) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(wideQuery).matches, () => true);
  const [items, setItems] = useState(orders);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>(() => (orders.some((order) => tabOf[order.status] === "open") ? "open" : "shipped"));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const closeSheet = useCallback(() => setSheetId(null), []);
  const copy = dict.admin;
  const ui = dict.adminUi;
  const comingSoon = dict.price.comingSoon;

  const needle = query.trim().toLocaleLowerCase(locale);
  const found = items.filter((order) => !needle || `${order.number} ${order.customerName}`.toLocaleLowerCase(locale).includes(needle));
  const shown = found.filter((order) => tabOf[order.status] === tab);
  // Wide screens always show one order: the chosen one if it is still listed, else the first.
  const activeId = shown.some((order) => order.id === selectedId) ? selectedId : (shown[0]?.id ?? null);

  function setStatus(id: string, status: OrderStatusName) {
    setItems((list) => list.map((order) => (order.id === id ? { ...order, status } : order)));
  }

  function advance(order: OrderTicket) {
    const next = nextStatus(order.status);
    if (!next) return;
    const previous = order.status;
    setStatus(order.id, next);
    startTransition(async () => {
      if (!(await moveOrder(order.id, next))) setStatus(order.id, previous);
    });
  }

  const tabs: Tab[] = ["open", "shipped", "closed"];

  return (
    <div className="grid gap-4 lg:min-h-[calc(100vh-4.75rem)] lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] lg:gap-0">
      <section aria-label={copy.orders} className="grid content-start gap-4 lg:border-r lg:border-linen/10 lg:px-5 lg:py-6">
        <div className="hidden items-baseline justify-between lg:flex">
          <h1 className="text-2xl font-semibold">{copy.orders}</h1>
          <span className="text-sm text-linen/60">{items.length}</span>
        </div>
        <label className="block">
          <span className="sr-only">{copy.search}</span>
          <span className="flex items-center gap-2 rounded-xl border border-linen/15 px-3.5 focus-within:border-linen/40">
            <Icon name="search-01" size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.search}
              className="h-12 min-w-0 flex-1 bg-transparent text-base text-linen outline-none placeholder:text-linen/40 lg:h-11 lg:text-sm"
            />
          </span>
        </label>
        <div role="tablist" aria-label={copy.status} className="flex gap-5 border-b border-linen/10 text-[15px] lg:text-sm">
          {tabs.map((key) => {
            const active = tab === key;
            const count = found.filter((order) => tabOf[order.status] === key).length;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(key)}
                className={`-mb-px border-b-2 pb-3 ${active ? "border-linen font-semibold text-linen" : "border-transparent text-linen/60"}`}
              >
                {ui.tabs[key]} <span className="tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        {shown.length === 0 ? <p className="py-6 text-center text-sm text-linen/55">{copy.empty}</p> : null}

        {wide ? (
          <ul className="grid gap-1">
            {shown.map((order) => {
              const active = order.id === activeId;
              return (
                <li key={order.id}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => setSelectedId(order.id)}
                    className={`block w-full rounded-xl px-3.5 py-3 text-left ${active ? "bg-linen/10" : "hover:bg-linen/5"}`}
                  >
                    <span className="flex justify-between gap-3 font-semibold">
                      <span className="min-w-0 truncate">{order.number}</span>
                      <span className="shrink-0">{formatPrice(order.totalMinor, locale, comingSoon)}</span>
                    </span>
                    <span className="mt-1 flex justify-between gap-3 text-[13px] text-linen/60">
                      <span className="min-w-0 truncate">
                        {order.customerName} · {copy.statuses[order.status]}
                      </span>
                      <span className="shrink-0">{order.dateLabel}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="grid gap-2.5">
            {shown.map((order) => {
              const next = nextStatus(order.status);
              const stage = orderStages.indexOf(order.status);
              return (
                <li key={order.id} className="grid gap-3 rounded-2xl border border-linen/10 p-4">
                  <button type="button" onClick={() => setSheetId(order.id)} className="grid gap-1.5 text-left">
                    <span className="flex justify-between gap-3 text-[17px] font-semibold">
                      <span className="min-w-0 truncate">{order.number}</span>
                      <span className="shrink-0">{formatPrice(order.totalMinor, locale, comingSoon)}</span>
                    </span>
                    <span className="text-sm text-linen/60">
                      {order.customerName} · {copy.statuses[order.status]} · {order.dateLabel}
                    </span>
                  </button>
                  {stage >= 0 ? (
                    <span aria-hidden="true" className="grid grid-cols-6 gap-1">
                      {orderStages.map((status, index) => (
                        <span key={status} className={`h-1 rounded-full ${index <= stage ? "bg-linen" : "bg-linen/15"}`} />
                      ))}
                    </span>
                  ) : null}
                  {next ? (
                    <div className={`grid gap-2 ${order.phone ? "grid-cols-[52px_minmax(0,1fr)]" : ""}`}>
                      {order.phone ? (
                        <a
                          href={`tel:${order.phone.replace(/[^+\d]/g, "")}`}
                          aria-label={`${ui.call}: ${order.customerName}`}
                          className="press flex h-12 items-center justify-center rounded-xl border border-linen/20"
                        >
                          <Icon name="call" size={18} />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => advance(order)}
                        className="press h-12 rounded-xl border border-linen/30 text-base font-semibold"
                      >
                        {ui.next.replace("{status}", copy.statuses[next])}
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {wide ? (
        <div className="min-w-0 px-10 py-7">
          {activeId ? (
            <OrderDetail id={activeId} locale={locale} dict={dict} onStatus={(status) => setStatus(activeId, status)} />
          ) : (
            <p className="text-linen/60">{ui.pick}</p>
          )}
        </div>
      ) : null}

      {!wide && sheetId ? (
        <OrderDetail
          id={sheetId}
          locale={locale}
          dict={dict}
          onClose={closeSheet}
          onStatus={(status) => setStatus(sheetId, status)}
        />
      ) : null}
    </div>
  );
}
