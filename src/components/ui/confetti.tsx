"use client";

interface BurstOptions {
  /** Element the burst comes from. Falls back to the middle of the screen. */
  from?: Element | null;
  durationMs?: number;
  particleCount?: number;
}

/** One short burst. canvas-confetti is loaded on first use so it never ships with the page. */
export async function burstConfetti({ from, durationMs = 1200, particleCount = 60 }: BurstOptions = {}) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let origin = { x: 0.5, y: 0.5 };
  if (from) {
    const rect = from.getBoundingClientRect();
    origin = {
      x: (rect.left + rect.width / 2) / window.innerWidth,
      y: (rect.top + rect.height / 2) / window.innerHeight,
    };
  }

  const { default: confetti } = await import("canvas-confetti");
  confetti({
    origin,
    particleCount,
    spread: 70,
    startVelocity: 32,
    gravity: 1.2,
    // canvas-confetti ticks at about 60 per second; this keeps the whole burst inside durationMs.
    ticks: Math.round((durationMs / 1000) * 60),
    scalar: 0.9,
    zIndex: 60,
    disableForReducedMotion: true,
  });
}
