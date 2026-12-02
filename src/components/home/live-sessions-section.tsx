"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { format, parseISO } from "date-fns";
import { T, useT } from "@/components/t";
import { cn } from "@/lib/utils";
import { isLiveOnAir } from "@/lib/live-session-utils";
import type { LiveSession } from "@/types";

interface LiveSessionsSectionProps {
  sessions: LiveSession[];
  endedSessions: LiveSession[];
  isLoading: boolean;
}

type SessionView = "live" | "ended";

const TABS: { id: SessionView; label: string }[] = [
  { id: "live", label: "Live Sessions" },
  { id: "ended", label: "Ended Sessions" },
];

export function LiveSessionsSection({ sessions, endedSessions, isLoading }: LiveSessionsSectionProps) {
  const { t } = useT();
  const [view, setView] = useState<SessionView>("live");
  const list = (view === "live" ? sessions : endedSessions).slice(0, 4);
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const hasPlaced = useRef(false);

  const placePill = (animate: boolean) => {
    const pill = pillRef.current;
    const tab = barRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!pill || !tab) return;
    if (!animate) pill.style.transition = "none";
    pill.style.transform = `translateX(${tab.offsetLeft}px)`;
    pill.style.width = `${tab.offsetWidth}px`;
    if (!animate) {
      void pill.offsetWidth;
      pill.style.transition = "";
    }
  };

  // Slide on a tab change; snap on first paint so the pill never animates in.
  useLayoutEffect(() => {
    placePill(hasPlaced.current);
    hasPlaced.current = true;
  }, [view]);

  // Label widths change with fonts, translation and screen size.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const observer = new ResizeObserver(() => placePill(false));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="bg-[#F1F5FB] py-16 lg:py-24">
      <div className="site-wrap">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="display mb-3 text-[clamp(36px,4.4vw,64px)] text-[#0B1A44]"><T>Live Sessions</T></h2>
            <p className="text-lg text-[#3D4A68]"><T>Join real-time interactive sessions with our leadership and ministry team.</T></p>
          </div>
          <Link href="/live-sessions" className="group inline-flex min-h-11 items-center gap-2 self-start text-lg font-semibold text-[#0052CC] transition-colors duration-150 hover:text-[#003D99] lg:self-auto">
            <T>All Sessions</T>
            <span className="arrow-chip" aria-hidden="true"><ArrowRight /></span>
          </Link>
        </div>
        <div ref={barRef} role="tablist" className="relative mb-6 inline-flex rounded-lg bg-white p-1">
          <span ref={pillRef} className="tabs-pill" aria-hidden="true" />
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={view === tab.id}
              onClick={() => setView(tab.id)}
              className={cn(
                "relative z-[1] min-h-11 rounded-md px-4 text-base font-semibold transition-colors duration-[250ms]",
                view === tab.id ? "text-white" : "text-[#3D4A68] hover:text-[#0B1A44]"
              )}
            >
              <T>{tab.label}</T>
            </button>
          ))}
        </div>
        {!isLoading && list.length > 0 ? (
          <ul key={view} className="tabs-panel grid grid-cols-1 gap-4 md:grid-cols-2">
            {list.map((session) => (
              <li key={session._id}>
                <Link href={`/live-sessions/${session._id}`} className="group flex min-h-24 items-center justify-between gap-6 rounded-2xl bg-white p-6 transition-shadow duration-200 ease-out hover:shadow-[0_16px_40px_rgb(0_50_156/0.12)]">
                  <span className="min-w-0">
                    <span className="display block truncate text-[22px] text-[#0B1A44] transition-colors duration-150 group-hover:text-[#0052CC]">{t(session.title)}</span>
                    <span className="mt-1 block text-base text-[#3D4A68]">{format(parseISO(session.scheduledAt), "MMM d, yyyy")}</span>
                  </span>
                  {isLiveOnAir(session) ? (
                    <span className="shrink-0 rounded-md bg-red-600 px-2 py-1 text-sm font-semibold text-white"><T>Live Now</T></span>
                  ) : (
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#0052CC]" aria-hidden="true" />
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : !isLoading ? (
          <p key={view} className="tabs-panel rounded-2xl bg-white px-6 py-10 text-center text-lg text-[#3D4A68]">
            {view === "live" ? <T>No live or upcoming sessions available.</T> : <T>No ended sessions available.</T>}
          </p>
        ) : null}
      </div>
    </section>
  );
}
