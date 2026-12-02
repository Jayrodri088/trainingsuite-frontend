"use client";

import { WordmarkShader } from "@/components/layout/wordmark-shader";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks";
import { T, usePageTranslation, useT } from "@/components/t";
import { siteFonts } from "@/lib/fonts";

const PARAGRAPH_ONE = "A specially trained workforce of the Rhapsody Global Network, equipped to propagate the gospel in this terminal generation till the last lost soul is brought in.";
const PARAGRAPH_TWO = "This site will inspire, edify and equip you better as a Rhapsody Ambassador; you will improve personally, Excel as a Rhapsody Missionary and become a leading force in the organization of Rhapsody End-Time Teaching Crusades.";

const INFO_ITEMS = [
  { title: "HD Video Lessons", body: "On-demand high-definition content from senior leadership.", image: "/Images/course-1.png", contain: false },
  { title: "Live Mentorship", body: "Join weekly prayer sessions", image: "/Images/pastor-c.jpg", contain: false },
  { title: "Official Certification", body: "Recognized validation of completed ministry training.", image: "/Images/certificate 1.png", contain: true },
  { title: "Join in the $1 Race to The Last Man Campaign", body: "Partner with a minimum of $1 as we reach the ends of the earth with the gospel.", image: "/Images/race-last-man.png", contain: false, href: "https://rimpartnership.org" },
];

const leadership = [
  {
    image: "/Images/Pastor.webp",
    name: "Rev. Dr. Chris Oyakhilome D.Sc., D.D.",
    titleKey: "President, LoveWorld Inc. & Author, Rhapsody of Realities",
    bioKey: "Through an anointed ministry spanning over 30 years, Pastor, teacher, healing minister, television host, and best-selling author Rev. Dr. Chris Oyakhilome Dsc. DSc DD. has helped millions experience a victorious and purposeful life in God's word. He is the author of the best-seller Rhapsody of Realities, the number one daily devotional around the world. Several millions of copies of the best-selling daily devotional and Bible-study guide have been distributed in over 8123 languages of the world including Afrikaans, Arabic, Cantonese, Croatian, Dutch, English, Finnish, French, German, Hindi, Icelandic, Italian, Mandarin, Myanmar, Portuguese, Russian, Spanish, Swahili…and still counting! New languages are added regularly, making the devotional accessible to many more in different parts of the globe, thus bringing the richness of God's Word into their lives. Little wonder the devotional, oftentimes, is referred to as the \"Messenger Angel\"",
  },
  {
    image: "/Images/CEO.webp",
    name: "Pastor Yemisi Kudehinbu",
    titleKey: "Director, Rhapsody of Realities & Zonal Director, Christ Embassy Lagos Virtual Zone",
    bioKey: "Pastor Yemisi Kudehinbu serves as the Director of Rhapsody of Realities, the best-selling daily devotional that has transformed lives across the globe. She also serves as Zonal Director of Christ Embassy Lagos Virtual Zone (CELVZ) and Director of Loveworld Publications. Pastor Yemisi is a recognized leader within the LoveWorld ministry, having been awarded the Partners' Department of the Year Award for Rhapsody of Realities. She drives the vision of Rhapsody Omega Force, ensuring ministers across the globe have access to a structured curriculum, live mentorship to equip them for the next level of impact.",
  },
];

