"use client";

import { use, useEffect, useState, useMemo } from "react";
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

  const markCompleteMutation = useMutation({
    mutationFn: (lessonId: string) => lessonsApi.markComplete(lessonId),
    onSuccess: (response, lessonId) => {
      setExtraCompletedIds((prev) => new Set([...prev, lessonId]));
      queryClient.invalidateQueries({ queryKey: ["enrollment", resolvedParams.slug] });
      toast({ title: "Lesson completed!" });
      if (response?.data?.certificateIssued) {
        setCompletionDialogOpen(true);
      }
    },
    onError: (error: Error & { response?: { data?: { message?: string }; status?: number } }) => {
      const status = error.response?.status;
      const message = error.response?.data?.message || "Failed to mark lesson as complete";
      if (status === 403) {
        toast({ title: "Not enrolled", description: "You must be enrolled in this course to track progress.", variant: "destructive" });
      } else {
        toast({ title: message, variant: "destructive" });
      }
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

  function goToLesson(lesson: Lesson | null) {
    if (!lesson) return;
    setCurrentLesson(lesson);
  }

  function handleVideoEnd() {
    if (!activeLesson) return;

    if (!completedLessonIds.has(activeLessonId) && !markCompleteMutation.isPending) {
      markCompleteMutation.mutate(activeLessonId);
    }

    // Auto-advance to the next lesson when playback finishes.
    if (nextLesson) {
      goToLesson(nextLesson);
    }
  }

  const isLoading = courseLoading || curriculumLoading;
  if (isLoading) return <PageLoader padded />;

  const course = courseResponse?.data as Course | undefined;
  const courseProgress = enrollmentResponse?.data?.progress || 0;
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

  const allLessons = modules.flatMap((m) => (m.lessons || []) as Lesson[]);
  const currentIndex = allLessons.findIndex((l) => getLessonId(l) === activeLessonId);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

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
          <div className="hidden sm:flex items-center gap-2 text-sm text-[#5A6780] font-sans">
            <span>{courseProgress}% <T>complete</T></span>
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
              />
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <div className="flex-1 flex">
        <div className="flex-1 flex flex-col">
          <div className="bg-white border-b border-[#0B1A44]/10">
            <div className="p-3 sm:p-4 lg:p-5">
              <LearningVideoPlayer
                key={activeLessonId}
                lesson={activeLesson}
                onVideoEnd={handleVideoEnd}
                lessonId={activeLessonId}
              />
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
            <Button variant="ghost" size="sm" disabled={!prevLesson} className="rounded-[10px] font-sans min-w-[92px]" onClick={() => goToLesson(prevLesson)}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              <T>Previous</T>
            </Button>
            {completedLessonIds.has(activeLessonId) && (
              <div className="hidden sm:flex items-center text-sm text-green-600 font-sans">
                <CheckCircle className="h-4 w-4 mr-2" />
                <T>Completed</T>
              </div>
            )}
            <Button variant="ghost" size="sm" disabled={!nextLesson} className="rounded-[10px] font-sans min-w-[92px]" onClick={() => goToLesson(nextLesson)}>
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
