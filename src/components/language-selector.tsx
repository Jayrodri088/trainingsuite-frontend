"use client";

import { siteFonts } from "@/lib/fonts";
import { useTranslation } from '@/contexts/translation-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Globe, Check, Loader2, ChevronDown } from 'lucide-react';

export function LanguageSelector({ variant = "default" }: { variant?: "default" | "onDark" }) {
  const { language, setLanguage, supportedLanguages, isTranslating } = useTranslation();
  
  const currentLang = supportedLanguages.find(l => l.code === language);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "onDark" ? (
          <button
            type="button"
            aria-label={`Language: ${currentLang?.name || "English"}`}
            className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 pl-3 pr-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/45 data-[state=open]:bg-white/[0.16]"
          >
            {isTranslating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Globe className="h-4 w-4 text-white/80" aria-hidden="true" />}
            <span>{currentLang?.code.toUpperCase() || "EN"}</span>
            <ChevronDown className="h-3.5 w-3.5 text-white/70 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden="true" />
          </button>
        ) : (
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 [&_svg]:text-gray-600 [&_svg]:hover:text-gray-900"
        >
          {isTranslating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Globe className="h-4 w-4" />
          )}
          <span className="hidden sm:inline font-medium">{currentLang?.name || 'English'}</span>
          <span className="sm:hidden font-medium">{currentLang?.code.toUpperCase() || 'EN'}</span>
        </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className={`${siteFonts} site-menu max-h-80 w-52 overflow-y-auto`}>
        {supportedLanguages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className="site-menu-item justify-between"
          >
            <span className="flex items-center gap-2">
              <span>{lang.flag}</span>
              <span>{lang.name}</span>
            </span>
            {language === lang.code && (
              <Check className="!text-[#0052CC]" aria-hidden="true" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Compact version for mobile/footer
export function LanguageSelectorCompact() {
  const { language, setLanguage, supportedLanguages, isTranslating } = useTranslation();

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Language"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="h-12 w-full rounded-lg bg-white px-3 text-base text-[#0B1A44] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC42E]"
      >
        {supportedLanguages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>
      {isTranslating && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-white" aria-hidden="true" />}
    </div>
  );
}