const ABOUT_PREFETCH_TEXTS: string[] = [
  "Rhapsody Omega Force",
  `A specially trained workforce of the Rhapsody Global Network, equipped to propagate the gospel in this terminal generation till the last lost soul is brought in.

This site will inspire, edify and equip you better as a Rhapsody Ambassador; you will improve personally, Excel as a Rhapsody Missionary and become a leading force in the organization of Rhapsody End-Time Teaching Crusades.`,
  PARAGRAPH_ONE,
  PARAGRAPH_TWO,
  "Explore Courses",
  "Join Mentorship",
  "What Rhapsody Omega Force Is About",
  "Rhapsody Omega Force is a specially trained workforce of the Rhapsody Global Network. These individuals are consistently trained to carry out specific missionary assignments with precision — using the Rhapsody of Realities — as we intensify our search for the last lost soul. At the core of the training is organizing Rhapsody End-Time Teaching Crusades in cities across the globe, alongside door-to-door evangelism, church planting, prevailing prayer, and strategic city transformation. The platform also offers weekly prayer sessions, field report uploads, ministry program participation, and the Ask Pastor Chris dashboard for direct mentorship.",
  "Our Mission",
  "The site offers a variety of mission-focused courses — including organizing Rhapsody End-Time Teaching Crusades in your city, door-to-door evangelism, church planting, winning through prevailing prayer, discipleship, and Christianizing your city using Rhapsody of Realities strategically.",
  "Beyond training, the platform enables ministers to participate in ministry programs with Pastor Chris, upload testimonies, field reports and footage from their countries, and access the exclusive Ask Pastor Chris dashboard for life and ministry guidance.",
  "Start Learning",
  "Leadership",
  "Read full bio",
  "Show less",
  "Behind Rhapsody Omega Force is the excellent leadership of those committed to equipping ministers for global impact. Meet the people driving this vision.",
  "Continue Your Learning Journey",
  "Ready to Start Learning?",
  "Continue your missionary training and stay equipped for precision gospel work with Rhapsody Omega Force.",
  "Join the Rhapsody Omega Force workforce. Browse our courses and begin your missionary training today.",
  "Browse Courses",
  "Register Now",
  // Same feature cards as home (InfoGrid variant="homepage")
  "HD Video Lessons",
  "On-demand high-definition content from senior leadership.",
  "Live Mentorship",
  "Join weekly prayer sessions",
  "Official Certification",
  "Recognized validation of completed ministry training.",
  ...leadership.flatMap((p) => [p.titleKey, p.bioKey]),
];

function LeaderCard({ person }: { person: (typeof leadership)[number] }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const bioId = `bio-${person.image.replace(/\W/g, "")}`;
  return (
    <article className="flex flex-col rounded-2xl bg-[linear-gradient(180deg,rgb(255_255_255/0.08),rgb(255_255_255/0.02)_60%)] p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.14),inset_0_0_0_1px_rgb(255_255_255/0.06),0_24px_48px_rgb(0_12_48/0.25)] lg:p-8">
      <div className="mb-6 flex items-center gap-5">
        <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl lg:h-32 lg:w-28">
          <Image src={person.image} alt={person.name} fill sizes="112px" className="object-cover object-top" />
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-semibold leading-tight tracking-[-0.02em] text-white [font-family:inherit] lg:text-2xl">{person.name}</h3>
          <p className="mt-2 text-sm font-medium leading-snug text-[#FFC42E]">{t(person.titleKey)}</p>
        </div>
      </div>
      <p id={bioId} className={`text-base leading-relaxed text-white/80 ${open ? "" : "line-clamp-5"}`}>{t(person.bioKey)}</p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bioId}
        onClick={() => setOpen((v) => !v)}
        className="mt-4 inline-flex min-h-11 items-center self-start text-[15px] font-semibold text-white underline decoration-white/30 underline-offset-4 transition-colors duration-150 hover:decoration-[#FFC42E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC42E]"
      >
        {open ? t("Show less") : t("Read full bio")}
      </button>
    </article>
  );
}

