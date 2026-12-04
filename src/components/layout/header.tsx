"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Menu,
  Users,
  LogOut,
  LayoutDashboard,
  Settings,
  BookOpen,
  Shield,
  Home,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "./logo";
import { useAuth } from "@/hooks/use-auth";
import { useNotifications, useMarkAsRead } from "@/hooks";
import { getInitials } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { LanguageSelector, LanguageSelectorCompact } from "@/components/language-selector";
import { T, useT } from "@/components/t";
import { siteFonts } from "@/lib/fonts";
import { normalizeSearchQuery } from "@/lib/normalize";

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout, isLoggingOut } = useAuth();
  const { data: notificationsResponse } = useNotifications();
  const markAsRead = useMarkAsRead();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const wideSearchRef = useRef<HTMLInputElement>(null);
  const compactSearchRef = useRef<HTMLInputElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const { t } = useT();

  const notifications = notificationsResponse?.data || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = normalizeSearchQuery(searchQuery);
    if (query) {
      router.push(`/courses?search=${encodeURIComponent(query)}`);
      setSearchQuery("");
      setSearchOpen(false);
      setMobileMenuOpen(false);
    }
  };

  useEffect(() => {
    if (searchOpen) compactSearchRef.current?.focus();
  }, [searchOpen]);

  // "/" and Ctrl/Cmd+K focus search, the way most sites and docs do.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isShortcut = (e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey);
      if (!isShortcut || (e.key === "/" && isTypingTarget(e.target))) return;
      e.preventDefault();
      if (window.matchMedia("(min-width: 1536px)").matches) {
        wideSearchRef.current?.focus();
      } else if (window.matchMedia("(min-width: 1024px)").matches) {
        setSearchOpen(true);
        compactSearchRef.current?.focus();
      } else {
        setMobileMenuOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleNotificationClick = (notification: typeof notifications[0]) => {
    if (!notification.isRead) {
      markAsRead.mutate(notification._id);
    }
    if (notification.link) {
      router.push(notification.link);
    }
  };

  const navItems = [
    { label: t("Home"), href: "/", icon: null },
        { label: t("About"), href: "/about", icon: null },
    { label: t("Curriculum"), href: "/courses", icon: BookOpen },
    { label: t("Mentorship"), href: "/live-sessions", icon: Users },
    ...(user?.role === "admin" ? [{ label: t("Admin"), href: "/admin", icon: Shield }] : []),
  ];

  return (
    <header className={cn(siteFonts, "sticky top-0 z-50 w-full bg-[#00329C] text-white")}>
      <div className="site-wrap flex h-[72px] min-w-0 items-center justify-between gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Logo reload variant="light" className="shrink-0 [&>span]:hidden min-[480px]:[&>span]:inline" />
        {/* Desktop Nav, centred; tablet uses the menu */}
        <nav className="hidden shrink-0 items-center gap-2 lg:flex">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="site-nav-link"
                  aria-current={isActive ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
        </nav>

        {/* Right: Search + Actions – show from lg */}
        <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3 lg:justify-self-end">
          {/* Wide screens: the search field itself */}
          <form onSubmit={handleSearch} role="search" className="relative hidden shrink-0 2xl:flex">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white" aria-hidden="true" />
            <Input
              ref={wideSearchRef}
              aria-label={t("Search curriculum...")}
              placeholder={t("Search...")}
              className="h-10 w-[220px] min-w-0 rounded-lg border-0 bg-white/15 pl-9 text-sm text-white shadow-none placeholder:text-white/80 focus-visible:ring-2 focus-visible:ring-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </form>

          {/* Laptops: the centred nav leaves no room for a field, so a search button opens one */}
          <div className="relative hidden lg:block 2xl:hidden">
            <Button
              ref={searchToggleRef}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("Search curriculum...")}
              aria-expanded={searchOpen}
              aria-keyshortcuts="/ Control+K"
              onClick={() => setSearchOpen((open) => !open)}
              className="h-11 w-11 rounded-lg border-0 text-white hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#FFC42E] focus-visible:ring-offset-0"
            >
              <Search className="h-5 w-5" />
            </Button>
            {searchOpen && (
              <form
                onSubmit={handleSearch}
                role="search"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearchOpen(false);
                    searchToggleRef.current?.focus();
                  }
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSearchOpen(false);
                }}
                className="site-menu absolute right-0 top-full mt-2 w-[320px]"
                data-state="open"
              >
                <Search className="absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6780]" aria-hidden="true" />
                <Input
                  ref={compactSearchRef}
                  aria-label={t("Search curriculum...")}
                  placeholder={t("Search curriculum...")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-11 rounded-lg border-0 bg-[#F1F5FB] pl-10 text-base text-[#0B1A44] shadow-none placeholder:text-[#5A6780] focus-visible:ring-2 focus-visible:ring-[#0052CC]"
                />
              </form>
            )}
          </div>

          {/* Language Selector */}
          <LanguageSelector variant="onDark" />

          {isAuthenticated && user ? (
            <>
              {/* Notifications */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={unreadCount > 0 ? `${t("Notifications")}, ${unreadCount} ${t("unread")}` : t("Notifications")}
                    className="relative h-11 w-11 rounded-lg border-0 text-white hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#FFC42E] focus-visible:ring-offset-0"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-[9999px] bg-red-500 ring-2 ring-[#00329C]" aria-hidden="true" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className={cn(siteFonts, "site-menu w-80")}>
                  <DropdownMenuLabel className="flex items-center justify-between p-3">
                    <span className="text-base font-semibold text-[#0B1A44]"><T>Notifications</T></span>
                    {unreadCount > 0 && (
                      <span className="text-xs text-gray-500">{unreadCount} <T>unread</T></span>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-100" />
                  <div className="max-h-[300px] overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.slice(0, 5).map((notification) => (
                        <DropdownMenuItem
                          key={notification._id}
                          className="flex flex-col items-start gap-1 p-3 cursor-pointer rounded-lg hover:bg-gray-50 focus:bg-gray-50 text-gray-900"
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex items-center gap-2 w-full">
                            <p className="text-sm font-medium flex-1 line-clamp-1 text-gray-900">{notification.title}</p>
                            {!notification.isRead && (
                              <span className="h-1.5 w-1.5 rounded-[9999px] bg-primary shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                          </p>
                        </DropdownMenuItem>
                      ))
                    ) : (
                      <div className="p-8 text-center text-sm text-gray-500">
                        <T>No new notifications</T>
                      </div>
                    )}
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("Account menu")}
                  className="group inline-flex h-11 w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#FFC42E]"
                >
                  <Avatar className="h-10 w-10 rounded-full shadow-[0_0_0_2px_rgb(255_255_255/0.35)] transition-shadow duration-150 group-hover:shadow-[0_0_0_2px_#FFC42E] group-data-[state=open]:shadow-[0_0_0_2px_#FFC42E]">
                    <AvatarImage src={user.avatar || undefined} alt="" />
                    <AvatarFallback className="bg-[#FFC42E] text-sm font-semibold text-[#0B1A44]">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className={cn(siteFonts, "site-menu w-72")}>
                  <div className="mb-1 flex items-center gap-3 rounded-xl bg-[#F1F5FB] p-3">
                    <Avatar className="h-11 w-11 shrink-0 rounded-full">
                      <AvatarImage src={user.avatar || undefined} alt="" />
                      <AvatarFallback className="bg-[#00329C] text-sm font-semibold text-white">
                        {getInitials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-[#0B1A44]">{user.name || "User"}</p>
                      <p className="truncate text-sm text-[#3D4A68]">{user.email || ""}</p>
                    </div>
                  </div>
                  <DropdownMenuItem asChild className="site-menu-item">
                    <Link href="/dashboard"><LayoutDashboard aria-hidden="true" /><T>Dashboard</T></Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="site-menu-item">
                    <Link href="/settings"><Settings aria-hidden="true" /><T>Settings</T></Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="mx-2 my-1 bg-black/10" />
                  <DropdownMenuItem
                    onClick={logout}
                    disabled={isLoggingOut}
                    variant="destructive"
                    className="site-menu-item"
                  >
                    <LogOut aria-hidden="true" /><T>Sign out</T>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden items-center gap-2 lg:ml-2 lg:flex">
              <Button asChild variant="ghost" className="h-10 rounded-lg px-3 text-[15px] font-medium text-white/85 hover:text-white transition-[background-color,scale] duration-150 hover:bg-white/10 active:scale-[0.96]">
                <Link href="/login"><T>Sign In</T></Link>
              </Button>
              <Button asChild className="h-10 rounded-lg border-0 bg-[#FFC42E] px-5 text-[15px] font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.96]">
                <Link href="/register"><T>Get Started</T></Link>
              </Button>
            </div>
          )}

          {/* Mobile + Tablet Menu (below lg) */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden h-11 w-11 -mr-2 text-white hover:bg-white/10 hover:text-white shrink-0" aria-label={t("Open menu")}>
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className={cn(siteFonts, "site-sheet w-[320px] max-w-[85vw] border-0 bg-[#00329C] p-0 text-white sm:max-w-[380px] sm:w-[380px]")} onOpenAutoFocus={(e) => e.preventDefault()}>
              <SheetTitle className="sr-only"><T>Menu</T></SheetTitle>
              <div className="flex h-full flex-col">
                <div className="flex h-[72px] shrink-0 items-center px-6">
                  <Logo reload variant="light" className="[&>span]:max-w-[200px] [&>span]:truncate" />
                </div>

                <div className="flex-1 overflow-y-auto px-4 pb-6">
                  <form onSubmit={handleSearch} role="search" className="relative mb-6">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6780]" aria-hidden="true" />
                    <Input
                      aria-label={t("Search curriculum...")}
                      placeholder={t("Search curriculum...")}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-12 rounded-lg border-0 bg-white pl-10 text-base text-[#0B1A44] shadow-none placeholder:text-[#5A6780]"
                    />
                  </form>

                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const Icon = item.icon ?? (item.href === "/" ? Home : Info);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={pathname === item.href ? "page" : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className="dash-nav-link"
                        >
                          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>

                  {!isAuthenticated && (
                    <div className="mt-6 space-y-3">
                      <Link
                        href="/register"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex h-14 items-center justify-center rounded-lg bg-[#FFC42E] px-8 text-lg font-semibold text-[#0B1A44] transition-[background-color,scale] duration-150 hover:bg-[#FFD35C] active:scale-[0.97]"
                      >
                        <T>Start Training</T>
                      </Link>
                      <Link
                        href="/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex h-14 items-center justify-center rounded-lg bg-white/15 px-8 text-lg font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-white/25 active:scale-[0.97]"
                      >
                        <T>Sign In</T>
                      </Link>
                    </div>
                  )}

                  {isAuthenticated && (
                    <div className="mt-6 space-y-1">
                      <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="dash-nav-link !min-h-16">
                        <Avatar className="h-10 w-10 rounded-full">
                          <AvatarImage src={user?.avatar} alt="" />
                          <AvatarFallback className="bg-[#FFC42E] text-[13px] font-semibold text-[#0B1A44]">{getInitials(user?.name || "")}</AvatarFallback>
                        </Avatar>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-white">{user?.name}</span>
                          <span className="block text-[13px] font-normal text-white"><T>My Dashboard</T></span>
                        </span>
                      </Link>
                      <button
                        type="button"
                        disabled={isLoggingOut}
                        onClick={() => {
                          logout();
                          setMobileMenuOpen(false);
                        }}
                        className="dash-nav-link w-full disabled:opacity-60"
                      >
                        <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <T>Sign Out</T>
                      </button>
                    </div>
                  )}

                  <div className="mt-6">
                    <p className="mb-2 px-3 text-[13px] font-medium text-white"><T>Language</T></p>
                    <LanguageSelectorCompact />
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
