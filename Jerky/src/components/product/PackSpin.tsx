"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { PackPhoto } from "@/components/product/PackPhoto";
import type { PackScene } from "@/features/pack3d/scene";

const lean = { turn: 0.5, tilt: 0.12 };
const swipeDistance = 56;
/** Room around the pack box for the corners that come closer to the viewer in a turn. */
const room = { side: 0.14, top: 0.07 };

function calm() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The pack on the product page. A drag turns it, and it comes to rest on its front or its back.
 * Until the model loads, or where it cannot run, the picture of the same model stays in its place.
 */
export function PackSpin({ slug, src, alt, className = "" }: { slug: string; src: string; alt: string; className?: string }) {
  const [ready, setReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<PackScene | null>(null);
  const drag = useRef<{ id: number; x: number; from: number } | null>(null);
  const motion = useRef({ turn: 0, toTurn: 0, x: 0, y: 0, toX: 0, toY: 0, frame: 0, last: 0 });

  function step(now: number) {
    const state = motion.current;
    const seconds = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
    state.last = now;
    const near = 1 - Math.exp(-seconds * 6);
    state.x += (state.toX - state.x) * near;
    state.y += (state.toY - state.y) * near;
    state.turn += (state.toTurn - state.turn) * (1 - Math.exp(-seconds * (drag.current ? 22 : 4.6)));
    const settled = Math.abs(state.toX - state.x) + Math.abs(state.toY - state.y) + Math.abs(state.toTurn - state.turn) < 0.002;
    if (settled) {
      state.x = state.toX;
      state.y = state.toY;
      state.turn = state.toTurn;
    }
    sceneRef.current?.render(state.turn + state.x * lean.turn, state.y * lean.tilt, 0);
    state.frame = settled ? 0 : requestAnimationFrame(step);
  }

  function wake() {
    const state = motion.current;
    if (state.frame || !sceneRef.current) return;
    state.last = 0;
    state.frame = requestAnimationFrame(step);
  }

  function look(x: number, y: number) {
    motion.current.toX = x;
    motion.current.toY = y;
    wake();
  }

  const wakeRef = useRef(wake);
  useEffect(() => {
    wakeRef.current = wake;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const holder = canvas?.parentElement;
    if (!canvas || !holder || calm()) return;
    const state = motion.current;
    let active = true;
    let observer: ResizeObserver | null = null;
    const lost = (event: Event) => {
      event.preventDefault();
      sceneRef.current = null;
      setReady(false);
    };
    canvas.addEventListener("webglcontextlost", lost);

    async function start(target: HTMLCanvasElement, frame: HTMLElement) {
      const { createPackScene } = await import("@/features/pack3d/scene");
      if (!active) return;
      const scene = await createPackScene(target, [slug], Math.min(2, window.devicePixelRatio || 1));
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
        // A resize clears the canvas, so it is drawn again at once.
        scene.render(state.turn + state.x * lean.turn, state.y * lean.tilt, 0);
      });
      observer.observe(frame);
      // The pack arrives slightly turned and straightens, which shows that it can be moved.
      if (!drag.current && state.toX === 0) state.x = -0.9;
      setReady(true);
      wakeRef.current();
    }

    const timer = window.setTimeout(() => {
      start(canvas, holder).catch(() => setReady(false));
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
      observer?.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(state.frame);
      state.frame = 0;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [slug]);

  function onMove(event: PointerEvent<HTMLElement>) {
    const grabbed = drag.current;
    if (grabbed) {
      if (grabbed.id !== event.pointerId) return;
      motion.current.toTurn = grabbed.from + (event.clientX - grabbed.x) * 0.0125;
      wake();
      return;
    }
    if (event.pointerType !== "mouse" || calm()) return;
    const area = event.currentTarget.getBoundingClientRect();
    look(((event.clientX - area.left) / area.width) * 2 - 1, ((event.clientY - area.top) / area.height) * 2 - 1);
  }

  function onRelease(event: PointerEvent<HTMLElement>) {
    const grabbed = drag.current;
    if (!grabbed || grabbed.id !== event.pointerId) return;
    drag.current = null;
    const state = motion.current;
    const distance = event.clientX - grabbed.x;
    const from = Math.round(grabbed.from / Math.PI);
    let side = Math.round(state.toTurn / Math.PI);
    // A short swipe is enough: the pack finishes the half turn on its own.
    if (event.type === "pointerup" && side === from && Math.abs(distance) > swipeDistance) side += Math.sign(distance);
    // A cancelled touch became a page scroll.
    if (event.type === "pointercancel") side = from;
    state.toTurn = side * Math.PI;
    wake();
  }

  return (
    <div
      onPointerDown={(event) => {
        if (event.button !== 0 || !sceneRef.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, from: motion.current.toTurn };
        look(0, 0);
      }}
      onPointerMove={onMove}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onPointerLeave={() => {
        if (!drag.current) look(0, 0);
      }}
      className={`relative touch-pan-y select-none ${ready ? "cursor-grab active:cursor-grabbing" : ""} ${className}`}
    >
      <PackPhoto src={src} alt={alt} className={`pointer-events-none h-full w-full ${ready ? "opacity-0" : ""}`} />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pack-shadow pointer-events-none absolute max-w-none ${ready ? "" : "invisible"}`}
        style={{
          left: `${-room.side * 100}%`,
          top: `${-room.top * 100}%`,
          width: `${100 + room.side * 200}%`,
          height: `${100 + room.top * 200}%`,
        }}
      />
    </div>
  );
}