export default function AboutPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useT();
  usePageTranslation(ABOUT_PREFETCH_TEXTS);

  return (
    <div className={`${siteFonts} w-full overflow-x-clip bg-white`}>
      <section className="bg-[#00329C] text-white">
        <div className="site-wrap grid grid-cols-1 gap-10 pb-16 pt-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-16 lg:pb-24 lg:pt-24">
          <WordmarkShader as="h1" text={t("Rhapsody Omega Force")} className="display text-[clamp(48px,6.6vw,104px)] !leading-[0.95] text-white" />
          <div className="lg:pt-4">
            <p className="text-lg leading-relaxed text-white lg:text-xl">{t(PARAGRAPH_ONE)}</p>
            <p className="mt-4 text-base leading-relaxed text-white/75">{t(PARAGRAPH_TWO)}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/courses" className="inline-flex h-12 items-center justify-center rounded-lg bg-[#FFC42E] px-6 text-base font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]"><T>Explore Courses</T></Link>
              <Link href="/live-sessions" className="inline-flex h-12 items-center justify-center rounded-lg bg-white/10 px-6 text-base font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-white/20 active:scale-[0.97]"><T>Join Mentorship</T></Link>
            </div>
          </div>
        </div>
        <div className="relative aspect-[4/3] w-full sm:aspect-[21/9]">
          <Image src="/Images/crusade-crowd.webp" alt="" fill priority sizes="100vw" className="object-cover object-[50%_80%]" />
        </div>
      </section>

      <section className="bg-white py-20 lg:py-28">
        <div className="site-wrap grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-16">
          <h2 className="pt-2 text-base font-semibold tracking-normal text-[#0052CC] [font-family:inherit]"><T>Our Mission</T></h2>
          <div className="min-w-0">
            <p className="max-w-[26ch] text-[clamp(28px,3.4vw,48px)] font-medium leading-[1.15] tracking-[-0.025em] text-[#0B1A44]">
              <T>To raise a workforce united in spirit, faith and purpose, trained and equipped to locate and save</T>{" "}
              <span className="text-[#0052CC]"><T>the last lost soul</T></span>
              <T>, thereby wrapping up the church age in glory and victory.</T>
            </p>
            <Link href="/courses" className="mt-10 inline-flex h-12 items-center justify-center rounded-lg bg-[#0052CC] px-6 text-base font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97]"><T>Start Learning</T></Link>
          </div>
        </div>
      </section>

      <section className="bg-[#F1F5FB] py-16 lg:py-24">
        <div className="site-wrap grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {INFO_ITEMS.map((item) => {
            const content = (
              <>
                <span className={`relative block aspect-[4/3] overflow-hidden ${item.contain ? "bg-[#F1F5FB]" : ""}`}>
                  <Image src={item.image} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px" className={item.contain ? "object-contain p-10" : "object-cover object-[50%_35%]"} />
                </span>
                <span className="flex flex-1 flex-col gap-2 p-5">
                  <span className="flex items-start justify-between gap-3 text-lg font-semibold leading-snug tracking-[-0.015em] text-[#0B1A44]">
                    {t(item.title)}
                    {item.href && <span className="arrow-chip mt-0.5" aria-hidden="true"><ArrowRight /></span>}
                  </span>
                  <span className="block text-[15px] leading-relaxed text-[#3D4A68]">{t(item.body)}</span>
                </span>
              </>
            );
            const card = "flex flex-col overflow-hidden rounded-2xl bg-white";
            return item.href ? (
              <a key={item.title} href={item.href} target="_blank" rel="noopener noreferrer" className={`group ${card} transition-colors duration-150 hover:bg-[#FBFCFE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]`}>{content}</a>
            ) : (
              <div key={item.title} className={card}>{content}</div>
            );
          })}
        </div>
      </section>

      <section className="bg-[#00329C] py-16 text-white lg:py-24">
        <div className="site-wrap">
          <div className="mb-12 grid grid-cols-1 gap-6 lg:mb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end lg:gap-16">
            <h2 className="display text-[clamp(36px,4.4vw,64px)] text-white"><T>Leadership</T></h2>
            <p className="max-w-[56ch] text-lg leading-relaxed text-white/80">
              <T>Behind Rhapsody Omega Force is the excellent leadership of those committed to equipping ministers for global impact. Meet the people driving this vision.</T>
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
            {leadership.map((person) => (
              <LeaderCard key={person.name} person={person} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-24">
        <div className="site-wrap">
          <div className="flex flex-col gap-8 rounded-3xl bg-[#FFC42E] p-8 text-[#0B1A44] sm:p-12 lg:flex-row lg:items-end lg:justify-between lg:gap-16 lg:p-16">
            <div className="max-w-2xl">
              <h2 className="display mb-4 text-[clamp(32px,3.8vw,56px)] text-[#0B1A44]">
                {isAuthenticated ? <T>Continue Your Learning Journey</T> : <T>Ready to Start Learning?</T>}
              </h2>
              <p className="text-lg leading-relaxed text-[#0B1A44]/80">
                {isAuthenticated
                  ? <T>Continue your missionary training and stay equipped for precision gospel work with Rhapsody Omega Force.</T>
                  : <T>Join the Rhapsody Omega Force workforce. Browse our courses and begin your missionary training today.</T>}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-center">
              <Link
                href={isAuthenticated ? "/courses" : "/register"}
                className="inline-flex h-12 items-center justify-center rounded-lg bg-[#0B1A44] px-6 text-base font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#00329C] active:scale-[0.97]"
              >
                {isAuthenticated ? <T>Browse Courses</T> : <T>Register Now</T>}
              </Link>
              {!isAuthenticated && (
                <Link href="/courses" className="inline-flex min-h-11 items-center justify-center text-base font-semibold text-[#0B1A44] underline decoration-[#0B1A44]/30 underline-offset-4 transition-colors duration-150 hover:decoration-[#0B1A44]">
                  <T>Browse Courses</T>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
