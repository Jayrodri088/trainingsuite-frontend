"use client";

import { AlertCircle } from "lucide-react";
import { T } from "@/components/t";

/** Shown when data fails to load, so a failed request never reads as "nothing here". */
export function QueryError({ onRetry, padded = false }: { onRetry: () => void; padded?: boolean }) {
  return (
    <div role="alert" className={padded ? "site-wrap py-12 lg:py-20" : undefined}>
      <div className="flex flex-col items-start rounded-2xl bg-white p-8">
        <AlertCircle className="mb-4 h-6 w-6 text-[#C81E1E]" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-[#0B1A44]"><T>We couldn&apos;t load this</T></h2>
        <p className="mb-6 mt-1 max-w-md text-[15px] text-[#3D4A68]">
          <T>Check your connection and try again. If it keeps happening, contact support.</T>
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-12 items-center justify-center rounded-lg bg-[#0052CC] px-6 text-[15px] font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97]"
        >
          <T>Try again</T>
        </button>
      </div>
    </div>
  );
}
