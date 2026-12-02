"use client";

import Image from "next/image";
import { useT } from "@/components/t";
import { cn } from "@/lib/utils";

interface InfoItem {
  titleKey: string;
  descKey: string;
  image: string;
  isPhoto: boolean;
  href?: string;
}

const DEFAULT_INFO_ITEMS: InfoItem[] = [
  {
    titleKey: "Structured Curriculum",
    descKey: "Theological and practical training materials curated for depth.",
    image: "/Images/image 1.png",
    isPhoto: false,
  },
  {
    titleKey: "HD Video Lessons",
    descKey: "On-demand high-definition content from senior leadership.",
    image: "/Images/hd-film 1.png",
    isPhoto: false,
  },
  {
    titleKey: "Live Mentorship",
    descKey: "Real-time interactive sessions and spiritual guidance.",
    image: "/Images/image 3.png",
    isPhoto: false,
  },
  {
    titleKey: "Official Certification",
    descKey: "Recognized validation of completed ministry training.",
    image: "/Images/certificate 1.png",
    isPhoto: false,
  },
];

const HOMEPAGE_INFO_ITEMS: InfoItem[] = [
  {
    titleKey: "HD Video Lessons",
    descKey: "On-demand high-definition content from senior leadership.",
    image: "/Images/rhap-tv.png",
    isPhoto: true,
  },
  {
    titleKey: "Live Mentorship",
    descKey: "Join weekly prayer sessions",
    image: "/Images/pastor-c.jpg",
    isPhoto: true,
  },
  {
    titleKey: "Official Certification",
    descKey: "Recognized validation of completed ministry training.",
    image: "/Images/certificate 1.png",
    isPhoto: false,
  },
  {
    titleKey: "Join in the $1 Race to The Last Man Campaign",
    descKey: "Partner with a minimum of $1 as we reach the ends of the earth with the gospel.",
    image: "/Images/race-last-man.png",
    isPhoto: true,
    href: "https://rimpartnership.org",
  },
];

interface InfoGridProps {
  variant?: "default" | "homepage";
}

export function InfoGrid({ variant = "default" }: InfoGridProps) {
  const { t } = useT();
  const items = variant === "homepage" ? HOMEPAGE_INFO_ITEMS : DEFAULT_INFO_ITEMS;

  return (
    <section className="bg-white pt-4 sm:pt-6">
      <div className="container max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          {items.map((item) => {
            const content = (
              <>
                <div
                  className={cn(
                    "relative h-24 w-24 shrink-0 overflow-hidden rounded-lg sm:h-32 sm:w-32",
                    item.isPhoto && "outline-1 -outline-offset-1 outline-black/10"
                  )}
                >
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    className={item.isPhoto ? "object-cover" : "object-contain"}
                    sizes="128px"
                  />
                </div>
                <div className="min-w-0 space-y-2">
                  <h3 className="font-sans text-lg font-semibold leading-snug text-gray-950">
                    {t(item.titleKey)}
                  </h3>
                  <p className="text-sm leading-relaxed text-gray-600 sm:text-base">{t(item.descKey)}</p>
                </div>
              </>
            );
            const cardClass = "flex items-center gap-4 rounded-2xl bg-[#F5F6F7] p-4 sm:gap-6 sm:p-6";

            return item.href ? (
              <a
                key={item.titleKey}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  cardClass,
                  "transition-colors duration-150 hover:bg-[#ECEEF1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]"
                )}
              >
                {content}
              </a>
            ) : (
              <div key={item.titleKey} className={cardClass}>
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
