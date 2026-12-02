"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useT } from "@/components/t";
import { cn } from "@/lib/utils";

const ITEMS = [
  { title: "HD Video Lessons", body: "On-demand high-definition content from senior leadership.", image: "/Images/rhap-tv.png", photo: true },
  { title: "Live Mentorship", body: "Join weekly prayer sessions", image: "/Images/pastor-c.jpg", photo: true },
  { title: "Official Certification", body: "Recognized validation of completed ministry training.", image: "/Images/certificate 1.png", photo: false },
  {
    title: "Join in the $1 Race to The Last Man Campaign",
    body: "Partner with a minimum of $1 as we reach the ends of the earth with the gospel.",
    image: "/Images/race-last-man.png",
    photo: true,
    href: "https://rimpartnership.org",
  },
];

export function InfoSection() {
  const { t } = useT();
  return (
    <section className="bg-white pt-16 lg:pt-24">
      <div className="site-wrap grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
        {ITEMS.map((item) => {
          const content = (
            <>
              <span className={cn("relative h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-28", !item.photo && "bg-white")}>
                <Image src={item.image} alt="" fill sizes="112px" className={item.photo ? "object-cover" : "object-contain p-3"} />
              </span>
              <span className="min-w-0 flex-1 pt-1">
                <span className={cn("mb-2 block text-lg font-semibold sm:text-xl leading-tight tracking-[-0.02em] text-[#0B1A44] transition-colors duration-150 group-hover:text-[#0052CC]", item.href && "sm:pr-12")}>{t(item.title)}</span>
                <span className="block text-[15px] leading-relaxed text-[#3D4A68]">{t(item.body)}</span>
              </span>
              {item.href && (
                <span className="absolute right-6 top-6 hidden h-9 w-9 items-center justify-center rounded-full bg-white text-[#0052CC] transition-colors duration-150 group-hover:bg-[#0052CC] group-hover:text-white sm:flex" aria-hidden="true">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              )}
            </>
          );
          const card = "relative flex items-start gap-4 rounded-2xl bg-[#F1F5FB] p-4 sm:gap-6 sm:p-6";
          return item.href ? (
            <a key={item.title} href={item.href} target="_blank" rel="noopener noreferrer" className={cn(card, "group transition-colors duration-150 ease-out hover:bg-[#E9EFF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]")}>
              {content}
            </a>
          ) : (
            <div key={item.title} className={card}>{content}</div>
          );
        })}
      </div>
    </section>
  );
}
