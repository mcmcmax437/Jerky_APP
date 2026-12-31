"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { FlavorBar } from "@/components/product/FlavorBar";
import { Button } from "@/components/ui/Button";
import type { CatalogProduct } from "@/features/catalog/types";

export type HeroPack = { slug: string; name: string; src: string; accent: CatalogProduct["accent"] };

const maxTilt = 15;
const swipeDistance = 56;

function calm() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The pack is the hero: it stands in the middle, with the first word of the title on its left and the rest on its right.
 * It turns toward the cursor or the finger, the light follows, and a swipe or the bars below bring the next flavor.
 */
export function CatalogHero({
  title,
  lede,
  action,
  packs,
  packsLabel,
  productBase,
}: {
  title: string;
  lede: string;
  action: { href: string; label: string };
  packs: HeroPack[];
  packsLabel: string;
  /** Product page address without the slug. */
  productBase: string;
}) {
  const [first, ...rest] = title.split(" ");
  const [shown, setShown] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const turnRef = useRef<HTMLDivElement>(null);
  const motion = useRef({ x: 0, y: 0, toX: 0, toY: 0, frame: 0 });
  const turn = useRef({ shown: 0, wanted: 0, busy: false });
  const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null);
  const pack = packs[shown] ?? packs[0];

  useEffect(() => {
    const state = motion.current;
    // The other packs load after the page, so the first turn has no blank frame.
    const timer = window.setTimeout(() => {
      for (const item of packs.slice(1)) new Image().src = item.src;
    }, 1200);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, [packs]);

  function step() {
    const state = motion.current;
    state.x += (state.toX - state.x) * 0.09;
    state.y += (state.toY - state.y) * 0.09;
    const settled = Math.abs(state.toX - state.x) + Math.abs(state.toY - state.y) < 0.002;
    if (settled) {
      state.x = state.toX;
      state.y = state.toY;
    }
    sectionRef.current?.style.setProperty("--turn-x", state.x.toFixed(4));
    sectionRef.current?.style.setProperty("--turn-y", state.y.toFixed(4));
    state.frame = settled ? 0 : requestAnimationFrame(step);
  }

  function lean(x: number, y: number) {
    const state = motion.current;
    state.toX = x;
    state.toY = y;
    if (!state.frame) state.frame = requestAnimationFrame(step);
  }

  async function show(index: number, direction: 1 | -1) {
    const state = turn.current;
    state.wanted = index;
    if (state.busy) return;
    const node = turnRef.current;
    if (!node || calm()) {
      state.shown = index;
      setShown(index);
      return;
    }
    state.busy = true;
    try {
      while (state.shown !== state.wanted) {
        const next = state.wanted;
        const image = new Image();
        image.src = packs[next].src;
        await Promise.all([
          image.decode().catch(() => undefined),
          node.animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${direction * 90}deg)` }], {
            duration: 200,
            easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
            fill: "forwards",
          }).finished,
        ]);
        state.shown = next;
        setShown(next);
        await node.animate([{ transform: `rotateY(${direction * -90}deg)` }, { transform: "rotateY(0deg)" }], {
          duration: 480,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards",
        }).finished;
      }
    } catch {
      // The page was left in the middle of a turn.
    } finally {
      state.busy = false;
    }
  }

  function onMove(event: PointerEvent<HTMLElement>) {
    const grabbed = drag.current;
    if (grabbed && grabbed.id === event.pointerId) {
      const distance = event.clientX - grabbed.x;
      if (Math.abs(distance) > 8 && !grabbed.moved) {
        grabbed.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      if (grabbed.moved && !calm()) lean(Math.max(-2.4, Math.min(2.4, distance / 70)), 0);
      return;
    }
    if (event.pointerType !== "mouse" || calm()) return;
    const box = event.currentTarget.getBoundingClientRect();
    lean(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
  }

  function onRelease(event: PointerEvent<HTMLElement>) {
    const grabbed = drag.current;
    if (!grabbed || grabbed.id !== event.pointerId) return;
    const distance = event.clientX - grabbed.x;
    if (event.type === "pointerup" && Math.abs(distance) > swipeDistance && packs.length > 1) {
      const direction = distance < 0 ? -1 : 1;
      void show((turn.current.wanted - direction + packs.length) % packs.length, direction);
    }
    lean(0, 0);
    // The click that follows a swipe must not open the product, so the grab is dropped after it.
    window.setTimeout(() => {
      if (drag.current === grabbed) drag.current = null;
    }, 0);
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={onMove}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onPointerLeave={() => {
        if (!drag.current) lean(0, 0);
      }}
      className="studio-light [--pack:clamp(26rem,min(100svh-11.5rem,46vw),49.5rem)] relative isolate flex h-[calc(100svh-4rem)] max-h-[54rem] min-h-[34rem] flex-col items-center overflow-x-clip px-5 pt-6 pb-6 text-bone lg:h-[calc(100svh-4.75rem)] lg:min-h-[36rem] lg:px-16 lg:pt-2 lg:pb-3"
    >
      <h1 className="pack-type z-10 text-center font-display text-[clamp(2rem,10.4vw,3.5rem)] leading-[1.05] font-normal lg:pointer-events-none lg:absolute lg:inset-x-16 lg:top-[40%] lg:flex lg:justify-between lg:text-[min(3.7vw,4rem)] lg:whitespace-nowrap">
        <span className="block lg:w-1/2 lg:pr-[calc(var(--pack)*0.33+1.5rem)] lg:text-right">{first} </span>
        <span className="block lg:w-1/2 lg:pl-[calc(var(--pack)*0.33+1.5rem)] lg:text-left">{rest.join(" ")}</span>
      </h1>
      <div className="relative mt-5 min-h-0 w-full flex-1 lg:my-auto lg:h-[var(--pack)] lg:flex-none">
        <span aria-hidden="true" className="pack-ground absolute inset-x-0 -bottom-4 mx-auto h-9 w-[min(80%,34rem)]" />
        {pack ? (
          <Link
            href={`${productBase}/${pack.slug}`}
            aria-label={pack.name}
            draggable={false}
            onPointerDown={(event) => {
              if (event.button === 0) drag.current = { id: event.pointerId, x: event.clientX, moved: false };
            }}
            onClick={(event) => {
              if (drag.current?.moved) event.preventDefault();
            }}
            className="hero-pack absolute inset-y-0 left-1/2 block aspect-[9/13] max-w-full -translate-x-1/2 touch-pan-y select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
          >
            <div className="hero-pack-lean h-full w-full" style={{ ["--max-tilt" as string]: `${maxTilt}deg` }}>
              <div ref={turnRef} className="relative h-full w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pack.src}
                  alt=""
                  width={540}
                  height={780}
                  fetchPriority="high"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-contain object-bottom"
                />
                <span aria-hidden="true" className="hero-pack-gloss absolute inset-0" style={{ maskImage: `url(${pack.src})` }} />
              </div>
            </div>
          </Link>
        ) : null}
      </div>
      {packs.length > 1 ? (
        <div role="group" aria-label={packsLabel} className="z-10 mt-5 flex lg:mt-0">
          {packs.map((item, index) => (
            <button
              key={item.slug}
              type="button"
              aria-label={item.name}
              aria-pressed={index === shown}
              title={item.name}
              onClick={() => void show(index, index > turn.current.wanted ? -1 : 1)}
              className={`grid h-11 w-11 place-items-center focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper ${
                index === shown ? "" : "opacity-60 hover:opacity-100"
              }`}
            >
              <FlavorBar accent={item.accent} className={`transition-transform duration-300 ${index === shown ? "" : "scale-x-60"}`} />
            </button>
          ))}
        </div>
      ) : null}
      <p className="mt-6 hidden max-w-60 text-lg leading-relaxed lg:absolute lg:bottom-16 lg:left-[max(4rem,50vw-41rem)] lg:block">{lede}</p>
      <Button href={action.href} className="mt-3 w-full sm:w-auto sm:min-w-64 lg:absolute lg:right-[max(4rem,50vw-41rem)] lg:bottom-16 lg:min-w-0 lg:px-9">
        {action.label}
      </Button>
    </section>
  );
}
