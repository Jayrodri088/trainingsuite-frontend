import Link from "next/link";
import { Header } from "@/components/layout/header";
import { siteFonts } from "@/lib/fonts";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className={`${siteFonts} flex-1 bg-[#00329C] text-white`}>
        <div className="site-wrap py-16 lg:py-24">
          <h1 className="display text-[clamp(44px,6vw,88px)] !leading-none text-white">Page not found</h1>
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-white">
            This page doesn&apos;t exist or has moved.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex h-14 items-center justify-center rounded-lg bg-[#FFC42E] px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]"
          >
            Back to home
          </Link>
        </div>
      </main>
    </div>
  );
}
