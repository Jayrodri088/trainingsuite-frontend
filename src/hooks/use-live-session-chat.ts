"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { liveSessionChatApi } from "@/lib/api/live-session-chat";
import { optimistic } from "@/lib/optimistic";
import type { LiveSessionChatMessage, PaginatedResponse, User } from "@/types";

export interface SendChatMessage {
  message: string;
  user: Pick<User, "_id" | "name" | "avatar" | "role">;
}

export function useLiveSessionChat(courseIdOrSlug?: string, enabled = true) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => ["live-session-chat", courseIdOrSlug],
    [courseIdOrSlug]
  );
  const mutationKey = useMemo(
    () => ["live-session-chat", "send", courseIdOrSlug],
    [courseIdOrSlug]
  );

  const messagesQuery = useQuery({
    queryKey,
    queryFn: () => liveSessionChatApi.list(courseIdOrSlug!, 1, 50),
    enabled: enabled && !!courseIdOrSlug,
    // A poll landing mid-send would replace the cache and drop the pending message.
    refetchInterval: () =>
      enabled && courseIdOrSlug && !queryClient.isMutating({ mutationKey }) ? 5000 : false,
  });

  const sendMessageMutation = useMutation({
    mutationKey,
    mutationFn: ({ message }: SendChatMessage) => liveSessionChatApi.send(courseIdOrSlug!, message),
    ...optimistic<SendChatMessage, PaginatedResponse<LiveSessionChatMessage>>(
      queryClient,
      queryKey,
      (old, { message, user }) => {
        const now = new Date().toISOString();
        const pending: LiveSessionChatMessage = {
          _id: `pending-${now}`,
          user,
          message,
          createdAt: now,
          updatedAt: now,
        };
        return { ...old, data: [...(old.data || []), pending] };
      }
    ),
  });

  return {
    queryKey,
    messagesQuery,
    sendMessageMutation,
  };
}
