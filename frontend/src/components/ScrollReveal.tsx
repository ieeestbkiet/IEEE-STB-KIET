'use client';

import React, { useEffect, useRef, useState } from 'react';

type RevealVariant = 'fade-up' | 'fade-scale' | 'slide-left' | 'slide-right' | 'fade';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  className?: string;
  threshold?: number;
}

const hiddenTransforms: Record<RevealVariant, string> = {
  'fade-up': 'opacity-0 translate-y-10',
  'fade-scale': 'opacity-0 scale-95 translate-y-6',
  'slide-left': 'opacity-0 -translate-x-10',
  'slide-right': 'opacity-0 translate-x-10',
  fade: 'opacity-0',
};

/**
 * Animates children into view when scrolled into the viewport using IntersectionObserver.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'fade-up',
  delay = 0,
  className = '',
  threshold = 0.12,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`transition-all duration-700 will-change-transform ${
        visible ? 'opacity-100 translate-x-0 translate-y-0 scale-100' : hiddenTransforms[variant]
      } ${className}`}
    >
      {children}
    </div>
  );
};

export interface StoryStep {
  id: string;
  label: string;
}

interface ScrollStoryRailProps {
  steps: StoryStep[];
}

/**
 * Displays a top scroll progress bar and a right-hand floating section navigator for the Home scroll journey.
 */
export const ScrollStoryRail: React.FC<ScrollStoryRailProps> = ({ steps }) => {
  const [activeId, setActiveId] = useState(steps[0]?.id || 'home');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId: number | null = null;

    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0);
      rafId = null;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const elements = steps
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visibleEntries[0]) {
          setActiveId(visibleEntries[0].target.id);
        }
      },
      { threshold: [0.2, 0.45, 0.7], rootMargin: '-15% 0px -35% 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [steps]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  return (
    <>
      {/* Sleek Top Reading Progress Bar under Navbar */}
      <div className="fixed top-20 left-0 right-0 z-40 h-1 bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-ieee-blue via-ieee-cyan to-ieee-dark transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Right-side Floating Section Story Rail (Compact dots with hover labels) */}
      <nav
        aria-label="Page sections"
        className="hidden lg:flex fixed right-3 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-2"
      >
        <div className="p-2 rounded-full bg-[#e8edf5]/85 backdrop-blur-md shadow-[4px_4px_12px_#c5d0e0,-4px_-4px_12px_#ffffff] border border-white/80 flex flex-col items-center gap-2">
          {steps.map((step, index) => {
            const isActive = activeId === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => scrollToSection(step.id)}
                aria-label={`Jump to ${step.label}`}
                className="group relative flex items-center justify-center p-1 focus:outline-none"
              >
                <span
                  className="pointer-events-none absolute right-8 px-2.5 py-1 rounded-lg bg-slate-900/90 text-white text-[10px] font-bold tracking-wide whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shadow-md"
                >
                  0{index + 1} · {step.label}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-2.5 h-6 bg-gradient-to-b from-ieee-blue to-ieee-cyan shadow-sm'
                      : 'w-2 h-2 bg-slate-400/70 group-hover:bg-ieee-blue group-hover:scale-125'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
