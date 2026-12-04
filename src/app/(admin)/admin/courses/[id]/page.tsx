"use client";

import { use, useState, useCallback, useMemo, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Plus,
  GripVertical,
  ChevronDown,
  ChevronRight,
  Video,
  FileText,
  Trash2,
  Edit,
  Eye,
  MoreVertical,
  BookOpen,
  Settings,
  Paperclip,
  X,
  Upload,
  ImageIcon,
  Clock,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/page-loader";
import { useToast } from "@/hooks/use-toast";
import { adminApi } from "@/lib/api/admin";
import { coursesApi, UpdateCourseData } from "@/lib/api/courses";
import { modulesApi, lessonsApi, CreateModuleData, CreateLessonData } from "@/lib/api/lessons";
import { categoriesApi } from "@/lib/api/categories";
import { uploadApi } from "@/lib/api/upload";
import { getVideoDuration } from "@/lib/utils";
import type {
  Module,
  Lesson,
  CourseStatus,
  Material,
  ApiError,
} from "@/types";

const NO_NETWORK_VALUE = "__no_network__";

export default function AdminCourseEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const courseId = resolvedParams.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);

  const [moduleForm, setModuleForm] = useState<CreateModuleData>({
    title: "",
    description: "",
  });

  const [lessonForm, setLessonForm] = useState<CreateLessonData>({
    title: "",
    description: "",
    content: "",
    type: "video",
    videoUrl: "",
    videoDuration: 0,
    isFree: false,
    isPublished: true,
  });

  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [durationLoading, setDurationLoading] = useState(false);
  const [newObjective, setNewObjective] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDescription, setCourseDescription] = useState("");

  // Auto-extract video duration when URL changes
  const extractVideoDuration = useCallback(async (url: string) => {
    if (!url) return;
    
    setDurationLoading(true);
    try {
      const duration = await getVideoDuration(url);
      if (duration !== null) {
        setLessonForm((prev) => ({ ...prev, videoDuration: duration }));
        toast({ title: `Duration auto-detected: ${duration} minutes` });
      }
    } catch {
      // Silently fail - duration can still be entered manually
    } finally {
      setDurationLoading(false);
    }
  }, [toast]);

  // Queries
  const { data: courseResponse, isLoading: courseLoading } = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => coursesApi.getById(courseId),
  });

  const { data: curriculumResponse, isLoading: curriculumLoading } = useQuery({
    queryKey: ["course-curriculum", courseId],
    queryFn: () => coursesApi.getCurriculum(courseId),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () => categoriesApi.getAll(),
  });
  const { data: configData } = useQuery({
    queryKey: ["admin-config"],
    queryFn: adminApi.getConfig,
  });

  // Mutations
  const updateCourseMutation = useMutation({
    mutationFn: (data: UpdateCourseData) => adminApi.updateCourse(courseId, data),
    onSuccess: (response) => {
      queryClient.setQueryData(["course", courseId], response);
      queryClient.invalidateQueries({ queryKey: ["course", courseId] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      toast({ title: "Course updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update course", variant: "destructive" });
    },
  });

  const createModuleMutation = useMutation({
    mutationFn: (data: CreateModuleData) => modulesApi.create(courseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-curriculum", courseId] });
      setModuleDialogOpen(false);
      setModuleForm({ title: "", description: "" });
      toast({ title: "Module created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create module", variant: "destructive" });
    },
  });

  const updateModuleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateModuleData }) =>
      modulesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-curriculum", courseId] });
      setModuleDialogOpen(false);
      setEditingModule(null);
      setModuleForm({ title: "", description: "" });
      toast({ title: "Module updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update module", variant: "destructive" });
    },
  });

  const deleteModuleMutation = useMutation({
    mutationFn: (moduleId: string) => modulesApi.delete(moduleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-curriculum", courseId] });
      toast({ title: "Module deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete module", variant: "destructive" });
    },
  });

  const createLessonMutation = useMutation({
    mutationFn: ({ moduleId, data }: { moduleId: string; data: CreateLessonData }) =>
      lessonsApi.create(moduleId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-curriculum", courseId] });
      setLessonDialogOpen(false);
      setSelectedModuleId(null);
      setLessonForm({
        title: "",
        description: "",
        content: "",
        type: "video",
        videoUrl: "",
        videoDuration: 0,
        isFree: false,
      });
      toast({ title: "Lesson created successfully" });
    },
    onError: (error: ApiError) => {
      const message = error?.response?.data?.message || error?.message || "Failed to create lesson";
      toast({ title: message, variant: "destructive" });
    },
  });

  const updateLessonMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateLessonData }) =>
      lessonsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-curriculum", courseId] });
      setLessonDialogOpen(false);
      setEditingLesson(null);
      setLessonForm({
        title: "",
        description: "",
        content: "",
        type: "video",
        videoUrl: "",
        videoDuration: 0,
        isFree: false,
      });
      toast({ title: "Lesson updated successfully" });
    },
    onError: (error: ApiError) => {
      const message = error?.response?.data?.message || error?.message || "Failed to update lesson";
      toast({ title: message, variant: "destructive" });
    },
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (lessonId: string) => lessonsApi.delete(lessonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["course-curriculum", courseId] });
      toast({ title: "Lesson deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete lesson", variant: "destructive" });
    },
  });

  // Materials state
  const [_materials, setMaterials] = useState<Material[]>([]);
  const [newMaterialTitle, setNewMaterialTitle] = useState("");
  const [newMaterialUrl, setNewMaterialUrl] = useState("");

  // Fetch materials when editing a lesson
  const { data: materialsData } = useQuery({
    queryKey: ["lesson-materials", editingLesson?._id],
    queryFn: () => lessonsApi.getMaterials(editingLesson!._id),
    enabled: !!editingLesson?._id,
  });

  // Update materials when data changes
  useState(() => {
    if (materialsData?.data) {
      setMaterials(materialsData.data);
    }
  });

  const addMaterialMutation = useMutation({
    mutationFn: (data: { title: string; fileUrl: string; fileType: string }) =>
      lessonsApi.addMaterial(editingLesson!._id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lesson-materials", editingLesson?._id] });
      setNewMaterialTitle("");
      setNewMaterialUrl("");
      toast({ title: "Material added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add material", variant: "destructive" });
    },
  });

  const deleteMaterialMutation = useMutation({
    mutationFn: (materialId: string) => lessonsApi.deleteMaterial(materialId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lesson-materials", editingLesson?._id] });
      toast({ title: "Material deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete material", variant: "destructive" });
    },
  });

  const handleAddMaterial = () => {
    if (!newMaterialTitle.trim() || !newMaterialUrl.trim()) {
      toast({ title: "Title and URL are required", variant: "destructive" });
      return;
    }
    const fileType = newMaterialUrl.endsWith(".pdf") ? "application/pdf" : "application/octet-stream";
    addMaterialMutation.mutate({
      title: newMaterialTitle.trim(),
      fileUrl: newMaterialUrl.trim(),
      fileType,
    });
  };

  const course = courseResponse?.data;
  const curriculumData = curriculumResponse?.data as { course?: { _id: string; title: string; duration: number }; curriculum?: Module[] } | undefined;
  const modules = (curriculumData?.curriculum || []) as Module[];
  const categories = categoriesData?.data || [];
  const networks = configData?.data?.networks || [];

  const networkSelectOptions = useMemo(() => {
    const fromConfig = [...networks];
    const current = course?.network?.trim();
    if (current && !fromConfig.includes(current)) {
      return [current, ...fromConfig];
    }
    return fromConfig;
  }, [networks, course?.network]);

  const isLoading = courseLoading || curriculumLoading;

  useEffect(() => {
    setCourseTitle(course?.title || "");
    setCourseDescription(course?.description || "");
  }, [course?.title, course?.description]);

  // Normalize thumbnail URL - convert old absolute URLs to relative
  const getThumbnailUrl = (url: string | undefined) => {
    if (!url) return null;
    // If it's already a relative URL, return as-is
    if (url.startsWith('/')) return url;
    // Extract the path from absolute URLs (e.g., http://localhost:3001/uploads/... -> /uploads/...)
    try {
      const urlObj = new URL(url);
      if (urlObj.pathname.startsWith('/uploads/')) {
        return urlObj.pathname;
      }
    } catch {
      // Invalid URL, return as-is
    }
    return url;
  };

  const handleAddObjective = () => {
    const trimmed = newObjective.trim();
    if (!trimmed || !course) return;
    updateCourseMutation.mutate({
      objectives: [...(course.objectives || []), trimmed],
    });
    setNewObjective("");
  };

  const handleCourseTitleSave = () => {
    const trimmed = courseTitle.trim();
    if (!trimmed) {
      toast({ title: "Course title is required", variant: "destructive" });
      setCourseTitle(course?.title || "");
      return;
    }
    if (trimmed.length < 3) {
      toast({ title: "Title must be at least 3 characters", variant: "destructive" });
      return;
    }
    if (trimmed === (course?.title || "")) {
      return;
    }
    updateCourseMutation.mutate({ title: trimmed });
  };

  const handleCourseDescriptionSave = () => {
    const trimmed = courseDescription.trim();
    if (!trimmed) {
      toast({ title: "Course description is required", variant: "destructive" });
      setCourseDescription(course?.description || "");
      return;
    }
    if (trimmed.length < 20) {
      toast({ title: "Description must be at least 20 characters", variant: "destructive" });
      return;
    }
    if (trimmed === (course?.description || "")) {
      return;
    }
    updateCourseMutation.mutate({ description: trimmed });
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image file", variant: "destructive" });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image must be less than 5MB", variant: "destructive" });
      return;
    }

    setThumbnailUploading(true);
    try {
      const response = await uploadApi.uploadThumbnail(file);
      if (response.data?.fileUrl) {
        await updateCourseMutation.mutateAsync({ thumbnail: response.data.fileUrl });
        toast({ title: "Thumbnail uploaded successfully" });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to upload thumbnail";
      toast({ title: message, variant: "destructive" });
    } finally {
      setThumbnailUploading(false);
    }
  };

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const handleOpenModuleDialog = (module?: Module) => {
    if (module) {
      setEditingModule(module);
      setModuleForm({ title: module.title, description: module.description || "" });
    } else {
      setEditingModule(null);
      setModuleForm({ title: "", description: "" });
    }
    setModuleDialogOpen(true);
  };

  const handleOpenLessonDialog = (moduleId: string, lesson?: Lesson) => {
    setSelectedModuleId(moduleId);
    if (lesson) {
      setEditingLesson(lesson);
      setLessonForm({
        title: lesson.title,
        description: lesson.description || "",
        content: lesson.content || "",
        type: lesson.type || "video",
        videoUrl: lesson.videoUrl || "",
        videoDuration: lesson.videoDuration || lesson.duration || 0,
        isFree: lesson.isFree || false,
        isPublished: lesson.isPublished ?? false,
      });
    } else {
      setEditingLesson(null);
      setLessonForm({
        title: "",
        description: "",
        content: "",
        type: "video",
        videoUrl: "",
        videoDuration: 0,
        isFree: false,
        isPublished: true,
      });
    }
    setLessonDialogOpen(true);
  };

  const handleModuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleForm.title.trim()) {
      toast({ title: "Module title is required", variant: "destructive" });
      return;
    }
    if (editingModule) {
      updateModuleMutation.mutate({ id: editingModule._id, data: moduleForm });
    } else {
      createModuleMutation.mutate(moduleForm);
    }
  };

  const handleLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonForm.title.trim()) {
      toast({ title: "Lesson title is required", variant: "destructive" });
      return;
    }

    // Clean up the form data - remove empty optional fields
    const cleanedData: CreateLessonData = {
      title: lessonForm.title,
      type: lessonForm.type,
      isFree: lessonForm.isFree,
      isPublished: lessonForm.isPublished,
    };

    if (lessonForm.description?.trim()) {
      cleanedData.description = lessonForm.description;
    }

    if (lessonForm.type === "video") {
      if (lessonForm.videoUrl?.trim()) {
        cleanedData.videoUrl = lessonForm.videoUrl;
      }
      if (lessonForm.videoDuration && lessonForm.videoDuration > 0) {
        cleanedData.videoDuration = lessonForm.videoDuration;
      }
    } else if (lessonForm.type === "text") {
      if (lessonForm.content?.trim()) {
        cleanedData.content = lessonForm.content;
      }
    }

    if (editingLesson) {
      updateLessonMutation.mutate({ id: editingLesson._id, data: cleanedData });
    } else if (selectedModuleId) {
      createLessonMutation.mutate({ moduleId: selectedModuleId, data: cleanedData });
    }
  };

  const getLessonIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <BookOpen className="h-12 w-12 mx-auto text-[#3D4A68] mb-4" />
        <h2 className="text-lg font-medium">Course not found</h2>
        <Button asChild className="mt-4">
          <Link href="/admin/courses">Back to Courses</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="hit-area" asChild>
            <Link href="/admin/courses">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{courseTitle || course.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge
                variant={course.status === "published" ? "default" : "secondary"}
              >
                {course.status}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href={`/courses/${course.slug}`} target="_blank">
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="curriculum" className="w-full">
        <TabsList className="w-full sm:w-auto justify-start overflow-x-auto flex-nowrap gap-2">
          <TabsTrigger value="curriculum" className="shrink-0">
            <BookOpen className="h-4 w-4 mr-2" />
            Curriculum
          </TabsTrigger>
          <TabsTrigger value="settings" className="shrink-0">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="quiz" className="shrink-0">
            <Award className="h-4 w-4 mr-2" />
            Quiz
          </TabsTrigger>
        </TabsList>

        {/* Curriculum Tab */}
        <TabsContent value="curriculum" className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Course Curriculum</CardTitle>
                  <CardDescription>
                    Organize your course content into modules and lessons.
                  </CardDescription>
                </div>
                <Button onClick={() => handleOpenModuleDialog()}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Module
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {modules.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <BookOpen className="h-12 w-12 mx-auto text-[#3D4A68] mb-4" />
                  <h3 className="text-lg font-medium">No modules yet</h3>
                  <p className="text-[#3D4A68] mt-1">
                    Start building the course by adding a module.
                  </p>
                  <Button onClick={() => handleOpenModuleDialog()} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Module
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {modules.map((module, moduleIndex) => {
                    const lessons = (module.lessons || []) as Lesson[];
                    const isExpanded = expandedModules.includes(module._id);

                    return (
                      <Collapsible
                        key={module._id}
                        open={isExpanded}
                        onOpenChange={() => toggleModule(module._id)}
                      >
                        <div className="border rounded-lg">
                          <CollapsibleTrigger asChild>
                            <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50">
                              <div className="flex items-center gap-3">
                                <GripVertical className="h-5 w-5 text-[#3D4A68] cursor-grab" />
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-medium">
                                  {moduleIndex + 1}
                                </div>
                                <div>
                                  <h4 className="font-medium">{module.title}</h4>
                                  <p className="text-sm text-[#3D4A68]">
                                    {lessons.length} lesson{lessons.length !== 1 ? "s" : ""}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="hit-area h-10 w-10"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenModuleDialog(module);
                                      }}
                                    >
                                      <Edit className="h-4 w-4 mr-2" />
                                      Edit Module
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenLessonDialog(module._id);
                                      }}
                                    >
                                      <Plus className="h-4 w-4 mr-2" />
                                      Add Lesson
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      className="text-red-600"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm("Are you sure you want to delete this module?")) {
                                          deleteModuleMutation.mutate(module._id);
                                        }
                                      }}
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Delete Module
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                                {isExpanded ? (
                                  <ChevronDown className="h-5 w-5" />
                                ) : (
                                  <ChevronRight className="h-5 w-5" />
                                )}
                              </div>
                            </div>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="border-t px-4 pb-4">
                              {lessons.length === 0 ? (
                                <div className="text-center py-6">
                                  <p className="text-sm text-[#3D4A68] mb-2">
                                    No lessons in this module
                                  </p>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleOpenLessonDialog(module._id)}
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Lesson
                                  </Button>
                                </div>
                              ) : (
                                <div className="space-y-2 mt-4">
                                  {lessons.map((lesson, lessonIndex) => (
                                    <div
                                      key={lesson._id}
                                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                                    >
                                      <div className="flex items-center gap-3">
                                        <GripVertical className="h-4 w-4 text-[#3D4A68] cursor-grab" />
                                        <div className="text-[#3D4A68]">
                                          {getLessonIcon(lesson.type || "text")}
                                        </div>
                                        <div>
                                          <p className="text-sm font-medium">
                                            {moduleIndex + 1}.{lessonIndex + 1} {lesson.title}
                                          </p>
                                          <div className="flex items-center gap-2 mt-0.5">
                                            <Badge variant="outline" className="text-xs">
                                              {lesson.type || "text"}
                                            </Badge>
                                            <Badge
                                              variant={lesson.isPublished ? "default" : "secondary"}
                                              className="text-xs"
                                            >
                                              {lesson.isPublished ? "Published" : "Draft"}
                                            </Badge>
                                            {lesson.duration && (
                                              <span className="text-xs text-[#3D4A68]">
                                                {lesson.duration} min
                                              </span>
                                            )}
                                            {lesson.isFree && (
                                              <Badge variant="secondary" className="text-xs">
                                                Free Preview
                                              </Badge>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="icon" className="hit-area h-10 w-10">
                                            <MoreVertical className="h-4 w-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem
                                            onClick={() =>
                                              handleOpenLessonDialog(module._id, lesson)
                                            }
                                          >
                                            <Edit className="h-4 w-4 mr-2" />
                                            Edit Lesson
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            className="text-red-600"
                                            onClick={() => {
                                              if (
                                                confirm("Are you sure you want to delete this lesson?")
                                              ) {
                                                deleteLessonMutation.mutate(lesson._id);
                                              }
                                            }}
                                          >
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Delete Lesson
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  ))}
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="w-full mt-2"
                                    onClick={() => handleOpenLessonDialog(module._id)}
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Lesson
                                  </Button>
                                </div>
                              )}
                            </div>
                          </CollapsibleContent>
                        </div>
                      </Collapsible>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Course Settings</CardTitle>
              <CardDescription>
                Update course details and settings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="course-title">Course Title</Label>
                <div className="flex gap-2">
                  <Input
                    id="course-title"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    onBlur={handleCourseTitleSave}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCourseTitleSave();
                      }
                    }}
                    placeholder="Enter course title"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCourseTitleSave}
                    disabled={updateCourseMutation.isPending}
                  >
                    Save
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="course-description">Course Description</Label>
                <div className="space-y-2">
                  <Textarea
                    id="course-description"
                    value={courseDescription}
                    onChange={(e) => setCourseDescription(e.target.value)}
                    onBlur={handleCourseDescriptionSave}
                    placeholder="Enter course description"
                    rows={5}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCourseDescriptionSave}
                      disabled={updateCourseMutation.isPending}
                    >
                      Save description
                    </Button>
                  </div>
                </div>
              </div>

              {/* Thumbnail Upload */}
              <div className="space-y-3">
                <Label>Course Thumbnail</Label>
                <div className="flex items-start gap-4">
                  <div className="w-48 h-28 border rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                    {getThumbnailUrl(course.thumbnail) ? (
                      <img
                        src={getThumbnailUrl(course.thumbnail)!}
                        alt="Course thumbnail"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-[#3D4A68]" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailUpload}
                      className="hidden"
                      id="thumbnail-upload"
                      disabled={thumbnailUploading}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById("thumbnail-upload")?.click()}
                      disabled={thumbnailUploading}
                    >
                      {thumbnailUploading ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      {thumbnailUploading ? "Uploading..." : "Upload Image"}
                    </Button>
                    <p className="text-xs text-[#3D4A68]">
                      Recommended: 1280x720px (16:9 ratio). Max 5MB.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={course.status}
                    onValueChange={(value) =>
                      updateCourseMutation.mutate({
                        status: value as CourseStatus,
                        isPublished: value === "published",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select
                    value={typeof course.category === "object" ? course.category._id : course.category}
                    onValueChange={(value) =>
                      updateCourseMutation.mutate({ category: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat._id} value={cat._id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Network</Label>
                  <Select
                    value={
                      course.network?.trim()
                        ? course.network.trim()
                        : NO_NETWORK_VALUE
                    }
                    onValueChange={(value) =>
                      updateCourseMutation.mutate({
                        network: value === NO_NETWORK_VALUE ? null : value,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select network (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_NETWORK_VALUE}>
                        No network
                      </SelectItem>
                      {networkSelectOptions.map((net) => (
                        <SelectItem key={net} value={net}>
                          {net}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <Label>Course outcomes</Label>
                  <p className="text-xs text-[#3D4A68] mt-1">
                    Shown under &quot;Course Outcomes&quot; on the public course Overview tab.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Input
                    value={newObjective}
                    onChange={(e) => setNewObjective(e.target.value)}
                    placeholder="e.g. Understand the basics of…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddObjective();
                      }
                    }}
                  />
                  <Button type="button" variant="secondary" onClick={handleAddObjective}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {(course.objectives || []).length > 0 && (
                  <ul className="space-y-2">
                    {(course.objectives || []).map((obj, index) => (
                      <li
                        key={`${index}-${obj.slice(0, 24)}`}
                        className="flex items-center justify-between gap-2 p-2 border rounded-lg"
                      >
                        <span className="text-sm">{obj}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            updateCourseMutation.mutate({
                              objectives: (course.objectives || []).filter((_, i) => i !== index),
                            })
                          }
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-4 rounded-lg border p-4">
                <div>
                  <Label>Welcome and ministry impact</Label>
                  <p className="mt-1 text-xs text-[#3D4A68]">Introduce the journey, feature a leadership message, and make the practical value clear.</p>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="course-preview-video">Welcome video URL</Label><Input id="course-preview-video" type="url" defaultValue={course.previewVideo || ""} onBlur={(e) => updateCourseMutation.mutate({ previewVideo: e.target.value.trim() })} /></div>
                  <div className="space-y-2"><Label htmlFor="course-leadership-video">Leadership message URL</Label><Input id="course-leadership-video" type="url" defaultValue={course.leadershipVideo || ""} onBlur={(e) => updateCourseMutation.mutate({ leadershipVideo: e.target.value.trim() })} /></div>
                </div>
                <div className="space-y-2"><Label htmlFor="course-skills">Skills learners will gain</Label><Input id="course-skills" defaultValue={(course.skills || []).join(", ")} onBlur={(e) => updateCourseMutation.mutate({ skills: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="Digital outreach, AI-assisted content, follow-up" /></div>
                <div className="space-y-2"><Label htmlFor="course-ministry-application">How this applies to ministry</Label><Textarea id="course-ministry-application" defaultValue={course.ministryApplication || ""} onBlur={(e) => updateCourseMutation.mutate({ ministryApplication: e.target.value.trim() })} rows={4} /></div>
              </div>

              <div className="space-y-4 rounded-lg border p-4">
                <div><Label>Completion badge</Label><p className="mt-1 text-xs text-[#3D4A68]">Automatically shown as earned when the participant completes this course.</p></div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="course-badge-name">Badge name</Label><Input id="course-badge-name" defaultValue={course.badgeName || ""} onBlur={(e) => updateCourseMutation.mutate({ badgeName: e.target.value.trim() })} /></div>
                  <div className="space-y-2"><Label htmlFor="course-badge-image">Badge image URL</Label><Input id="course-badge-image" defaultValue={course.badgeImage || ""} onBlur={(e) => updateCourseMutation.mutate({ badgeImage: e.target.value.trim() })} /></div>
                </div>
                <div className="space-y-2"><Label htmlFor="course-badge-description">Badge description</Label><Textarea id="course-badge-description" defaultValue={course.badgeDescription || ""} onBlur={(e) => updateCourseMutation.mutate({ badgeDescription: e.target.value.trim() })} rows={3} /></div>
              </div>

              <div className="space-y-4 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="course-is-free">Free Course</Label>
                    <p className="text-xs text-[#3D4A68]">
                      Paid courses require Stripe checkout before enrollment.
                    </p>
                  </div>
                  <input
                    id="course-is-free"
                    type="checkbox"
                    checked={course.isFree ?? (course.price || 0) === 0}
                    onChange={(e) => {
                      const nextIsFree = e.target.checked;
                      updateCourseMutation.mutate({
                        isFree: nextIsFree,
                        price: nextIsFree ? 0 : Math.max(course.price || 0, 1),
                      });
                    }}
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="course-price">Price</Label>
                    <Input
                      id="course-price"
                      type="number"
                      min={0}
                      step="0.01"
                      disabled={course.isFree}
                      defaultValue={course.price || 0}
                      onBlur={(e) => {
                        const nextPrice = Number(e.target.value || 0);
                        updateCourseMutation.mutate({
                          isFree: false,
                          price: nextPrice,
                        });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="course-currency">Currency</Label>
                    <Select
                      value={course.currency || "USD"}
                      onValueChange={(value) =>
                        updateCourseMutation.mutate({ currency: value })
                      }
                    >
                      <SelectTrigger id="course-currency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Course Duration</Label>
                <p className="text-sm text-[#3D4A68]">
                  {course?.duration && course.duration > 0
                    ? `${course.duration} minutes (calculated from lesson videos)`
                    : "Duration is automatically calculated from the video lengths of all lessons."}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quiz Tab */}
        <TabsContent value="quiz" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Course Quiz</CardTitle>
              <CardDescription>
                Configure the quiz students must take after completing this course.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#3D4A68] mb-4">
                You can add multiple-choice questions with a single correct answer. Students will only see the quiz after they finish all lessons.
              </p>
              <Button asChild>
                <Link href={`/admin/courses/${courseId}/quiz`}>
                  Manage Quiz
                </Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Module Dialog */}
      <Dialog open={moduleDialogOpen} onOpenChange={setModuleDialogOpen}>
        <DialogContent className="w-[95vw] max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingModule ? "Edit Module" : "Add New Module"}
            </DialogTitle>
            <DialogDescription>
              {editingModule
                ? "Update the module details."
                : "Create a new module for this course."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleModuleSubmit}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="moduleTitle">Title *</Label>
                <Input
                  id="moduleTitle"
                  value={moduleForm.title}
                  onChange={(e) =>
                    setModuleForm({ ...moduleForm, title: e.target.value })
                  }
                  placeholder="Enter module title"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="moduleDescription">Description</Label>
                <Textarea
                  id="moduleDescription"
                  value={moduleForm.description}
                  onChange={(e) =>
                    setModuleForm({ ...moduleForm, description: e.target.value })
                  }
                  placeholder="Enter module description (optional)"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModuleDialogOpen(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createModuleMutation.isPending || updateModuleMutation.isPending
                }
                className="w-full sm:w-auto"
              >
                {(createModuleMutation.isPending || updateModuleMutation.isPending) && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {editingModule ? "Update Module" : "Create Module"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Lesson Dialog */}
      <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
        <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingLesson ? "Edit Lesson" : "Add New Lesson"}
            </DialogTitle>
            <DialogDescription>
              {editingLesson
                ? "Update the lesson details."
                : "Create a new lesson for this module."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLessonSubmit}>
            <div className="space-y-4 py-4">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="lessonTitle">Title *</Label>
                  <Input
                    id="lessonTitle"
                    value={lessonForm.title}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, title: e.target.value })
                    }
                    placeholder="Enter lesson title"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lessonType">Type</Label>
                  <Select
                    value={lessonForm.type}
                    onValueChange={(value: "video" | "text") =>
                      setLessonForm({ ...lessonForm, type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="text">Text/Article</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lessonDescription">Description</Label>
                <Textarea
                  id="lessonDescription"
                  value={lessonForm.description}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, description: e.target.value })
                  }
                  placeholder="Brief description of the lesson"
                  rows={2}
                />
              </div>

              {lessonForm.type === "video" && (
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="videoUrl">Video URL</Label>
                    <Input
                      id="videoUrl"
                      value={lessonForm.videoUrl}
                      onChange={(e) =>
                        setLessonForm({ ...lessonForm, videoUrl: e.target.value })
                      }
                      onBlur={(e) => {
                        const url = e.target.value;
                        if (url && lessonForm.videoDuration === 0) {
                          extractVideoDuration(url);
                        }
                      }}
                      placeholder="https://example.com/video.mp4 or YouTube URL"
                    />
                    <p className="text-xs text-[#3D4A68]">
                      Auto-detects for same-origin videos. External hosts may require manual entry.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="videoDuration">Duration (minutes)</Label>
                    <div className="relative">
                      <Input
                        id="videoDuration"
                        type="number"
                        min="0"
                        value={lessonForm.videoDuration}
                        onChange={(e) =>
                          setLessonForm({
                            ...lessonForm,
                            videoDuration: parseInt(e.target.value) || 0,
                          })
                        }
                        disabled={durationLoading}
                      />
                      {durationLoading && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Clock className="h-4 w-4 animate-spin text-[#3D4A68]" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {lessonForm.type === "text" && (
                <div className="space-y-2">
                  <Label htmlFor="lessonContent">Content</Label>
                  <Textarea
                    id="lessonContent"
                    value={lessonForm.content}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, content: e.target.value })
                    }
                    placeholder="Write your lesson content here..."
                    rows={8}
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-2">
                  <Switch
                    id="isFree"
                    checked={lessonForm.isFree}
                    onCheckedChange={(checked) =>
                      setLessonForm({ ...lessonForm, isFree: checked })
                    }
                  />
                  <Label htmlFor="isFree">Free Preview</Label>
                </div>
                <span className="text-sm text-[#3D4A68]">
                  (Allow non-enrolled users to access this lesson)
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-2">
                  <Switch
                    id="isPublished"
                    checked={lessonForm.isPublished ?? false}
                    onCheckedChange={(checked) =>
                      setLessonForm({ ...lessonForm, isPublished: checked })
                    }
                  />
                  <Label htmlFor="isPublished">Published</Label>
                </div>
                <span className="text-sm text-[#3D4A68]">
                  (Only published lessons are visible in public course curriculum)
                </span>
              </div>

              {/* Materials Section - Only show when editing */}
              {editingLesson && (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-4 w-4" />
                    <Label>Materials & Downloads</Label>
                  </div>

                  {/* Existing Materials */}
                  {(materialsData?.data || []).length > 0 && (
                    <div className="space-y-2">
                      {(materialsData?.data || []).map((material: Material) => (
                        <div
                          key={material._id}
                          className="flex items-center justify-between p-2 border rounded-lg text-sm"
                        >
                          <a
                            href={material.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline truncate flex-1"
                          >
                            {material.title}
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => deleteMaterialMutation.mutate(material._id)}
                            disabled={deleteMaterialMutation.isPending}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add New Material */}
                  <div className="space-y-2">
                    <Input
                      placeholder="Material title (e.g., Slides PDF)"
                      value={newMaterialTitle}
                      onChange={(e) => setNewMaterialTitle(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Material URL (https://...)"
                        value={newMaterialUrl}
                        onChange={(e) => setNewMaterialUrl(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddMaterial}
                        disabled={addMaterialMutation.isPending}
                      >
                        {addMaterialMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-[#3D4A68]">
                      Add downloadable files like PDFs, slides, code samples, etc.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLessonDialogOpen(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createLessonMutation.isPending || updateLessonMutation.isPending
                }
                className="w-full sm:w-auto"
              >
                {(createLessonMutation.isPending || updateLessonMutation.isPending) && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {editingLesson ? "Update Lesson" : "Create Lesson"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
