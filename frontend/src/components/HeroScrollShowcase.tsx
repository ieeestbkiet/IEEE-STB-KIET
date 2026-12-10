'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';

interface HeroScrollShowcaseProps {
  photoUrl: string;
  photoUrls?: string[];
  badgeText: string;
  headline: string;
  subtitle: string;
  primaryCta: string;
  secondaryCta?: string;
  onExploreClick: () => void;
  onJoinClick?: () => void;
}

const buildCloudinaryUrl = (url: string, transform: string) => {
  const marker = '/image/upload/';
  if (!url.includes('res.cloudinary.com') || !url.includes(marker)) return url;
  const [prefix, rest] = url.split(marker);
  // Avoid stacking transforms if already transformed
  if (/^[a-z]_[^/]+\//.test(rest)) return url;
  return `${prefix}${marker}${transform}/${rest}`;
};

const getHeroImageAttrs = (photoUrl: string) => {
  if (!photoUrl.includes('res.cloudinary.com') || !photoUrl.includes('/image/upload/')) {
    return { src: photoUrl };
  }
  const srcSet = [
    `${buildCloudinaryUrl(photoUrl, 'w_768,c_limit,f_auto,q_auto:best,e_sharpen:40')} 768w`,
    `${buildCloudinaryUrl(photoUrl, 'w_1280,c_scale,f_auto,q_auto:best,e_sharpen:40')} 1280w`,
    `${buildCloudinaryUrl(photoUrl, 'w_1920,c_scale,f_auto,q_auto:best,e_sharpen:40')} 1920w`,
    `${buildCloudinaryUrl(photoUrl, 'w_2560,c_limit,f_auto,q_auto:best,e_sharpen:30')} 2560w`,
  ].join(', ');

  return {
    src: buildCloudinaryUrl(photoUrl, 'w_1920,c_scale,f_auto,q_auto:best,e_sharpen:40'),
    srcSet,
    sizes: '100vw',
  };
};

/**
 * Full-screen hero showcase on load that smoothly frames into a compact top banner as the user scrolls down.
 */
export const HeroScrollShowcase: React.FC<HeroScrollShowcaseProps> = ({
  photoUrl,
  photoUrls,
  badgeText,
  headline,
  subtitle,
  primaryCta,
  secondaryCta,
  onExploreClick,
  onJoinClick,
}) => {
  const slides = useMemo(() => {
    const list = (photoUrls || []).map((u) => String(u || '').trim()).filter(Boolean);
    if (list.length > 0) return list;
    return photoUrl ? [photoUrl] : [];
  }, [photoUrl, photoUrls]);

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    setActiveSlide(0);
  }, [slides]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const bottomFadeRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let heroHeight = sectionRef.current?.offsetHeight || Math.max(560, window.innerHeight);
    let rafId: number | null = null;

    const measureDimensions = () => {
      heroHeight = sectionRef.current?.offsetHeight || Math.max(560, window.innerHeight);
    };

    const applyVisuals = () => {
      rafId = null;
      const targetHeight = Math.max(300, Math.round(heroHeight * 0.56));
      const morphDistance = Math.max(160, heroHeight - targetHeight - 80);
      const p = reducedMotion ? 0 : Math.min(1, Math.max(0, window.scrollY / morphDistance));

      if (frameRef.current) {
        const topClip = (heroHeight - targetHeight) * p;
        frameRef.current.style.clipPath = topClip <= 0.5 ? 'none' : `inset(${topClip.toFixed(1)}px 0 0 0)`;
      }

      if (imgRef.current) {
        // Subtle GPU downward pan keeps group faces framed below navbar without relayouting image
        const shiftY = (targetHeight * 0.14 * p).toFixed(1);
        imgRef.current.style.transform = `translate3d(0, ${shiftY}px, 0) scale(1.015)`;
      }

      const fullScreenOpacity = Math.max(0, 1 - p * 2.1);
      if (scrimRef.current) {
        scrimRef.current.style.opacity = String(Math.max(0, 1 - p * 1.5));
      }
      if (bottomFadeRef.current) {
        bottomFadeRef.current.style.opacity = String(p);
      }
      if (overlayRef.current) {
        overlayRef.current.style.opacity = String(fullScreenOpacity);
        overlayRef.current.style.transform = `translate3d(0, ${(p * 24).toFixed(1)}px, 0)`;
        overlayRef.current.style.pointerEvents = fullScreenOpacity > 0.15 ? 'auto' : 'none';
      }
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(applyVisuals);
      }
    };

    const handleResize = () => {
      measureDimensions();
      scheduleUpdate();
    };

    applyVisuals();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', handleResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative w-full h-screen min-h-[560px] bg-[#e8edf5] overflow-hidden"
    >
      {/* Full-Width Photo Container: GPU clip-path avoids CSS height layout reflow on scroll */}
      <div
        ref={frameRef}
        className="absolute inset-0 w-full h-full overflow-hidden bg-[#e8edf5]"
        style={{ willChange: 'clip-path' }}
      >
        {/* Crisp Full-Bleed Branch Photo(s) — 5s Auto-Slide Loop */}
        <div
          ref={imgRef as unknown as React.RefObject<HTMLDivElement>}
          style={{ transform: 'translate3d(0, 0, 0) scale(1.015)' }}
          className="relative w-full h-full will-change-transform bg-gradient-to-br from-[#001a38] via-[#002855] to-[#00629b]"
        >
          {slides.map((slideUrl, idx) => {
            const isCurrent = idx === activeSlide;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${slideUrl}-${idx}`}
                {...getHeroImageAttrs(slideUrl)}
                alt={`IEEE Student Branch KIET Showcase ${idx + 1}`}
                decoding={idx === 0 ? 'sync' : 'async'}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = '1';
                    img.removeAttribute('srcset');
                    img.removeAttribute('sizes');
                    img.src =
                      'https://res.cloudinary.com/v1ap4ymi/image/upload/v1796162370/hero/ieee_branch_hero.jpg';
                  }
                }}
                style={{ objectPosition: 'center 6%' }}
                className={`absolute inset-0 w-full h-full object-cover select-none transition-all duration-1000 ease-out ${
                  isCurrent
                    ? 'opacity-100 translate-x-0 z-10'
                    : 'opacity-0 -translate-x-6 z-0 pointer-events-none'
                }`}
              />
            );
          })}
        </div>

        {/* Slide Indicator Dots (when multiple hero images are configured) */}
        {slides.length > 1 && (
          <div className="absolute bottom-5 right-6 z-30 flex items-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Show slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeSlide
                    ? 'w-6 bg-white shadow-md'
                    : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        )}

        {/* Initial Dark Readability Scrim (fades away smoothly as user scrolls) */}
        <div
          ref={scrimRef}
          className="absolute inset-0 bg-gradient-to-b from-[#001a38]/25 via-transparent to-[#001228]/90 pointer-events-none"
        />

        {/* Seamless Bottom Fade into Page Background (#e8edf5) on Scroll */}
        <div
          ref={bottomFadeRef}
          style={{ opacity: 0 }}
          className="absolute inset-x-0 bottom-0 h-24 sm:h-28 bg-gradient-to-t from-[#e8edf5] via-[#e8edf5]/60 to-transparent pointer-events-none"
        />

        {/* Expanded Full-Screen Hero Overlay (visible at load, fades cleanly as you scroll) */}
        <div
          ref={overlayRef}
          className="absolute inset-x-0 bottom-0 z-10 px-4 sm:px-8 lg:px-12 pb-8 sm:pb-10 pt-24 flex flex-col items-center text-center will-change-transform"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/15 backdrop-blur-md text-cyan-100 border border-white/30 mb-3 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>{badgeText}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white max-w-4xl leading-tight drop-shadow-lg">
            {headline}
          </h1>

          <p className="mt-2.5 text-xs sm:text-sm lg:text-base text-slate-200 max-w-2xl font-normal leading-relaxed drop-shadow">
            {subtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onExploreClick}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#00629b] to-[#0072ce] hover:from-[#005689] hover:to-[#0066b8] shadow-lg shadow-blue-950/40 border border-white/25 transition-all flex items-center gap-2 hover:scale-[1.02]"
            >
              <span>{primaryCta}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {secondaryCta && onJoinClick && (
              <button
                type="button"
                onClick={onJoinClick}
                className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/35 transition-all shadow-lg"
              >
                {secondaryCta}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onExploreClick}
            aria-label="Scroll to Events"
            className="mt-6 inline-flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-cyan-200/90 hover:text-white transition"
          >
            <span>Scroll to explore</span>
            <ChevronDown className="w-4 h-4 animate-bounce" />
          </button>
        </div>
      </div>
    </section>
  );
};
