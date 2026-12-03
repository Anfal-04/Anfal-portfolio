"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function Preloader() {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("nf_preloader_done") === "1") {
        setVisible(false);
        return;
      }
    } catch {
      // Ignore storage errors
    }

    const start = performance.now();
    const duration = 1250;
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        rafId = requestAnimationFrame(step);
      } else {
        try {
          sessionStorage.setItem("nf_preloader_done", "1");
        } catch {
          // Ignore
        }
        setTimeout(() => setVisible(false), 220);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeOut" } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#03050c] text-white px-6"
        >
          <div className="flex flex-col items-center space-y-5 w-full max-w-xs">
            <div className="font-display text-6xl sm:text-7xl font-bold tracking-tight tabular-nums">
              <span>{progress}</span>
              <span className="text-blue-500">%</span>
            </div>

            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-400 to-sky-400 transition-[width] duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="font-mono text-xs tracking-widest text-slate-400">
              Loading assets...
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
