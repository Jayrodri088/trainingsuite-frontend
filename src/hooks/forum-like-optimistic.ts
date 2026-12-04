import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { optimistic, type OptimisticContext } from "@/lib/optimistic";
import type { ForumPost, Comment } from "@/types";

export type PostLikeVars = { id: string; isCurrentlyLiked: boolean };
export type CommentLikeVars = { commentId: string; isCurrentlyLiked: boolean };

export function togglePostLikeFields(post: ForumPost, isCurrentlyLiked: boolean): ForumPost {
  const likes = post.likes || 0;
  return {
    ...post,
    isLiked: !isCurrentlyLiked,
    likes: isCurrentlyLiked ? Math.max(0, likes - 1) : likes + 1,
  };
}

export function patchPostLikeInCache(old: unknown, vars: PostLikeVars): unknown {
  if (old === undefined) return old;
  if (Array.isArray(old)) {
    return old.map((p: ForumPost) => (p._id === vars.id ? togglePostLikeFields(p, vars.isCurrentlyLiked) : p));
  }
  if (typeof old === "object" && old !== null) {
    const record = old as Record<string, unknown>;
    if (Array.isArray(record.data)) {
      return {
        ...record,
        data: (record.data as ForumPost[]).map((p) =>
          p._id === vars.id ? togglePostLikeFields(p, vars.isCurrentlyLiked) : p
        ),
      };
    }
    if (record.data && typeof record.data === "object" && (record.data as ForumPost)._id === vars.id) {
      return { ...record, data: togglePostLikeFields(record.data as ForumPost, vars.isCurrentlyLiked) };
    }
  }
  return old;
}

function patchCommentInTree(comments: Comment[], commentId: string, isCurrentlyLiked: boolean): Comment[] {
  return comments.map((c) => {
    if (c._id === commentId) {
      const likes = c.likes || 0;
      return {
        ...c,
        isLiked: !isCurrentlyLiked,
        likes: isCurrentlyLiked ? Math.max(0, likes - 1) : likes + 1,
      };
    }
    if (c.replies?.length) {
      return { ...c, replies: patchCommentInTree(c.replies, commentId, isCurrentlyLiked) };
    }
    return c;
  });
}

export function patchCommentLikeInCache(old: unknown, vars: CommentLikeVars): unknown {
  if (!old || typeof old !== "object") return old;
  const record = old as { data?: Comment[] };
  if (Array.isArray(record.data)) {
    return { ...record, data: patchCommentInTree(record.data, vars.commentId, vars.isCurrentlyLiked) };
  }
  return old;
}

function mergeOptimistic<TVars>(
  queryClient: QueryClient,
  keys: readonly QueryKey[],
  update: (old: unknown, vars: TVars) => unknown
) {
  const parts = keys.map((key) => optimistic<TVars, unknown>(queryClient, key, update));
  return {
    onMutate: async (vars: TVars): Promise<OptimisticContext> => {
      const contexts = await Promise.all(parts.map((p) => p.onMutate(vars)));
      return { snapshot: contexts.flatMap((c) => c.snapshot) };
    },
    onError: (_error: unknown, _vars: TVars, context: OptimisticContext | undefined) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => {
      for (const key of keys) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  };
}

export function postLikeOptimistic(queryClient: QueryClient) {
  return mergeOptimistic(queryClient, [["post"], ["all-forum-posts"], ["forum-posts"]], patchPostLikeInCache);
}

export function commentLikeOptimistic(queryClient: QueryClient) {
  return mergeOptimistic(queryClient, [["post-comments"]], patchCommentLikeInCache);
}