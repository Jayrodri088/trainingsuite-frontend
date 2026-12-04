"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Share2, ArrowRight, PartyPopper, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { burstConfetti } from "@/components/ui/confetti";
import { useToast } from "@/hooks/use-toast";
import { certificatesApi } from "@/lib/api/certificates";
import type { Course, Certificate, CertificateWithDetails } from "@/types";
import { T, useT } from "@/components/t";

interface CourseCompletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  course: Course | null;
  onCertificateGenerated?: (certificate: Certificate) => void;
}

export function CourseCompletionDialog({
  open,
  onOpenChange,
  course,
  onCertificateGenerated,
}: CourseCompletionDialogProps) {
  const { toast } = useToast();
  const { t } = useT();
  const queryClient = useQueryClient();
  const badgeRef = useRef<HTMLDivElement>(null);

  // One burst from the badge as it lands (60% into its 450ms drop).
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      void burstConfetti({ from: badgeRef.current, durationMs: 1400, particleCount: 80 });
    }, 270);
    return () => window.clearTimeout(id);
  }, [open]);

  // Fetch certificates when dialog opens to find the one for this course
  const { data: certificatesResponse, isLoading: isLoadingCertificates } = useQuery({
    queryKey: ["certificates"],
    queryFn: () => certificatesApi.getAll(1, 50),
    enabled: open && !!course,
  });

  // Find the certificate for this specific course
  const certificate = certificatesResponse?.data?.find(
    (cert: CertificateWithDetails) => {
      const certCourseId = typeof cert.course === "object" ? cert.course._id : cert.course;
      return certCourseId === course?._id;
    }
  ) || null;

  // Invalidate certificates when dialog opens so we fetch fresh data
  useEffect(() => {
    if (open) {
      queryClient.invalidateQueries({ queryKey: ["certificates"] });
    }
  }, [open, queryClient]);

  useEffect(() => {
    if (certificate && onCertificateGenerated) {
      onCertificateGenerated(certificate);
    }
  }, [certificate, onCertificateGenerated]);

  const handleShare = async () => {
    const shareText = `I just completed "${course?.title}" on Training Suite! 🎉`;
    const shareUrl = certificate
      ? `${window.location.origin}/certificates/${certificate._id}`
      : window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Course Completed!",
          text: shareText,
          url: shareUrl,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      toast({ title: t("Link copied to clipboard!") });
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md text-center">
          <DialogHeader className="space-y-4">
            <div className="mx-auto">
              <div ref={badgeRef} className="badge-drop relative">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_32%_26%,#FFE7A3,#FFC42E_46%,#D99A00)] shadow-[inset_0_1px_0_rgb(255_255_255/0.7),inset_0_-4px_8px_rgb(146_112_12/0.35),0_12px_20px_-8px_rgb(11_26_68/0.45)]">
                  <Award className="h-12 w-12 text-[#0B1A44] drop-shadow-[0_1px_0_rgb(255_255_255/0.45)]" aria-hidden="true" />
                </div>
                <div className="chip-wobble absolute -top-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full border-4 border-white bg-green-600 shadow-md">
                  <CheckCircle className="h-5 w-5 text-white" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div>
              <DialogTitle className="text-2xl flex items-center justify-center gap-2">
                <PartyPopper className="h-6 w-6 text-amber-500" />
                <T>Congratulations!</T>
                <PartyPopper className="h-6 w-6 text-amber-500 scale-x-[-1]" />
              </DialogTitle>
              <DialogDescription className="mt-2 text-base">
                <T>You&apos;ve successfully completed</T>
              </DialogDescription>
              <p className="font-semibold text-foreground mt-1">
                {course?.title}
              </p>
            </div>
          </DialogHeader>

          <div className="rise-in space-y-3 mt-4" style={{ "--delay": "150ms" } as CSSProperties}>
            {isLoadingCertificates ? (
              <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="text-sm font-medium"><T>Loading...</T></span>
              </div>
            ) : certificate ? (
              <div className="space-y-3">
                <div className="p-4 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-900">
                  <p className="text-sm text-green-700 dark:text-green-400 font-medium">
                    <T>Certificate Ready!</T>
                  </p>
                  <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                    ID: {certificate.certificateNumber || certificate._id}
                  </p>
                </div>
                <Button size="lg" className="w-full" asChild>
                  <Link href={`/certificates/${certificate._id}`}>
                    <Award className="h-5 w-5 mr-2" />
                    <T>View Certificate</T>
                  </Link>
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" className="min-h-11 flex-1" onClick={handleShare}>
                    <Share2 className="h-4 w-4 mr-1" />
                    <T>Share</T>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-[#F1F5FB] dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-900">
                <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">
                  <T>Certificate is being generated...</T>
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                  <T>Please check your certificates page in a moment.</T>
                </p>
              </div>
            )}

            <div className="pt-4 border-t">
              <Button variant="ghost" asChild className="min-h-11 w-full">
                <Link href="/courses">
                  <T>Continue Learning</T>
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
