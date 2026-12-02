"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FolderTree,
  BarChart3,
  Settings,
  Network,
  Bell,
  ChevronLeft,
  ChevronRight,
  Shield,
  MessageSquare,
  Megaphone,
  LogOut,
  PlusCircle,
  Video,
  GraduationCap,
  Menu,
  X,
  MessageCircleQuestion,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth, useNotifications, useMarkAsRead } from "@/hooks";
import { getInitials, cn } from "@/lib/utils";
import { siteFonts } from "@/lib/fonts";
import { formatDistanceToNow } from "date-fns";

const adminNavSections = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
      },
      {
        label: "Analytics",
        href: "/admin/analytics",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "Content",
    items: [
      {
        label: "Courses",
        href: "/admin/courses",
        icon: BookOpen,
      },
      {
        label: "Create Course",
        href: "/admin/courses/new",
        icon: PlusCircle,
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: FolderTree,
      },
      {
        label: "Live Sessions",
        href: "/admin/live-sessions",
        icon: Video,
      },
      {
        label: "Discussions",
        href: "/admin/discussions",
        icon: MessageSquare,
      },
    ],
  },
  {
    title: "Users",
    items: [
      {
        label: "All Users",
        href: "/admin/users",
        icon: Users,
      },
      {
        label: "Students",
        href: "/admin/students",
        icon: GraduationCap,
      },
    ],
  },
  {
    title: "Platform",
    items: [
      {
        label: "Announcements",
        href: "/admin/announcements",
        icon: Megaphone,
      },
      {
        label: "Ask Pastor Chris",
        href: "/admin/ask-pastor-chris",
        icon: MessageCircleQuestion,
      },
      {
        label: "Settings",
        href: "/admin/settings",
        icon: Settings,
      },
      {
        label: "Networks",
        href: "/admin/networks",
        icon: Network,
      },
    ],
  },
];

