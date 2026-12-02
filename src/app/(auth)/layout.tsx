"use client";

import Image from "next/image";
import { Header } from "@/components/layout/header";
import { T } from "@/components/t";
import { siteFonts } from "@/lib/fonts";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className={`${siteFonts} flex flex-1 flex-col lg:flex-row`}>
        <aside className="relative isolate hidden overflow-clip bg-[#00329C] text-white lg:block lg:w-5/12">
          <div className="sticky top-[72px] flex h-[calc(100svh-72px)] flex-col">
            <Image
              src="/Images/bg-world-clean.webp"
              alt=""
              fill
              priority
              sizes="42vw"
              className="-z-20 object-cover object-[38%_100%]"
            />
            <div className="absolute inset-x-0 top-0 -z-10 h-[75%] bg-[linear-gradient(#00329C_45%,rgb(0_50_156/0))]" aria-hidden="true" />
            <div className="px-12 pt-16 xl:px-20">
              <p className="display mb-6 max-w-md text-[clamp(44px,4.6vw,72px)] text-white">
                <T>Rhapsody Omega Force</T>
              </p>
              <p className="max-w-md text-lg leading-relaxed text-white">
                <T>Access your training dashboard, engage in weekly prevailing prayers, upload field reports, and connect with your global workforce.</T>
              </p>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white">
                <T>Specially trained missionaries of the Rhapsody Global Network, advancing the gospel with precision to reach the last lost soul.</T>
              </p>
            </div>
          </div>
        </aside>

        <div className="flex flex-1 justify-center bg-white px-6 py-12 lg:px-12 lg:py-16">
          <div className="auth-form w-full max-w-[480px]">{children}</div>
        </div>
      </main>
    </div>
  );
}
