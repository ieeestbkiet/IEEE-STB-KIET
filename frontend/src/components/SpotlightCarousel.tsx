"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Hand } from "lucide-react";

export interface SpotlightCarouselRenderMeta {
  cloneKey: string;
  isCentered: boolean;
}

interface SpotlightCarouselProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, meta: SpotlightCarouselRenderMeta) => React.ReactNode;
  direction?: "rtl" | "ltr";
  speed?: number;
  cardWidth?: number;
  gap?: number;
  viewportMaxWidthClassName?: string;
  controlsMaxWidthClassName?: string;
  viewportPaddingClassName?: string;
  cardClassName?: string;
  ariaLabel?: string;
  hintText?: string;
  prevAriaLabel?: string;
  nextAriaLabel?: string;
  pauseAuto?: boolean;
  boostedCloneKey?: string | null;
  boostScale?: number;
  onCardClick?: (item: T) => void;
  onCardHoverChange?: (cloneKey: string | null, item: T | null) => void;
  onCenteredChange?: (cloneKey: string | null, item: T | null) => void;
  getSlideAttributes?: (item: T) => Record<string, string>;
  accessibleFallback?: React.ReactNode;
}

/**
 * Shared 3-card spotlight carousel:
 * centers one crisp enlarged card flanked by two smaller half-diffused cards,
 * sliding continuously in the requested direction ('rtl' or 'ltr').
 */
