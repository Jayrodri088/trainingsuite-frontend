"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Award,
  Bell,
  Settings,
  Calendar,
  MessageSquare,
  HelpCircle,
  ChevronLeft,
  Megaphone,
  Home,
  MessageCircleQuestion,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Logo } from "./logo";
import { useAuth } from "@/hooks/use-auth";
import { useT } from "@/components/t";

const sidebarItems = [
  {
    title: "Navigation",
    items: [
      { label: "Home", href: "/", icon: Home },
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Training",
    items: [
      { label: "My Training", href: "/my-courses", icon: BookOpen },
      { label: "Certificates", href: "/certificates", icon: Award },
      { label: "Live Sessions", href: "/live-sessions", icon: Calendar },
    ],
  },
  {
    title: "Community",
    items: [
      { label: "Community", href: "/forums", icon: MessageSquare },
      { label: "Ask Pastor Chris", href: "/ask-pastor-chris", icon: MessageCircleQuestion },
      { label: "Announcements", href: "/announcements", icon: Megaphone },
      { label: "Notifications", href: "/notifications", icon: Bell },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help", href: "/help", icon: HelpCircle },
    ],
  },
];

interface DashboardSidebarProps {
  collapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
  className?: string;
}

export function DashboardSidebar({ collapsed = false, onCollapse, className }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useT();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-dvh bg-[#00329C] transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-[280px]",
        className
      )}
    >
      <div className="flex h-full flex-col">
        <div className={cn("flex h-16 items-center justify-between", collapsed ? "px-4" : "px-6")}>
          <Logo iconOnly={collapsed} variant="light" className={collapsed ? "hidden" : undefined} />
          {onCollapse && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
              aria-expanded={!collapsed}
              className="hidden h-10 w-10 shrink-0 rounded-lg text-white hover:bg-white/10 hover:text-white lg:flex"
              onClick={() => onCollapse(!collapsed)}
            >
              <ChevronLeft className={cn("h-4 w-4 transition-transform duration-200", collapsed && "rotate-180")} />
            </Button>
          )}
        </div>

        {/* Navigation */}
        <nav className={cn("flex-1 overflow-y-auto py-4", collapsed ? "px-3" : "px-4")}>
          <div className="space-y-6">
            {sidebarItems.map((section) => (
              <div key={section.title}>
                {!collapsed && (
                  <p className="mb-2 px-3 text-[13px] font-medium text-white/70">
                    {t(section.title)}
                  </p>
                )}
                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
                    const Icon = item.icon;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          aria-label={collapsed ? t(item.label) : undefined}
                          className={cn("dash-nav-link", collapsed && "justify-center px-0")}
                          title={collapsed ? t(item.label) : undefined}
                        >
                          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                          {!collapsed && <span>{t(item.label)}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        {user && !collapsed && (
          <div className="flex items-center gap-3 px-6 py-4">
            <Avatar className="h-10 w-10 rounded-full">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="bg-[#FFC42E] text-[13px] font-semibold text-[#0B1A44]">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-[13px] text-white/70">{user.email}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
