"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { coursesApi, enrollmentsApi } from "@/lib/api";
import type { CourseQuiz, QuizSubmissionResult } from "@/types";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/hooks/use-toast";
import { useCountUp } from "@/hooks/use-count-up";
import { getErrorMessage, cn } from "@/lib/utils";
import { T, useT } from "@/components/t";
import { burstConfetti } from "@/components/ui/confetti";
import { CheckCircle2, Loader2, RotateCcw, Trophy, XCircle } from "lucide-react";
import Link from "next/link";

function revealStyle(index: number, extraDelayMs?: number): React.CSSProperties {
  return {
    "--i": index,
    ...(extraDelayMs ? { "--delay": `${extraDelayMs}ms` } : {}),
  } as React.CSSProperties;
}

export default function CourseQuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useT();

  const [answers, setAnswers] = useState<number[]>([]);
  const [submissionResult, setSubmissionResult] = useState<QuizSubmissionResult | null>(null);
  const [unansweredRemaining, setUnansweredRemaining] = useState<number | null>(null);
  const questionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const verdictRef = useRef<HTMLDivElement>(null);
  const confettiFiredRef = useRef(false);

  const {
    data: enrollmentResponse,
    isLoading: enrollmentLoading,
    isError: enrollmentError,
  } = useQuery({
    queryKey: ["enrollment", resolvedParams.slug],
    queryFn: () => enrollmentsApi.getByCourse(resolvedParams.slug),
  });

  const {
    data: quizResponse,
    isLoading: quizLoading,
    isError: quizError,
  } = useQuery({
    queryKey: ["course-quiz", resolvedParams.slug],
    queryFn: () => coursesApi.getQuiz(resolvedParams.slug),
    enabled: !!enrollmentResponse?.data,
  });

  const submitMutation = useMutation({
    mutationFn: (payload: { answers: number[] }) =>
      coursesApi.submitQuiz(resolvedParams.slug, payload.answers),
    onSuccess: async (res) => {
      const result = res.data as QuizSubmissionResult | undefined;
      if (!result) return;
      setSubmissionResult(result);
      setUnansweredRemaining(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["enrollment", resolvedParams.slug] }),
        queryClient.invalidateQueries({ queryKey: ["enrollments"] }),
        queryClient.invalidateQueries({ queryKey: ["course-quiz", resolvedParams.slug] }),
        queryClient.invalidateQueries({ queryKey: ["course", resolvedParams.slug] }),
        queryClient.invalidateQueries({ queryKey: ["course-curriculum", resolvedParams.slug] }),
        queryClient.invalidateQueries({ queryKey: ["certificates"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications", "unread-count"] }),
      ]);
    },
    onError: (error: unknown) => {
      toast({ title: getErrorMessage(error) || t("Failed to submit quiz"), variant: "destructive" });
    },
  });

  const enrollment = enrollmentResponse?.data;
  const quiz = quizResponse?.data as CourseQuiz | undefined;
  const courseProgress = enrollment?.progress || 0;
  const canTakeQuiz = courseProgress >= 100;
  const effectiveResult =
    submissionResult ||
    (enrollment?.quizTakenAt
      ? {
          scorePercent: enrollment.quizScore ?? 0,
          passed: Boolean(enrollment.quizPassed),
          totalQuestions: quiz?.questions.length ?? 0,
          correctCount:
            quiz?.questions.length && enrollment?.quizScore !== undefined
              ? Math.round((enrollment.quizScore / 100) * quiz.questions.length)
              : 0,
          requiredToPass: quiz?.passPercentage ?? 70,
          quizTakenAt: enrollment.quizTakenAt,
        }
      : null);

  const showReveal = Boolean(submissionResult);
  const passedFreshSubmit = Boolean(submissionResult?.passed);
  const animatedScore = useCountUp(effectiveResult?.scorePercent ?? 0, 400, passedFreshSubmit);
  const displayScorePercent =
    passedFreshSubmit ? animatedScore : (effectiveResult?.scorePercent ?? 0);

  useEffect(() => {
    if (!quiz?.questions) return;
    setAnswers(quiz.questions.map(() => -1));
  }, [quiz]);

  useEffect(() => {
    if (!enrollmentLoading && !enrollment) {
      toast({ title: t("You must be enrolled in this course to take the quiz."), variant: "destructive" });
      router.replace(`/courses/${resolvedParams.slug}`);
    }
  }, [enrollment, enrollmentLoading, resolvedParams.slug, router, t, toast]);

  useEffect(() => {
    if (!submissionResult?.passed || confettiFiredRef.current) return;
    confettiFiredRef.current = true;
    void burstConfetti({ from: verdictRef.current, durationMs: 1100 });
  }, [submissionResult]);

  const scrollToQuestion = useCallback((questionIndex: number) => {
    const el = questionRefs.current[questionIndex];
    if (!el) return;
    const smooth =
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
    const firstRadio = el.querySelector<HTMLInputElement>('input[type="radio"]');
    firstRadio?.focus();
  }, []);

  if (enrollmentLoading || quizLoading) {
    return <PageLoader padded />;
  }

  if (enrollmentError || quizError || !quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F5FB] p-4">
        <div className="text-center max-w-md">
          <h1 className="text-xl font-sans font-bold text-[#0B1A44]">
            <T>Unable to load quiz</T>
          </h1>
          <p className="font-sans text-[#3D4A68] mt-2">
            <T>Please ensure you have completed the course and try again.</T>
          </p>
          <Button
            className="mt-4 rounded-lg bg-[#0052CC] hover:bg-[#003D99] text-white font-sans font-bold"
            onClick={() => router.push(`/courses/${resolvedParams.slug}/learn`)}
          >
            <T>Back to Learning</T>
          </Button>
        </div>
      </div>
    );
  }

  const answeredCount = answers.filter((a) => a >= 0).length;
  const totalQuestions = quiz.questions.length;

  const handleAnswerChange = (questionIndex: number, optionIndex: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = optionIndex;
      return next;
    });
    setUnansweredRemaining(null);
  };

  const handleSubmit = () => {
    if (!canTakeQuiz) {
      toast({
        title: t("Complete the course first"),
        description: t("Finish all lessons to unlock the quiz."),
        variant: "destructive",
      });
      return;
    }

    const firstUnanswered = answers.findIndex((a) => a < 0);
    if (firstUnanswered >= 0) {
      const remaining = answers.filter((a) => a < 0).length;
      setUnansweredRemaining(remaining);
      toast({ title: t(`${remaining} questions left`) });
      scrollToQuestion(firstUnanswered);
      return;
    }

    submitMutation.mutate({ answers });
  };

  const handleRetry = () => {
    confettiFiredRef.current = false;
    setSubmissionResult(null);
    setAnswers(quiz.questions.map(() => -1));
    setUnansweredRemaining(null);
  };

  return (
    <div className="min-h-screen bg-[#F1F5FB] py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-sans font-bold text-[#0B1A44]">
              <T>Course Quiz</T>
            </h1>
            <p className="text-sm text-[#3D4A68] mt-1 font-sans">
              <T>Answer all questions. You need at least</T> {quiz.passPercentage}% <T>to pass.</T>
            </p>
            <p className="text-xs text-[#5A6780] mt-1 font-sans">
              <T>Current course progress:</T> {courseProgress}%
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push(`/courses/${resolvedParams.slug}/learn`)}
          >
            <T>Back to Learning</T>
          </Button>
        </div>

        {!canTakeQuiz && (
          <div className="rounded-lg border border-amber-200 bg-[#F1F5FB] px-4 py-3 text-sm text-amber-800 font-sans">
            <T>Complete the entire course to unlock this quiz.</T>
          </div>
        )}

        {effectiveResult ? (
          <div
            className={cn(
              "overflow-hidden rounded-2xl border font-sans shadow-sm bg-white",
              effectiveResult.passed ? "border-green-200 text-green-900" : "border-amber-200 text-[#0B1A44]",
            )}
          >
            <div
              ref={verdictRef}
              className={cn(
                "px-6 py-7 text-white",
                effectiveResult.passed ? "bg-[#0f7b42]" : "bg-amber-600",
                showReveal && "rise-in",
              )}
              style={showReveal ? revealStyle(0, 200) : undefined}
            >
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-full bg-white/15",
                    effectiveResult.passed && showReveal && "squash-pop",
                  )}
                >
                  {effectiveResult.passed ? (
                    <Trophy className="h-7 w-7" />
                  ) : (
                    <XCircle className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">
                    {effectiveResult.passed ? <T>Quiz passed!</T> : <T>Quiz not passed</T>}
                  </h2>
                  <p className="mt-1 text-sm text-white/85">
                    {effectiveResult.passed
                      ? t("Your result has been recorded and the rest of your dashboard is refreshing.")
                      : t("Review the material and try again when you’re ready.")}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div
                  className={cn(
                    "rounded-xl border border-[#0B1A44]/10 bg-[#F1F5FB] p-4 text-[#0B1A44]",
                    showReveal && "rise-in",
                  )}
                  style={showReveal ? revealStyle(6, 200) : undefined}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6780]">
                    <T>Your score</T>
                  </p>
                  <p className="mt-2 text-3xl font-bold">{displayScorePercent}%</p>
                </div>
                <div
                  className={cn(
                    "rounded-xl border border-[#0B1A44]/10 bg-[#F1F5FB] p-4 text-[#0B1A44]",
                    showReveal && "rise-in",
                  )}
                  style={showReveal ? revealStyle(7, 200) : undefined}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6780]">
                    <T>Correct answers</T>
                  </p>
                  <p className="mt-2 text-3xl font-bold">{effectiveResult.correctCount}</p>
                </div>
                <div
                  className={cn(
                    "rounded-xl border border-[#0B1A44]/10 bg-[#F1F5FB] p-4 text-[#0B1A44]",
                    showReveal && "rise-in",
                  )}
                  style={showReveal ? revealStyle(8, 200) : undefined}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6780]">
                    <T>Total questions</T>
                  </p>
                  <p className="mt-2 text-3xl font-bold">{effectiveResult.totalQuestions}</p>
                </div>
                <div
                  className={cn(
                    "rounded-xl border border-[#0B1A44]/10 bg-[#F1F5FB] p-4 text-[#0B1A44]",
                    showReveal && "rise-in",
                  )}
                  style={showReveal ? revealStyle(9, 200) : undefined}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6780]">
                    <T>Pass mark</T>
                  </p>
                  <p className="mt-2 text-3xl font-bold">{effectiveResult.requiredToPass}%</p>
                </div>
              </div>

              <div
                className={cn(
                  "rounded-xl border px-4 py-3 text-sm",
                  effectiveResult.passed
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-amber-200 bg-[#F1F5FB] text-amber-800",
                  showReveal && "rise-in",
                )}
                style={showReveal ? revealStyle(10, 200) : undefined}
              >
                <div className="flex items-start gap-3">
                  {effectiveResult.passed ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  ) : (
                    <RotateCcw className="mt-0.5 h-5 w-5 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {effectiveResult.passed ? (
                        <T>You passed this course quiz.</T>
                      ) : (
                        <T>You have not reached the pass mark yet.</T>
                      )}
                    </p>
                    <p className="mt-1">
                      {effectiveResult.passed
                        ? t("You can return to learning or check your updated course progress and rewards.")
                        : t("Retake the quiz now or go back to the course to review the lessons.")}
                    </p>
                    {!effectiveResult.passed && (
                      <Link
                        href={`/courses/${resolvedParams.slug}/learn`}
                        className="mt-2 inline-block text-sm font-semibold text-[#0052CC] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052CC]/40"
                      >
                        <T>Review lessons before retaking</T>
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div
                className={cn(
                  "flex flex-col gap-3 sm:flex-row sm:justify-end",
                  showReveal && "rise-in",
                )}
                style={showReveal ? revealStyle(11, 200) : undefined}
              >
                {effectiveResult.passed ? (
                  <Button onClick={() => router.push(`/courses/${resolvedParams.slug}/learn`)}>
                    <T>Back to Learning</T>
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => router.push(`/courses/${resolvedParams.slug}/learn`)}
                    >
                      <T>Back to Learning</T>
                    </Button>
                    <Button type="button" onClick={handleRetry}>
                      <RotateCcw className="mr-2 h-4 w-4" />
                      <T>Try Again</T>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="sticky top-0 z-10 -mx-4 border-b border-[#0B1A44]/10 bg-[#F1F5FB]/95 px-4 py-3 backdrop-blur-sm">
              <p className="text-sm font-medium text-[#0B1A44] font-sans">
                {answeredCount} <T>of</T> {totalQuestions} <T>answered</T>
              </p>
              <div
                className="mt-2 flex gap-1"
                role="progressbar"
                aria-valuenow={answeredCount}
                aria-valuemin={0}
                aria-valuemax={totalQuestions}
                aria-label={t(`${answeredCount} of ${totalQuestions} answered`)}
              >
                {quiz.questions.map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      "h-2 flex-1 rounded-full transition-[background-color] duration-140 ease-out motion-reduce:transition-none",
                      answers[index] >= 0 ? "bg-[#0052CC]" : "bg-[#0B1A44]/12",
                    )}
                  />
                ))}
              </div>
              {unansweredRemaining !== null && (
                <p className="mt-2 text-sm font-medium text-amber-800" role="status">
                  {unansweredRemaining} <T>questions left</T>
                </p>
              )}
            </div>

            {quiz.questions.map((q, index) => (
              <div
                key={index}
                ref={(el) => {
                  questionRefs.current[index] = el;
                }}
                className="rounded-lg border border-[#0B1A44]/10 bg-white p-4 shadow-sm space-y-3"
              >
                <p className="text-sm font-sans font-medium text-[#0B1A44]">
                  <span className="text-[#5A6780] mr-2">Q{index + 1}.</span>
                  {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((option, oIndex) => {
                    const selected = answers[index] === oIndex;
                    return (
                      <label
                        key={oIndex}
                        className={cn(
                          "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 text-sm font-sans transition-[color,background-color,box-shadow] duration-140 ease-out motion-reduce:transition-none",
                          selected
                            ? "border-[#0052CC]/30 bg-[#0052CC]/10 ring-2 ring-[#0052CC]/25"
                            : "border-transparent hover:bg-[#F1F5FB]",
                        )}
                      >
                        <input
                          type="radio"
                          name={`question-${index}`}
                          className="h-5 w-5 shrink-0 text-[#0052CC]"
                          checked={selected}
                          disabled={submitMutation.isPending}
                          onChange={() => handleAnswerChange(index, oIndex)}
                        />
                        <span className="text-[#0B1A44]">{option}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {!effectiveResult && (
          <div className="flex items-center justify-end">
            <Button
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
              aria-busy={submitMutation.isPending}
              className="rounded-lg"
            >
              <span className="inline-flex min-w-[9.5rem] items-center justify-center gap-2">
                {submitMutation.isPending && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />}
                {submitMutation.isPending ? (
                  <T>Submitting...</T>
                ) : (
                  <T>Submit Quiz</T>
                )}
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}