export function SpotlightCarousel<T>({
  items,
  getKey,
  renderItem,
  direction = "rtl",
  speed = 42,
  cardWidth = 320,
  gap = 24,
  viewportMaxWidthClassName = "max-w-[880px]",
  controlsMaxWidthClassName = "max-w-[900px]",
  viewportPaddingClassName = "py-12 sm:py-14",
  cardClassName = "w-[260px] sm:w-[320px] h-[425px] sm:h-[455px]",
  ariaLabel = "Interactive 3-card carousel",
  hintText = "Hover to pause · Drag or use arrows to scroll · Click any card for details",
  prevAriaLabel = "Scroll previous items",
  nextAriaLabel = "Scroll next items",
  pauseAuto = false,
  boostedCloneKey = null,
  boostScale = 1.28,
  onCardClick,
  onCardHoverChange,
  onCenteredChange,
  getSlideAttributes,
  accessibleFallback,
}: SpotlightCarouselProps<T>) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [layoutSets, setLayoutSets] = useState({ repeats: 6, baseSetIndex: 2 });
  const [centeredCloneKey, setCenteredCloneKey] = useState<string | null>(null);

  const nudgeRef = useRef<(deltaPx: number) => void>(() => {});
  const onCardClickRef = useRef(onCardClick);
  onCardClickRef.current = onCardClick;
  const onCardHoverChangeRef = useRef(onCardHoverChange);
  onCardHoverChangeRef.current = onCardHoverChange;
  const onCenteredChangeRef = useRef(onCenteredChange);
  onCenteredChangeRef.current = onCenteredChange;
  const pauseAutoRef = useRef(pauseAuto);
  pauseAutoRef.current = pauseAuto;
  const boostedCloneKeyRef = useRef(boostedCloneKey);
  boostedCloneKeyRef.current = boostedCloneKey;
  const boostScaleRef = useRef(boostScale);
  boostScaleRef.current = boostScale;
  const getKeyRef = useRef(getKey);
  getKeyRef.current = getKey;

  // Keep enough buffer clones on both left and right edges for seamless wrap in either direction
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || items.length === 0) return;

    const updateRepeats = () => {
      const vw = el.clientWidth || 900;
      const singleWidth = Math.max(1, items.length * (cardWidth + gap));
      const sideSets = Math.max(2, Math.ceil((vw * 0.85) / singleWidth));
      const totalSets = Math.min(20, sideSets * 2 + 2);
      setLayoutSets({ repeats: totalSets, baseSetIndex: sideSets });
    };

    updateRepeats();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateRepeats) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [items.length, cardWidth, gap]);

  const renderedItems = useMemo(() => {
    const safeItems = Array.isArray(items) ? items : [];
    if (safeItems.length === 0) return [];
    const list: { item: T; cloneKey: string }[] = [];
    for (let r = 0; r < layoutSets.repeats; r++) {
      for (const item of safeItems) {
        list.push({ item, cloneKey: `${r}-${getKey(item)}` });
      }
    }
    return list;
  }, [items, layoutSets.repeats, getKey]);

  const renderedItemsRef = useRef(renderedItems);
  renderedItemsRef.current = renderedItems;

  // Smooth GPU translate3d loop with live 3-card focus swell & side diffusion
  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track || items.length === 0) return;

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
    let lastCenteredKey: string | null = null;
    const boostProgressMap = new Map<string, number>();

    const getMetrics = () => {
      const children = track.children;
      const vw = viewport.clientWidth || 900;
      let cw = cardWidth;
      let step = cardWidth + gap;
      let cycleW = items.length * step;

      if (children.length > 0) {
        const first = children[0] as HTMLElement;
        cw = first.offsetWidth || cardWidth;
        if (children.length > 1) {
          step = (children[1] as HTMLElement).offsetLeft - first.offsetLeft;
        }
        if (children.length > items.length) {
          const nextSet = children[items.length] as HTMLElement;
          const measuredCycle = nextSet.offsetLeft - first.offsetLeft;
          if (measuredCycle > 0) cycleW = measuredCycle;
        }
      }
      return { vw, cw, step: Math.max(1, step), cycleW: Math.max(1, cycleW) };
    };

    const applyTransformAndDiffusion = (dt: number = 0) => {
      const { vw, cw, step, cycleW } = getMetrics();
      const wrapped = ((offset % cycleW) + cycleW) % cycleW;
      const trackX = vw / 2 - cw / 2 - layoutSets.baseSetIndex * cycleW - wrapped;
      track.style.transform = `translate3d(${trackX.toFixed(2)}px, 0, 0)`;

      const vpCenter = vw * 0.5;
      const children = track.children;
      let closestKey: string | null = null;
      let minDist = Infinity;

      for (let i = 0; i < children.length; i++) {
        const card = children[i] as HTMLElement;
        const cloneKey = card.dataset.cloneKey || "";
        const isBoosted = Boolean(boostedCloneKeyRef.current && cloneKey === boostedCloneKeyRef.current);
        const cardCenter = card.offsetLeft + trackX + cw * 0.5;
        const dist = Math.abs(cardCenter - vpCenter);

        if (dist < minDist) {
          minDist = dist;
          closestKey = cloneKey || null;
        }

        // Hide offscreen clones beyond the 3-card focus window unless actively hovered/unmuted
        if (dist > step * 1.65 && !isBoosted) {
          boostProgressMap.set(cloneKey, 0);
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
        const baseScale = centerScale - (centerScale - sideScale) * scaleEase;

        // Hold flanking diffusion across norm 0.95..1.35 so all 3 cards remain balanced while moving
        let baseOpacity = 1;
        let baseBlurPx = 0;

        if (norm > clearBand) {
          if (norm <= 0.95) {
            const k = (norm - clearBand) / (0.95 - clearBand);
            const ease = k * k * (3 - 2 * k);
            baseOpacity = 1 - ease * 0.44;
            baseBlurPx = ease * (isDesktopFocus ? 2.4 : 1.8);
          } else if (norm <= 1.35) {
            const kMid = (norm - 0.95) / 0.4;
            baseOpacity = 0.56 - kMid * 0.18;
            baseBlurPx = (isDesktopFocus ? 2.4 : 1.8) + kMid * 0.6;
          } else {
            const kOut = Math.min(1, (norm - 1.35) / 0.3);
            baseOpacity = 0.38 * (1 - kOut);
            baseBlurPx = (isDesktopFocus ? 3.0 : 2.2) + kOut * 0.8;
          }
        }

        // Smoothly blend in extra focus zoom & clarity when this card is hovered or unmuted
        const boostTarget = isBoosted ? 1 : 0;
        const prevBoost = boostProgressMap.get(cloneKey) ?? boostTarget;
        const boostAlpha = prefersReducedMotion || dt <= 0 ? 1 : 1 - Math.exp(-12 * dt);
        const boostProgress =
          Math.abs(boostTarget - prevBoost) < 0.002
            ? boostTarget
            : prevBoost + (boostTarget - prevBoost) * boostAlpha;
        boostProgressMap.set(cloneKey, boostProgress);

        const targetBoostScale = isDesktopFocus
          ? boostScaleRef.current
          : Math.max(1.12, boostScaleRef.current - 0.14);
        const scale = baseScale + (targetBoostScale - baseScale) * boostProgress;
        const opacity = baseOpacity + (1 - baseOpacity) * boostProgress;
        const blurPx = baseBlurPx * (1 - boostProgress);

        card.style.opacity = opacity.toFixed(3);
        card.style.transform = `scale(${scale.toFixed(3)})`;
        card.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
        card.style.zIndex = boostProgress > 0.15 ? "35" : norm < 0.45 ? "20" : "10";
        card.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      }

      if (closestKey !== lastCenteredKey) {
        lastCenteredKey = closestKey;
        setCenteredCloneKey(closestKey);
        if (onCenteredChangeRef.current) {
          const match = renderedItemsRef.current.find((entry) => entry.cloneKey === closestKey);
          onCenteredChangeRef.current(closestKey, match ? match.item : null);
        }
      }
    };

    nudgeRef.current = (deltaPx: number) => {
      targetNudge += deltaPx;
    };

    const onPointerDown = (e: PointerEvent) => {
      // Allow native buttons/links inside a slide to receive clicks cleanly
      if ((e.target as HTMLElement | null)?.closest("button, a")) {
        return;
      }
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

      if (dragDist < 8 && Math.abs(e.clientX - startX) < 8 && onCardClickRef.current) {
        const targetEl = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-item-id]");
        const id = targetEl?.dataset.itemId;
        if (id) {
          const found = items.find((entry) => getKeyRef.current(entry) === id);
          if (found) onCardClickRef.current(found);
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

    const dirSign = direction === "ltr" ? -1 : 1;

    const tick = (now: number) => {
      if (!inViewport || document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - prevTs) / 1000, 0.05);
      prevTs = now;

      if (!isDragging) {
        const activeAutoSpeed =
          prefersReducedMotion || isHovered || pauseAutoRef.current ? 0 : speed * dirSign;
        offset += activeAutoSpeed * dt + inertia * dt;
        inertia *= Math.exp(-5 * dt);
        if (Math.abs(inertia) < 0.5) inertia = 0;

        if (Math.abs(targetNudge) > 0.25) {
          const stepDelta = targetNudge * (1 - Math.exp(-10 * dt));
          offset += stepDelta;
          targetNudge -= stepDelta;
        }
      }

      applyTransformAndDiffusion(dt);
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
  }, [items, direction, speed, cardWidth, gap, layoutSets.baseSetIndex, prefersReducedMotion]);

  return (
    <div className="w-full select-none">
      {/* Focused 3-card viewport: full enlarged center card + half-diffused side cards */}
      <div
        ref={viewportRef}
        aria-label={ariaLabel}
        onMouseLeave={() => onCardHoverChangeRef.current?.(null, null)}
        className={`relative ${viewportMaxWidthClassName} mx-auto overflow-hidden ${viewportPaddingClassName} cursor-grab active:cursor-grabbing touch-pan-y [mask-image:linear-gradient(to_right,transparent_0%,black_8%,black_92%,transparent_100%)] sm:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.75)_8%,black_18%,black_82%,rgba(0,0,0,0.75)_92%,transparent_100%)]`}
      >
        <div
          ref={trackRef}
          className="flex items-stretch w-max will-change-transform"
          style={{ gap: `${gap}px` }}
        >
          {renderedItems.map(({ item, cloneKey }) => {
            const itemId = getKey(item);
            const isCentered = cloneKey === centeredCloneKey;
            const extraAttrs = getSlideAttributes ? getSlideAttributes(item) : {};
            return (
              <div
                key={cloneKey}
                data-item-id={itemId}
                data-clone-key={cloneKey}
                onMouseEnter={() => onCardHoverChangeRef.current?.(cloneKey, item)}
                onMouseLeave={(e) => {
                  const nextTarget = e.relatedTarget as HTMLElement | null;
                  const nextSlide = nextTarget?.closest?.("[data-clone-key]");
                  if (!nextSlide) {
                    onCardHoverChangeRef.current?.(null, null);
                  }
                }}
                {...extraAttrs}
                className={`relative shrink-0 ${cardClassName} will-change-transform`}
              >
                {renderItem(item, { cloneKey, isCentered })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls & Interaction Hint */}
      <div
        className={`${controlsMaxWidthClassName} mx-auto px-4 sm:px-6 mt-4 flex items-center justify-between gap-4`}
      >
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Hand className="w-3.5 h-3.5 text-ieee-blue shrink-0" />
          <span>{hintText}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={prevAriaLabel}
            onClick={() => nudgeRef.current(-(cardWidth + gap))}
            className="neu-btn p-2.5 rounded-xl text-slate-700 hover:text-ieee-blue transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={nextAriaLabel}
            onClick={() => nudgeRef.current(cardWidth + gap)}
            className="neu-btn p-2.5 rounded-xl text-slate-700 hover:text-ieee-blue transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {accessibleFallback}
    </div>
  );
}
