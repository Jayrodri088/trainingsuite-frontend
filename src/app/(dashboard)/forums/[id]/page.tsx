"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  MessageSquare,
  ArrowLeft,
  Plus,
  Search,
  Pin,
  Lock,
  Eye,
  MessageCircle,
  Clock,
  Loader2,
  Heart,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { T, useT } from "@/components/t";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks";
import { forumsApi } from "@/lib/api/forums";
import { getInitials, getErrorMessage } from "@/lib/utils";
import type { Forum, ForumPost, User } from "@/types";
import { formatDistanceToNow, parseISO } from "date-fns";

export default function ForumDetailPage() {
  const params = useParams();
  const forumId = params.id as string;
  const { toast } = useToast();
  const { t } = useT();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newPost, setNewPost] = useState({ title: "", content: "" });
  const [postToDelete, setPostToDelete] = useState<ForumPost | null>(null);

  const { data: forumData, isLoading: forumLoading } = useQuery({
    queryKey: ["forum", forumId],
    queryFn: () => forumsApi.getById(forumId),
  });

  const [postSort, setPostSort] = useState<"latest" | "oldest" | "mostLiked">("latest");
  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: ["forum-posts", forumId, postSort],
    queryFn: () => forumsApi.getPosts(forumId, 1, 50, postSort),
  });

  const createPostMutation = useMutation({
    mutationFn: (data: { title: string; content: string }) =>
      forumsApi.createPost(forumId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forum-posts", forumId] });
      setDialogOpen(false);
      setNewPost({ title: "", content: "" });
      toast({ title: t("Post created successfully!") });
    },
    onError: () => {
      toast({ title: t("Failed to create post"), variant: "destructive" });
    },
  });

  const forum = forumData?.data;
  const posts = postsData?.data || [];
  const isAdmin = user?.role === "admin";

  const deletePostMutation = useMutation({
    mutationFn: (postId: string) => forumsApi.deletePost(postId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forum-posts", forumId] });
      queryClient.invalidateQueries({ queryKey: ["all-forum-posts"] });
      setPostToDelete(null);
      toast({ title: t("Post deleted") });
    },
    onError: (err) => {
      toast({ title: getErrorMessage(err), variant: "destructive" });
    },
  });

  const filteredPosts = posts.filter(
    (post) =>
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.content.toLowerCase().includes(searchQuery.toLowerCase())
  );
  // Server returns sorted; keep pinned first for display
  const sortedPosts = [...filteredPosts].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title.trim() || !newPost.content.trim()) {
      toast({ title: t("Please fill in all fields"), variant: "destructive" });
      return;
    }
    createPostMutation.mutate(newPost);
  };

  const isLoading = forumLoading || postsLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!forum) {
    return (
      <div className="text-center py-12">
        <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-lg font-medium"><T>Forum not found</T></h2>
        <p className="text-muted-foreground mt-1">
          <T>This forum may have been removed or doesn&apos;t exist.</T>
        </p>
        <Button asChild className="mt-4">
          <Link href="/forums"><T>Back to Forums</T></Link>
        </Button>
      </div>
    );
  }

  const course = typeof forum.course === "object" && forum.course ? forum.course : null;
  const courseSlug = course && "slug" in course ? (course as { slug?: string }).slug : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/forums">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{forum.title}</h1>
            {forum.isGeneral && <Badge variant="secondary"><T>General</T></Badge>}
            {courseSlug && (
              <Button variant="outline" size="sm" asChild className="rounded-lg">
                <Link href={`/courses/${courseSlug}`}>
                  <T>Back to course</T>
                </Link>
              </Button>
            )}
          </div>
          {forum.description && (
            <p className="text-muted-foreground">{forum.description}</p>
          )}
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          <T>New Discussion</T>
        </Button>
      </div>

      {/* Search and sort */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("Search discussions...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={postSort} onValueChange={(v: "latest" | "oldest" | "mostLiked") => setPostSort(v)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="latest"><T>Latest first</T></SelectItem>
            <SelectItem value="oldest"><T>Oldest first</T></SelectItem>
            <SelectItem value="mostLiked"><T>Most liked</T></SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {sortedPosts.length} {sortedPosts.length !== 1 ? <T>discussions</T> : <T>discussion</T>}
        </p>
      </div>

      {/* Posts */}
      {sortedPosts.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center">
            <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium"><T>No discussions yet</T></h3>
            <p className="text-muted-foreground mt-1">
              {searchQuery
                ? <T>No discussions match your search</T>
                : <T>Be the first to start a discussion!</T>}
            </p>
            {!searchQuery && (
              <Button onClick={() => setDialogOpen(true)} className="mt-4">
                <Plus className="h-4 w-4 mr-2" />
                <T>Start a Discussion</T>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sortedPosts.map((post) => (
            <Card key={post._id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <Link href={`/forums/${forumId}/posts/${post._id}`} className="flex-1 min-w-0">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarImage src={post.user?.avatar} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {getInitials(post.user?.name || "?")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          {post.isPinned && (
                            <Pin className="h-4 w-4 text-primary fill-primary shrink-0" />
                          )}
                          {post.isLocked && (
                            <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                          )}
                          <h3 className="font-semibold truncate">{post.title}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {post.content}
                        </p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{post.user?.name || "Anonymous"}</span>
                          <div className="flex items-center gap-1">
                            <Heart className="h-4 w-4" />
                            <span>{post.likes || 0}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye className="h-4 w-4" />
                            <span>{post.viewCount || 0}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MessageCircle className="h-4 w-4" />
                            <span>{post.commentCount || 0}</span>
                          </div>
                          <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>
                            {formatDistanceToNow(parseISO(post.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  </Link>
                  {isAdmin && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={(e) => e.preventDefault()}>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive cursor-pointer"
                          onClick={(e) => {
                            e.preventDefault();
                            setPostToDelete(post);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          <T>Delete post</T>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New Post Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle><T>Start a New Discussion</T></DialogTitle>
            <DialogDescription>
              <T>Create a new discussion topic in</T> {forum.title}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitPost}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title"><T>Title</T></Label>
                <Input
                  id="title"
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  placeholder={t("Discussion title")}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content"><T>Content</T></Label>
                <Textarea
                  id="content"
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  placeholder={t("Share your thoughts...")}
                  rows={6}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                <T>Cancel</T>
              </Button>
              <Button type="submit" disabled={createPostMutation.isPending}>
                {createPostMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    <T>Posting...</T>
                  </>
                ) : (
                  <T>Post Discussion</T>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!postToDelete} onOpenChange={(open) => !open && setPostToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle><T>Delete post?</T></AlertDialogTitle>
            <AlertDialogDescription>
              <T>This will permanently delete this discussion. This action cannot be undone.</T>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel><T>Cancel</T></AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (postToDelete) {
                  deletePostMutation.mutate(postToDelete._id);
                }
              }}
            >
              {deletePostMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <T>Delete</T>}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
