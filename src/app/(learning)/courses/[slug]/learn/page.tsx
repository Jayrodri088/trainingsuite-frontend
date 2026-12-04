"use client";

import { use, useEffect, useState, useMemo } from "react";
import { Progress } from "@/components/ui/progress";
import { LessonEndCard } from "@/components/learning/lesson-end-card";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CheckCircle, Menu, BookOpen, MessageSquare, FileText, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useCourse, useCourseCurriculum, useEnrollment } from "@/hooks";
import { LessonComments } from "@/components/lessons/lesson-comments";
import { CourseCompletionDialog } from "@/components/courses/course-completion-dialog";
import { useToast } from "@/hooks/use-toast";
import { lessonsApi } from "@/lib/api/lessons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Module, Lesson, Course } from "@/types";
import { T, useT } from "@/components/t";
import { PageLoader } from "@/components/ui/page-loader";
import { LearningVideoPlayer } from "@/components/learning/video-player";
import { CurriculumSidebar } from "@/components/learning/curriculum-sidebar";
import { LessonContent } from "@/components/learning/lesson-content";

function getLessonId(lesson: Lesson | null | undefined): string {
  if (!lesson) return "";
  const rawId = (lesson as Lesson & { id?: unknown })._id ?? (lesson as Lesson & { id?: unknown }).id;
  return typeof rawId === "string" ? rawId : String(rawId ?? "");
}

const AUTO_ADVANCE_KEY = "learn:auto-advance";

