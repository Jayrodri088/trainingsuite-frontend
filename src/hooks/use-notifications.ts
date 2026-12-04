"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";
import { optimistic } from "@/lib/optimistic";
import type { Notification } from "@/types";

export function useNotifications(page = 1) {
  return useQuery({
    queryKey: ["notifications", page],
    queryFn: () => notificationsApi.getAll(page),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationsApi.getUnreadCount(),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

type NotificationsCache = {
  data?: Notification[] | { count: number };
  unreadCount?: number;
};

/** Applies a read change to both the list pages and the unread-count query, which share the "notifications" prefix. */
function markRead(old: NotificationsCache, isTarget: (n: Notification) => boolean): NotificationsCache {
  if (Array.isArray(old.data)) {
    const changed = old.data.filter((n) => !n.isRead && isTarget(n)).length;
    return {
      ...old,
      data: old.data.map((n) => (isTarget(n) ? { ...n, isRead: true } : n)),
      ...(typeof old.unreadCount === "number" ? { unreadCount: Math.max(0, old.unreadCount - changed) } : {}),
    };
  }
  return old;
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();
  const callbacks = optimistic<{ id: string; wasUnread: boolean }, NotificationsCache>(
    queryClient,
    ["notifications"],
    (old, { id, wasUnread }) => {
      if (old.data && !Array.isArray(old.data)) {
        return wasUnread ? { ...old, data: { count: Math.max(0, old.data.count - 1) } } : old;
      }
      return markRead(old, (n) => n._id === id);
    }
  );

  return useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onMutate: (id: string) => {
      const wasUnread = queryClient
        .getQueriesData<NotificationsCache>({ queryKey: ["notifications"] })
        .some(([, page]) => Array.isArray(page?.data) && page.data.some((n) => n._id === id && !n.isRead));
      return callbacks.onMutate({ id, wasUnread });
    },
    onError: (error, _id, context) => callbacks.onError(error, { id: _id, wasUnread: false }, context),
    onSettled: callbacks.onSettled,
  });
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    ...optimistic<void, NotificationsCache>(queryClient, ["notifications"], (old) => {
      if (old.data && !Array.isArray(old.data)) return { ...old, data: { count: 0 } };
      return markRead(old, () => true);
    }),
  });
}
