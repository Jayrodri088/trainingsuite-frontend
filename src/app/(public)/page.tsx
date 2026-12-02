"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth, useEnrollments } from "@/hooks";
import { coursesApi } from "@/lib/api/courses";
import { liveSessionsApi } from "@/lib/api/live-sessions";
import { isScheduledWindowOver } from "@/lib/live-session-utils";
import type { Course, Enrollment } from "@/types";
import { usePageTranslation } from "@/components/t";
import { siteFonts } from "@/lib/fonts";
import {
  HeroSection,
  DollarCampaignBanner,
  InfoSection,
  CourseListSection,
  LiveSessionsSection,
  StatementSection,
} from "@/components/home";

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  const { data: coursesResponse, isLoading } = useQuery({
    queryKey: ["home-public-courses", isAuthenticated],
    queryFn: () =>
      isAuthenticated
        ? coursesApi.getAll({
            status: "published",
            sort: "enrollmentCount",
            order: "desc",
            limit: 8,
          })
        : coursesApi.getAllPublic({
            status: "published",
            sort: "enrollmentCount",
            order: "desc",
            limit: 8,
          }),
  });
  const { data: enrollmentsResponse } = useEnrollments();

  const { data: liveSessionsResponse, isLoading: isLoadingLiveSessions } = useQuery({
    queryKey: ["home-live-sessions"],
    queryFn: () => liveSessionsApi.getAll(1, 10),
    refetchInterval: 30000,
  });

  const { data: endedLiveSessionsResponse, isLoading: isLoadingEndedLiveSessions } = useQuery({
    queryKey: ["home-ended-live-sessions"],
    queryFn: () => liveSessionsApi.getAll(1, 10, "ended"),
    refetchInterval: 30000,
  });

  const courses = (coursesResponse?.data || []).filter(
    (course): course is Course => Boolean(course?._id && course.title)
  );
  const enrollments = enrollmentsResponse?.data || [];
  const liveSessions = liveSessionsResponse?.data || [];
  const endedLiveSessions = endedLiveSessionsResponse?.data || [];
  const staleEndedSessions = liveSessions.filter(
    (s) => (s.status === "live" || s.status === "scheduled") && isScheduledWindowOver(s)
  );

  const sortedLiveSessions = [...liveSessions]
    .filter((s) => (s.status === "live" || s.status === "scheduled") && !isScheduledWindowOver(s))
    .sort((a, b) => {
      if (a.status === "live" && b.status !== "live") return -1;
      if (a.status !== "live" && b.status === "live") return 1;
      return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    })
    .slice(0, 4);

  const sortedEndedLiveSessions = [...endedLiveSessions, ...staleEndedSessions]
    .filter((session, index, sessions) =>
      sessions.findIndex((candidate) => candidate._id === session._id) === index
    )
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
    .slice(0, 4);


  const enrollmentMap = new Map<string, Enrollment>();
  if (enrollments) {
    enrollments.forEach((enrollment) => {
      if (!enrollment.course) return;
      const courseId =
        typeof enrollment.course === "object" ? enrollment.course._id : enrollment.course;
      enrollmentMap.set(courseId, enrollment);
    });
  }

  const coursesToShow: Course[] = courses;

  const statementItemKeys = [
    "Organize Rhapsody End-Time Teaching Crusades in Your City",
    "Weekly Prevailing Prayer Sessions for Your Nation",
    "Participate in Ministry Programs with Pastor Chris",
    "Upload Field Work Reports, Testimonies & Footages",
  ];
  const courseTexts = coursesToShow.flatMap((course) =>
    [course.title, course.description].filter(Boolean) as string[]
  );

  usePageTranslation([
    "Ready to answer the call to service?",
    ...statementItemKeys,
    ...courseTexts,
  ]);

  return (
    <div className={siteFonts}>
      <HeroSection isAuthenticated={!!isAuthenticated} />
      <DollarCampaignBanner />
      <InfoSection />
      <CourseListSection courses={coursesToShow} enrollmentMap={enrollmentMap} isLoading={isLoading} />
      <LiveSessionsSection
        sessions={sortedLiveSessions}
        endedSessions={sortedEndedLiveSessions}
        isLoading={isLoadingLiveSessions || isLoadingEndedLiveSessions}
      />
      <StatementSection isAuthenticated={!!isAuthenticated} />
    </div>
  );
}
