import type { Metadata } from "next";
import { PageBody, PageIntro } from "@/components/layout/PageIntro";
import { ChatPanel } from "@/components/site/ChatPanel";
import { accessibleThread, guestThreadId } from "@/features/chat/access";
import { readLocale } from "@/lib/i18n/request";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { dict } = await readLocale(params);
  return { title: dict.chat.title, description: dict.chat.lede };
}

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ t?: string; error?: string }>;
}) {
  const { locale, dict } = await readLocale(params);
  const query = await searchParams;
  // A thread from the link opens only for its owner. Without one, a guest gets back
  // the thread remembered in their cookie.
  const id =
    (await accessibleThread(query.t ?? "")) ??
    (await accessibleThread(await guestThreadId())) ??
    "";
  const copy = dict.chat;
  const errors = dict.account.errors;

  const notice =
    query.error === "message"
      ? errors.message
      : query.error === "locked"
        ? errors.locked
        : query.error === "failed"
          ? errors.failed
          : "";

  return (
    <>
      <PageIntro eyebrow={copy.open} title={copy.title} lede={copy.lede} />
      <PageBody>
        <ChatPanel id={id} locale={locale} copy={copy} notice={notice} />
      </PageBody>
    </>
  );
}
