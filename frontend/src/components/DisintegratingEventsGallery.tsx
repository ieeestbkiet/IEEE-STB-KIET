"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Calendar, ChevronLeft, ChevronRight, Hand } from "lucide-react";
import { CardGlow } from "./CardGlow";

export interface GalleryEventItem {
  _id: string;
  title: string;
  description?: string;
  eventDate: string;
  venue?: string;
  mode?: string;
  status?: string;
  coverImage?: string;
  registrationLink?: string;
}

interface DisintegratingEventsGalleryProps {
  events: GalleryEventItem[];
  onSelectEvent: (event: GalleryEventItem) => void;
  speed?: number;
  cardWidth?: number;
  gap?: number;
}

const formatEventDate = (dateStr?: string): string => {
  if (!dateStr) return "IEEE EVENT";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return "IEEE EVENT";
  return parsed
    .toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
};

/**
 * Smooth right-to-left continuous horizontal carousel of solid neumorphic Event cards.
 */
export const DisintegratingEventsGallery: React.FC<DisintegratingEventsGalleryProps> = ({
  events,
  onSelectEvent,
  speed = 46,
  cardWidth = 350,
  gap = 28,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [repeats, setRepeats] = useState(3);

  const nudgeRef = useRef<(deltaPx: number) => void>(() => {});
  const onSelectRef = useRef(onSelectEvent);
  onSelectRef.current = onSelectEvent;

  // Compute enough repeated copies so the infinite loop seamlessly fills wide screens
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || events.length === 0) return;

    const updateRepeats = () => {
      const vw = el.clientWidth || 1280;
      const singleWidth = events.length * (cardWidth + gap);
      const needed = Math.max(2, Math.ceil((vw * 2.2) / Math.max(singleWidth, 1)) + 1);
      setRepeats(Math.min(needed, 12));
    };

    updateRepeats();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateRepeats) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [events.length, cardWidth, gap]);

  const renderedItems = useMemo(() => {
    if (events.length === 0) return [];
    const list: { evt: GalleryEventItem; key: string }[] = [];
    for (let r = 0; r < repeats; r++) {
      for (const evt of events) {
        list.push({ evt, key: `${r}-${evt._id}` });
      }
    }
    return list;
  }, [events, repeats]);

  // Smooth GPU translate3d animation loop moving continuously from right to left
  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track || events.length === 0) return;

    let offset = 0;
    let inertia = 0;
    let targetNudge = 0;
    let isDragging = false;
    let isHovered = false;
    let pointerId: number | null = null;
    let startX = 0;
    let lastX = 0;
    let lastTime = 0;
    let dragDist = 0;
    let inViewport = true;
    let rafId = 0;
    let prevTs = performance.now();

    const getSingleSetWidth = () => {
      const children = track.children;
      if (children.length > events.length) {
        const first = children[0] as HTMLElement;
        const nextSetStart = children[events.length] as HTMLElement;
        const measured = nextSetStart.offsetLeft - first.offsetLeft;
        if (measured > 0) return measured;
      }
      return Math.max(1, events.length * (cardWidth + gap));
    };

    const applyTransform = () => {
      const cycleW = getSingleSetWidth();
      const wrapped = ((offset % cycleW) + cycleW) % cycleW;
      track.style.transform = `translate3d(${-wrapped.toFixed(2)}px, 0, 0)`;
    };

    nudgeRef.current = (deltaPx: number) => {
      targetNudge += deltaPx;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      lastTime = performance.now();
      dragDist = 0;
      inertia = 0;
      targetNudge = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max((now - lastTime) / 1000, 0.004);
      offset -= dx;
      dragDist += Math.abs(dx);
      inertia = (-dx / dt) * 0.8;
      lastX = e.clientX;
      lastTime = now;
      applyTransform();
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== pointerId) return;
      isDragging = false;
      pointerId = null;

      // Trigger click only when user tapped without horizontal dragging
      if (dragDist < 8 && Math.abs(e.clientX - startX) < 8) {
        const targetEl = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-event-id]");
        const id = targetEl?.dataset.eventId;
        if (id) {
          const found = events.find((item) => item._id === id);
          if (found) onSelectRef.current(found);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        offset += e.deltaX;
        applyTransform();
      }
    };

    const onMouseEnter = () => {
      isHovered = true;
    };
    const onMouseLeave = () => {
      isHovered = false;
    };

    const tick = (now: number) => {
      if (!inViewport || document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - prevTs) / 1000, 0.05);
      prevTs = now;

      if (!isDragging) {
        const activeAutoSpeed = prefersReducedMotion || isHovered ? 0 : speed;
        offset += activeAutoSpeed * dt + inertia * dt;
        inertia *= Math.exp(-5 * dt);
        if (Math.abs(inertia) < 0.5) inertia = 0;

        if (Math.abs(targetNudge) > 0.25) {
          const stepDelta = targetNudge * (1 - Math.exp(-10 * dt));
          offset += stepDelta;
          targetNudge -= stepDelta;
        }
      }

      applyTransform();
      rafId = requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (inViewport && !document.hidden) {
        if (!rafId) {
          prevTs = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                inViewport = entry.isIntersecting;
              }
              syncLoop();
            },
            { rootMargin: "200px 0px" }
          )
        : null;
    io?.observe(viewport);

    const onVisibility = () => syncLoop();
    document.addEventListener("visibilitychange", onVisibility);

    viewport.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("mouseenter", onMouseEnter);
    viewport.addEventListener("mouseleave", onMouseLeave);

    applyTransform();
    syncLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      viewport.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("mouseenter", onMouseEnter);
      viewport.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [events, speed, cardWidth, gap, prefersReducedMotion]);

  return (
    <div className="w-full select-none">
      <div
        ref={viewportRef}
        aria-label="IEEE Events Carousel scrolling smoothly from right to left"
        className="relative w-full overflow-hidden py-4 cursor-grab active:cursor-grabbing touch-pan-y [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
      >
        <div
          ref={trackRef}
          className="flex items-stretch w-max will-change-transform px-2"
          style={{ gap: `${gap}px` }}
        >
          {renderedItems.map(({ evt, key }) => {
            const isRegister = Boolean(evt.registrationLink && evt.status !== "past");
            return (
              <div
                key={key}
                data-event-id={evt._id}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectRef.current(evt);
                  }
                }}
                className="relative shrink-0 w-[290px] sm:w-[330px] lg:w-[350px] h-[440px] sm:h-[465px] rounded-3xl p-4 bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between text-left transition-transform duration-300 hover:-translate-y-1.5 group focus:outline-none focus:ring-2 focus:ring-ieee-blue"
              >
                <CardGlow className="z-20" />

                <div className="space-y-3">
                  {/* Cover Photo */}
                  <div className="h-52 sm:h-56 w-full rounded-2xl overflow-hidden bg-gradient-to-br from-[#dbe5f2] to-[#cbd8ea] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/80">
                    {evt.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={evt.coverImage}
                        alt={evt.title}
                        draggable={false}
                        className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-ieee-blue font-extrabold text-sm tracking-widest">
                        IEEE EVENT
                      </div>
                    )}
                  </div>

                  {/* Date Pill */}
                  <span className="inline-block px-3 py-1 rounded-xl bg-[#e1e8f3] border border-[#c5d0e0]/80 text-[11px] font-bold text-ieee-blue tracking-wide">
                    {formatEventDate(evt.eventDate)}
                  </span>

                  {/* Title & Venue */}
                  <div className="space-y-1">
                    <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 leading-snug group-hover:text-ieee-blue transition-colors">
                      {evt.title}
                    </h3>
                    {evt.venue && (
                      <p className="text-xs text-slate-500 font-medium line-clamp-1">
                        {evt.venue}
                      </p>
                    )}
                  </div>
                </div>

                {/* Bottom Action Button */}
                <div
                  className={`w-full py-2.5 rounded-2xl text-xs font-bold text-center transition ${
                    isRegister
                      ? "text-white bg-gradient-to-r from-[#00629b] to-[#0072ce] shadow-md"
                      : "text-ieee-blue bg-[#e8edf5] shadow-[inset_2px_2px_5px_#c5d0e0,inset_-2px_-2px_5px_#ffffff] border border-white/90 group-hover:text-ieee-dark"
                  }`}
                >
                  {isRegister ? "Register Now ↗" : "View Event Summary"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls & Interaction Hint */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Hand className="w-3.5 h-3.5 text-ieee-blue shrink-0" />
          <span>Hover to pause · Drag or use arrows to scroll · Click any card for details</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Scroll previous events"
            onClick={() => nudgeRef.current(-(cardWidth + gap))}
            className="neu-btn p-2.5 rounded-xl text-slate-700 hover:text-ieee-blue transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll next events"
            onClick={() => nudgeRef.current(cardWidth + gap)}
            className="neu-btn p-2.5 rounded-xl text-slate-700 hover:text-ieee-blue transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Accessible semantic fallback list for screen readers */}
      <ul className="sr-only">
        {events.map((evt) => (
          <li key={evt._id}>
            <button type="button" onClick={() => onSelectEvent(evt)}>
              <Calendar className="inline w-3 h-3" /> {evt.title} —{" "}
              {new Date(evt.eventDate).toLocaleDateString()}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
