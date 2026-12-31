"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { FlavorBar } from "@/components/product/FlavorBar";
import { Button } from "@/components/ui/Button";
import type { CatalogProduct } from "@/features/catalog/types";
import type { PackScene } from "@/features/pack3d/scene";

export type HeroPack = { slug: string; name: string; src: string; accent: CatalogProduct["accent"] };

const fullTurn = Math.PI * 2;
/** How far the pack leans toward the cursor, in radians. */
const lean = { turn: 0.5, tilt: 0.12 };
const swipeDistance = 56;
/** Room around the pack box for the corners that come closer to the viewer in a turn. */
const room = { side: 0.14, top: 0.07 };

function calm() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function limit(value: number) {
  return Math.max(-1, Math.min(1, value));
}

/**
 * The pack is the hero: it stands in the middle, with the first word of the title on its left and the rest on its right.
 * It is a 3D model. It leans toward the cursor, a drag turns it all the way round, and each full turn shows the next flavor.
 * Until the model loads, or where it cannot run, the picture of the same model stays in its place.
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
  const [ready, setReady] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PackScene | null>(null);
  const drag = useRef<{ id: number; x: number; from: number; moved: boolean } | null>(null);
  /**
   * The turn is counted in full turns from the flavor `base`: at -1 the next flavor faces the viewer, at 1 the previous one.
   * The label changes while the back is in view, and the back is the same for every flavor.
   */
  const motion = useRef({ base: 0, jump: null as number | null, turn: 0, toTurn: 0, x: 0, y: 0, toX: 0, toY: 0, frame: 0, last: 0 });
  const pack = packs[shown] ?? packs[0];
  const count = packs.length;
  const labels = packs.map((item) => item.slug).join();

  function labelAt(round: number) {
    const state = motion.current;
    if (round !== 0 && state.jump !== null) return state.jump;
    return (((state.base - round) % count) + count) % count;
  }

  function draw() {
    const state = motion.current;
    sceneRef.current?.render(state.turn + state.x * lean.turn, state.y * lean.tilt, labelAt(Math.round(state.turn / fullTurn)));
    sectionRef.current?.style.setProperty("--turn-x", limit(state.x + Math.sin(state.turn) * 0.8).toFixed(4));
  }

  function step(now: number) {
    const state = motion.current;
    const seconds = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
    state.last = now;
    const near = 1 - Math.exp(-seconds * 6);
    state.x += (state.toX - state.x) * near;
    state.y += (state.toY - state.y) * near;
    state.turn += (state.toTurn - state.turn) * (drag.current?.moved ? 1 - Math.exp(-seconds * 22) : 1 - Math.exp(-seconds * 4.6));
    const settled = Math.abs(state.toX - state.x) + Math.abs(state.toY - state.y) + Math.abs(state.toTurn - state.turn) < 0.002;
    if (settled) {
      state.x = state.toX;
      state.y = state.toY;
      state.turn = state.toTurn;
      if (!drag.current) restart();
    }
    draw();
    state.frame = settled ? 0 : requestAnimationFrame(step);
  }

  function wake() {
    const state = motion.current;
    if (state.frame || !sceneRef.current) return;
    state.last = 0;
    state.frame = requestAnimationFrame(step);
  }

  /** Counts turns again from the flavor that faces the viewer now. */
  function restart() {
    const state = motion.current;
    const round = Math.round(state.turn / fullTurn);
    state.base = labelAt(round);
    state.jump = null;
    state.turn -= round * fullTurn;
    state.toTurn -= round * fullTurn;
  }

  function look(x: number, y: number) {
    motion.current.toX = x;
    motion.current.toY = y;
    wake();
  }

  function show(index: number) {
    if (index === shown) return;
    setShown(index);
    const state = motion.current;
    if (!sceneRef.current) {
      state.base = index;
      return;
    }
    restart();
    if (state.base === index) {
      state.toTurn = 0;
    } else {
      state.jump = index;
      state.toTurn = index > state.base ? -fullTurn : fullTurn;
    }
    wake();
  }

  const drawRef = useRef(draw);
  const lookRef = useRef(look);
  useEffect(() => {
    drawRef.current = draw;
    lookRef.current = look;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const holder = canvas?.parentElement;
    if (!canvas || !holder || !labels || calm()) return;
    const state = motion.current;
    let active = true;
    let observer: ResizeObserver | null = null;
    const hints: number[] = [];
    const lost = (event: Event) => {
      event.preventDefault();
      sceneRef.current = null;
      setReady(false);
    };
    canvas.addEventListener("webglcontextlost", lost);

    async function start(target: HTMLCanvasElement, frame: HTMLElement) {
      const { createPackScene } = await import("@/features/pack3d/scene");
      if (!active) return;
      const scene = await createPackScene(target, labels.split(","), Math.min(2, window.devicePixelRatio || 1));
      if (!active) {
        scene.dispose();
        return;
      }
      sceneRef.current = scene;
      observer = new ResizeObserver(() => {
        const width = frame.clientWidth;
        const height = frame.clientHeight;
        if (!width || !height || sceneRef.current !== scene) return;
        scene.resize(width, height, Math.round(width * room.side), Math.round(height * room.top));
        drawRef.current();
      });
      observer.observe(frame);
      drawRef.current();
      setReady(true);
      // One small turn shows that the pack has volume, unless the visitor is already moving it.
      hints.push(
        window.setTimeout(() => {
          if (state.toX === 0 && !drag.current) lookRef.current(-0.9, 0);
        }, 500),
        window.setTimeout(() => {
          if (state.toX === -0.9 && !drag.current) lookRef.current(0, 0);
        }, 1300),
      );
    }

    // The picture is already on screen, so the model waits until the page itself is done.
    const timer = window.setTimeout(() => {
      start(canvas, holder).catch(() => setReady(false));
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
      hints.forEach((hint) => window.clearTimeout(hint));
      observer?.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [labels]);

  function onMove(event: PointerEvent<HTMLElement>) {
    const grabbed = drag.current;
    if (grabbed && grabbed.id === event.pointerId) {
      const distance = event.clientX - grabbed.x;
      if (Math.abs(distance) > 8 && !grabbed.moved) {
        grabbed.moved = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        motion.current.toX = 0;
        motion.current.toY = 0;
      }
      if (grabbed.moved && sceneRef.current) {
        motion.current.toTurn = grabbed.from + distance * 0.0125;
        wake();
      }
      return;
    }
    if (event.pointerType !== "mouse" || calm()) return;
    const area = event.currentTarget.getBoundingClientRect();
    look(((event.clientX - area.left) / area.width) * 2 - 1, ((event.clientY - area.top) / area.height) * 2 - 1);
  }

  function onRelease(event: PointerEvent<HTMLElement>) {
    const grabbed = drag.current;
    if (!grabbed || grabbed.id !== event.pointerId) return;
    if (grabbed.moved) {
      const distance = event.clientX - grabbed.x;
      const state = motion.current;
      let round = Math.round(state.toTurn / fullTurn);
      // A short swipe is enough: the pack finishes the turn on its own.
      if (round === 0 && event.type === "pointerup" && Math.abs(distance) > swipeDistance) round = distance < 0 ? -1 : 1;
      if (count < 2 && !sceneRef.current) round = 0;
      const next = labelAt(round);
      setShown(next);
      if (sceneRef.current) {
        state.toTurn = round * fullTurn;
        wake();
      } else {
        state.base = next;
      }
    }
    // The click that follows a drag must not open the product, so the grab is dropped after it.
    window.setTimeout(() => {
      if (drag.current === grabbed) drag.current = null;
      wake();
    }, 0);
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={onMove}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onPointerLeave={() => {
        if (!drag.current) look(0, 0);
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
              if (event.button !== 0) return;
              restart();
              drag.current = { id: event.pointerId, x: event.clientX, from: motion.current.turn, moved: false };
            }}
            onClick={(event) => {
              if (drag.current?.moved) event.preventDefault();
            }}
            className="absolute cursor-grab active:cursor-grabbing inset-y-0 left-1/2 block aspect-[9/13] max-w-full -translate-x-1/2 touch-pan-y select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-copper"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pack.src}
              alt=""
              width={810}
              height={1170}
              fetchPriority="high"
              draggable={false}
              className={`absolute inset-0 h-full w-full object-contain object-bottom ${ready ? "invisible" : ""}`}
            />
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`pointer-events-none absolute max-w-none ${ready ? "" : "invisible"}`}
              style={{
                left: `${-room.side * 100}%`,
                top: `${-room.top * 100}%`,
                width: `${100 + room.side * 200}%`,
                height: `${100 + room.top * 200}%`,
              }}
            />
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
              onClick={() => show(index)}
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
