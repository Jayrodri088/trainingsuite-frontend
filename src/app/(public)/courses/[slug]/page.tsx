"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  Users,
  Star,
  Award,
  BookOpen,
  CheckCircle,
  ChevronRight,
  Globe,
  Calendar,
  FileText,
  Video,
  Lock,
  ArrowLeft,
  Loader2,
  Edit,
  ScrollText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/page-loader";
import { CourseCardPublic, CourseCardPublicSkeleton, CourseCoverFallback } from "@/components/courses/course-card-public";
import { CourseDiscussionsTab } from "@/components/courses/course-discussions-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useCourseRatings, useAuth } from "@/hooks";
import { useToast } from "@/hooks/use-toast";
import { coursesApi } from "@/lib/api/courses";
import { enrollmentsApi } from "@/lib/api/enrollments";
import { paymentsApi } from "@/lib/api/payments";
import { cn, coursePlaceholderGradientClass, normalizeUploadUrl } from "@/lib/utils";
import type { Course, Module, Lesson, Rating } from "@/types";
import { T, usePageTranslation, useT } from "@/components/t";
import { siteFonts } from "@/lib/fonts";

function lessonLooksLikeVideo(lesson: Lesson): boolean {
  if (lesson.type === "text") return false;
  if (lesson.type === "video") return true;
  return Boolean(lesson.videoUrl?.trim());
}

