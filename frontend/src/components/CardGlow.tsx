"use client";

import React from "react";
import { GlowingEffect } from "@/components/ui/glowing-effect";

interface CardGlowProps {
  className?: string;
}

/**
 * Shared Aceternity GlowingEffect preset applied across IEEE STB KIET cards.
 */
export const CardGlow: React.FC<CardGlowProps> = ({ className = "z-20" }) => (
  <GlowingEffect
    blur={0}
    borderWidth={3}
    spread={80}
    glow={true}
    disabled={false}
    proximity={64}
    inactiveZone={0.01}
    className={className}
  />
);
