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
 * Focused 3-card right-to-left Event carousel: crisp center card flanked by half-diffused side cards.
 */
export const DisintegratingEventsGallery: React.FC<DisintegratingEventsGalleryProps> = ({
  events,
  onSelectEvent,
  speed = 42,
  cardWidth = 320,
  gap = 24,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [layoutSets, setLayoutSets] = useState({ repeats: 5, baseSetIndex: 2 });

  const nudgeRef = useRef<(deltaPx: number) => void>(() => {});
  const onSelectRef = useRef(onSelectEvent);
  onSelectRef.current = onSelectEvent;

  // Size repeated sets so left, center, and right slots stay populated seamlessly at any viewport width
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || events.length === 0) return;

    const updateRepeats = () => {
      const vw = el.clientWidth || 900;
      const singleWidth = Math.max(1, events.length * (cardWidth + gap));
      const sideSets = Math.max(1, Math.ceil((vw * 0.75) / singleWidth));
      const totalSets = Math.min(18, sideSets * 2 + 2);
      setLayoutSets({ repeats: totalSets, baseSetIndex: sideSets });
    };

    updateRepeats();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateRepeats) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [events.length, cardWidth, gap]);

  const renderedItems = useMemo(() => {
    if (events.length === 0) return [];
    const list: { evt: GalleryEventItem; key: string }[] = [];
    for (let r = 0; r < layoutSets.repeats; r++) {
      for (const evt of events) {
        list.push({ evt, key: `${r}-${evt._id}` });
      }
    }
    return list;
  }, [events, layoutSets.repeats]);

  // Smooth GPU translate3d loop moving right-to-left with live center-sharp / side-diffused styling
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

    const getMetrics = () => {
      const children = track.children;
      const vw = viewport.clientWidth || 900;
      let cw = cardWidth;
      let step = cardWidth + gap;
      let cycleW = events.length * step;

      if (children.length > 0) {
        const first = children[0] as HTMLElement;
        cw = first.offsetWidth || cardWidth;
        if (children.length > 1) {
          step = (children[1] as HTMLElement).offsetLeft - first.offsetLeft;
        }
        if (children.length > events.length) {
          const nextSet = children[events.length] as HTMLElement;
          const measuredCycle = nextSet.offsetLeft - first.offsetLeft;
          if (measuredCycle > 0) cycleW = measuredCycle;
        }
      }
      return { vw, cw, step: Math.max(1, step), cycleW: Math.max(1, cycleW) };
    };

    const applyTransformAndDiffusion = () => {
      const { vw, cw, step, cycleW } = getMetrics();
      const wrapped = ((offset % cycleW) + cycleW) % cycleW;
      const trackX = vw / 2 - cw / 2 - layoutSets.baseSetIndex * cycleW - wrapped;
      track.style.transform = `translate3d(${trackX.toFixed(2)}px, 0, 0)`;

      const vpCenter = vw * 0.5;
      const children = track.children;
      for (let i = 0; i < children.length; i++) {
        const card = children[i] as HTMLElement;
        const cardCenter = card.offsetLeft + trackX + cw * 0.5;
        const dist = Math.abs(cardCenter - vpCenter);

        // Hide offscreen clones beyond the 3-card focus window
        if (dist > step * 1.65) {
          if (card.style.opacity !== "0") {
            card.style.opacity = "0";
            card.style.pointerEvents = "none";
          }
          continue;
        }

        const norm = dist / step;
        const isDesktopFocus = vw >= 640;
        const clearBand = isDesktopFocus ? 0.35 : 0.4;

        // Smoothly enlarge the centered spotlight card (~1.10x) and shrink back to compact flanking size (~0.88x)
        const sideScale = isDesktopFocus ? 0.88 : 0.91;
        const centerScale = isDesktopFocus ? 1.1 : 1.05;
        const scaleT = Math.min(1, norm / 0.95);
        const scaleEase = scaleT * scaleT * (3 - 2 * scaleT);
        const scale = centerScale - (centerScale - sideScale) * scaleEase;

        // Hold flanking diffusion across norm 0.95..1.35 so all 3 cards remain balanced while moving
        let opacity = 1;
        let blurPx = 0;

        if (norm > clearBand) {
          if (norm <= 0.95) {
            const k = (norm - clearBand) / (0.95 - clearBand);
            const ease = k * k * (3 - 2 * k);
            opacity = 1 - ease * 0.44;
            blurPx = ease * (isDesktopFocus ? 2.4 : 1.8);
          } else if (norm <= 1.35) {
            const kMid = (norm - 0.95) / 0.4;
            opacity = 0.56 - kMid * 0.18;
            blurPx = (isDesktopFocus ? 2.4 : 1.8) + kMid * 0.6;
          } else {
            const kOut = Math.min(1, (norm - 1.35) / 0.3);
            opacity = 0.38 * (1 - kOut);
            blurPx = (isDesktopFocus ? 3.0 : 2.2) + kOut * 0.8;
          }
        }

        card.style.opacity = opacity.toFixed(3);
        card.style.transform = `scale(${scale.toFixed(3)})`;
        card.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
        card.style.zIndex = norm < 0.45 ? "20" : "10";
        card.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      }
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
      inertia = (-dx / dt) * 0.75;
      lastX = e.clientX;
      lastTime = now;
      applyTransformAndDiffusion();
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== pointerId) return;
      isDragging = false;
      pointerId = null;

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
        applyTransformAndDiffusion();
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

      applyTransformAndDiffusion();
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

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => applyTransformAndDiffusion())
        : null;
    ro?.observe(viewport);

    viewport.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("mouseenter", onMouseEnter);
    viewport.addEventListener("mouseleave", onMouseLeave);

    applyTransformAndDiffusion();
    syncLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      viewport.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("mouseenter", onMouseEnter);
      viewport.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [events, speed, cardWidth, gap, layoutSets.baseSetIndex, prefersReducedMotion]);

  return (
    <div className="w-full select-none">
      {/* Focused 3-card viewport: full center card + half-diffused side cards */}
      <div
        ref={viewportRef}
        aria-label="IEEE Events Carousel showing centered spotlight card with diffused side cards moving from right to left"
        className="relative max-w-[880px] mx-auto overflow-hidden py-10 sm:py-12 cursor-grab active:cursor-grabbing touch-pan-y [mask-image:linear-gradient(to_right,transparent_0%,black_8%,black_92%,transparent_100%)] sm:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.75)_8%,black_18%,black_82%,rgba(0,0,0,0.75)_92%,transparent_100%)]"
      >
        <div
          ref={trackRef}
          className="flex items-stretch w-max will-change-transform"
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
                className="relative shrink-0 w-[260px] sm:w-[320px] h-[425px] sm:h-[455px] rounded-3xl p-4 bg-[#e8edf5] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between text-left transition-shadow duration-300 group focus:outline-none focus:ring-2 focus:ring-ieee-blue will-change-transform"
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
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 mt-4 flex items-center justify-between gap-4">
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