export default function CourseLearnPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useT();
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [completionDialogOpen, setCompletionDialogOpen] = useState(false);
  const [extraCompletedIds, setExtraCompletedIds] = useState<Set<string>>(new Set());
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);
  const [endCardLessonId, setEndCardLessonId] = useState<string | null>(null);
  const [autoAdvance, setAutoAdvance] = useState(true);

  useEffect(() => {
    setAutoAdvance(window.localStorage.getItem(AUTO_ADVANCE_KEY) !== "off");
  }, []);

  const changeAutoAdvance = (on: boolean) => {
    setAutoAdvance(on);
    window.localStorage.setItem(AUTO_ADVANCE_KEY, on ? "on" : "off");
  };

  const { data: courseResponse, isLoading: courseLoading } = useCourse(resolvedParams.slug);
  const { data: curriculumResponse, isLoading: curriculumLoading } = useCourseCurriculum(resolvedParams.slug);
  const { data: enrollmentResponse } = useEnrollment(resolvedParams.slug);

  const baseCompletedFromEnrollment = useMemo(() => {
    const completed = enrollmentResponse?.data?.completedLessons;
    return completed ? new Set(completed as string[]) : new Set<string>();
  }, [enrollmentResponse]);

  const completedLessonIds = useMemo(() => {
    const set = new Set(baseCompletedFromEnrollment);
    extraCompletedIds.forEach((id) => set.add(id));
    return set;
  }, [baseCompletedFromEnrollment, extraCompletedIds]);

  // The checkmark shows before the server answers and reverts if it fails.
  // The course-complete dialog waits for the server.
  const markCompleteMutation = useMutation({
    mutationFn: (lessonId: string) => lessonsApi.markComplete(lessonId),
    onMutate: (lessonId) => {
      setExtraCompletedIds((prev) => new Set([...prev, lessonId]));
      setJustCompletedId(lessonId);
    },
    onSuccess: (response) => {
      const wasAlreadyComplete = enrollmentResponse?.data?.status === "completed";
      if (response?.data?.certificateIssued || (response?.data?.isCompleted && !wasAlreadyComplete)) {
        setCompletionDialogOpen(true);
      }
    },
    onError: (error: Error & { response?: { data?: { message?: string }; status?: number } }, lessonId) => {
      setExtraCompletedIds((prev) => {
        const next = new Set(prev);
        next.delete(lessonId);
        return next;
      });
      setJustCompletedId(null);
      const status = error.response?.status;
      if (status === 403) {
        toast({ title: t("Not enrolled"), description: t("You must be enrolled in this course to track progress."), variant: "destructive" });
      } else {
        toast({
          title: t("Couldn't save your progress"),
          description: error.response?.data?.message || t("The lesson wasn't marked complete. Watch it again or try later."),
          variant: "destructive",
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["enrollment", resolvedParams.slug] });
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const curriculumData = curriculumResponse?.data as { curriculum?: Module[] } | undefined;
  const modules = useMemo(
    () =>
      ((curriculumData?.curriculum || []) as Module[]).filter(
        (module) => ((module.lessons || []) as Lesson[]).length > 0
      ),
    [curriculumData]
  );
  const firstLesson = modules[0]?.lessons?.[0] as Lesson | undefined;
  const activeLesson = currentLesson || firstLesson || null;
  const activeLessonId = getLessonId(activeLesson);

  useEffect(() => {
    if (!currentLesson) {
      return;
    }

    const currentLessonStillVisible = modules.some((module) =>
      (module.lessons || []).some((lesson) => lesson._id === currentLesson._id)
    );

    if (!currentLessonStillVisible) {
      setCurrentLesson(firstLesson || null);
    }
  }, [currentLesson, firstLesson, modules]);

  const allLessons = useMemo(() => modules.flatMap((m) => (m.lessons || []) as Lesson[]), [modules]);
  const currentIndex = allLessons.findIndex((l) => getLessonId(l) === activeLessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  function goToLesson(lesson: Lesson | null) {
    if (!lesson) return;
    setEndCardLessonId(null);
    setCurrentLesson(lesson);
  }

  function handleVideoEnd() {
    if (!activeLesson) return;

    if (!completedLessonIds.has(activeLessonId) && !markCompleteMutation.isPending) {
      markCompleteMutation.mutate(activeLessonId);
    }
    setEndCardLessonId(activeLessonId);
  }

  const isLoading = courseLoading || curriculumLoading;
  if (isLoading) return <PageLoader padded />;

  const course = courseResponse?.data as Course | undefined;
  const serverProgress = enrollmentResponse?.data?.progress || 0;
  // Until the server re-counts, estimate from the lessons ticked on this page.
  const localProgress = allLessons.length
    ? Math.round((allLessons.filter((l) => completedLessonIds.has(getLessonId(l))).length / allLessons.length) * 100)
    : 0;
  const courseProgress = extraCompletedIds.size > 0 ? Math.max(serverProgress, localProgress) : serverProgress;
  const isEnrolled = !!enrollmentResponse?.data;
  const courseLearnBase = `/courses/${course?.slug || course?._id || resolvedParams.slug}`;

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F5FB]">
        <div className="text-center">
          <h1 className="text-2xl font-sans font-bold text-[#0B1A44]"><T>Course not found</T></h1>
          <p className="font-sans text-[#3D4A68] mt-2"><T>The course you are looking for does not exist.</T></p>
          <Button className="mt-4 rounded-[10px] bg-[#0052CC] hover:bg-[#003D99] text-white font-sans font-bold" onClick={() => router.push("/courses")}>
            <T>Browse Courses</T>
          </Button>
        </div>
      </div>
    );
  }

  if (modules.length === 0 || !activeLesson) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F5FB]">
        <div className="text-center max-w-md px-4">
          <h1 className="text-2xl font-sans font-bold text-[#0B1A44]"><T>Course content not available</T></h1>
          <p className="font-sans text-[#3D4A68] mt-2">
            <T>This course does not have any published lessons with real content yet.</T>
          </p>
          <Button
            className="mt-4 rounded-[10px] bg-[#0052CC] hover:bg-[#003D99] text-white font-sans font-bold"
            onClick={() => router.push(`/courses/${course.slug || course._id}`)}
          >
            <T>Back to Course</T>
          </Button>
        </div>
      </div>
    );
  }

  if (!activeLesson) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F5FB]">
        <div className="text-center max-w-md px-6">
          <h1 className="text-2xl font-sans font-bold text-[#0B1A44]"><T>No lessons available</T></h1>
          <p className="font-sans text-[#3D4A68] mt-2">
            <T>This course does not currently have any learner-visible lessons.</T>
          </p>
          <Button className="mt-4 rounded-[10px] bg-[#0052CC] hover:bg-[#003D99] text-white font-sans font-bold" onClick={() => router.push(`/courses/${course.slug || course._id}`)}>
            <T>Back to Course</T>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5FB]">
      <header className="h-14 border-b border-[#0B1A44]/10 bg-white flex items-center justify-between px-4 shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            className="rounded-[10px] font-sans font-medium text-[#3D4A68] hover:text-[#0052CC] hover:bg-[#0052CC]/5"
            onClick={() => router.push(`/courses/${course.slug || course._id}`)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            <T>Back to Course</T>
          </Button>
          <div className="hidden sm:block">
            <h1 className="font-sans font-semibold text-sm text-[#0B1A44] line-clamp-1">{t(course.title)}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-3 text-sm text-[#5A6780] font-sans tabular-nums">
            {currentIndex >= 0 && (
              <span>{t("Lesson")} {currentIndex + 1} {t("of")} {allLessons.length}</span>
            )}
            <Progress value={courseProgress} className="progress-settle h-1.5 w-28 bg-[#E3EAF5]" aria-label={t("Course Progress")} />
            <span className="w-24">{courseProgress}% <T>complete</T></span>
          </div>
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="lg:hidden rounded-[10px] border-[#0B1A44]/10 font-sans font-medium">
                <Menu className="h-4 w-4 mr-2" />
                <T>Curriculum</T>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 p-0 border-[#0B1A44]/10 bg-white">
              <CurriculumSidebar
                sheetLayout
                modules={modules}
                currentLessonId={activeLessonId || null}
                onSelectLesson={(lesson) => {
                  goToLesson(lesson);
                  setSidebarOpen(false);
                }}
                courseProgress={courseProgress}
                completedLessonIds={completedLessonIds}
                justCompletedId={justCompletedId}
              />
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <div className="flex-1 flex">
        <div className="flex-1 flex flex-col">
          <div className="bg-white border-b border-[#0B1A44]/10">
            <div className="relative p-3 sm:p-4 lg:p-5">
              <LearningVideoPlayer
                key={activeLessonId}
                lesson={activeLesson}
                onVideoEnd={handleVideoEnd}
                lessonId={activeLessonId}
              />
              {endCardLessonId === activeLessonId && (
                <LessonEndCard
                  key={`end-card-${activeLessonId}`}
                  nextLesson={nextLesson}
                  autoAdvance={autoAdvance}
                  onAutoAdvanceChange={changeAutoAdvance}
                  onPlayNext={() => goToLesson(nextLesson)}
                  onClose={() => setEndCardLessonId(null)}
                  finishHref={isEnrolled && course.hasQuiz ? `${courseLearnBase}/quiz` : `/courses/${course.slug || course._id}`}
                  finishLabel={isEnrolled && course.hasQuiz ? <T>Take the course test</T> : <T>Back to Course</T>}
                />
              )}
            </div>
            {isEnrolled && course.hasQuiz && (
              <div className="flex items-center justify-end gap-2 px-3 sm:px-4 lg:px-5 py-2.5 border-t border-[#0B1A44]/10">
                <Button variant="outline" size="sm" className="rounded-[10px] font-sans font-semibold text-[#0052CC] border-[#0052CC]/30 hover:bg-[#0052CC]/5" asChild>
                  <Link href={`${courseLearnBase}/quiz`}>
                    <ListChecks className="h-4 w-4 mr-2 shrink-0" />
                    <T>Course test</T>
                  </Link>
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-5 py-3 border-b border-[#0B1A44]/10 bg-white">
            <Button variant="ghost" disabled={!prevLesson} className="min-h-11 rounded-[10px] font-sans min-w-[104px]" onClick={() => goToLesson(prevLesson)}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              <T>Previous</T>
            </Button>
            {completedLessonIds.has(activeLessonId) && (
              <div className="hidden sm:flex items-center text-sm text-green-700 font-sans">
                <CheckCircle
                  key={justCompletedId === activeLessonId ? "just" : "done"}
                  className={"h-4 w-4 mr-2" + (justCompletedId === activeLessonId ? " squash-pop" : "")}
                  aria-hidden="true"
                />
                <T>Completed</T>
              </div>
            )}
            <Button variant="ghost" disabled={!nextLesson} className="min-h-11 rounded-[10px] font-sans min-w-[104px]" onClick={() => goToLesson(nextLesson)}>
              <T>Next</T>
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>

          <Tabs defaultValue="content" className="flex-1">
            <TabsList className="w-full justify-start rounded-none border-b border-[#0B1A44]/10 bg-transparent h-12 px-4 overflow-x-auto flex-nowrap gap-2">
              <TabsTrigger value="content" className="shrink-0 data-[state=active]:border-b-2 data-[state=active]:border-[#0052CC] data-[state=active]:text-[#0052CC] rounded-none font-sans font-medium text-[#3D4A68] data-[state=active]:font-semibold">
                <BookOpen className="h-4 w-4 mr-2" />
                <T>Content</T>
              </TabsTrigger>
              <TabsTrigger value="discussion" className="shrink-0 data-[state=active]:border-b-2 data-[state=active]:border-[#0052CC] data-[state=active]:text-[#0052CC] rounded-none font-sans font-medium text-[#3D4A68] data-[state=active]:font-semibold">
                <MessageSquare className="h-4 w-4 mr-2" />
                <T>Discussion</T>
              </TabsTrigger>
              <TabsTrigger value="notes" className="shrink-0 data-[state=active]:border-b-2 data-[state=active]:border-[#0052CC] data-[state=active]:text-[#0052CC] rounded-none font-sans font-medium text-[#3D4A68] data-[state=active]:font-semibold">
                <FileText className="h-4 w-4 mr-2" />
                <T>Notes</T>
              </TabsTrigger>
            </TabsList>
            <TabsContent value="content" className="mt-0 flex-1">
              <ScrollArea className="h-[calc(100vh-400px)]">
                <LessonContent lesson={activeLesson} />
              </ScrollArea>
            </TabsContent>
            <TabsContent value="discussion" className="mt-0">
              <LessonComments lessonId={activeLesson?._id || ""} />
            </TabsContent>
            <TabsContent value="notes" className="mt-0 p-6">
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-[#5A6780] mx-auto mb-4" />
                <h3 className="font-sans font-semibold text-[#0B1A44]"><T>Your Notes</T></h3>
                <p className="font-sans text-[#3D4A68] mt-2"><T>Take notes while watching the lesson.</T></p>
                <Button className="mt-4 rounded-[10px] bg-[#0052CC] hover:bg-[#003D99] font-sans font-medium"><T>Add Note</T></Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="w-80 border-l border-[#0B1A44]/10 bg-white hidden lg:block">
          <CurriculumSidebar
            modules={modules}
            currentLessonId={activeLessonId || null}
            onSelectLesson={goToLesson}
            courseProgress={courseProgress}
            completedLessonIds={completedLessonIds}
            justCompletedId={justCompletedId}
          />
        </aside>
      </div>

      <CourseCompletionDialog
        open={completionDialogOpen}
        onOpenChange={setCompletionDialogOpen}
        course={course}
        onCertificateGenerated={() => queryClient.invalidateQueries({ queryKey: ["certificates"] })}
      />
    </div>
  );
}
