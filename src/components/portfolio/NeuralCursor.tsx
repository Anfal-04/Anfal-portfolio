"use client";

import { useEffect, useState } from "react";

export function NeuralCursor({ enabled = true }: { enabled?: boolean }) {
  const [pos, setPos] = useState({ x: -200, y: -200 });
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || reduced) return;

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest("a, button, input, textarea, select, [role='button']")
      );
      setActive(interactive);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [enabled]);

  if (!enabled || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 hidden lg:block overflow-hidden"
    >
      <div
        className="fixed rounded-full transition-transform duration-150 ease-out will-change-transform"
        style={{
          width: active ? 44 : 28,
          height: active ? 44 : 28,
          transform: `translate3d(${pos.x - (active ? 22 : 14)}px, ${pos.y - (active ? 22 : 14)}px, 0)`,
          border: active
            ? "1.5px solid rgba(6, 182, 212, 0.75)"
            : "1px solid rgba(139, 92, 246, 0.45)",
          background: active
            ? "radial-gradient(circle, rgba(6,182,212,0.18) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}
