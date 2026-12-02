"use client";

import { T } from "@/components/t";

export function DollarCampaignBanner() {
  return (
    <section className="bg-[#0052CC] text-white">
      <div className="site-wrap flex flex-col gap-6 py-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="max-w-3xl">
          <p className="display mb-2 text-[clamp(28px,3vw,40px)] text-[#FFC42E]"><T>$1 Campaign</T></p>
          <p className="display mb-3 text-[clamp(26px,2.8vw,36px)] text-white"><T>In this Terminal Generation, the Last Lost Soul will be Saved.</T></p>
          <p className="text-base leading-relaxed text-white sm:text-lg">
            <T>Be a part of 1 million people to partner with a minimum of $1 each, as we reach the ends of the earth with the gospel.</T>
          </p>
        </div>
        <a
          href="https://rimpartnership.org"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-14 shrink-0 items-center justify-center rounded-lg bg-[#FFC42E] px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]"
        >
          <T>Partner with $1</T>
        </a>
      </div>
    </section>
  );
}
