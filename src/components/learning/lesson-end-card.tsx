"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lesson } from "@/types";
import { T, useT } from "@/components/t";

const COUNTDOWN_SECONDS = 5;

/** Shown over the player when a lesson's video ends. Counts down to the next lesson unless the learner turned auto-play off. */
export function LessonEndCard({
  nextLesson,
  autoAdvance,
  onAutoAdvanceChange,
  onPlayNext,
  onClose,
  finishHref,
  finishLabel,
}: {
  nextLesson: Lesson | null;
  autoAdvance: boolean;
  onAutoAdvanceChange: (on: boolean) => void;
  onPlayNext: () => void;
  onClose: () => void;
  finishHref?: string;
  finishLabel?: React.ReactNode;
}) {
  const { t } = useT();
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [paused, setPaused] = useState(false);
  const counting = autoAdvance && !!nextLesson;
  const onPlayNextRef = useRef(onPlayNext);
  useEffect(() => {
    onPlayNextRef.current = onPlayNext;
  }, [onPlayNext]);

  useEffect(() => {
    if (!counting || paused) return;
    if (secondsLeft <= 0) {
      onPlayNextRef.current();
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [counting, paused, secondsLeft]);

  return (
    <div
      role="region"
      aria-label={t("Lesson complete")}
      className="rise-in relative z-10 mt-3 rounded-2xl bg-white p-4 font-sans text-[#0B1A44] shadow-[0_0_0_1px_rgb(11_26_68/0.06),0_24px_48px_rgb(0_50_156/0.2)] sm:absolute sm:right-8 sm:bottom-8 sm:mt-0 sm:w-[360px]"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle className="squash-pop h-5 w-5 text-green-600" aria-hidden="true" />
          <T>Lesson complete</T>
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("Close")}
          className="-m-2 grid size-10 shrink-0 place-items-center rounded-lg text-[#5A6780] transition-colors duration-140 ease-press hover:bg-[#F1F5FB] hover:text-[#0B1A44] focus-visible:outline-2 focus-visible:outline-[#0052CC]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {nextLesson ? (
        <>
          <p className="mt-3 text-sm text-[#5A6780]"><T>Up next</T></p>
          <p className="mt-0.5 line-clamp-2 font-medium">{t(nextLesson.title)}</p>
          {counting && (
            <div className="mt-3">
              <p className="text-sm tabular-nums text-[#3D4A68]">
                {paused ? <T>Paused</T> : <>{t("Next lesson in")} {secondsLeft}s</>}
              </p>
              <span className="sr-only"><T>The next lesson starts automatically. Use Stay here to stop it.</T></span>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#E3EAF5]">
                <div
                  className="countdown-bar h-full bg-[#0052CC]"
                  data-paused={paused}
                  style={{ "--countdown": `${COUNTDOWN_SECONDS}s` } as React.CSSProperties}
                />
              </div>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button className="min-h-11 flex-1" onClick={onPlayNext}>
              <T>Play now</T>
            </Button>
            {counting ? (
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => {
                  onAutoAdvanceChange(false);
                  onClose();
                }}
              >
                <T>Stay here</T>
              </Button>
            ) : (
              <Button variant="outline" className="min-h-11 flex-1" onClick={() => onAutoAdvanceChange(true)}>
                <T>Turn on auto-play</T>
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-[#3D4A68]"><T>That was the last lesson in this course.</T></p>
          {finishHref && (
            <Button asChild className="mt-4 min-h-11 w-full">
              <Link href={finishHref}>{finishLabel}</Link>
            </Button>
          )}
        </>
      )}
    </div>
  );
}
