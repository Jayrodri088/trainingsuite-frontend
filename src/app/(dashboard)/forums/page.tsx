"use client";

import { QueryError } from "@/components/ui/query-error";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  MessageSquare,
  Search,
  ThumbsUp,
  MessageCircle,
  Clock,
  Plus,
  TrendingUp,
  Loader2,
  X,
} from "lucide-react";
import { T, useT } from "@/components/t";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageLoader } from "@/components/ui/page-loader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { forumsApi } from "@/lib/api/forums";
import { categoriesApi } from "@/lib/api/categories";
import { coursesApi } from "@/lib/api/courses";
import { getInitials } from "@/lib/utils";
import type { Forum, ForumPost, User, Category, Course } from "@/types";
import { formatDistanceToNow, parseISO } from "date-fns";

type SortOption = "recent" | "popular" | "unanswered";

function CommunityPageContent() {
  const { t } = useT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedForum, setSelectedForum] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newPost, setNewPost] = useState({
    title: "",
    question: "",
    details: "",
    topicValue: "none",
  });
  // Track optimistic updates - maps postId to optimistic liked state (true = liked, false = unliked)
  const [optimisticLikes, setOptimisticLikes] = useState<Map<string, boolean>>(new Map());

  // Fetch all forums
  const { data: forumsData, isLoading: forumsLoading, isError: isForumsError, refetch: refetchForums } = useQuery({
    queryKey: ["forums"],
    queryFn: () => forumsApi.getAll(1, 50),
  });

  const forums = forumsData?.data || [];

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.getAll,
  });

  const { data: coursesData } = useQuery({
    queryKey: ["community-topic-courses"],
    queryFn: () => coursesApi.getAll({ status: "published", limit: 100, sort: "title", order: "asc" }),
  });

  const categories = categoriesData?.data || [];
  const courses = coursesData?.data || [];

  const topicOptions = useMemo(() => {
    const forumOptions = forums.map((forum) => ({
      value: `forum:${forum._id}`,
      label: forum.title,
    }));
    const categoryOptions = categories.map((category: Category) => ({
      value: `category:${category._id}`,
      label: `Subject: ${category.name}`,
    }));
    const courseOptions = courses.map((course: Course) => ({
      value: `course:${course._id}`,
      label: `Course: ${course.title}`,
    }));

    return [...categoryOptions, ...courseOptions, ...forumOptions];
  }, [forums, categories, courses]);

  // Fetch posts from all forums
  const { data: allPostsData, isLoading: postsLoading, isError, refetch } = useQuery({
    queryKey: ["all-forum-posts", selectedForum],
    queryFn: async () => {
      if (selectedForum !== "all") {
        const response = await forumsApi.getPosts(selectedForum, 1, 50);
        return response.data || [];
      }
      // Fetch posts from all forums
      const allPosts: ForumPost[] = [];
      for (const forum of forums) {
        try {
          const response = await forumsApi.getPosts(forum._id, 1, 20);
          const posts = response.data || [];
          allPosts.push(...posts.map(p => ({ ...p, forum })));
        } catch (e) {
          // Skip failed forums
        }
      }
      return allPosts;
    },
    enabled: forums.length > 0 || selectedForum !== "all",
  });

  const allPosts = allPostsData || [];

  // Helper to get the effective liked state for a post
  const getIsLiked = (post: ForumPost) => {
    // If we have an optimistic override, use it; otherwise use server state
    if (optimisticLikes.has(post._id)) {
      return optimisticLikes.get(post._id)!;
    }
    return !!post.isLiked;
  };

  // Like/unlike post mutation - uses correct method based on current state
  const likePostMutation = useMutation({
    mutationFn: async ({ postId, isCurrentlyLiked }: { postId: string; isCurrentlyLiked: boolean }) => {
      if (isCurrentlyLiked) {
        return forumsApi.unlikePost(postId);
      }
      return forumsApi.likePost(postId);
    },
    onMutate: async ({ postId, isCurrentlyLiked }) => {
      // Optimistic update - store the new desired state
      setOptimisticLikes((prev) => {
        const newMap = new Map(prev);
        newMap.set(postId, !isCurrentlyLiked);
        return newMap;
      });
      return { postId, isCurrentlyLiked };
    },
    onSuccess: (_, { postId }) => {
      // Clear optimistic state for this post - server state will be authoritative after refetch
      setOptimisticLikes((prev) => {
        const newMap = new Map(prev);
        newMap.delete(postId);
        return newMap;
      });
      queryClient.invalidateQueries({ queryKey: ["all-forum-posts"] });
    },
    onError: (_, { postId }) => {
      // Clear optimistic state on error - revert to server state
      setOptimisticLikes((prev) => {
        const newMap = new Map(prev);
        newMap.delete(postId);
        return newMap;
      });
      toast({ title: t("Failed to update vote"), variant: "destructive" });
    },
  });

  // Create post mutation
  const createPostMutation = useMutation({
    mutationFn: (data: {
      title: string;
      question: string;
      details?: string;
      topicValue: string;
    }) => {
      const [topicType, topicId] =
        data.topicValue && data.topicValue !== "none"
          ? data.topicValue.split(":")
          : [undefined, undefined];

      return forumsApi.createCommunityPost({
        title: data.title,
        question: data.question,
        details: data.details || undefined,
        topicType: topicType as "forum" | "course" | "category" | undefined,
        topicId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-forum-posts"] });
      queryClient.invalidateQueries({ queryKey: ["forums"] });
      setDialogOpen(false);
      setNewPost({ title: "", question: "", details: "", topicValue: "none" });
      toast({ title: t("Question posted successfully!") });
    },
    onError: () => {
      toast({ title: t("Failed to post question"), variant: "destructive" });
    },
  });

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title.trim() || !newPost.question.trim()) {
      toast({ title: t("Please fill in the title and question"), variant: "destructive" });
      return;
    }
    createPostMutation.mutate(newPost);
  };

  // Filter and sort posts
  const filteredPosts = allPosts
    .filter((post) => {
      const matchesSearch =
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "popular") {
        return (b.likes || 0) - (a.likes || 0);
      }
      if (sortBy === "unanswered") {
        // Posts with no comments first
        if ((a.commentCount || 0) === 0 && (b.commentCount || 0) > 0) return -1;
        if ((b.commentCount || 0) === 0 && (a.commentCount || 0) > 0) return 1;
      }
      // Default: recent
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const isLoading = forumsLoading || postsLoading;

  const PostCard = ({ post }: { post: ForumPost }) => {
    const author = post.user as User;
    const postForum = typeof post.forum === 'object' ? post.forum : null;
    const forumInfo = postForum || forums.find(f => f._id === post.forum);
    
    // Get liked state - uses optimistic state if available, otherwise server state
    const isLiked = getIsLiked(post);
    const serverLikeCount = post.likes || 0;
    const serverIsLiked = !!post.isLiked;
    
    // Adjust display count based on optimistic state vs server state
    const displayCount = (() => {
      if (isLiked === serverIsLiked) return serverLikeCount;
      if (isLiked && !serverIsLiked) return serverLikeCount + 1;
      if (!isLiked && serverIsLiked) return Math.max(0, serverLikeCount - 1);
      return serverLikeCount;
    })();
    
    const handleVote = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      likePostMutation.mutate({ postId: post._id, isCurrentlyLiked: isLiked });
    };
    
    return (
      <Card className="hover:shadow-md transition-all border border-[#0B1A44]/10 rounded-xl bg-white text-[#0B1A44] shadow-sm">
        <CardContent className="p-0">
          <div className="flex">
            {/* Vote Section */}
            <div className="flex flex-col items-center justify-center py-4 px-2 sm:px-4 border-r border-[#0B1A44]/10 min-w-[60px] sm:min-w-[80px] rounded-l-[12px]">
              <Button 
                variant="ghost" 
                size="sm"
                className={`h-auto py-2 px-2 sm:px-3 rounded-lg flex flex-col sm:flex-row items-center gap-1 ${
                  isLiked 
                    ? "text-primary bg-primary/10" 
                    : "text-[#3D4A68] hover:text-primary hover:bg-primary/10"
                }`}
                onClick={handleVote}
                title={t(isLiked ? "Remove upvote" : "Upvote this question")}
              >
                <ThumbsUp className={`h-4 w-4 sm:h-5 sm:w-5 ${isLiked ? "fill-primary" : ""}`} />
                <span className="text-xs sm:text-sm font-semibold">{displayCount}</span>
              </Button>
              <span className="text-[10px] text-[#5A6780] mt-1 hidden sm:block">
                {isLiked ? t("Upvoted") : t("Upvote")}
              </span>
            </div>

            {/* Content Section */}
            <div className="flex-1 p-4">
              <Link href={`/forums/${typeof post.forum === 'string' ? post.forum : forumInfo?._id}/posts/${post._id}`}>
                <h3 className="font-sans font-bold text-[#0B1A44] text-base hover:text-[#0052CC] transition-colors mb-2 line-clamp-2">
                  {post.title}
                </h3>
              </Link>
              
              <p className="text-sm font-sans text-[#3D4A68] line-clamp-2 mb-3">
                {post.content}
              </p>

              {/* Meta info */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6 rounded-[9999px]">
                      <AvatarImage src={author?.avatar} />
                      <AvatarFallback className="text-xs font-sans bg-primary/10 text-primary rounded-[9999px]">
                        {getInitials(author?.name || "?")}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-sans text-[#3D4A68]">{author?.name || "Anonymous"}</span>
                  </div>
                  <span className="text-xs text-[#5A6780]">•</span>
                  <span className="text-xs font-sans text-[#5A6780] flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(parseISO(post.createdAt), { addSuffix: true })}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {forumInfo && (
                    <Badge variant="outline" className="text-xs rounded-md border-[#0B1A44]/20 text-[#3D4A68]">
                      {forumInfo.title}
                    </Badge>
                  )}
                  <div className="flex items-center gap-1 text-xs font-sans text-[#5A6780]">
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>{post.commentCount || 0} <T>answers</T></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isForumsError) return <QueryError onRetry={() => refetchForums()} />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-[#0B1A44] tracking-tight"><T>Community</T></h1>
          <p className="font-sans text-[#3D4A68] mt-1 text-sm sm:text-base">
            <T>Ask questions, share knowledge, and connect with others.</T>
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="shrink-0 rounded-lg bg-[#0052CC] hover:bg-[#003D99] text-white font-bold">
          <Plus className="h-4 w-4 mr-2" />
          <T>Ask Question</T>
        </Button>
      </div>

      {/* Filters Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6780]" />
          <Input
            placeholder={t("Search questions...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 rounded-lg border-[#0B1A44]/10"
          />
        </div>

        {/* Topic Filter */}
        <Select value={selectedForum} onValueChange={setSelectedForum}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder={t("All Topics")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all"><T>All Topics</T></SelectItem>
            {forums.map((forum) => (
              <SelectItem key={forum._id} value={forum._id}>
                {forum.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Sort */}
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
          <SelectTrigger className="w-full sm:w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent"><T>Most Recent</T></SelectItem>
            <SelectItem value="popular"><T>Most Popular</T></SelectItem>
            <SelectItem value="unanswered"><T>Unanswered</T></SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Active filter badge */}
      {selectedForum !== "all" && (
        <div className="flex items-center gap-2">
          <span className="text-sm font-sans text-[#3D4A68]"><T>Filtering by:</T></span>
          <Badge variant="secondary" className="gap-1">
            {forums.find(f => f._id === selectedForum)?.title}
            <button onClick={() => setSelectedForum("all")} className="ml-1 hover:text-destructive">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <PageLoader />
      ) : filteredPosts.length === 0 ? (
        <Card className="rounded-xl border-[#0B1A44]/10 border-dashed bg-white shadow-sm">
          <CardContent className="py-16 text-center">
            <div className="h-16 w-16 mx-auto mb-4 rounded-xl bg-[#F1F5FB] flex items-center justify-center">
              <MessageSquare className="h-8 w-8 text-[#5A6780]" />
            </div>
            <h3 className="text-lg font-sans font-bold text-[#0B1A44] mb-2">
              {searchQuery ? <T>No questions found</T> : <T>No questions yet</T>}
            </h3>
            <p className="font-sans text-[#3D4A68] text-sm mb-4">
              {searchQuery 
                ? <T>Try adjusting your search or filters.</T>
                : <T>Be the first to ask a question!</T>
              }
            </p>
            {!searchQuery && (
              <Button onClick={() => setDialogOpen(true)} className="rounded-lg bg-[#0052CC] hover:bg-[#003D99] text-white font-bold">
                <Plus className="h-4 w-4 mr-2" />
                <T>Ask Question</T>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredPosts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      )}

      {/* Stats Footer */}
      {!isLoading && filteredPosts.length > 0 && (
        <div className="flex items-center justify-center gap-6 py-4 text-sm font-sans text-[#3D4A68]">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            <span>{filteredPosts.length} <T>questions</T></span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            <span>{forums.length} <T>topics</T></span>
          </div>
        </div>
      )}

      {/* Ask Question Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg rounded-xl border-[#0B1A44]/10 shadow-lg">
          <DialogHeader>
            <DialogTitle className="font-sans font-bold text-[#0B1A44]"><T>Ask a Question</T></DialogTitle>
            <DialogDescription className="font-sans text-[#3D4A68]">
              <T>Share your question with the community.</T>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitPost}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="forum"><T>Topic</T> <span className="text-muted-foreground">(<T>optional</T>)</span></Label>
                <Select value={newPost.topicValue} onValueChange={(v) => setNewPost({ ...newPost, topicValue: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("Choose a subject or course")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      {t("No topic (general community)")}
                    </SelectItem>
                    {topicOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title"><T>Title</T></Label>
                <Input
                  id="title"
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  placeholder={t("Give your post a clear title")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="question"><T>Question</T></Label>
                <Textarea
                  id="question"
                  value={newPost.question}
                  onChange={(e) => setNewPost({ ...newPost, question: e.target.value })}
                  placeholder={t("What would you like to ask the community?")}
                  rows={3}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content"><T>Details</T> <span className="text-muted-foreground">(<T>optional</T>)</span></Label>
                <Textarea
                  id="content"
                  value={newPost.details}
                  onChange={(e) => setNewPost({ ...newPost, details: e.target.value })}
                  placeholder={t("Provide more context or details...")}
                  rows={5}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                <T>Cancel</T>
              </Button>
              <Button type="submit" disabled={createPostMutation.isPending} className="rounded-lg bg-[#0052CC] hover:bg-[#003D99] text-white font-bold">
                {createPostMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    <T>Posting...</T>
                  </>
                ) : (
                  <T>Post Question</T>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function CommunityPage() {
  return (
    <ProtectedRoute>
      <CommunityPageContent />
    </ProtectedRoute>
  );
}
