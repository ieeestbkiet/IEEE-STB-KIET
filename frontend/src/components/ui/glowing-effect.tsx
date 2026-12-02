"use client";

import { memo, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { animate, useReducedMotion } from "motion/react";

type SubscriberEntry = {
  element: HTMLDivElement;
  inactiveZone: number;
  proximity: number;
  movementDuration: number;
  prefersReducedMotion: boolean;
  wasActive: boolean;
  playback: ReturnType<typeof animate> | null;
  rect: DOMRect | null;
};

const subscribers = new Set<SubscriberEntry>();
let sharedPointer = { x: -9999, y: -9999, hasMoved: false };
let sharedRafId = 0;
let listenersAttached = false;

const flushFrame = () => {
  sharedRafId = 0;
  if (!sharedPointer.hasMoved || subscribers.size === 0) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mouseX = sharedPointer.x;
  const mouseY = sharedPointer.y;

  // Phase 1: Batch all layout reads before any style writes (prevents forced reflow thrashing)
  subscribers.forEach((entry) => {
    entry.rect = entry.element.getBoundingClientRect();
  });

  // Phase 2: Compute state & write styles only where active state changes or is active
  subscribers.forEach((entry) => {
    const rect = entry.rect;
    entry.rect = null;
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const { left, top, right, bottom, width, height } = rect;
    const prox = entry.proximity;

    // Fast viewport & bounding culling for offscreen cards
    const inViewportBand = bottom >= -prox && top <= vh + prox && right >= -prox && left <= vw + prox;
    if (!inViewportBand) {
      if (entry.wasActive) {
        entry.wasActive = false;
        entry.element.style.setProperty("--active", "0");
      }
      return;
    }

    const centerX = left + width * 0.5;
    const centerY = top + height * 0.5;
    const distanceFromCenter = Math.hypot(mouseX - centerX, mouseY - centerY);
    const inactiveRadius = 0.5 * Math.min(width, height) * entry.inactiveZone;

    if (distanceFromCenter < inactiveRadius) {
      if (entry.wasActive) {
        entry.wasActive = false;
        entry.element.style.setProperty("--active", "0");
      }
      return;
    }

    const isActive =
      mouseX > left - prox &&
      mouseX < right + prox &&
      mouseY > top - prox &&
      mouseY < bottom + prox;

    if (!isActive) {
      if (entry.wasActive) {
        entry.wasActive = false;
        entry.element.style.setProperty("--active", "0");
      }
      return;
    }

    if (!entry.wasActive) {
      entry.wasActive = true;
      entry.element.style.setProperty("--active", "1");
    }

    const currentAngle = parseFloat(entry.element.style.getPropertyValue("--start")) || 0;
    const targetAngle = (180 * Math.atan2(mouseY - centerY, mouseX - centerX)) / Math.PI + 90;
    const angleDiff = ((targetAngle - currentAngle + 180) % 360) - 180;
    const newAngle = currentAngle + angleDiff;

    entry.playback?.stop();
    if (entry.prefersReducedMotion) {
      entry.element.style.setProperty("--start", String(newAngle));
      entry.playback = null;
      return;
    }

    entry.playback = animate(currentAngle, newAngle, {
      duration: entry.movementDuration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (value) => {
        entry.element.style.setProperty("--start", String(value));
      },
    });
  });
};

const scheduleFlush = () => {
  if (!sharedRafId) {
    sharedRafId = requestAnimationFrame(flushFrame);
  }
};

const onSharedPointerMove = (e: PointerEvent) => {
  sharedPointer = { x: e.clientX, y: e.clientY, hasMoved: true };
  scheduleFlush();
};

const onSharedScroll = () => {
  if (sharedPointer.hasMoved) {
    scheduleFlush();
  }
};

const attachSharedListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;
  window.addEventListener("scroll", onSharedScroll, { passive: true });
  document.body.addEventListener("pointermove", onSharedPointerMove, { passive: true });
};

const detachSharedListenersIfEmpty = () => {
  if (!listenersAttached || subscribers.size > 0) return;
  listenersAttached = false;
  window.removeEventListener("scroll", onSharedScroll);
  document.body.removeEventListener("pointermove", onSharedPointerMove);
  if (sharedRafId) {
    cancelAnimationFrame(sharedRafId);
    sharedRafId = 0;
  }
};

