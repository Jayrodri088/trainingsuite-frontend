"use client";

import { QueryError } from "@/components/ui/query-error";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, Clock, Award, TrendingUp, PlayCircle, ArrowRight, Bell } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useAuth, useEnrollments, useCertificates, useNotifications, useCourseThumbnail } from "@/hooks";
import { formatDistanceToNow } from "date-fns";
import type { Enrollment, Course, Notification, Certificate } from "@/types";
import { cn, normalizeUploadUrl } from "@/lib/utils";
import { T, useT } from "@/components/t";

function pickResumeEnrollment(enrollments: Enrollment[]): Enrollment | null {
  const inProgress = enrollments.filter(
    (e) => e.status === "active" && (e.progress || 0) < 100
  );
  if (inProgress.length === 0) return null;

  return [...inProgress].sort((a, b) => {
    const aTime = new Date(a.updatedAt || a.startedAt || a.createdAt).getTime();
    const bTime = new Date(b.updatedAt || b.startedAt || b.createdAt).getTime();
    if (bTime !== aTime) return bTime - aTime;
    return (b.progress || 0) - (a.progress || 0);
  })[0];
}

function ContinueWhereYouLeftOffCard({ enrollment }: { enrollment: Enrollment }) {
  const { t } = useT();
  const course = typeof enrollment.course === "object" ? enrollment.course : null;
  const thumb = useCourseThumbnail(course);
  const progress = enrollment.progress || 0;

  if (!course) return null;

  const learnHref = `/courses/${course.slug || course._id}/learn`;

  return (
    <section className="rounded-2xl border border-[#0B1A44]/10 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-[#0052CC]">
        <T>Continue where you left off</T>
      </p>
      <h2 className="mt-2 text-xl font-semibold text-[#0B1A44] sm:text-2xl">{t(course.title)}</h2>
      <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
        <div
          className={cn(
            "relative flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#00329C] sm:h-20 sm:w-32",
            thumb.gradientClass
          )}
        >
          {thumb.showImage && thumb.thumbSrc ? (
            <Image
              src={thumb.thumbSrc}
              alt={t(course.title)}
              fill
              className="object-cover"
              sizes="128px"
              onError={thumb.onImageError}
            />
          ) : (
            <PlayCircle className="h-8 w-8 text-white" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <Progress value={progress} className="h-2 flex-1 rounded-full bg-[#E3EAF5] [&>div]:bg-[#0052CC]" />
            <span className="whitespace-nowrap text-sm font-medium tabular-nums text-[#3D4A68]">{progress}%</span>
          </div>
        </div>
        <Link
          href={learnHref}
          className="inline-flex h-12 w-full shrink-0 items-center justify-center rounded-lg bg-[#0052CC] px-6 text-[15px] font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97] sm:w-auto"
        >
          <T>Continue learning</T>
        </Link>
      </div>
    </section>
  );
}

function CourseProgressRow({ enrollment }: { enrollment: Enrollment }) {
  const { t } = useT();
  const course = typeof enrollment.course === "object" ? enrollment.course : null;
  const thumb = useCourseThumbnail(course);
  const progress = enrollment.progress || 0;

  if (!course) return null;

  return (
    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
      <div className={cn("relative flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#00329C] sm:h-24 sm:w-40", thumb.gradientClass)}>
        {thumb.showImage && thumb.thumbSrc ? (
          <Image
            src={thumb.thumbSrc}
            alt={t(course.title)}
            fill
            className="object-cover"
            sizes="(min-width: 640px) 160px, 100vw"
            onError={thumb.onImageError}
          />
        ) : (
          <PlayCircle className="h-8 w-8 text-white" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-lg font-semibold text-[#0B1A44]">{t(course.title)}</h3>
        <div className="mt-3 flex items-center gap-3">
          <Progress value={progress} className="h-2 flex-1 rounded-full bg-[#E3EAF5] [&>div]:bg-[#0052CC]" />
          <span className="whitespace-nowrap text-sm font-medium tabular-nums text-[#3D4A68]">{progress}%</span>
        </div>
      </div>
      <Link
        href={`/courses/${course.slug || course._id}/learn`}
        className="inline-flex h-12 shrink-0 items-center justify-center rounded-lg bg-[#0052CC] px-6 text-[15px] font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97]"
      >
        <T>Continue</T>
      </Link>
    </div>
  );
}

function NotificationItem({
  title,
  message,
  time,
  isUnread,
}: {
  title: string;
  message: string;
  time: string;
  isUnread?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 px-6 py-4">
      <span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", isUnread ? "bg-[#0052CC]" : "bg-transparent")} />
      <div className="min-w-0 flex-1">
        <p className={cn("text-[15px] text-[#0B1A44]", isUnread ? "font-semibold" : "font-medium")}><T>{title}</T></p>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#3D4A68]"><T>{message}</T></p>
        <p className="mt-2 text-[13px] text-[#5A6780]">{time}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useT();
  const { data: enrollmentsResponse, isLoading: enrollmentsLoading, isError, refetch } = useEnrollments();
  const { data: certificatesResponse, isLoading: certificatesLoading } = useCertificates();
  const { data: notificationsResponse, isLoading: notificationsLoading } = useNotifications();

  const isLoading = enrollmentsLoading;

  if (isLoading) {
    return (
      <div role="status" aria-busy="true" className="space-y-12">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-96 rounded-2xl" />
        <div className="grid gap-8 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  const enrollments = (enrollmentsResponse?.data || []) as Enrollment[];
  const certificates = certificatesResponse?.data || [];
  const notifications = notificationsResponse?.data || [];

  const activeEnrollments = enrollments.filter(
    (e: Enrollment) => e.status === "active" && (e.progress || 0) < 100
  );
  const completedCourses = enrollments.filter((e: Enrollment) => (e.progress || 0) >= 100).length;

  // course.duration is in minutes (calculated from lesson videoDuration which is in minutes)
  const totalLearningMinutes = enrollments.reduce((acc: number, e: Enrollment) => {
    const course = typeof e.course === "object" ? e.course : null;
    return acc + ((course as Course)?.duration || 0);
  }, 0);

  const avgProgress = enrollments.length > 0
    ? Math.round(enrollments.reduce((acc: number, e: Enrollment) => acc + (e.progress || 0), 0) / enrollments.length)
    : 0;

  const stats = [
    { label: t("Enrolled Courses"), value: enrollments.length.toString(), icon: BookOpen },
    { label: t("Minutes Learned"), value: totalLearningMinutes > 0 ? totalLearningMinutes.toString() : "-", icon: Clock },
    { label: t("Certificates"), value: certificates.length.toString(), icon: Award },
    { label: t("Avg. Progress"), value: `${avgProgress}%`, icon: TrendingUp },
  ];

  const resumeEnrollment = pickResumeEnrollment(enrollments);

  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-12">
      {resumeEnrollment && <ContinueWhereYouLeftOffCard enrollment={resumeEnrollment} />}

      {/* Welcome band */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#00329C] text-white">
        <Image
          src="/Images/bg-world-clean.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 1000px, 100vw"
          className="-z-10 object-cover object-[80%_40%] opacity-90"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(0_50_156/0.85),transparent_55%),linear-gradient(100deg,#00329C_35%,rgb(0_50_156/0.2)_90%)]" />
        <div className="p-6 sm:p-8 lg:p-12">
          <h1 className="max-w-2xl !text-white">
            <T>Welcome back,</T> <span className="text-[#FFC42E]">{user?.name?.split(" ")[0] || t("Learner")}</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed !text-white">
            {activeEnrollments.length > 0
              ? <T>Continue your learning journey. You&apos;re making great progress!</T>
              : <T>Start your learning journey today by enrolling in a course.</T>}
          </p>
          {activeEnrollments.length === 0 && (
            <Link
              href="/courses"
              className="mt-8 inline-flex h-14 w-full items-center justify-center rounded-lg bg-[#FFC42E] px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97] sm:w-auto"
            >
              <T>Browse Courses</T>
            </Link>
          )}
          <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dd className="display text-[32px] text-white sm:text-[40px]">{stat.value}</dd>
                <dt className="mt-1 flex items-center gap-2 text-sm text-white">
                  <stat.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="grid gap-12 lg:grid-cols-3 lg:gap-8">
        {/* Continue Learning */}
        <section className="lg:col-span-2">
          <div className="mb-6 flex items-end lg:min-h-16 justify-between gap-4">
            <div>
              <h2 className="display text-[28px] text-[#0B1A44]"><T>Continue Learning</T></h2>
              <p className="mt-1 text-[15px] text-[#3D4A68]"><T>Pick up where you left off</T></p>
            </div>
            <Link href="/my-courses" className="inline-flex h-11 shrink-0 items-center gap-1 text-[15px] font-semibold text-[#0052CC] transition-colors hover:text-[#003D99]">
              <T>View all</T> <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {activeEnrollments.length > 0 ? (
            <div className="divide-y divide-[#0B1A44]/10 rounded-2xl bg-white">
              {activeEnrollments.slice(0, 3).map((enrollment) => (
                <CourseProgressRow key={enrollment._id} enrollment={enrollment} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-start rounded-2xl bg-white p-8">
              <BookOpen className="mb-4 h-6 w-6 text-[#0052CC]" aria-hidden="true" />
              <h3 className="text-lg font-semibold text-[#0B1A44]"><T>No courses in progress</T></h3>
              <p className="mb-6 mt-1 max-w-sm text-[15px] text-[#3D4A68]"><T>Start your journey by exploring our available courses.</T></p>
              <Link href="/courses" className="inline-flex h-12 items-center justify-center rounded-lg bg-[#0052CC] px-6 text-[15px] font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97]">
                <T>Browse Courses</T>
              </Link>
            </div>
          )}
        </section>

        {/* Notifications */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4 lg:min-h-16">
            <h2 className="display text-[28px] text-[#0B1A44]"><T>Notifications</T></h2>
            <Link href="/notifications" className="inline-flex h-11 shrink-0 items-center text-[15px] font-semibold text-[#0052CC] transition-colors hover:text-[#003D99]">
              <T>View All</T>
            </Link>
          </div>
          <div className="rounded-2xl bg-white">
            {notifications.length > 0 ? (
              <div className="divide-y divide-[#0B1A44]/10">
                {notifications.slice(0, 5).map((notification: Notification) => (
                  <NotificationItem
                    key={notification._id}
                    title={notification.title}
                    message={notification.message}
                    time={formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    isUnread={!notification.isRead}
                  />
                ))}
              </div>
            ) : (
              <div className="p-8">
                <Bell className="mb-4 h-6 w-6 text-[#0052CC]" aria-hidden="true" />
                <p className="text-[15px] font-medium text-[#3D4A68]"><T>No notifications yet</T></p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Certificates */}
      {certificates.length > 0 && (
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="display text-[28px] text-[#0B1A44]"><T>Achievements</T></h2>
              <p className="mt-1 text-[15px] text-[#3D4A68]"><T>Your earned course badges and certificates</T></p>
            </div>
            <Link href="/certificates" className="inline-flex h-11 shrink-0 items-center gap-1 text-[15px] font-semibold text-[#0052CC] transition-colors hover:text-[#003D99]">
              <T>View All</T> <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {certificates.slice(0, 3).map((cert: Certificate) => {
              const course = typeof cert.course === "object" ? cert.course : null;
              return (
                <Link key={cert._id} href={`/certificates/${cert._id}`} className="group flex items-start gap-4 rounded-2xl bg-white p-6 transition-colors hover:bg-[#E3EAF5]">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FFC42E] text-[#0B1A44]">
                    {course?.badgeImage
                      ? <Image src={normalizeUploadUrl(course.badgeImage)!} alt="" width={56} height={56} className="h-full w-full object-cover" />
                      : <Award className="h-6 w-6" aria-hidden="true" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-1 text-base font-semibold text-[#0B1A44]">
                      {course?.badgeName || (course?.title ? `${course.title} Graduate` : t("Course Achievement"))}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-[#3D4A68]">{course?.badgeDescription || course?.title}</p>
                    <p className="mt-1 text-[13px] text-[#5A6780]">
                      <T>Issued</T> {formatDistanceToNow(new Date(cert.issuedAt || cert.createdAt), { addSuffix: true })}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#0052CC]">
                      <T>View achievement</T> <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
