"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Users,
  MessagesSquare,
  Globe,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/hooks/use-toast";
import { forumsApi } from "@/lib/api/forums";
import { coursesApi } from "@/lib/api/courses";
import { isExistingCourse } from "@/lib/course-utils";
import type { Forum } from "@/types";
import { format, parseISO } from "date-fns";

export default function AdminDiscussionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedForum, setSelectedForum] = useState<Forum | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    course: "",
    isGeneral: true,
  });

  const { data: forumsData, isLoading } = useQuery({
    queryKey: ["admin-forums"],
    queryFn: () => forumsApi.getAll(1, 100),
  });

  const { data: coursesData } = useQuery({
    queryKey: ["admin-courses-select"],
    queryFn: () => coursesApi.getAll({ limit: 100 }),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => forumsApi.create({
      title: data.title,
      description: data.description || undefined,
      course: data.isGeneral ? undefined : data.course || undefined,
      isGeneral: data.isGeneral,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-forums"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Forum created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create forum", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Forum> }) =>
      forumsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-forums"] });
      setDialogOpen(false);
      setSelectedForum(null);
      resetForm();
      toast({ title: "Forum updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update forum", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => forumsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-forums"] });
      queryClient.invalidateQueries({ queryKey: ["forums"] });
      setDeleteDialogOpen(false);
      setSelectedForum(null);
      toast({ title: "Forum deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete forum", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      course: "",
      isGeneral: true,
    });
  };

  const handleEdit = (forum: Forum) => {
    setSelectedForum(forum);
    const courseId =
      typeof forum.course === "object" && forum.course
        ? forum.course._id
        : forum.course || "";
    setFormData({
      title: forum.title,
      description: forum.description || "",
      course: courseId,
      isGeneral: forum.isGeneral || false,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedForum) {
      updateMutation.mutate({
        id: selectedForum._id,
        data: {
          title: formData.title,
          description: formData.description || undefined,
        },
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const forums = (forumsData?.data || []).filter((forum) => forum.isGeneral || !!forum.course);
  const courses = (coursesData?.data || []).filter(isExistingCourse);

  const filteredForums = forums.filter((forum) => {
    const matchesSearch = forum.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" ||
      (typeFilter === "general" && forum.isGeneral) ||
      (typeFilter === "course" && !forum.isGeneral);
    return matchesSearch && matchesType;
  });

  const stats = {
    total: forums.length,
    general: forums.filter((f) => f.isGeneral).length,
    courseSpecific: forums.filter((f) => !f.isGeneral).length,
    totalPosts: forums.reduce((acc, f) => acc + (f.postCount || 0), 0),
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-[#0B1A44] font-bold uppercase tracking-tight">Discussions</h1>
          <p className="text-[#3D4A68] mt-1">
            Manage discussion forums across the platform.
          </p>
        </div>
        <Button onClick={() => { resetForm(); setSelectedForum(null); setDialogOpen(true); }} className="rounded-lg">
          <Plus className="h-4 w-4 mr-2" />
          Create Forum
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 flex items-center justify-center border border-primary/20 bg-primary/5 text-primary">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <div className="text-3xl font-light text-foreground">{stats.total}</div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#3D4A68] mt-1">Total Forums</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 flex items-center justify-center border border-blue-200 bg-blue-50 text-blue-600">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <div className="text-3xl font-light text-foreground">{stats.general}</div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#3D4A68] mt-1">General Forums</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 flex items-center justify-center border border-green-200 bg-green-50 text-green-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-3xl font-light text-foreground">{stats.courseSpecific}</div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#3D4A68] mt-1">Course Forums</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 flex items-center justify-center border border-[#0052CC]/20 bg-[#F1F5FB] text-[#0052CC]">
                <MessagesSquare className="h-5 w-5" />
              </div>
              <div>
                <div className="text-3xl font-light text-foreground">{stats.totalPosts}</div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#3D4A68] mt-1">Total Posts</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Forums Table */}
      <Card className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="font-sans font-bold text-[#0B1A44] font-bold uppercase tracking-wide text-lg">All Forums</CardTitle>
              <CardDescription>
                {filteredForums.length} forum{filteredForums.length !== 1 ? "s" : ""}
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#3D4A68]" />
                <Input
                  placeholder="Search forums..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 rounded-xl border-[#0B1A44]/10 bg-white shadow-sm bg-muted/20 focus:bg-background"
                />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-36 rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="course">Course</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <PageLoader />
          ) : filteredForums.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="h-12 w-12 mx-auto text-[#3D4A68] mb-4" />
              <h3 className="text-lg font-medium">No forums found</h3>
              <p className="text-[#3D4A68] mt-1">
                {searchQuery || typeFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Create your first discussion forum"}
              </p>
              {!searchQuery && typeFilter === "all" && (
                <Button onClick={() => { resetForm(); setDialogOpen(true); }} className="mt-4 rounded-lg">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Forum
                </Button>
              )}
            </div>
          ) : (
            <div className="border-t border-[#0B1A44]/10">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 border-[#0B1A44]/10 hover:bg-muted/30">
                    <TableHead className="font-bold uppercase text-xs tracking-wider pl-6">Forum</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Type</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Posts</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Members</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider">Created</TableHead>
                    <TableHead className="font-bold uppercase text-xs tracking-wider text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredForums.map((forum) => (
                    <TableRow key={forum._id} className="border-[#0B1A44]/10 hover:bg-muted/10 transition-colors">
                      <TableCell className="pl-6">
                        <div>
                          <p className="font-semibold text-sm">{forum.title}</p>
                          {forum.description && (
                            <p className="text-sm text-[#3D4A68] truncate max-w-[300px] font-mono mt-0.5">
                              {forum.description}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {forum.isGeneral ? (
                          <Badge variant="outline" className="rounded-lg border-blue-200 bg-blue-50 text-blue-700 font-bold uppercase text-[10px] tracking-wide">General</Badge>
                        ) : (
                          <Badge variant="outline" className="rounded-lg border-green-200 bg-green-50 text-green-700 font-bold uppercase text-[10px] tracking-wide">Course</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 font-mono text-sm">
                          <MessagesSquare className="h-3.5 w-3.5 text-[#3D4A68]" />
                          {forum.postCount || 0}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 font-mono text-sm">
                          <Users className="h-3.5 w-3.5 text-[#3D4A68]" />
                          {(forum as unknown as { memberCount?: number }).memberCount || 0}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-[#3D4A68] font-mono">
                        {forum.createdAt && format(parseISO(forum.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="hit-area h-8 w-8 rounded-lg hover:bg-muted">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                            <DropdownMenuItem onClick={() => handleEdit(forum)} className="rounded-lg cursor-pointer">
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedForum(forum);
                                setDeleteDialogOpen(true);
                              }}
                              className="text-destructive focus:text-destructive rounded-lg cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
          <DialogHeader>
            <DialogTitle className="font-sans font-bold text-[#0B1A44] uppercase tracking-wide">
              {selectedForum ? "Edit Forum" : "Create Forum"}
            </DialogTitle>
            <DialogDescription>
              {selectedForum
                ? "Update the forum details."
                : "Create a new discussion forum."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-xs font-bold uppercase tracking-wider text-[#3D4A68]">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Forum title"
                  required
                  className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description" className="text-xs font-bold uppercase tracking-wider text-[#3D4A68]">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Forum description..."
                  rows={3}
                  className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm resize-none"
                />
              </div>
              {!selectedForum && (
                <>
                  <div className="flex items-center justify-between p-4 border border-[#0B1A44]/10 bg-muted/5">
                    <div>
                      <Label htmlFor="isGeneral" className="text-xs font-bold uppercase tracking-wider">General Forum</Label>
                      <p className="text-xs text-[#3D4A68] mt-1">Platform-wide discussion topic</p>
                    </div>
                    <Switch
                      id="isGeneral"
                      checked={formData.isGeneral}
                      onCheckedChange={(checked) => setFormData({ ...formData, isGeneral: checked })}
                    />
                  </div>
                  {!formData.isGeneral && (
                    <div className="space-y-2">
                      <Label htmlFor="course" className="text-xs font-bold uppercase tracking-wider text-[#3D4A68]">Related Course</Label>
                      <Select
                        value={formData.course}
                        onValueChange={(value) => setFormData({ ...formData, course: value })}
                      >
                        <SelectTrigger className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                          <SelectValue placeholder="Select a course" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                          {courses.map((course) => (
                            <SelectItem key={course._id} value={course._id}>
                              {course.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="rounded-lg"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving..."
                  : selectedForum
                    ? "Update"
                    : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
          <DialogHeader>
            <DialogTitle className="font-sans font-bold text-[#0B1A44] uppercase tracking-wide">Delete Forum</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-semibold text-foreground">&quot;{selectedForum?.title}&quot;</span>?
              <br />This will also delete all posts and comments. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} className="rounded-xl border-[#0B1A44]/10 bg-white shadow-sm">
              Cancel
            </Button>
            <Button
              className="bg-destructive hover:bg-destructive/90 rounded-lg text-destructive-foreground"
              onClick={() => {
                if (!selectedForum) return;
                deleteMutation.mutate(selectedForum._id);
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
