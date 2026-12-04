"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { normalizeUploadUrl } from "@/lib/utils";
import { coursesApi } from "@/lib/api/courses";
import { useAuth } from "@/hooks";
import type { Course, Enrollment } from "@/types";
import { T, useT } from "@/components/t";

function useOptionalThumbnail(src: string | undefined) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  return { show: Boolean(src) && !failed, onError: () => setFailed(true) };
}

// Courses without a thumbnail get a cover cut from the night-side earth photo; the crop is picked from the
// course id so neighbouring cards show different stretches of the planet instead of one repeated placeholder.
const COVER_CROPS = ["10% 100%", "40% 90%", "75% 100%", "25% 80%", "95% 95%", "60% 85%"];
export function CourseCoverFallback({ seed }: { seed: string }) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/Images/bg-world-clean.webp" alt="" className="absolute inset-0 h-full w-full scale-[1.9] object-cover object-bottom" style={{ transformOrigin: COVER_CROPS[h % COVER_CROPS.length] }} />
      <span className="absolute inset-0 bg-[linear-gradient(160deg,rgb(0_50_156/0.85),rgb(0_50_156/0.25)_55%,rgb(0_20_70/0.35))]" aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.webp" alt="" className="absolute bottom-4 right-4 h-9 w-9" />
    </>
  );
}

export function getLanguageNamePublic(code: string, languages: { code: string; name: string }[]): string {
  const lang = languages.find((l) => l.code === code?.toLowerCase());
  return lang?.name || code?.toUpperCase() || "Unknown";
}

export function CourseCardPublic({
  course,
  enrollment,
  viewMode = "grid",
  languages,
  onLight = false,
}: {
  course: Course;
  enrollment?: Enrollment;
  viewMode?: "grid" | "list";
  languages: { code: string; name: string }[];
  /** Card sits on the light-grey page canvas: use a white surface so it doesn't disappear. */
  onLight?: boolean;
}) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const slug = course.slug || course._id;
  const prefetchCourseDetail = useCallback(() => {
    if (!slug) return;
    void queryClient.prefetchQuery({
      queryKey: ["public-course", slug, isAuthenticated],
      queryFn: () =>
        isAuthenticated ? coursesApi.getBySlug(slug) : coursesApi.getBySlugPublic(slug),
    });
  }, [queryClient, slug, isAuthenticated]);
  const thumbSrc = normalizeUploadUrl(course.thumbnail);
  const thumb = useOptionalThumbnail(thumbSrc);
  const isEnrolled = !!enrollment;
  const progress = enrollment?.progress || 0;
  const isCompleted = enrollment?.status === "completed" || progress >= 100;
  const isInProgress = isEnrolled && progress > 0 && !isCompleted;
  const isPaidCourse = (course.price || 0) > 0;
  const href = `/courses/${course.slug || course._id}`;

  const status = isCompleted ? t("Completed") : isInProgress ? t("In Progress") : isEnrolled ? t("Enrolled") : null;
  const action = isEnrolled ? (isCompleted ? t("Review Course") : t("Continue")) : isPaidCourse ? t("Buy Course") : t("Start Training");
  const price = isPaidCourse ? `${(course.currency || "USD").toUpperCase()} ${Number(course.price || 0).toFixed(2)}` : t("Free");
  const language = course.language ? getLanguageNamePublic(course.language, languages) : null;
  const rating = course.rating && course.rating > 0 ? course.rating.toFixed(1) : null;

  const picture = thumb.show && thumbSrc ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={thumbSrc} alt="" className="absolute inset-0 h-full w-full object-cover" onError={thumb.onError} />
  ) : (
    <CourseCoverFallback seed={course._id || course.title} />
  );
  const progressBar = isEnrolled && (
    <span className="block h-1 w-full overflow-hidden rounded-full bg-[#0052CC]/15">
      <span className="block h-full rounded-full bg-[#0052CC]" style={{ width: `${Math.min(progress, 100)}%` }} />
    </span>
  );

  if (viewMode === "list") {
    return (
      <Link
        href={href}
        onPointerDown={prefetchCourseDetail}
        className="group flex flex-col overflow-hidden rounded-2xl bg-[#F1F5FB] transition-colors duration-150 hover:bg-[#E9EFF9] sm:flex-row"
      >
        <span className="relative block h-48 shrink-0 bg-[#0052CC] sm:h-auto sm:w-72">{picture}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-2 p-6">
          <span className="text-xl font-semibold leading-tight tracking-[-0.02em] text-[#0B1A44]">{t(course.title)}</span>
          {course.description && <span className="line-clamp-2 max-w-[70ch] text-base leading-relaxed text-[#3D4A68]">{t(course.description.substring(0, 150))}</span>}
          <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-[15px] text-[#3D4A68]">
            <span>{price}</span>
            <span>{(course.enrollmentCount || 0).toLocaleString()} <T>enrolled</T></span>
            {language && <span>{language}</span>}
            {rating && <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-[#FFC42E] text-[#FFC42E]" aria-hidden="true" />{rating}</span>}
            {status && <span className="font-semibold text-[#0B1A44]">{status}{isInProgress ? ` ${progress}%` : ""}</span>}
            <span className="ml-auto inline-flex items-center gap-2 font-semibold text-[#0052CC]">{action}<span className="arrow-chip" aria-hidden="true"><ArrowRight /></span></span>
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      onPointerDown={prefetchCourseDetail}
      className={`group flex flex-col overflow-hidden rounded-2xl transition-[background-color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${onLight ? "bg-white shadow-[0_0_0_1px_rgb(11_26_68/0.04)] hover:shadow-[0_0_0_1px_rgb(11_26_68/0.06),0_20px_40px_-16px_rgb(0_50_156/0.22)]" : "bg-[#F1F5FB] hover:bg-[#E9EFF9]"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]`}
    >
      <span className="relative block aspect-[16/9] overflow-hidden bg-[#0052CC]">
        {picture}
        {(status || language) && (
          <span className="absolute left-4 top-4 flex flex-wrap gap-2">
            {status && <span className="rounded-md bg-[#FFC42E] px-2 py-1 text-xs font-semibold text-[#0B1A44]">{status}</span>}
            {language && <span className="rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-[#0B1A44]">{language}</span>}
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-3 p-6">
        <span className="line-clamp-2 text-xl font-semibold leading-tight tracking-[-0.02em] text-[#0B1A44] transition-colors duration-150 group-hover:text-[#0052CC]">{t(course.title)}</span>
        {course.description && <span className="line-clamp-2 text-[15px] leading-relaxed text-[#3D4A68]">{t(course.description.substring(0, 160))}</span>}
        {progressBar}
        <span className="mt-auto flex items-center justify-between gap-4 pt-2 text-[15px]">
          <span className="text-[#3D4A68]">{isEnrolled ? (isCompleted ? t("Completed") : `${progress}% ${t("complete")}`) : price}</span>
          <span className="inline-flex items-center gap-2 font-semibold text-[#0052CC]">{action}<span className="arrow-chip" aria-hidden="true"><ArrowRight /></span></span>
        </span>
      </span>
    </Link>
  );
}

export function CourseCardPublicSkeleton() {
  return <Skeleton className="h-[340px] rounded-2xl" />;
}
