"use client";

import { CheckCircle, Circle, Lock, Video, FileText, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Lesson } from "@/types";
import { T, useT } from "@/components/t";

export function LessonItem({
  lesson,
  isActive,
  isCompleted,
  isLocked,
  justCompleted = false,
  onClick,
}: {
  lesson: Lesson;
  isActive: boolean;
  isCompleted: boolean;
  isLocked: boolean;
  justCompleted?: boolean;
  onClick: () => void;
}) {
  const { t } = useT();

  const getIcon = () => {
    if (isCompleted) return <CheckCircle className={"h-4 w-4 text-green-600 shrink-0" + (justCompleted ? " squash-pop" : "")} />;
    if (isLocked) return <Lock className="h-4 w-4 text-[#5A6780] shrink-0" />;
    if (lesson.type === "video") return <Video className="h-4 w-4 shrink-0" />;
    if (lesson.type === "text") return <FileText className="h-4 w-4 shrink-0" />;
    return <Circle className="h-4 w-4 shrink-0" />;
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLocked}
      aria-current={isActive ? "true" : undefined}
      className={
        "w-full min-h-12 text-left p-3 rounded-lg transition-[color,background-color,border-color,scale] duration-140 ease-press active:not-disabled:scale-[0.98] motion-reduce:active:scale-100 font-sans " +
        (isActive ? "bg-[#0052CC]/10 border border-[#0052CC]/30 " : isLocked ? "opacity-50 cursor-not-allowed " : "hover:bg-[#F1F5FB] ")
      }
    >
      <div className="flex items-start gap-2 sm:gap-3">
        <div className="mt-0.5">{getIcon()}</div>
        <div className="flex-1 min-w-0">
          <p className={"text-sm font-medium line-clamp-2 wrap-break-word " + (isActive ? "text-[#0052CC]" : "text-[#0B1A44]")}>
            {t(lesson.title)}
          </p>
          <div className="flex items-center gap-2 mt-1 text-xs text-[#5A6780]">
            {lesson.duration ? (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 shrink-0" />
                {lesson.duration} <T>min</T>
              </span>
            ) : null}
            {lesson.isFree && !isLocked ? (
              <Badge variant="outline" className="text-xs h-5 rounded-lg border-[#0B1A44]/10">
                <T>Preview</T>
              </Badge>
            ) : null}
          </div>
        </div>
      </div>
    </button>
  );
}
