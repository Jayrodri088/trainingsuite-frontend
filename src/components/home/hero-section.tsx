"use client";

import Link from "next/link";
import Image from "next/image";
import { T } from "@/components/t";

export function HeroSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#00329C] text-center text-white">
      <Image
        src="/Images/bg-world-clean.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-[40%_100%]"
      />
      <div className="absolute inset-x-0 top-0 -z-10 h-[62%] bg-[linear-gradient(#00329C_30%,rgb(0_50_156/0))]" aria-hidden="true" />
      <div className="site-wrap flex flex-col items-center pb-48 pt-16 sm:pb-64 lg:min-h-[calc(100svh-72px)] lg:pb-64 lg:pt-20">
        <h1 className="display mb-6 max-w-5xl text-[clamp(48px,8vw,120px)] text-white">
          <T>Rhapsody Omega Force</T>
        </h1>
        <p
          className="rise-in mb-8 max-w-[62ch] whitespace-pre-line text-base leading-relaxed text-white sm:text-lg"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <T>{`A specially trained workforce of the Rhapsody Global Network, equipped to propagate the gospel in this terminal generation till the last lost soul is brought in.

This site will inspire, edify and equip you better as a Rhapsody Ambassador; you will improve personally, Excel as a Rhapsody Missionary and become a leading force in the organization of Rhapsody End-Time Teaching Crusades.`}</T>
        </p>
        <div
          className="rise-in flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <Link
            href={isAuthenticated ? "/dashboard" : "/register"}
            className="inline-flex h-14 items-center justify-center rounded-lg bg-[#FFC42E] px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]"
          >
            {isAuthenticated ? <T>Access Dashboard</T> : <T>Begin Training</T>}
          </Link>
          <Link
            href="/courses"
            className="inline-flex h-14 items-center justify-center rounded-lg bg-white px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#E8F0FC] active:scale-[0.97]"
          >
            <T>View Curriculum</T>
          </Link>
        </div>
      </div>
    </section>
  );
}
