"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  User,
  Settings,
  LogOut,
  BookOpen,
  Award,
  Home,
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
import { useAuth } from "@/hooks/use-auth";
import { useNotifications, useMarkAsRead } from "@/hooks";
import { cn, getInitials } from "@/lib/utils";
import { siteFonts } from "@/lib/fonts";
import { formatDistanceToNow } from "date-fns";
import { LanguageSelector } from "@/components/language-selector";
import { T, useT } from "@/components/t";

interface DashboardHeaderProps {
  onMenuClick?: () => void;
}

export function DashboardHeader({ onMenuClick }: DashboardHeaderProps) {
  const router = useRouter();
  const { user, logout, isLoggingOut } = useAuth();
  const { data: notificationsResponse } = useNotifications();
  const markAsRead = useMarkAsRead();
  const [searchQuery, setSearchQuery] = useState("");
  const { t } = useT();

  const notifications = notificationsResponse?.data || [];
  const unreadCount =
    typeof notificationsResponse?.unreadCount === "number"
      ? notificationsResponse.unreadCount
      : notifications.filter((n) => !n.isRead).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/courses?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const handleNotificationClick = (notification: typeof notifications[0]) => {
    if (!notification.isRead) {
      markAsRead.mutate(notification._id);
    }
    if (notification.link) {
      router.push(notification.link);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 bg-white px-4 sm:px-8 lg:px-12">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("Open menu")}
        className="h-11 w-11 rounded-lg text-[#0B1A44] hover:bg-[#F1F5FB] hover:text-[#0B1A44] lg:hidden"
        onClick={onMenuClick}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <form onSubmit={handleSearch} className="hidden max-w-md flex-1 sm:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6780]" aria-hidden="true" />
          <Input
            aria-label={t("Search training...")}
            placeholder={t("Search training...")}
            className="h-10 w-full rounded-lg border-transparent bg-[#F1F5FB] pl-9 text-[15px] text-[#0B1A44] shadow-none placeholder:text-[#5A6780] focus-visible:ring-2 focus-visible:ring-[#0052CC]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </form>

      <div className="ml-auto flex items-center gap-2">
        <LanguageSelector />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("Notifications")}
              className="relative h-11 w-11 rounded-lg text-[#0B1A44] hover:bg-[#F1F5FB] hover:text-[#0B1A44]"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="dot-pop absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#0052CC] ring-2 ring-white" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className={cn(siteFonts, "site-menu w-80")}>
            <DropdownMenuLabel className="flex items-center justify-between p-3">
              <span className="text-base font-semibold text-[#0B1A44]"><T>Notifications</T></span>
              {unreadCount > 0 && (
                <span className="text-[13px] font-normal text-[#3D4A68]">{unreadCount} <T>unread</T></span>
              )}
            </DropdownMenuLabel>
            <div className="max-h-[320px] overflow-y-auto">
              {notifications.length > 0 ? (
                notifications.slice(0, 5).map((notification) => (
                  <DropdownMenuItem
                    key={notification._id}
                    className="site-menu-item flex-col items-start gap-1"
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <div className="flex w-full items-center gap-2">
                      <p className="line-clamp-1 flex-1 text-sm font-medium"><T>{notification.title}</T></p>
                      {!notification.isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#0052CC]" />
                      )}
                    </div>
                    <p className="line-clamp-2 text-[13px] font-normal text-[#3D4A68]">
                      <T>{notification.message}</T>
                    </p>
                    <p className="text-[13px] font-normal text-[#5A6780]">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </p>
                  </DropdownMenuItem>
                ))
              ) : (
                <div className="p-8 text-center text-sm text-[#3D4A68]">
                  <T>No new notifications</T>
                </div>
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                aria-label={t("Account")}
                className="flex h-11 items-center gap-2 rounded-lg px-2 text-[#0B1A44] hover:bg-[#F1F5FB] hover:text-[#0B1A44]"
              >
                <Avatar className="h-8 w-8 rounded-full">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="bg-[#0052CC] text-[13px] font-semibold text-white">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden text-sm font-semibold sm:inline">{user.name.split(" ")[0]}</span>
                <ChevronDown className="h-4 w-4 text-[#3D4A68]" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className={cn(siteFonts, "site-menu w-72")}>
              <div className="mb-1 rounded-xl bg-[#F1F5FB] p-3">
                <p className="truncate text-sm font-semibold text-[#0B1A44]">{user.name}</p>
                <p className="truncate text-[13px] text-[#3D4A68]">{user.email}</p>
              </div>
              <DropdownMenuItem asChild className="site-menu-item">
                <Link href="/"><Home aria-hidden="true" /><T>Home</T></Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="site-menu-item">
                <Link href="/dashboard"><User aria-hidden="true" /><T>Dashboard</T></Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="site-menu-item">
                <Link href="/my-courses"><BookOpen aria-hidden="true" /><T>My Courses</T></Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="site-menu-item">
                <Link href="/certificates"><Award aria-hidden="true" /><T>Certificates</T></Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="site-menu-item">
                <Link href="/settings"><Settings aria-hidden="true" /><T>Settings</T></Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-[#0B1A44]/10" />
              <DropdownMenuItem onClick={logout} disabled={isLoggingOut} variant="destructive" className="site-menu-item">
                <LogOut aria-hidden="true" />
                {isLoggingOut ? <T>Signing out...</T> : <T>Sign out</T>}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
