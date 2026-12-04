"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { siteFonts } from "@/lib/fonts";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks";
import { enrollmentsApi } from "@/lib/api/enrollments";
import { paymentsApi } from "@/lib/api/payments";
import { coursesApi } from "@/lib/api/courses";
import { authApi } from "@/lib/api";
import { cn, normalizeUploadUrl } from "@/lib/utils";
import { T, useT } from "@/components/t";
import type { Course } from "@/types";

function revealStyle(index: number): React.CSSProperties {
  return { "--i": index } as React.CSSProperties;
}

export default function CheckoutSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useT();
  const { isAuthenticated } = useAuth();
  const sessionId = useMemo(() => searchParams.get("session_id"), [searchParams]);
  const courseRef = useMemo(() => searchParams.get("course"), [searchParams]);
  const isPortalAccess = searchParams.get("portal") === "1";
  const [isChecking, setIsChecking] = useState(Boolean(courseRef) || isPortalAccess);
  const [enrollmentConfirmed, setEnrollmentConfirmed] = useState(false);
  const [showSuccessReveal, setShowSuccessReveal] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const { data: courseResponse } = useQuery({
    queryKey: ["public-course", courseRef, isAuthenticated],
    queryFn: () =>
      isAuthenticated
        ? coursesApi.getBySlug(courseRef!)
        : coursesApi.getBySlugPublic(courseRef!),
    enabled: enrollmentConfirmed && Boolean(courseRef),
  });

  const course = courseResponse?.data as Course | undefined;
  const learnHref = courseRef ? `/courses/${courseRef}/learn` : "/my-courses";

  useEffect(() => {
    if (enrollmentConfirmed) {
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["enrollment-check"] });
      setShowSuccessReveal(true);
    }
  }, [enrollmentConfirmed, queryClient]);

  // Portal access: verify session once (match PHP stripe-success.php), then poll /auth/me until portalAccessPaidAt
  useEffect(() => {
    if (!isPortalAccess || !sessionId) {
      if (isPortalAccess && !sessionId) setVerifyError("Missing session");
      return;
    }

    let verified = false;
    let attempts = 0;
    const maxAttempts = 15;

    const verifyThenPoll = async () => {
      if (!verified) {
        try {
          const verify = await paymentsApi.verifySession(sessionId);
          if (!verify?.data?.paid) {
            setVerifyError("Payment was not completed.");
            setIsChecking(false);
            return;
          }
          verified = true;
        } catch {
          setVerifyError("Could not verify payment.");
          setIsChecking(false);
          return;
        }
      }

      attempts += 1;
      try {
        const res = await authApi.getMe();
        if (res?.data?.portalAccessPaidAt) {
          await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
          setIsChecking(false);
          toast({ title: "Access confirmed", description: "Your payment was successful. Welcome!" });
          router.replace("/dashboard");
          return;
        }
      } catch {
        // Keep polling
      }
      if (attempts < maxAttempts) {
        setTimeout(verifyThenPoll, 2000);
      } else {
        setIsChecking(false);
      }
    };

    verifyThenPoll();
  }, [isPortalAccess, sessionId, queryClient, router, toast]);

  // Course enrollment: verify session once (creates enrollment on backend), then poll until enrolled
  useEffect(() => {
    if (!courseRef || isPortalAccess || !sessionId) {
      if (!isPortalAccess && !courseRef) setIsChecking(false);
      return;
    }

    let verified = false;
    let attempts = 0;
    const maxAttempts = 10;

    const verifyThenPoll = async () => {
      if (!verified) {
        try {
          const verify = await paymentsApi.verifySession(sessionId);
          if (!verify?.data?.paid) {
            setVerifyError("Payment was not completed.");
            setIsChecking(false);
            return;
          }
          verified = true;
        } catch {
          setVerifyError("Could not verify payment.");
          setIsChecking(false);
          return;
        }
      }

      attempts += 1;
      try {
        const response = await enrollmentsApi.checkEnrollment(courseRef);
        if (response?.data?.isEnrolled) {
          setEnrollmentConfirmed(true);
          setIsChecking(false);
          return;
        }
      } catch {
        // Keep polling
      }

      if (attempts >= maxAttempts) {
        setIsChecking(false);
      } else {
        setTimeout(verifyThenPoll, 2000);
      }
    };

    verifyThenPoll();
  }, [courseRef, isPortalAccess, sessionId]);

  const checkingMessage = isPortalAccess
    ? t("Confirming your access...")
    : t("Confirming your enrollment...");

  const thumbSrc = normalizeUploadUrl(course?.thumbnail);

  return (
    <div className={`${siteFonts} dash min-h-[60vh] bg-[#F1F5FB] px-6 py-16 lg:py-24`}>
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-6 pt-8">
          {verifyError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{verifyError}</AlertDescription>
            </Alert>
          )}

          {isChecking ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#3D4A68]">
              <Loader2 className="h-5 w-5 animate-spin text-[#0052CC]" aria-hidden="true" />
              <span>{checkingMessage}</span>
            </div>
          ) : showSuccessReveal && courseRef && !isPortalAccess ? (
            <div className="flex flex-col items-center text-center">
              <div
                className={cn(
                  "flex h-16 w-16 items-center justify-center rounded-full bg-[#0052CC]/10 text-[#0052CC]",
                  showSuccessReveal && "squash-pop",
                )}
              >
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              </div>
              <h1
                className={cn("mt-6 display text-2xl text-[#0B1A44] sm:text-3xl", showSuccessReveal && "rise-in")}
                style={showSuccessReveal ? revealStyle(1) : undefined}
              >
                <T>Payment successful</T>
              </h1>
              <p
                className={cn("mt-2 max-w-md text-sm text-[#3D4A68]", showSuccessReveal && "rise-in")}
                style={showSuccessReveal ? revealStyle(2) : undefined}
              >
                <T>Your enrollment is confirmed. You can start learning right away.</T>
              </p>

              {(course?.title || courseRef) && (
                <div
                  className={cn(
                    "mt-8 w-full overflow-hidden rounded-xl border border-[#0B1A44]/10 bg-white text-left shadow-sm",
                    showSuccessReveal && "rise-in",
                  )}
                  style={showSuccessReveal ? revealStyle(3) : undefined}
                >
                  <div className="flex gap-4 p-4">
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-[#0052CC]">
                      {thumbSrc ? (
                        <Image
                          src={thumbSrc}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="112px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-white/80 text-xs font-medium px-2 text-center">
                          <T>Course</T>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex flex-col justify-center">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#0052CC]">
                        <T>Enrolled</T>
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-lg font-semibold text-[#0B1A44]">
                        {course?.title ? t(course.title) : courseRef}
                      </h2>
                    </div>
                  </div>
                </div>
              )}

              <Button
                asChild
                size="lg"
                className={cn(
                  "mt-8 h-12 min-w-[12rem] rounded-lg bg-[#FFC42E] text-base font-semibold text-[#0B1A44] hover:bg-[#FFD35C]",
                  showSuccessReveal && "rise-in",
                )}
                style={showSuccessReveal ? revealStyle(4) : undefined}
              >
                <Link href={learnHref}>
                  <T>Start learning</T>
                </Link>
              </Button>
            </div>
          ) : isPortalAccess ? (
            <p className="text-sm text-muted-foreground">
              <T>Access confirmed. Redirecting to your dashboard.</T>
            </p>
          ) : (
            <>
              <p className="text-sm text-[#3D4A68]">
                <T>Payment completed. Enrollment confirmation may take a few moments.</T>
              </p>
              <div className="flex flex-wrap gap-3">
                {verifyError && isPortalAccess && (
                  <Button asChild>
                    <Link href="/complete-access"><T>Try again</T></Link>
                  </Button>
                )}
                {courseRef && !isPortalAccess && (
                  <Button asChild variant="outline">
                    <Link href={`/courses/${courseRef}`}><T>Back to course</T></Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link href="/dashboard"><T>Dashboard</T></Link>
                </Button>
                {!isPortalAccess && (
                  <Button asChild variant="outline">
                    <Link href="/my-courses"><T>My courses</T></Link>
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}