/** Sidebar active state: avoid /admin/courses matching /admin/courses/new (both would highlight). */
function isAdminNavItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/admin") {
    return pathname === "/admin";
  }
  if (href === "/admin/courses/new") {
    return pathname === "/admin/courses/new" || pathname.startsWith("/admin/courses/new/");
  }
  if (href === "/admin/courses") {
    if (!pathname.startsWith("/admin/courses")) return false;
    if (pathname === "/admin/courses/new" || pathname.startsWith("/admin/courses/new/")) return false;
    return true;
  }
  return href !== "/admin" && pathname.startsWith(`${href}/`);
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, ...auth } = useAuth();
  const { data: notificationsResponse } = useNotifications();
  const markAsRead = useMarkAsRead();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Restrict admin area to admin role only (no portal payment required for admins)
  const isLoading = auth.isLoading;
  const isAuthenticated = auth.isAuthenticated;
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login?redirect=" + encodeURIComponent(pathname || "/admin"));
      return;
    }
    if (user && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, user, router, pathname]);

  // Close mobile menu when route changes (e.g. after navigation)
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  if (!isLoading && (!isAuthenticated || user?.role !== "admin")) {
    return null;
  }

  const notifications = notificationsResponse?.data || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleNotificationClick = (notification: typeof notifications[0]) => {
    if (!notification.isRead) {
      markAsRead.mutate(notification._id);
    }
    if (notification.link) {
      router.push(notification.link);
    }
  };

  return (
    <div className={cn(siteFonts, "dash min-h-screen bg-[#F1F5FB] text-[#0B1A44]")}>
      {/* Mobile backdrop */}
      <button
        type="button"
        aria-label="Close menu"
        onClick={() => setMobileMenuOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-[#0B1A44]/60 transition-opacity duration-200 lg:hidden",
          mobileMenuOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-40 flex h-dvh flex-col bg-[#00329C] text-white transition-[width,translate] duration-200",
          "w-[280px] lg:w-[72px]",
          !collapsed && "lg:w-[280px]",
          "translate-x-0",
          !mobileMenuOpen && "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-4">
          <Link href="/admin" className="flex items-center gap-3 min-w-0" onClick={() => setMobileMenuOpen(false)}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFC42E]">
              <Shield className="h-4 w-4 text-[#0B1A44]" aria-hidden="true" />
            </div>
            <span className={cn("truncate text-base font-semibold text-white", (collapsed && !mobileMenuOpen) && "hidden")}>
              Admin Panel
            </span>
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(false)}
              className="h-11 w-11 rounded-lg text-white hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className="hidden h-10 w-10 rounded-lg text-white hover:bg-white/10 hover:text-white lg:flex"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <div className="space-y-6">
            {adminNavSections.map((section) => (
              <div key={section.title}>
                {(!collapsed || mobileMenuOpen) && (
                  <h3 className="mb-2 px-3 text-[13px] font-medium text-white/70">
                    {section.title}
                  </h3>
                )}
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = isAdminNavItemActive(pathname, item.href);
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn("dash-nav-link", (collapsed && !mobileMenuOpen) && "justify-center px-0")}
                        aria-current={isActive ? "page" : undefined}
                        aria-label={(collapsed && !mobileMenuOpen) ? item.label : undefined}
                        title={(collapsed && !mobileMenuOpen) ? item.label : undefined}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        {(!collapsed || mobileMenuOpen) && <span>{item.label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {/* User Section */}
        <div className="shrink-0 p-4">
          {(collapsed && !mobileMenuOpen) ? (
            <div className="flex justify-center">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-[#FFC42E] text-[13px] font-semibold text-[#0B1A44]">
                  {getInitials(user?.name || "AD")}
                </AvatarFallback>
              </Avatar>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-2">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-[#FFC42E] text-[13px] font-semibold text-[#0B1A44]">
                  {getInitials(user?.name || "AD")}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                <p className="truncate text-[13px] text-white/70">{user?.email}</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className={cn("flex min-h-screen flex-col transition-[margin] duration-200", "ml-0", collapsed ? "lg:ml-[72px]" : "lg:ml-[280px]")}>
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-white px-4 sm:px-8 lg:px-12">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              className="h-11 w-11 shrink-0 rounded-lg text-[#0B1A44] hover:bg-[#F1F5FB] hover:text-[#0B1A44] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="truncate text-lg font-bold text-[#0B1A44]">
              {adminNavSections
                .flatMap((section) => section.items)
                .filter((item) => isAdminNavItemActive(pathname, item.href))
                .sort((a, b) => b.href.length - a.href.length)[0]?.label || "Dashboard"}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-lg px-4 text-sm font-medium"
            >
              <Link href="/">
                <Home className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Back to Site</span>
              </Link>
            </Button>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-11 w-11 rounded-lg text-[#0B1A44] hover:bg-[#F1F5FB] hover:text-[#0B1A44]" aria-label="Notifications">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="dot-pop absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#0052CC] ring-2 ring-white" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className={cn(siteFonts, "site-menu w-80")}>
                <DropdownMenuLabel className="flex items-center justify-between p-4 pb-2 font-sans">
                  <span className="font-bold text-[#0B1A44]">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-xs text-[#5A6780]">{unreadCount} unread</span>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="max-h-[300px] overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.slice(0, 5).map((notification) => (
                      <DropdownMenuItem
                        key={notification._id}
                        className="site-menu-item flex-col items-start gap-1"
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-center gap-2 w-full">
                          <p className="text-sm font-medium flex-1 line-clamp-1">{notification.title}</p>
                          {!notification.isRead && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#0052CC] shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-[#3D4A68] line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-xs text-[#5A6780] mt-1">
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </p>
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <div className="p-8 text-center text-sm font-sans text-[#5A6780]">
                      No new notifications
                    </div>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex h-11 items-center gap-2 rounded-lg px-2 hover:bg-[#F1F5FB] hover:text-[#0B1A44]">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.avatar} />
                    <AvatarFallback className="bg-[#0052CC] text-[13px] font-semibold text-white">
                      {getInitials(user?.name || "AD")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline-block text-sm font-sans font-medium text-[#0B1A44]">
                    Admin
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={8} className={cn(siteFonts, "site-menu w-72")}>
                <DropdownMenuLabel className="p-4 pb-2">
                  <div className="flex flex-col space-y-1">
                    <span className="font-semibold text-[#0B1A44] leading-none">{user?.name}</span>
                    <span className="text-xs text-[#5A6780] font-normal leading-none">
                      {user?.email}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="site-menu-item">
                  <Link href="/dashboard">
                    <LayoutDashboard aria-hidden="true" />
                    User Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="site-menu-item">
                  <Link href="/admin/settings">
                    <Settings aria-hidden="true" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  variant="destructive"
                  className="site-menu-item"
                >
                  <LogOut aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
