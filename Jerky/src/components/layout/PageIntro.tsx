import type { ReactNode } from "react";
import { Container } from "./Container";

export function PageIntro({
  note,
  title,
  lede,
}: {
  /** Status line the reader must not miss, such as "draft" on a legal page. */
  note?: string;
  title: string;
  lede?: string;
}) {
  return (
    <section className="bg-coal text-bone">
      <Container className="pt-12 pb-8 md:pt-20 md:pb-10">
        <h1 className="max-w-4xl pack-type font-display text-[32px] leading-[1.1] font-normal text-balance [overflow-wrap:anywhere] md:text-[56px]">{title}</h1>
        {lede ? <p className="mt-5 max-w-xl text-lg leading-relaxed text-ash">{lede}</p> : null}
        {note ? <p className="mt-5 text-sm text-copper">{note}</p> : null}
      </Container>
    </section>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return (
    <section className="bg-coal text-bone">
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-20 md:pb-28">{children}</Container>
    </section>
  );
}
