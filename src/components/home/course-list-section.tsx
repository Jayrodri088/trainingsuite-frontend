"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { T, useT } from "@/components/t";
import { cn, normalizeUploadUrl } from "@/lib/utils";
import type { Course, Enrollment } from "@/types";
import { CourseCoverFallback } from "@/components/courses/course-card-public";

interface CourseListSectionProps {
  courses: Course[];
  enrollmentMap: Map<string, Enrollment>;
  isLoading: boolean;
}

function CourseTile({ course, enrollment }: { course: Course; enrollment?: Enrollment }) {
  const { t } = useT();
  const thumb = normalizeUploadUrl(course.thumbnail);
  const [failed, setFailed] = useState(false);
  const isPaid = (course.price || 0) > 0;
  const isCompleted = enrollment?.status === "completed" || (enrollment?.progress || 0) >= 100;
  const price = isPaid ? `${(course.currency || "USD").toUpperCase()} ${Number(course.price).toFixed(2)}` : t("Free");
  const action = enrollment ? (isCompleted ? t("Review") : t("Continue")) : isPaid ? t("Buy Course") : t("Start Learning");

  return (
    <Link href={`/courses/${course.slug || course._id}`} className="group flex flex-col overflow-hidden rounded-2xl bg-[#F1F5FB] transition-colors duration-150 ease-out hover:bg-[#E9EFF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]">
      <span className="relative block aspect-[16/9] overflow-hidden bg-[#0052CC]">
        {thumb && !failed ? (
          <Image src={thumb} alt="" fill sizes="(max-width: 768px) 100vw, 560px" className="object-cover" onError={() => setFailed(true)} />
        ) : (
          <CourseCoverFallback seed={course._id || course.title} />
        )}
      </span>
      <span className="flex flex-1 flex-col gap-3 p-6">
        <span className="block text-xl font-semibold leading-tight tracking-[-0.02em] text-[#0B1A44]">{t(course.title)}</span>
        <span className="mt-auto flex items-center justify-between gap-4 text-[15px]">
          <span className="text-[#3D4A68]">{enrollment ? `${t("Progress")} ${enrollment.progress || 0}%` : price}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0052CC]">
            {action}
            <span className="arrow-chip" aria-hidden="true"><ArrowRight /></span>
          </span>
        </span>
      </span>
    </Link>
  );
}

export function CourseListSection({ courses, enrollmentMap, isLoading }: CourseListSectionProps) {
  const shown = courses.slice(0, 6);
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className="site-wrap">
        <div className="mb-8 flex flex-col gap-4 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="display mb-3 text-[clamp(36px,4.4vw,64px)] text-[#0B1A44]"><T>Courses</T></h2>
            <p className="text-lg text-[#3D4A68]"><T>Select a comprehensive module to begin your preparation journey.</T></p>
          </div>
          <Link href="/courses" className="group inline-flex min-h-11 items-center gap-2 self-start text-base font-semibold text-[#0052CC] transition-colors duration-150 hover:text-[#003D99] lg:self-auto">
            <T>Full Curriculum</T>
            <span className="arrow-chip" aria-hidden="true"><ArrowRight /></span>
          </Link>
        </div>
        {isLoading ? (
          <p className="text-lg text-[#3D4A68]"><T>Loading courses</T></p>
        ) : shown.length > 0 ? (
          <div className={cn("grid grid-cols-1 gap-6 md:grid-cols-2", shown.length !== 2 && "lg:grid-cols-3")}>
            {shown.map((course) => (
              <CourseTile key={course._id} course={course} enrollment={enrollmentMap.get(course._id)} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#F1F5FB] px-6 py-12 text-center">
            <p className="display mb-2 text-2xl text-[#0B1A44]"><T>No courses available</T></p>
            <p className="text-base text-[#3D4A68]"><T>Courses will appear here once they are published.</T></p>
          </div>
        )}
      </div>
    </section>
  );
}
