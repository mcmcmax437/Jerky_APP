"use client";

import { Icon } from "@/components/brand/Icon";
import { Honeypot } from "@/components/security/Honeypot";
import { useEffect, useState } from "react";
import { sendChatMessage } from "@/features/chat/actions";
import { localeTag, type Locale } from "@/lib/i18n/locales";
import type { Dictionary } from "@/lib/i18n/types";

type Message = { id: string; body: string; admin: boolean; author: string; at: string };

const pollMs = 5000;

function toMessages(value: unknown): Message[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { id?: unknown; body?: unknown; admin?: unknown; author?: unknown; at?: unknown };
    if (typeof row.id !== "string" || typeof row.body !== "string") return [];
    return [
      {
        id: row.id,
        body: row.body,
        admin: row.admin === true,
        author: typeof row.author === "string" ? row.author : "",
        at: typeof row.at === "string" ? row.at : "",
      },
    ];
  });
}

export function ChatPanel({
  id,
  locale,
  copy,
  notice,
}: {
  id: string;
  locale: Locale;
  copy: Dictionary["chat"];
  notice: string;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!id) return;

    async function load() {
      try {
        const answer = await fetch(`/api/chat/${id}`, { cache: "no-store" });
        if (!answer.ok) return;
        const payload = await answer.json();
        setMessages(toMessages(payload?.messages));
      } catch {
        // A failed poll must not break the page. The next one may work.
      }
    }

    void load();
    const timer = setInterval(load, pollMs);
    return () => void clearInterval(timer);
  }, [id]);

  const clock = new Intl.DateTimeFormat(localeTag(locale), { timeStyle: "short" });

  function timeOf(at: string) {
    if (!at) return "";
    try {
      return clock.format(new Date(at));
    } catch {
      return "";
    }
  }

  // A visitor has no name, so an unnamed message shows only its time.
  function labelOf(item: Message) {
    const time = timeOf(item.at);
    if (item.author && time) return `${item.author} · ${time}`;
    return item.author || time;
  }

  return (
    <section>
      <div className="grid gap-3">
        {notice ? <p className="text-sm text-chili">{notice}</p> : null}
        {messages.length === 0 ? (
          <p className="text-sm text-ash">{copy.empty}</p>
        ) : (
          <ul className="grid gap-3">
            {messages.map((item) => (
              <li
                key={item.id}
                className={`rounded-xs px-4 py-3 text-sm ${
                  item.admin ? "border border-copper/40 bg-copper/10" : "border border-bone/12 bg-soot"
                }`}
              >
                <p className="text-sm font-medium text-ash">
                  {item.admin ? <Icon name="shield-01" size={14} /> : null}
                  {labelOf(item)}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{item.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {closed ? (
        <p className="mt-4 text-sm text-ash">{copy.live}</p>
      ) : (
        <form
          action={sendChatMessage}
          className="relative mt-6 grid max-w-2xl gap-4 rounded-xs border border-bone/12 bg-soot p-5"
        >
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="t" value={id} />
          <label className="block" htmlFor="chat-question">
            <span className="text-sm font-medium">{copy.placeholder}</span>
            <textarea
              id="chat-question"
              name="message"
              rows={4}
              maxLength={1000}
              placeholder={copy.placeholder}
              className="mt-2 w-full rounded-xs border border-bone/12 bg-soot px-3 py-3 text-base text-bone outline-none placeholder:text-ash focus-visible:border-bone/60"
            />
          </label>
          <Honeypot id="chat-company" value="" onChange={() => {}} />
          <button
            type="submit"
            className="press min-h-11 w-fit rounded-xs bg-bone px-6 py-3 text-sm font-medium text-coal"
          >
            {copy.send}
          </button>
        </form>
      )}

      <button
        type="button"
        onClick={() => setClosed(true)}
        className="press mt-4 min-h-11 w-fit rounded-xs border border-bone/12 px-4 text-sm font-medium text-ash"
      >
        {copy.close}
      </button>
    </section>
  );
}
