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
