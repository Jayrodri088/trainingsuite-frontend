"use client";

import { QueryError } from "@/components/ui/query-error";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <QueryError onRetry={reset} padded />;
}
