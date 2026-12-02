"use client";

import Link from "next/link";
import { ArrowRight, HelpCircle, MessageSquare, BookOpen, LogIn, LayoutDashboard } from "lucide-react";
import { siteFonts } from "@/lib/fonts";
import { useAuth } from "@/hooks";
import { T } from "@/components/t";

const HELP_LINKS = [
  { href: "/faq", icon: HelpCircle, title: "FAQ", text: "Frequently asked questions and answers" },
  { href: "/contact", icon: MessageSquare, title: "Contact Us", text: "Send a message to our support team" },
  { href: "/courses", icon: BookOpen, title: "Training Materials", text: "Browse courses and start learning" },
];

export default function HelpPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const loggedIn = Boolean(isAuthenticated && user);
  const sessionPending = isLoading && !user;

  return (
    <div className={`${siteFonts} dash min-h-screen bg-[#F1F5FB]`}>
      <section className="bg-[#00329C] text-white">
        <div className="site-wrap py-12 lg:py-20">
          <h1 className="display text-[clamp(44px,6vw,88px)] !leading-none text-white"><T>Help Center</T></h1>
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-white lg:text-xl">
            {sessionPending ? (
              <T>Find answers, get in touch, and access training resources.</T>
            ) : loggedIn ? (
              <T>Find answers, get in touch, or open your dashboard to continue your training.</T>
            ) : (
              <T>Find answers, get in touch, or sign in to access your dashboard and training progress.</T>
            )}
          </p>
        </div>
      </section>

      <section className="site-wrap py-12 lg:py-20">
        <div className="divide-y divide-[#0B1A44]/10 overflow-hidden rounded-2xl bg-white">
          {HELP_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="group flex items-center gap-4 p-6 transition-colors hover:bg-[#E3EAF5] lg:gap-6 lg:p-8">
              <item.icon className="h-6 w-6 shrink-0 text-[#0052CC]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-[#0B1A44] lg:text-2xl"><T>{item.title}</T></h2>
                <p className="mt-1 text-[15px] text-[#3D4A68]"><T>{item.text}</T></p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#0052CC]" aria-hidden="true" />
            </Link>
          ))}
        </div>

        <div className="mt-12 flex min-h-14 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {sessionPending ? (
            <div className="h-14 w-full max-w-xs animate-pulse rounded-lg bg-[#E3EAF5]" aria-busy aria-label="Loading" />
          ) : (
            <>
              <p className="max-w-xl text-[#3D4A68]">
                {loggedIn
                  ? <T>Need your learner tools? Open your dashboard anytime.</T>
                  : <T>Already have an account? Sign in to access your dashboard and help resources.</T>}
              </p>
              <Link
                href={loggedIn ? "/dashboard" : "/login"}
                className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0052CC] px-8 text-lg font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97]"
              >
                {loggedIn ? <LayoutDashboard className="h-5 w-5" aria-hidden="true" /> : <LogIn className="h-5 w-5" aria-hidden="true" />}
                {loggedIn ? <T>Go to dashboard</T> : <T>Sign In</T>}
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