function CourseIntroVideo({ url, title }: { url: string; title: string }) {
  const youtubeMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{6,})/i);
  if (youtubeMatch) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border-0"
        src={`https://www.youtube-nocookie.com/embed/${youtubeMatch[1]}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return <video className="aspect-video w-full rounded-xl bg-black" src={url} controls preload="metadata" aria-label={title} />;
}

function LessonItem({ lesson, isLocked }: { lesson: Lesson; isLocked: boolean }) {
  const { t } = useT();
  const getIcon = () => {
    if (lesson.type === "video") return <Video className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  return (
    <div className="flex items-center justify-between py-2 px-3 rounded hover:bg-muted/50">
      <div className="flex items-center gap-3">
        <div className="text-[#5A6780]">{getIcon()}</div>
        <span className="text-sm">{t(lesson.title)}</span>
        {lesson.isFree && (
          <Badge variant="outline" className="text-xs">
            <T>Preview</T>
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2 text-[#5A6780]">
        {lesson.duration && lesson.duration > 0 && (
          <span className="text-xs">{lesson.duration} <T>min</T></span>
        )}
        {isLocked && !lesson.isFree && <Lock className="h-3.5 w-3.5" />}
      </div>
    </div>
  );
}

function ModuleAccordion({ module, index, isEnrolled }: { module: Module; index: number; isEnrolled: boolean }) {
  const { t } = useT();
  const lessons = (module.lessons || []) as Lesson[];
  const totalDuration = lessons.reduce((acc, lesson) => acc + (lesson.duration || 0), 0);

  return (
    <AccordionItem value={module._id} className="!rounded-xl border-0 !bg-[#F5F8FC] !px-4 transition-colors duration-150 hover:!bg-[#EEF3FA] data-[state=open]:!bg-[#EEF3FA]">
      <AccordionTrigger className="items-center hover:no-underline py-4">
        <div className="flex flex-1 flex-col gap-1 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sm font-semibold text-[#0052CC]">
              {index + 1}
            </div>
            <h4 className="text-[15px] font-semibold text-[#0B1A44] [font-family:inherit]">{t(module.title)}</h4>
          </div>
          <div className="ml-12 shrink-0 text-sm text-[#5A6780] sm:ml-0 sm:text-right">
            {lessons.length} {lessons.length === 1 ? <T>lesson</T> : <T>lessons</T>}
            {totalDuration > 0 ? ` • ${totalDuration} min` : ""}
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <div className="space-y-1 ml-12">
          {lessons.length > 0 ? (
            lessons.map((lesson) => (
              <LessonItem
                key={lesson._id}
                lesson={lesson}
                isLocked={!isEnrolled && !lesson.isFree}
              />
            ))
          ) : (
            <p className="py-2 text-sm text-[#5A6780]"><T>Lessons coming soon.</T></p>
          )}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

function RatingBar({ rating, percentage }: { rating: number; percentage: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm w-12">{rating} <T>star</T></span>
      <Progress value={percentage} className="h-2 flex-1" />
      <span className="text-sm text-[#3D4A68] w-10">{percentage}%</span>
    </div>
  );
}

function StarRatingInput({
  value,
  onChange,
  size = "md",
}: {
  value: number;
  onChange: (rating: number) => void;
  size?: "sm" | "md" | "lg";
}) {
  const [hoverValue, setHoverValue] = useState(0);

  const sizeClasses = {
    sm: "h-5 w-5",
    md: "h-7 w-7",
    lg: "h-9 w-9",
  };

  return (
    <div className="flex gap-1" onMouseLeave={() => setHoverValue(0)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="focus:outline-none transition-transform"
          onMouseEnter={() => setHoverValue(star)}
          onClick={() => onChange(star)}
        >
          <Star
            className={`${sizeClasses[size]} cursor-pointer transition-colors ${star <= (hoverValue || value)
              ? "fill-amber-500 text-amber-500"
              : "text-[#5A6780] hover:text-amber-300"
              }`}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewForm({
  courseId,
  existingReview,
  onSuccess,
}: {
  courseId: string;
  existingReview?: Rating;
  onSuccess: () => void;
}) {
  const { t } = useT();
  const { toast } = useToast();
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [review, setReview] = useState(existingReview?.review || "");
  const [isEditing, setIsEditing] = useState(!existingReview);

  const submitMutation = useMutation({
    mutationFn: (data: { rating: number; review?: string }) =>
      coursesApi.createRating(courseId, data),
    onSuccess: () => {
      toast({ title: existingReview ? t("Review updated!") : t("Review submitted!") });
      setIsEditing(false);
      onSuccess();
    },
    onError: () => {
      toast({ title: t("Failed to submit review"), variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast({ title: t("Please select a rating"), variant: "destructive" });
      return;
    }
    submitMutation.mutate({ rating, review: review.trim() || undefined });
  };

  if (existingReview && !isEditing) {
    return (
      <div className="bg-muted/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-medium"><T>Your Review</T></h4>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing(true)}
          >
            <Edit className="h-4 w-4 mr-1" />
            <T>Edit</T>
          </Button>
        </div>
        <div className="flex gap-0.5 mb-2">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`h-5 w-5 ${i < existingReview.rating
                ? "fill-amber-500 text-amber-500"
                : "text-[#5A6780]"
                }`}
            />
          ))}
        </div>
        {existingReview.review && (
          <p className="text-sm text-[#3D4A68]">{existingReview.review}</p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-muted/50 rounded-lg p-4">
      <h4 className="font-medium mb-4">
        {existingReview ? <T>Update your review</T> : <T>Leave a review</T>}
      </h4>
      <div className="mb-4">
        <p className="text-sm text-[#3D4A68] mb-2"><T>Your rating</T></p>
        <StarRatingInput value={rating} onChange={setRating} />
      </div>
      <div className="mb-4">
        <p className="text-sm text-[#3D4A68] mb-2"><T>Your review (optional)</T></p>
        <Textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder={t("Share your experience with this course...")}
          rows={4}
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={submitMutation.isPending}>
          {submitMutation.isPending && (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          )}
          {existingReview ? <T>Update Review</T> : <T>Submit Review</T>}
        </Button>
        {existingReview && isEditing && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsEditing(false);
              setRating(existingReview.rating);
              setReview(existingReview.review || "");
            }}
          >
            <T>Cancel</T>
          </Button>
        )}
      </div>
    </form>
  );
}

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useT();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const {
    data: courseResponse,
    isLoading: courseLoading,
    isError: courseError,
  } = useQuery({
    queryKey: ["public-course", resolvedParams.slug, isAuthenticated],
    queryFn: () =>
      isAuthenticated
        ? coursesApi.getBySlug(resolvedParams.slug)
        : coursesApi.getBySlugPublic(resolvedParams.slug),
    enabled: !!resolvedParams.slug,
  });
  const {
    data: curriculumResponse,
    isLoading: curriculumLoading,
  } = useQuery({
    queryKey: ["public-course-curriculum", resolvedParams.slug, isAuthenticated],
    queryFn: () =>
      isAuthenticated
        ? coursesApi.getCurriculum(resolvedParams.slug)
        : coursesApi.getCurriculumPublic(resolvedParams.slug),
    enabled: !!resolvedParams.slug,
  });
  const { data: ratingsResponse } = useCourseRatings(resolvedParams.slug);

  // Check enrollment status - need course ID, so wait for course to load
  const courseId = courseResponse?.data?._id;
  const { data: enrollmentResponse } = useQuery({
    queryKey: ["enrollment-check", courseId],
    queryFn: async () => {
      if (!isAuthenticated || !courseId) return null;
      try {
        // Fetch all user enrollments and check if this course is enrolled
        const myEnrollments = await enrollmentsApi.getMyEnrollments(1, 100);
        const enrollment = myEnrollments?.data?.find(
          (e) => {
            const enrolledCourseId = typeof e.course === "object" ? e.course?._id : e.course;
            return enrolledCourseId === courseId;
          }
        );
        return enrollment || null;
      } catch {
        return null;
      }
    },
    enabled: isAuthenticated && !!courseId,
  });

  const isEnrolled = !!enrollmentResponse;

  const coursePreview = courseResponse?.data as Course | undefined;
  const heroThumbnailSrc = normalizeUploadUrl(coursePreview?.thumbnail);
  const [heroThumbFailed, setHeroThumbFailed] = useState(false);
  useEffect(() => {
    setHeroThumbFailed(false);
  }, [heroThumbnailSrc, coursePreview?._id]);

  const enrolCardRef = useRef<HTMLDivElement>(null);
  const [enrolCardInView, setEnrolCardInView] = useState(false);
  const [freeEnrollSucceeded, setFreeEnrollSucceeded] = useState(false);

  useEffect(() => {
    const el = enrolCardRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setEnrolCardInView(entry.isIntersecting),
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [courseResponse?.data?._id]);

  // Enrollment mutation
  const enrollMutation = useMutation({
    mutationFn: (courseId: string) => coursesApi.enroll(courseId),
    onSuccess: () => {
      toast({ title: t("Successfully enrolled!") });
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["enrollment-check"] });
      const course = courseResponse?.data;
      if (course) {
        setFreeEnrollSucceeded(true);
        window.setTimeout(() => {
          router.push(`/courses/${course.slug}/learn`);
        }, 300);
      }
    },
    onError: (error: Error & { response?: { data?: { error?: string; message?: string }; status?: number } }) => {
      const message = error?.response?.data?.error || error?.response?.data?.message || t("Failed to enroll");
      const status = error?.response?.status;

      // Portal access required ($1 verification)
      if (status === 402) {
        toast({ title: message, variant: "destructive" });
        router.push("/complete-access");
        return;
      }
      // If 400 error with "already enrolled" message, redirect to learn page
      if (status === 400 && message.toLowerCase().includes("already")) {
        toast({ title: t("You're already enrolled! Redirecting...") });
        queryClient.invalidateQueries({ queryKey: ["enrollment-check"] });
        const course = courseResponse?.data;
        if (course) {
          router.push(`/courses/${course.slug}/learn`);
        }
      } else {
        toast({ title: message, variant: "destructive" });
      }
    },
  });

  const initializePaymentMutation = useMutation({
    mutationFn: (courseId: string) =>
      paymentsApi.initialize({
        courseId,
        paymentMethod: "card",
        currency: (courseResponse?.data?.currency || "USD").toUpperCase(),
      }),
    onSuccess: (response) => {
      const checkoutUrl = response?.data?.checkoutUrl;
      if (!checkoutUrl) {
        toast({ title: t("Unable to start checkout"), variant: "destructive" });
        return;
      }
      window.location.href = checkoutUrl;
    },
    onError: (error: Error & { response?: { data?: { error?: string; message?: string } } }) => {
      const message = error?.response?.data?.error || error?.response?.data?.message || t("Failed to initialize payment");
      toast({ title: message, variant: "destructive" });
    },
  });

  const enrollPending = enrollMutation.isPending || initializePaymentMutation.isPending;

  const handleEnroll = () => {
    const course = courseResponse?.data;
    if (!course) return;

    if (!isAuthenticated) {
      toast({ title: t("Please login to enroll"), variant: "destructive" });
      router.push(`/login?redirect=/courses/${resolvedParams.slug}`);
      return;
    }

    // If already enrolled, go to learn page
    if (isEnrolled) {
      router.push(`/courses/${course.slug}/learn`);
      return;
    }

    // Paid courses: must purchase first (redirect to Stripe checkout)
    const isPaidCourse = (course.price != null && course.price > 0) || course.isFree === false;
    if (isPaidCourse && course.price != null && course.price > 0) {
      initializePaymentMutation.mutate(course._id);
      return;
    }

    // Free courses: enroll directly (portal access $1 must be completed first)
    enrollMutation.mutate(course._id);
  };

  const handleGoToLearning = () => {
    const course = courseResponse?.data;
    if (course) {
      router.push(`/courses/${course.slug}/learn`);
    }
  };

  const course = courseResponse?.data;
  const curriculumData = curriculumResponse?.data as { curriculum?: Module[] } | undefined;
  const modules = (curriculumData?.curriculum || []) as Module[];
  const visibleModules = modules;
  const curriculumTexts = visibleModules.flatMap((module) => {
    const moduleLessons = ((module.lessons || []) as Lesson[]);
    return [module.title, ...moduleLessons.map((lesson) => lesson.title)].filter(Boolean) as string[];
  });
  // Keep hook order stable across loading/error/success renders.
  usePageTranslation([
    course?.title || "",
    course?.description || "",
    ...(course?.objectives || []),
    ...(course?.requirements || []),
    ...curriculumTexts,
    "Written lessons",
    "Video lessons",
  ]);

  if (courseLoading || curriculumLoading) {
    return <PageLoader padded />;
  }

  if (courseError || !course?._id || !course.title) {
    return (
      <div className="container max-w-6xl py-12 sm:py-16 px-4 sm:px-6 text-center">
        <h1 className="text-xl sm:text-2xl font-bold"><T>Course not found</T></h1>
        <p className="text-sm sm:text-base text-[#3D4A68] mt-2">
          <T>The course you are looking for does not exist or has been removed.</T>
        </p>
        <Button className="mt-4 sm:mt-6" onClick={() => router.push("/courses")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          <T>Back to Courses</T>
        </Button>
      </div>
    );
  }

  const ratings = (ratingsResponse?.data || []) as Rating[];

  // Find user's existing review
  const userReview = user
    ? ratings.find((r) => r.user?._id === user._id)
    : undefined;

  // Calculate rating distribution from actual data
  const ratingCounts = ratings.reduce(
    (acc, r) => {
      acc[r.rating] = (acc[r.rating] || 0) + 1;
      return acc;
    },
    {} as Record<number, number>
  );
  const totalRatings = ratings.length || 1;
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    percentage: Math.round(((ratingCounts[rating] || 0) / totalRatings) * 100),
  }));

  const handleReviewSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["course-ratings", resolvedParams.slug] });
    queryClient.invalidateQueries({ queryKey: ["course", resolvedParams.slug] });
  };

  const totalLessons = visibleModules.reduce(
    (acc, module) => acc + ((module.lessons as Lesson[])?.length || 0),
    0
  );
  const visibleLessons = visibleModules.flatMap((module) => (module.lessons || []) as Lesson[]);
  const hasDownloadableResources = visibleLessons.some(
    (lesson) => Array.isArray(lesson.materials) && lesson.materials.length > 0
  );
  const visibleLessonIds = new Set(visibleLessons.map((lesson) => lesson._id));
  const completedVisibleLessons = (enrollmentResponse?.completedLessons || []).filter((lessonId) =>
    visibleLessonIds.has(lessonId)
  ).length;
  const enrollmentProgress = visibleLessons.length > 0
    ? Math.min(100, Math.round((completedVisibleLessons / visibleLessons.length) * 100))
    : 0;
  const isCompleted = enrollmentResponse?.status === "completed" || enrollmentProgress >= 100;
  const totalDuration = visibleModules.reduce(
    (acc, module) =>
      acc +
      ((module.lessons as Lesson[])?.reduce(
        (lessonAcc, lesson) => lessonAcc + (lesson.duration || 0),
        0
      ) || 0),
    0
  );
  const videoLessons = visibleLessons.filter(lessonLooksLikeVideo);
  const hasVideoLessons = videoLessons.length > 0;
  const totalVideoMinutes = videoLessons.reduce((acc, lesson) => acc + (lesson.duration || 0), 0);

  const isPaidCourse =
    (course.price != null && course.price > 0 && !course.isFree);
  const purchaseLabel = isPaidCourse
    ? (course.currency === "USD" ? `${t("Buy")} $${course.price}` : `${course.price} ${course.currency || ""}`)
    : t("Start Training");
  const priceDisplay = isPaidCourse
    ? (course.currency === "USD" ? `$${course.price}` : `${course.price} ${course.currency || ""}`)
    : t("Free");

  const enrolButtonIcon =
    freeEnrollSucceeded ? (
      <CheckCircle className="mr-2 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
    ) : enrollPending ? (
      <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
    ) : null;

  return (
    <div
      className={cn(
        `${siteFonts} dash min-h-screen bg-[#F1F5FB]`,
        !enrolCardInView && "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0"
      )}
    >
      {/* Hero */}
      <div className="bg-[#00329C] text-white">
        <div className="site-wrap py-8 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-3 lg:items-start lg:gap-12">
            <div className="order-1 space-y-5 lg:col-span-2 lg:order-1">
              <nav aria-label={t("Breadcrumb")} className="flex flex-wrap items-center gap-1.5 text-sm text-white/70">
                <Link href="/courses" className="inline-flex min-h-10 items-center gap-1.5 rounded-md transition-colors duration-150 hover:text-white">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <T>All Courses</T>
                </Link>
                {course.category && typeof course.category === "object" && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 text-white/40" aria-hidden="true" />
                    <span className="text-white/90">{t(course.category.name)}</span>
                  </>
                )}
                {isEnrolled && (
                  <span className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-semibold ${isCompleted ? "bg-green-600 text-white" : "bg-white/15 text-white"}`}>
                    {isCompleted ? <T>Completed</T> : <>{enrollmentProgress}% <T>Complete</T></>}
                  </span>
                )}
              </nav>

              <h1 className="display text-[clamp(36px,4.4vw,64px)] text-white [overflow-wrap:anywhere]">
                {t(course.title)}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                {t(course.description || "")}
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-white/75 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-white/60">
                <span className="rounded-full bg-[#FFC42E] px-2.5 py-0.5 text-xs font-semibold text-[#0B1A44]">
                  {(course.price == null || course.price === 0 || course.isFree)
                    ? <T>Free</T>
                    : <>{course.currency === "USD" && "$"}{typeof course.price === "number" ? course.price.toFixed(0) : course.price}</>}
                </span>
                {(course.ratingCount || 0) > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Star className="!fill-[#FFC42E] !text-[#FFC42E]" aria-hidden="true" />
                    <span className="font-semibold text-white">{course.rating?.toFixed(1)}</span>
                    <span>({course.ratingCount} <T>ratings</T>)</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Users aria-hidden="true" />
                  {(course.enrollmentCount || 0).toLocaleString()} <T>students</T>
                </span>
                {course.language && (
                  <span className="flex items-center gap-1.5">
                    <Globe aria-hidden="true" />
                    {course.language.toUpperCase()}
                  </span>
                )}
                {course.updatedAt && (
                  <span className="flex items-center gap-1.5">
                    <Calendar aria-hidden="true" />
                    <T>Updated</T> {new Date(course.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                )}
              </div>
            </div>

            {/* Enrollment Card – rounded corners, clear border */}
            <div className="lg:row-span-2 order-2 lg:order-2">
              {/* Stacked deck: two offset sheets fan up and to the right behind the card, each lit a step dimmer. */}
              <div ref={enrolCardRef} className="relative isolate mr-4 mt-4 lg:sticky lg:top-24">
                <div className="absolute inset-0 -z-20 translate-x-4 -translate-y-4 rounded-2xl bg-[#3B6BD6]/45 shadow-[0_18px_40px_rgb(0_14_60/0.25)]" aria-hidden="true" />
                <div className="absolute inset-0 -z-10 translate-x-2 -translate-y-2 rounded-2xl bg-[#6F95E6]/70 shadow-[0_18px_40px_rgb(0_14_60/0.25)]" aria-hidden="true" />
              <Card className="gap-0 overflow-hidden rounded-2xl border-0 bg-white py-0 text-[#0B1A44] shadow-[0_1px_2px_rgb(0_14_60/0.2),0_12px_24px_-6px_rgb(0_14_60/0.35),0_40px_80px_-20px_rgb(0_14_60/0.55)]">
                <div
                  className={cn(
                    "relative aspect-video overflow-hidden",
                    coursePlaceholderGradientClass(course._id)
                  )}
                >
                  {heroThumbnailSrc && !heroThumbFailed ? (
                    <Image
                      src={heroThumbnailSrc}
                      alt={t(course.title)}
                      fill
                      className="object-cover"
                      sizes="(min-width: 1024px) 33vw, 100vw"
                      onError={() => setHeroThumbFailed(true)}
                    />
                  ) : (
                    <CourseCoverFallback seed={course._id || course.title} />
                  )}
                </div>
                <CardContent className="p-6">
                  {isEnrolled ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Badge className={`rounded-[9999px] ${isCompleted ? "bg-green-600" : "bg-primary"} text-white`}>
                          {isCompleted ? <T>Completed</T> : <T>In Progress</T>}
                        </Badge>
                        <span className="text-sm text-[#3D4A68]">
                          {enrollmentProgress}% <T>complete</T>
                        </span>
                      </div>

                      <div className="w-full bg-[#E3EAF5] rounded-[9999px] h-2 overflow-hidden">
                        <div
                          className="h-2 rounded-[9999px] bg-[#0052CC] transition-[width]"
                          style={{ width: `${Math.min(enrollmentProgress, 100)}%` }}
                        />
                      </div>

                      <Button size="lg" className="h-12 w-full rounded-lg bg-[#FFC42E] text-base font-semibold text-[#0B1A44] hover:bg-[#FFD35C]" onClick={handleGoToLearning}>
                        {isCompleted ? <T>Review Course</T> : <T>Continue Learning</T>}
                      </Button>
                    </div>
                  ) : (
                    <>
                    <div className="mb-4 flex items-baseline justify-between gap-3">
                      <span className="display text-[32px] text-[#0B1A44]">
                        {(course.price != null && course.price > 0 && !course.isFree)
                          ? (course.currency === "USD" ? `$${course.price}` : `${course.price} ${course.currency || ""}`)
                          : t("Free")}
                      </span>
                      <span className="text-sm text-[#5A6780]">
                        {(course.price != null && course.price > 0 && !course.isFree) ? <T>One-time payment</T> : <T>No payment needed</T>}
                      </span>
                    </div>
                    <Button
                      size="lg"
                      className="h-12 w-full rounded-lg bg-[#FFC42E] text-base font-semibold text-[#0B1A44] hover:bg-[#FFD35C]"
                      onClick={handleEnroll}
                      disabled={enrollPending || freeEnrollSucceeded}
                    >
                      {enrolButtonIcon}
                      {purchaseLabel}
                    </Button>
                    </>
                  )}

                  <div className="mt-6 space-y-3 border-t border-[#0B1A44]/[0.06] pt-5">
                    <h4 className="text-sm font-semibold text-[#0B1A44] [font-family:inherit]"><T>This course includes</T></h4>
                    <ul className="space-y-2.5 text-sm text-[#3D4A68] [&>li]:gap-3 [&>li>svg]:box-content [&>li>svg]:rounded-lg [&>li>svg]:bg-[#F1F5FB] [&>li>svg]:p-1.5">
                      {hasVideoLessons ? (
                        <li className="flex items-center gap-2">
                          <Video className="h-4 w-4 shrink-0 text-[#0052CC]" />
                          <span>
                            {totalVideoMinutes > 0 ? (
                              <>{totalVideoMinutes} <T>min of video</T></>
                            ) : (
                              <T>Video lessons</T>
                            )}
                          </span>
                        </li>
                      ) : null}
                      <li className="flex items-center gap-2">
                        {hasVideoLessons ? <BookOpen className="h-4 w-4 shrink-0 text-[#0052CC]" /> : <ScrollText className="h-4 w-4 shrink-0 text-[#0052CC]" />}
                        <span>
                          {totalLessons}{" "}
                          {hasVideoLessons
                            ? (totalLessons === 1 ? <T>lesson</T> : <T>lessons</T>)
                            : (totalLessons === 1 ? <T>written lesson</T> : <T>written lessons</T>)}
                        </span>
                      </li>
                      {hasDownloadableResources && (
                        <li className="flex items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-[#0052CC]" />
                          <span><T>Downloadable resources</T></span>
                        </li>
                      )}
                      <li className="flex items-center gap-2">
                        <Award className="h-4 w-4 shrink-0 text-[#0052CC]" />
                        <span><T>Digital badge and certificate</T></span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0 text-[#0052CC]" />
                        <span><T>Full lifetime access</T></span>
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Course Content */}
      <div className="site-wrap py-8 lg:py-16">
        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="min-w-0 lg:col-span-2">
            <Tabs defaultValue="curriculum" className="w-full">
              <TabsList className="tabs-underline mb-6 w-full justify-start overflow-x-auto flex-nowrap">
                <TabsTrigger value="curriculum"><T>Curriculum</T></TabsTrigger>
                <TabsTrigger value="overview"><T>Overview</T></TabsTrigger>
                <TabsTrigger value="reviews"><T>Reviews</T></TabsTrigger>
                <TabsTrigger value="discussions"><T>Discussions</T></TabsTrigger>
              </TabsList>

              <TabsContent value="curriculum" className="mt-0">
                <Card>
                  <CardHeader className="pb-4 px-4 sm:px-6">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                      <CardTitle className="text-lg"><T>Course content</T></CardTitle>
                      <p className="text-sm text-[#5A6780]">
                        {visibleModules.length} {visibleModules.length === 1 ? <T>module</T> : <T>modules</T>}
                        <span className="mx-2 text-[#0B1A44]/25" aria-hidden="true">/</span>
                        {totalLessons} {totalLessons === 1 ? <T>lesson</T> : <T>lessons</T>}
                        {totalDuration > 0 && <><span className="mx-2 text-[#0B1A44]/25" aria-hidden="true">/</span>{totalDuration} min</>}
                      </p>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 px-4 sm:px-6">
                    {visibleModules.length > 0 ? (
                      <Accordion type="multiple" className="space-y-3">
                        {visibleModules.map((module, index) => (
                          <ModuleAccordion
                            key={module._id}
                            module={module}
                            index={index}
                            isEnrolled={false}
                          />
                        ))}
                      </Accordion>
                    ) : (
                      <p className="text-center py-8 text-[#3D4A68]">
                        <T>Curriculum coming soon.</T>
                      </p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="overview" className="mt-0">
                <Card>
                  <CardHeader className="px-4 sm:px-6">
                    <CardTitle className="text-base sm:text-lg"><T>Course Outcomes</T></CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    {(course.previewVideo || course.leadershipVideo) && (
                      <div className="mb-8 grid gap-5 md:grid-cols-2">
                        {course.previewVideo && (
                          <div className="space-y-2">
                            <h3 className="font-semibold"><T>Welcome to the course</T></h3>
                            <CourseIntroVideo url={course.previewVideo} title={t(`${course.title} welcome video`)} />
                          </div>
                        )}
                        {course.leadershipVideo && (
                          <div className="space-y-2">
                            <h3 className="font-semibold"><T>Leadership message</T></h3>
                            <CourseIntroVideo url={course.leadershipVideo} title={t(`${course.title} leadership message`)} />
                          </div>
                        )}
                      </div>
                    )}
                    {course.objectives && course.objectives.length > 0 ? (
                      <ul className="grid sm:grid-cols-2 gap-3">
                        {course.objectives.map((outcome: string, index: number) => (
                          <li key={index} className="flex items-start gap-2">
                            <CheckCircle className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                            <span className="text-sm">{t(outcome)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[#3D4A68]"><T>No course outcomes specified.</T></p>
                    )}

                    {course.skills && course.skills.length > 0 && (
                      <div className="mt-8">
                        <h3 className="mb-4 font-semibold"><T>Skills you will gain</T></h3>
                        <div className="flex flex-wrap gap-2">
                          {course.skills.map((skill) => <Badge key={skill} variant="secondary" className="rounded-full px-3 py-1">{t(skill)}</Badge>)}
                        </div>
                      </div>
                    )}

                    {course.ministryApplication && (
                      <div className="mt-8 rounded-2xl bg-white p-6">
                        <h3 className="mb-2 font-semibold text-[#0B1A44]"><T>How this applies to your ministry</T></h3>
                        <p className="text-sm leading-6 text-[#3D4A68]">{t(course.ministryApplication)}</p>
                      </div>
                    )}

                    {(course.badgeName || course.badgeImage) && (
                      <div className="mt-8 flex items-center gap-4 rounded-2xl bg-white p-6">
                        {course.badgeImage ? <Image src={normalizeUploadUrl(course.badgeImage)!} alt="" width={64} height={64} className="h-16 w-16 rounded-full object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Award className="h-8 w-8" /></div>}
                        <div><p className="text-[13px] font-medium text-[#0052CC]"><T>Completion badge</T></p><h3 className="font-bold text-[#0B1A44]">{course.badgeName || `${course.title} Graduate`}</h3>{course.badgeDescription && <p className="mt-1 text-sm text-[#3D4A68]">{t(course.badgeDescription)}</p>}</div>
                      </div>
                    )}

                    {course.requirements && course.requirements.length > 0 && (
                      <div className="mt-8">
                        <h3 className="font-semibold mb-4"><T>Requirements</T></h3>
                        <ul className="space-y-2">
                          {course.requirements.map((req: string, index: number) => (
                            <li key={index} className="flex items-start gap-2">
                              <ChevronRight className="h-5 w-5 text-[#5A6780] shrink-0" />
                              <span className="text-sm">{t(req)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="reviews" className="mt-0">
                <Card>
                  <CardHeader className="px-4 sm:px-6">
                    <CardTitle className="text-base sm:text-lg"><T>Student Reviews</T></CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    <div className="grid grid-cols-1 md:grid-cols-[200px,1fr] gap-6 md:gap-8">
                      {/* Rating Summary */}
                      <div className="text-center">
                        <div className="text-5xl font-bold text-primary">
                          {course.rating?.toFixed(1) || "N/A"}
                        </div>
                        <div className="flex justify-center gap-1 my-2">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-5 w-5 ${i < Math.round(course.rating || 0)
                                ? "fill-amber-500 text-amber-500"
                                : "text-[#5A6780]"
                                }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-[#3D4A68]">
                          <T>Based on</T> {course.ratingCount || 0} <T>reviews</T>
                        </p>
                      </div>

                      {/* Rating Distribution */}
                      <div className="space-y-2">
                        {ratingDistribution.map((item) => (
                          <RatingBar key={item.rating} rating={item.rating} percentage={item.percentage} />
                        ))}
                      </div>
                    </div>

                    {/* Review Form */}
                    <div className="mt-8 border-t pt-6">
                      {isEnrolled ? (
                        <ReviewForm
                          courseId={course._id}
                          existingReview={userReview}
                          onSuccess={handleReviewSuccess}
                        />
                      ) : isAuthenticated ? (
                        <div className="bg-muted/50 rounded-lg p-4 text-center">
                          <p className="text-[#3D4A68] mb-3">
                            <T>Enroll in this course to leave a review</T>
                          </p>
                          <Button variant="outline" onClick={handleEnroll} disabled={enrollPending || freeEnrollSucceeded}>
                            {enrolButtonIcon}
                            <T>Start Training</T>
                          </Button>
                        </div>
                      ) : (
                        <div className="bg-muted/50 rounded-lg p-4 text-center">
                          <p className="text-[#3D4A68] mb-3">
                            <T>Sign in to leave a review</T>
                          </p>
                          <Button asChild>
                            <Link href="/login"><T>Sign In</T></Link>
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Individual Reviews */}
                    {ratings.length > 0 ? (
                      <div className="mt-8 space-y-6">
                        {ratings
                          .filter((r) => r._id !== userReview?._id)
                          .map((rating) => (
                            <div key={rating._id} className="border-t pt-6">
                              <div className="flex items-start gap-4">
                                <Avatar>
                                  <AvatarFallback>
                                    {rating.user?.name?.charAt(0) || "U"}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium">{rating.user?.name || t("Anonymous")}</h4>
                                    <span className="text-sm text-[#3D4A68]">
                                      {new Date(rating.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <div className="flex gap-0.5 my-1">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`h-4 w-4 ${i < rating.rating
                                          ? "fill-amber-500 text-amber-500"
                                          : "text-[#5A6780]"
                                          }`}
                                      />
                                    ))}
                                  </div>
                                  {rating.review && (
                                    <p className="text-sm text-[#3D4A68] mt-2">
                                      {rating.review}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    ) : !userReview ? (
                      <p className="text-center py-8 text-[#3D4A68] mt-6">
                        <T>No reviews yet. Be the first to review this course!</T>
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="discussions" className="mt-0">
                <CourseDiscussionsTab courseIdOrSlug={resolvedParams.slug} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Related Courses Section */}
      <RelatedCourses
        categoryId={course.category && typeof course.category === "object" ? course.category._id : course.category || undefined}
        currentCourseId={course._id}
      />

      {!enrolCardInView && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#0B1A44]/10 bg-white/95 px-4 pt-3 backdrop-blur-sm motion-reduce:backdrop-blur-0 lg:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex min-h-12 items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="display text-xl text-[#0B1A44]">{priceDisplay}</p>
              <p className="text-xs text-[#5A6780]">
                {isPaidCourse ? <T>One-time payment</T> : <T>No payment needed</T>}
              </p>
            </div>
            {isEnrolled ? (
              <Button
                size="lg"
                className="h-12 shrink-0 rounded-lg bg-[#FFC42E] px-6 text-base font-semibold text-[#0B1A44] hover:bg-[#FFD35C]"
                onClick={handleGoToLearning}
              >
                {isCompleted ? <T>Review Course</T> : <T>Continue Learning</T>}
              </Button>
            ) : (
              <Button
                size="lg"
                className="h-12 shrink-0 rounded-lg bg-[#FFC42E] px-6 text-base font-semibold text-[#0B1A44] hover:bg-[#FFD35C]"
                onClick={handleEnroll}
                disabled={enrollPending || freeEnrollSucceeded}
              >
                {enrolButtonIcon}
                {purchaseLabel}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Related Courses Component
function RelatedCourses({
  categoryId,
  currentCourseId
}: {
  categoryId?: string;
  currentCourseId: string;
}) {
  const { isAuthenticated } = useAuth();
  const { data: relatedResponse, isLoading } = useQuery({
    queryKey: ["related-courses", categoryId, isAuthenticated],
    queryFn: () =>
      isAuthenticated
        ? coursesApi.getAll({ category: categoryId, limit: 4, status: "published" as const })
        : coursesApi.getAllPublic({ category: categoryId, limit: 4, status: "published" as const }),
    enabled: !!categoryId,
  });

  const relatedCourses = (relatedResponse?.data || [])
    .filter((course: Course) => Boolean(course?._id && course.title))
    .filter((course: Course) => course._id !== currentCourseId)
    .slice(0, 4);
  const relatedCourseTexts = relatedCourses.flatMap((course: Course) =>
    [course.title, course.description].filter(Boolean) as string[]
  );
  usePageTranslation(relatedCourseTexts);

  if (!categoryId || (relatedCourses.length === 0 && !isLoading)) {
    return null;
  }

  return (
    <div>
      <div className="site-wrap pb-12 lg:pb-20">
        <h2 className="display mb-6 text-[clamp(24px,2.4vw,32px)] text-[#0B1A44]"><T>Related courses</T></h2>
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4].map((i) => (
              <CourseCardPublicSkeleton key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedCourses.map((course: Course) => (
              <CourseCardPublic key={course._id} course={course} languages={[]} onLight />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
