"use client";

import { WordmarkShader } from "@/components/layout/wordmark-shader";
import { useState } from "react";
import {
  Search,
  HelpCircle,
  BookOpen,
  User,
  Award,
  Video,
  MessageSquare,
  BarChart,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { T, useT } from "@/components/t";
import { siteFonts } from "@/lib/fonts";

const categories = [
  { id: "getting-started", label: "Getting Started", icon: BookOpen },
  { id: "account", label: "Account & Profile", icon: User },
  { id: "courses", label: "Courses & Learning", icon: Video },
  { id: "progress", label: "Progress & Tracking", icon: BarChart },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "technical", label: "Technical Issues", icon: HelpCircle },
];

const faqs = [
  {
    category: "getting-started",
    question: "How do I create an account?",
    answer: "Creating an account is easy! Click the 'Sign Up' button at the top of the page, enter your email address and create a password. You can also sign up using your Google account for faster registration.",
  },
  {
    category: "getting-started",
    question: "Is Training Suite free to use?",
    answer: "Some courses are free and others require purchase. Free courses can be started right away after sign-up; paid courses require a one-time payment before you get access. Course pages show whether a course is free or paid.",
  },
  {
    category: "getting-started",
    question: "How do I enroll in a course?",
    answer: "Go to the course page and click 'Start Training' (free courses) or complete the purchase flow (paid courses). Once enrolled, you have access to all course materials.",
  },
  {
    category: "getting-started",
    question: "Do I need any special software to take courses?",
    answer: "No special software is required. All you need is a modern web browser (Chrome, Firefox, Safari, or Edge) and an internet connection. Our platform works on desktop, tablet, and mobile devices.",
  },
  {
    category: "account",
    question: "How do I reset my password?",
    answer: "Click on 'Forgot Password' on the login page and enter your email address. We'll send you a password reset link that's valid for 24 hours. Follow the link to create a new password.",
  },
  {
    category: "account",
    question: "Can I change my email address?",
    answer: "No. Your email address cannot be changed after registration. It is used to sign in and is tied to your account, enrollments, and certificates. If you need to use a different email, you would need to create a new account.",
  },
  {
    category: "account",
    question: "How do I update my profile information?",
    answer: "Go to Settings > Profile to update your name, avatar, and other profile information. Changes are saved automatically.",
  },
  {
    category: "account",
    question: "How do I delete my account?",
    answer: "To delete your account, go to Settings > Account and scroll to the bottom to find the 'Delete Account' option. Please note that this action is irreversible and you'll lose access to all your progress and certificates.",
  },
  {
    category: "courses",
    question: "How long do I have access to a course?",
    answer: "Once you enroll in a course, you have lifetime access to all course materials. You can learn at your own pace without any time limits.",
  },
  {
    category: "courses",
    question: "Can I download course materials?",
    answer: "Yes, you can download supplementary materials like PDFs, worksheets, and documents if provided by the instructor. Video content is available for streaming only.",
  },
  {
    category: "courses",
    question: "Can I access courses on mobile devices?",
    answer: "Yes! Training Suite is fully responsive and works on all devices. You can access your courses from your smartphone, tablet, or computer.",
  },
  {
    category: "courses",
    question: "How do I leave a review for a course?",
    answer: "You must be enrolled in a course to leave a review. Go to the course page, navigate to the Reviews tab, and submit your rating and feedback. Your review helps other learners make informed decisions.",
  },
  {
    category: "progress",
    question: "How is my progress tracked?",
    answer: "Your progress is automatically tracked as you complete lessons. Each lesson you finish contributes to your overall course completion percentage, which is displayed on your dashboard and course page.",
  },
  {
    category: "progress",
    question: "Can I resume where I left off?",
    answer: "Yes! Your progress is saved automatically. When you return to a course, you can continue from exactly where you left off. Use the 'Continue Learning' button to jump back in.",
  },
  {
    category: "progress",
    question: "How do I mark a lesson as complete?",
    answer: "Lessons are marked as complete when you finish watching the video or reading the content. Click the 'Mark as Complete' button at the end of each lesson to track your progress.",
  },
  {
    category: "progress",
    question: "Where can I see all my enrolled courses?",
    answer: "You can view all your enrolled courses on your Dashboard. It shows your active courses, progress, and recently accessed materials.",
  },
  {
    category: "certificates",
    question: "How do I earn a certificate?",
    answer: "To earn a certificate, you must complete all lessons in a course (100% progress). Once completed, your certificate will be automatically generated and available for download.",
  },
  {
    category: "certificates",
    question: "How do I download my certificate?",
    answer: "Go to your Certificates page from the dashboard. Find the certificate you want and click the 'Download' button to get a PDF copy of your certificate.",
  },
  {
    category: "certificates",
    question: "Can I share my certificates on social media?",
    answer: "Yes! Each certificate has sharing options for LinkedIn, Twitter, and Facebook. You can also copy the certificate link to share anywhere.",
  },
  {
    category: "certificates",
    question: "Do certificates expire?",
    answer: "No, our certificates do not expire. Once earned, your certificate is yours forever and can be accessed from your profile at any time.",
  },
  {
    category: "certificates",
    question: "Can I verify a certificate?",
    answer: "Yes, each certificate has a unique certificate number that can be verified. Share your certificate link or number with anyone who needs to verify your completion.",
  },
  {
    category: "technical",
    question: "Why can't I play videos?",
    answer: "If you're having trouble playing videos, try clearing your browser cache, disabling browser extensions, or using a different browser. Make sure your internet connection is stable. If the issue persists, contact our support team.",
  },
  {
    category: "technical",
    question: "The website is loading slowly. What should I do?",
    answer: "Try refreshing the page, clearing your browser cache, or using a different browser. Check your internet connection speed. If the problem continues, it might be a temporary server issue - please try again in a few minutes.",
  },
  {
    category: "technical",
    question: "My progress isn't saving. What should I do?",
    answer: "Make sure you're logged in and have a stable internet connection. Try refreshing the page. If the issue persists, try logging out and back in, or contact our support team.",
  },
  {
    category: "technical",
    question: "How do I report a bug or issue?",
    answer: "You can report bugs through our contact form or by emailing support. Please include details about the issue, your browser/device, and screenshots if possible to help us resolve it quickly.",
  },
];

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const { t } = useT();

  const filteredFaqs = faqs.filter((faq) => {
    const matchesSearch =
      searchQuery === "" ||
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      !activeCategory || faq.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className={`${siteFonts} dash min-h-screen bg-[#F1F5FB]`}>
      <section className="bg-[#00329C] text-white">
        <div className="site-wrap py-12 lg:py-20">
          <WordmarkShader as="h1" text={t("Frequently Asked Questions")} className="display text-[clamp(44px,6vw,88px)] !leading-none text-white" />
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-white lg:text-xl">
            <T>Find answers to common questions about the portal. Can&apos;t find what you&apos;re looking for? Contact our support team.</T>
          </p>
          <div className="relative mt-8 max-w-xl">
            <Search className="absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-[#5A6780]" aria-hidden="true" />
            <Input
              aria-label={t("Search for answers...")}
              placeholder={t("Search for answers...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-14 rounded-lg pl-12 text-base"
            />
          </div>
        </div>
      </section>

      <section className="site-wrap grid gap-8 py-12 lg:grid-cols-[280px_1fr] lg:gap-12 lg:py-20">
        <nav aria-label={t("All Topics")} className="flex flex-wrap gap-2 self-start lg:flex-col">
          <button
            type="button"
            aria-pressed={activeCategory === null}
            onClick={() => setActiveCategory(null)}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-4 text-[15px] font-medium transition-colors ${activeCategory === null ? "bg-[#0052CC] text-white" : "text-[#0B1A44] hover:bg-[#E3EAF5]"}`}
          >
            <T>All Topics</T>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={activeCategory === cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-4 text-[15px] font-medium transition-colors ${activeCategory === cat.id ? "bg-[#0052CC] text-white" : "text-[#0B1A44] hover:bg-[#E3EAF5]"}`}
            >
              <cat.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {t(cat.label)}
            </button>
          ))}
        </nav>
        <div className="min-w-0">
            {filteredFaqs.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <HelpCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium"><T>No results found</T></h3>
                  <p className="text-muted-foreground mt-1">
                    <T>Try adjusting your search or browse all categories</T>
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory(null);
                    }}
                  >
                    <T>Clear filters</T>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Accordion type="single" collapsible className="space-y-3">
                {filteredFaqs.map((faq, index) => (
                  <AccordionItem
                    key={index}
                    value={`item-${index}`}
                    className="px-6"
                  >
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="text-base font-semibold text-[#0B1A44]">{t(faq.question)}</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-[15px] leading-relaxed text-[#3D4A68]">
                      {t(faq.answer)}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
        </div>
      </section>

      <section className="bg-[#0052CC] text-white">
        <div className="site-wrap flex flex-col gap-6 py-16 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:py-24">
          <div className="max-w-2xl">
            <h2 className="display mb-4 text-[clamp(36px,4.4vw,64px)] text-white"><T>Still have questions?</T></h2>
            <p className="text-lg leading-relaxed text-white">
              <T>Can&apos;t find the answer you&apos;re looking for? Our support team is here to help.</T>
            </p>
          </div>
          <Link href="/contact" className="inline-flex h-14 shrink-0 items-center justify-center rounded-lg bg-[#FFC42E] px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]">
            <T>Contact Support</T>
          </Link>
        </div>
      </section>
    </div>
  );
}