interface GlowingEffectProps {
  blur?: number;
  inactiveZone?: number;
  proximity?: number;
  spread?: number;
  variant?: "default" | "white";
  glow?: boolean;
  className?: string;
  disabled?: boolean;
  movementDuration?: number;
  borderWidth?: number;
}
const GlowingEffect = memo(
  ({
    blur = 0,
    inactiveZone = 0.7,
    proximity = 0,
    spread = 20,
    variant = "default",
    glow = false,
    className,
    movementDuration = 2,
    borderWidth = 1,
    disabled = true,
  }: GlowingEffectProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const prefersReducedMotion = useReducedMotion();
    const entryRef = useRef<SubscriberEntry | null>(null);

    useEffect(() => {
      const element = containerRef.current;
      if (disabled || !element) return;

      const entry: SubscriberEntry = {
        element,
        inactiveZone,
        proximity,
        movementDuration,
        prefersReducedMotion: Boolean(prefersReducedMotion),
        wasActive: false,
        playback: null,
        rect: null,
      };
      entryRef.current = entry;
      subscribers.add(entry);
      attachSharedListeners();

      return () => {
        entry.playback?.stop();
        subscribers.delete(entry);
        entryRef.current = null;
        detachSharedListenersIfEmpty();
      };
    }, [inactiveZone, proximity, movementDuration, prefersReducedMotion, disabled]);

    return (
      <>
        <div
          className={cn(
            "pointer-events-none absolute -inset-px hidden rounded-[inherit] border opacity-0 transition-opacity",
            glow && "opacity-100",
            variant === "white" && "border-white",
            disabled && "!block"
          )}
        />
        <div
          ref={containerRef}
          style={
            {
              "--blur": `${blur}px`,
              "--spread": spread,
              "--start": "0",
              "--active": "0",
              "--glowingeffect-border-width": `${borderWidth}px`,
              "--repeating-conic-gradient-times": "5",
              "--gradient":
                variant === "white"
                  ? `repeating-conic-gradient(
                  from 236.84deg at 50% 50%,
                  var(--black),
                  var(--black) calc(25% / var(--repeating-conic-gradient-times))
                )`
                  : `radial-gradient(circle, #dd7bbb 10%, #dd7bbb00 20%),
                radial-gradient(circle at 40% 40%, #d79f1e 5%, #d79f1e00 15%),
                radial-gradient(circle at 60% 60%, #5a922c 10%, #5a922c00 20%), 
                radial-gradient(circle at 40% 60%, #4c7894 10%, #4c789400 20%),
                repeating-conic-gradient(
                  from 236.84deg at 50% 50%,
                  #dd7bbb 0%,
                  #d79f1e calc(25% / var(--repeating-conic-gradient-times)),
                  #5a922c calc(50% / var(--repeating-conic-gradient-times)), 
                  #4c7894 calc(75% / var(--repeating-conic-gradient-times)),
                  #dd7bbb calc(100% / var(--repeating-conic-gradient-times))
                )`,
            } as React.CSSProperties
          }
          className={cn(
            "pointer-events-none absolute inset-0 rounded-[inherit] opacity-100 transition-opacity",
            glow && "opacity-100",
            blur > 0 && "blur-[var(--blur)] ",
            className,
            disabled && "!hidden"
          )}
        >
          <div
            className={cn(
              "glow",
              "rounded-[inherit]",
              'after:content-[""] after:rounded-[inherit] after:absolute after:inset-[calc(-1*var(--glowingeffect-border-width))]',
              "after:[border:var(--glowingeffect-border-width)_solid_transparent]",
              "after:[background:var(--gradient)] after:[background-attachment:fixed]",
              "after:opacity-[var(--active)] after:transition-opacity after:duration-300",
              "after:[mask-clip:padding-box,border-box]",
              "after:[mask-composite:intersect]",
              "after:[mask-image:linear-gradient(#0000,#0000),conic-gradient(from_calc((var(--start)-var(--spread))*1deg),#00000000_0deg,#fff,#00000000_calc(var(--spread)*2deg))]"
            )}
          />
        </div>
      </>
    );
  }
);

GlowingEffect.displayName = "GlowingEffect";

export { GlowingEffect };
