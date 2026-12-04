"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import type { Course, Enrollment } from "@/types";
import { formatDuration, normalizeUploadUrl } from "@/lib/utils";
import { coursesApi } from "@/lib/api/courses";
import { useAuth } from "@/hooks";
import { T, useT } from "@/components/t";

export function CourseCard({ course, enrollment }: { course: Course; enrollment?: Enrollment }) {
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
  const isEnrolled = !!enrollment;
  const progress = enrollment?.progress || 0;
  const isCompleted = enrollment?.status === "completed" || progress >= 100;
  const isPaidCourse = (course.price || 0) > 0;

  const thumbnailSrc = normalizeUploadUrl(course.thumbnail);
  const [thumbFailed, setThumbFailed] = useState(false);
  useEffect(() => {
    setThumbFailed(false);
  }, [thumbnailSrc]);

  return (
    <Link
      href={`/courses/${course.slug || course._id}`}
      onPointerDown={prefetchCourseDetail}
      className="block h-full group"
    >
      <div className="flex h-full flex-col">
        <div
          className="relative aspect-video overflow-hidden rounded-xl bg-[#ECEEF1] outline-1 -outline-offset-1 outline-black/10"
        >
          {(!thumbnailSrc || thumbFailed) && (
            <span className="absolute inset-0 flex items-center justify-center">
              <Image src="/logo.webp" alt="" width={64} height={64} className="opacity-90" />
            </span>
          )}
          {thumbnailSrc && !thumbFailed && (
            <Image
              src={thumbnailSrc}
              alt={t(course.title)}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
              onError={() => setThumbFailed(true)}
            />
          )}
        </div>

        <div className="flex flex-1 flex-col pt-4">
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-600">
            {isPaidCourse ? (
              <span className="font-medium text-gray-950">
                {(course.currency || "USD").toUpperCase()} {Number(course.price || 0).toFixed(2)}
              </span>
            ) : (
              <span className="font-medium text-[#0052CC]"><T>Free</T></span>
            )}
            {course.duration ? <span>{formatDuration(course.duration)}</span> : null}
            {course.rating != null && course.rating > 0 ? (
              <span className="ml-auto inline-flex items-center gap-1 font-medium text-gray-950">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                {course.rating.toFixed(1)}
              </span>
            ) : null}
          </div>

          <h3 className="mb-3 line-clamp-2 text-xl font-normal leading-snug tracking-[-0.01em] text-gray-950 decoration-1 underline-offset-4 group-hover:underline">
            {t(course.title)}
          </h3>

          <div className="mt-auto">
            {isEnrolled ? (
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-gray-500 font-medium">
                  <T>Progress</T>
                  <span>{progress}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-[#0052CC] rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="inline-flex text-sm font-medium text-[#0052CC]">
                  {isCompleted ? <T>Review</T> : <T>Continue</T>}
                </span>
              </div>
            ) : (
              <span className="inline-flex text-sm font-medium text-[#0052CC]">
                {isPaidCourse ? <T>Buy Course</T> : <T>Start Learning</T>}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="h-full">
      <Skeleton className="aspect-video w-full rounded-xl" />
      <div className="space-y-3 pt-4">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-12 rounded-lg" />
          <Skeleton className="h-4 w-20 rounded-lg" />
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
