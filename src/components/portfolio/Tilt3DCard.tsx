"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  as?: "div" | "article";
  onClick?: () => void;
  role?: string;
  tabIndex?: number;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
}

/**
 * Lightweight GPU-accelerated 3D perspective card wrapper.
 * Automatically disables pointer tilt on touch devices and when
 * prefers-reduced-motion is enabled.
 */
export function Tilt3DCard({
  children,
  className = "",
  maxTilt = 4.5,
  glare = true,
  as = "div",
  onClick,
  role,
  tabIndex,
  onKeyDown,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [interactiveEnabled, setInteractiveEnabled] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const isHovered = useMotionValue(0);

  const springCfg = { stiffness: 260, damping: 24, mass: 0.5 };
  const smoothX = useSpring(mouseX, springCfg);
  const smoothY = useSpring(mouseY, springCfg);
  const smoothHover = useSpring(isHovered, { stiffness: 220, damping: 26 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const glareX = useTransform(smoothX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(smoothY, [0, 1], ["0%", "100%"]);
  const glareBg = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(circle 240px at ${gx} ${gy}, rgba(56, 189, 248, 0.14), transparent 72%)`
  );

  useEffect(() => {
    if (typeof window === "undefined" || reducedMotion) {
      setInteractiveEnabled(false);
      return;
    }
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    setInteractiveEnabled(!isCoarse);
  }, [reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!interactiveEnabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
    isHovered.set(1);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
    isHovered.set(0);
  };

  const MotionTag = as === "article" ? motion.article : motion.div;

  return (
    <MotionTag
      ref={cardRef}
      onClick={onClick}
      role={role}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        interactiveEnabled
          ? {
              transformPerspective: 1100,
              rotateX,
              rotateY,
              transformStyle: "preserve-3d",
            }
          : undefined
      }
      className={className}
    >
      {glare && interactiveEnabled && (
        <motion.div
          aria-hidden="true"
          style={{
            opacity: smoothHover,
            background: glareBg,
          }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-0"
        />
      )}
      {children}
    </MotionTag>
  );
}
