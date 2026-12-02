"use client";

import Link from "next/link";
import Image from "next/image";
import { T, useT } from "@/components/t";

const TILES = [
  { key: "Organize Rhapsody End-Time Teaching Crusades in Your City", src: "/Images/course-4.png", pos: "object-[50%_70%]" },
  { key: "Weekly Prevailing Prayer Sessions for Your Nation", src: "/Images/course-2.png", pos: "object-center" },
  { key: "Participate in Ministry Programs with Pastor Chris", src: "/Images/course.png", pos: "object-center" },
  { key: "Upload Field Work Reports, Testimonies & Footages", src: "/Images/course-3.png", pos: "object-[50%_80%]" },
];

export function StatementSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { t } = useT();
  return (
    <section className="bg-[#0052CC] py-16 text-white lg:py-24">
      <div className="site-wrap">
        <div className="mb-10 flex flex-col gap-6 lg:mb-12 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <h2 className="display mb-4 text-[clamp(36px,4.4vw,64px)] text-white"><T>Ready to answer the call to service?</T></h2>
            <p className="text-lg leading-relaxed text-white/85">
              <T>Join the Rhapsody Omega Force, the specially trained workforce of the Rhapsody Global Network, as we intensify the search for the last lost soul and advance the gospel with precision.</T>
            </p>
          </div>
          <Link
            href={isAuthenticated ? "/dashboard" : "/register"}
            className="inline-flex h-12 shrink-0 items-center justify-center self-start rounded-lg bg-[#FFC42E] px-6 text-base font-semibold lg:self-auto text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]"
          >
            {isAuthenticated ? <T>Continue Learning</T> : <T>Register Now</T>}
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {TILES.map((tile) => (
            <div key={tile.key} className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-[4/5]">
              <Image src={tile.src} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px" className={`object-cover ${tile.pos}`} />
              <p className="absolute inset-x-0 bottom-0 bg-[linear-gradient(rgb(0_30_90/0),rgb(0_30_90/0.88)_55%)] px-5 pb-5 pt-20 text-lg font-semibold leading-snug tracking-[-0.01em] text-white">{t(tile.key)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
