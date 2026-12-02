"use client";

import Link from "next/link";
import Image from "next/image";
import { WordmarkShader } from "./wordmark-shader";
import { T, useT } from "@/components/t";
import { siteFonts } from "@/lib/fonts";

export function Footer() {
  const { t } = useT();
  const columns = [
    { title: t("Training"), links: [{ label: t("Training Materials"), href: "/courses" }, { label: t("Live Sessions"), href: "/live-sessions" }, { label: t("My Progress"), href: "/dashboard" }] },
    { title: t("Company"), links: [{ label: t("About"), href: "/about" }, { label: t("Contact"), href: "/contact" }, { label: t("FAQ"), href: "/faq" }] },
    { title: t("Support"), links: [{ label: t("Help Center"), href: "/help" }, { label: t("Community"), href: "/forums" }] },
    { title: t("Legal"), links: [{ label: t("Terms of Service"), href: "/terms" }, { label: t("Privacy Policy"), href: "/privacy" }] },
  ];

  return (
    <footer className={`${siteFonts} relative isolate overflow-hidden bg-[#00329C] text-white`}>
      <div className="site-wrap pt-16 lg:pt-24">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1fr)_repeat(4,auto)] lg:gap-x-14">
          <div className="col-span-2 hidden lg:col-span-1 lg:block">
            <p className="max-w-[26ch] text-xl font-medium leading-snug tracking-[-0.015em] text-white">
              <T>Equipping ministers worldwide with dedicated training modules and live mentorship for global impact.</T>
            </p>
          </div>
          {columns.map((column) => (
            <nav key={column.links[0].href} aria-label={column.title}>
              <p className="mb-2 text-sm font-medium text-white/55">{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex min-h-11 items-center text-[15px] text-white/90 transition-colors duration-150 hover:text-[#FFC42E] lg:min-h-8">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* Closing scene: the wordmark rises over the night side of the earth */}
      <div className="relative mt-12 lg:mt-16">
        <Image
          src="/Images/bg-world-clean.webp"
          alt=""
          fill
          sizes="100vw"
          className="-z-20 object-cover object-[50%_100%]"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(#00329C_10%,rgb(0_50_156/0.55)_55%,rgb(0_20_70/0.75))]" aria-hidden="true" />
        <div className="site-wrap">
          <WordmarkShader text="Omega Force" className="display select-none whitespace-nowrap text-[clamp(56px,14.5vw,208px)] leading-[0.9] tracking-[-0.045em] text-white" />
          <div className="flex flex-col gap-2 pb-8 pt-16 text-sm text-white/75 sm:flex-row sm:items-center sm:justify-between lg:pt-32">
            <p>&copy; {new Date().getFullYear()} <T>Rhapsody Omega Force. All rights reserved.</T></p>
            <p><T>A ministry of the Rhapsody Global Network</T></p>
          </div>
        </div>
      </div>
    </footer>
  );
}
