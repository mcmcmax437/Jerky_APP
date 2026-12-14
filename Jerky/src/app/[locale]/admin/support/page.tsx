import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/AdminPage";
import { sendChatReply } from "@/features/admin/chat-actions";
import { listChatThreads } from "@/features/chat/queries";
import { listSupportMessages } from "@/features/admin/queries";
import { formatDateTime } from "@/lib/format";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.admin.terminal.chat };
}

export default async function AdminSupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  const [threads, messages] = await Promise.all([listChatThreads(), listSupportMessages()]);
  const copy = dict.admin.terminal;

  return (
    <AdminPage title={copy.chat} lede={threads.length === 0 ? copy.chatEmpty : copy.chatLede}>
      {query.error ? (
        <p className="text-sm text-danger">
          {query.error === "message" ? dict.account.errors.message : dict.auth.errors.failed}
        </p>
      ) : null}

      {threads.length === 0 ? null : (
        <ul className="grid gap-4">
          {threads.map((thread) => (
            <li key={thread.id} className="rounded-xl border border-linen/10 p-4 text-sm">
              <p className="text-linen">
                {thread.user?.name ?? copy.chatGuest} · {formatDateTime(thread.createdAt, locale)}
              </p>
              <ul className="mt-2 grid gap-2">
                {thread.messages.map((message) => (
                  <li key={message.id} className="grid gap-1">
                    <p className="text-sm font-medium text-linen/55">
                      {message.admin ? copy.chatReply : message.author?.name ?? copy.chatGuest} ·{" "}
                      {formatDateTime(message.createdAt, locale)}
                    </p>
                    <p className={`whitespace-pre-wrap ${message.admin ? "text-linen/55" : "text-linen"}`}>
                      {message.body}
                    </p>
                  </li>
                ))}
              </ul>
              <form action={sendChatReply} className="mt-3 grid gap-2">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="t" value={thread.id} />
                <textarea
                  name="message"
                  rows={3}
                  maxLength={1000}
                  placeholder={copy.chatReply}
                  className="w-full rounded-lg border border-linen/10 bg-graphite px-3 py-2 text-sm placeholder:text-linen/55 text-linen"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-linen px-3 py-2 text-sm font-medium text-graphite"
                >
                  {copy.chatReply}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-8 text-sm text-linen/55">{copy.support}</h2>
      {messages.length === 0 ? <p className="mt-2 text-sm text-linen/70">{copy.supportEmpty}</p> : null}
      {messages.length === 0 ? null : (
        <ul className="mt-2 grid gap-3">
          {messages.map((item) => (
            <li key={item.id} className="rounded-xl border border-linen/10 px-4 py-3 text-sm">
              <p className="text-linen">
                {item.name} · {item.email}
              </p>
              <p className="mt-1 text-xs text-linen/55">{formatDateTime(item.createdAt, locale)}</p>
              <p className="mt-2 whitespace-pre-wrap">{item.body}</p>
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
