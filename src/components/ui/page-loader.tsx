import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { BookLoader } from "./book-loader";
import { Skeleton } from "./skeleton";

/** Stands in for the page while its data loads, so the shell stays put and nothing jumps. */
export function PageLoader({ padded = false }: { padded?: boolean }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn("space-y-8", padded && "site-wrap py-12 lg:py-20")}
    >
      <span className="sr-only">Loading</span>
      <div className="space-y-3">
        <Skeleton className="h-11 w-64 max-w-full" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
      </div>
      <div className="grid gap-8 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

/** First paint before any layout exists (root and auth). */
export function FullPageLoader() {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-white/40 dark:bg-black/30 backdrop-blur-md"
      aria-live="polite"
      aria-busy="true"
      role="status"
    >
      <BookLoader />
    </div>
  );
}

export function InlineLoader({ size = "md", text }: { size?: "sm" | "md" | "lg"; text?: string }) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
  };

  return (
    <div className="flex items-center gap-2">
      <Loader2 className={cn("animate-spin text-primary", sizeClasses[size])} />
      {text && <span className="text-sm text-muted-foreground">{text}</span>}
    </div>
  );
}
