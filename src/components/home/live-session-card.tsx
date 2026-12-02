"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Users, Radio, Calendar, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { LiveSession } from "@/types";
import { normalizeUploadUrl } from "@/lib/utils";
import { isLiveOnAir, isScheduledWindowOver } from "@/lib/live-session-utils";
import { format, parseISO } from "date-fns";
import { T, useT } from "@/components/t";

export function LiveSessionCard({ session }: { session: LiveSession }) {
  const { t: translate } = useT();
  const [timeSync, setTimeSync] = useState(0);

  useEffect(() => {
    if (session.status !== "live" && session.status !== "scheduled") return;
    const id = window.setInterval(() => setTimeSync((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [session.status]);

  void timeSync;
  const onAir = isLiveOnAir(session);
  const staleLive = session.status === "live" && isScheduledWindowOver(session);
  const isEnded = session.status === "ended" || staleLive;
  const isScheduled = session.status === "scheduled";
  const hasRecording = Boolean(session.recordingUrl);

  return (
    <Link href={`/live-sessions/${session._id}`} className="block h-full group">
      <div className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-white">
        {/* Thumbnail */}
        <div className="relative aspect-video overflow-hidden bg-gray-100">
          {normalizeUploadUrl(session.thumbnail) ? (
            <img
              src={normalizeUploadUrl(session.thumbnail)}
              alt={translate(session.title)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-[#ECEEF1]">
              <Radio className="h-10 w-10 text-gray-400" aria-hidden="true" />
            </div>
          )}

          {/* Status badge */}
          <div className="absolute top-3 right-3 z-10">
            {onAir ? (
              <Badge className="rounded-full border-0 bg-red-600 text-xs font-medium text-white">
                <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-white inline-block" />
                <T>Live Now</T>
              </Badge>
            ) : isEnded ? (
              <Badge className="bg-gray-100 text-gray-600 border-gray-200 rounded-full text-xs">
                <T>Ended</T>
              </Badge>
            ) : isScheduled ? (
              <Badge className="bg-white/90 text-gray-700 border-gray-200 rounded-full text-xs">
                <T>Upcoming</T>
              </Badge>
            ) : null}
          </div>

          {/* Viewer count */}
          {onAir && session.attendeeCount > 0 && (
            <div className="absolute bottom-3 left-3 z-10">
              <Badge className="bg-black/60 text-white rounded-full border-0 text-xs">
                <Users className="h-3 w-3 mr-1" />
                {session.attendeeCount} <T>watching</T>
              </Badge>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 p-5">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <Calendar className="h-3 w-3" />
              <span>{format(parseISO(session.scheduledAt), "MMM d, yyyy")}</span>
            </div>
            <span className="text-xs text-gray-500">
              {onAir ? <T>Live Stream</T> : isEnded ? <T>Session ended</T> : <T>Live Session</T>}
            </span>
          </div>

          <h3 className="mb-3 line-clamp-2 font-sans text-xl font-semibold leading-snug tracking-[-0.01em] text-gray-950 decoration-1 underline-offset-4 group-hover:underline">
            {translate(session.title)}
          </h3>

          {session.description && (
            <p className="text-sm text-gray-500 line-clamp-2 mb-4 leading-relaxed">
              {translate(session.description)}
            </p>
          )}

          {/* CTA */}
          <div className="mt-auto pt-2">
            {onAir ? (
              <span className="inline-flex items-center gap-2 text-sm font-medium text-red-600">
                <Radio className="h-4 w-4" aria-hidden="true" />
                <T>Join Live</T>
              </span>
            ) : isEnded ? (
              <span className="inline-flex items-center text-sm font-medium text-[#0052CC]">
                {hasRecording ? <T>View Recording</T> : <T>View Session</T>}
                <ArrowRight className="ml-2 h-4 w-4" />
              </span>
            ) : isScheduled ? (
              <span className="inline-flex items-center text-sm font-medium text-[#0052CC]">
                <Clock className="mr-2 h-4 w-4" aria-hidden="true" />
                {format(parseISO(session.scheduledAt), "h:mm a")}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </span>
            ) : (
              <span className="inline-flex items-center text-sm font-medium text-[#0052CC]">
                <T>View Session</T>
                <ArrowRight className="ml-2 h-4 w-4" />
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function LiveSessionCardSkeleton() {
  return (
    <div className="h-full overflow-hidden rounded-2xl bg-white">
      <Skeleton className="aspect-video w-full rounded-t-xl rounded-b-none" />
      <div className="p-5 space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-24 rounded-lg" />
          <Skeleton className="h-4 w-16 rounded-lg" />
        </div>
        <Skeleton className="h-5 w-full rounded-lg" />
        <Skeleton className="h-5 w-4/5 rounded-lg" />
        <div className="pt-2">
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
