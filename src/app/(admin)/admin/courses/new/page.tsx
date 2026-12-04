"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Save,
  Loader2,
  X,
  Plus,
  Upload,
  ImageIcon,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { coursesApi, CreateCourseData } from "@/lib/api/courses";
import { adminApi } from "@/lib/api/admin";
import { categoriesApi } from "@/lib/api/categories";
import { uploadApi } from "@/lib/api/upload";
import { invalidateCourseCollections } from "@/lib/query-keys";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
export default function AdminCreateCoursePage() {
  const router = useRouter();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<CreateCourseData>({
    title: "",
    description: "",
    category: "",
    network: undefined,
    isFree: true,
    price: 0,
    currency: "USD",
    duration: 0,
    requirements: [],
    objectives: [],
    tags: [],
    thumbnail: "",
    previewVideo: "",
    leadershipVideo: "",
    ministryApplication: "",
    skills: [],
    badgeName: "",
    badgeImage: "",
    badgeDescription: "",
  });

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  const [newRequirement, setNewRequirement] = useState("");
  const [newObjective, setNewObjective] = useState("");
  const [newTag, setNewTag] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: () => categoriesApi.getAll(),
  });
  const { data: configData } = useQuery({
    queryKey: ["admin-config"],
    queryFn: adminApi.getConfig,
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateCourseData) => coursesApi.create(data),
    onSuccess: (response) => {
      void invalidateCourseCollections(queryClient);
      toast({ title: "Course created successfully", variant: "success" });
      if (response?.data?._id) {
        router.push(`/admin/courses/${response.data._id}`);
      } else {
        router.push("/admin/courses");
      }
    },
    onError: () => {
      toast({ title: "Failed to create course", variant: "destructive" });
    },
  });

  const categories = categoriesData?.data || [];
  const networks = configData?.data?.networks || [];

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: "File size must be less than 5MB", variant: "destructive" });
        return;
      }
      if (!file.type.startsWith("image/")) {
        toast({ title: "Please select an image file", variant: "destructive" });
        return;
      }
      setThumbnailFile(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim() || formData.title.trim().length < 3) {
      toast({ title: "Title must be at least 3 characters", variant: "destructive" });
      return;
    }
    if (!formData.description.trim() || formData.description.trim().length < 20) {
      toast({ title: "Description must be at least 20 characters", variant: "destructive" });
      return;
    }
    if (!formData.category) {
      toast({ title: "Category is required", variant: "destructive" });
      return;
    }
    if (formData.isFree === false && Number(formData.price || 0) <= 0) {
      toast({ title: "Paid courses must have a price greater than 0", variant: "destructive" });
      setAdvancedOpen(true);
      requestAnimationFrame(() => document.getElementById("price")?.focus());
      return;
    }

    let thumbnailUrl = formData.thumbnail;

    // Upload thumbnail if a file was selected
    if (thumbnailFile) {
      try {
        setIsUploadingThumbnail(true);
        const uploadResponse = await uploadApi.uploadThumbnail(thumbnailFile);
        thumbnailUrl = uploadResponse.data?.fileUrl || "";
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to upload thumbnail";
        toast({ title: message, variant: "destructive" });
        setIsUploadingThumbnail(false);
        return;
      }
      setIsUploadingThumbnail(false);
    }

    createMutation.mutate({
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      network: formData.network,
      isFree: formData.isFree ?? true,
      price: formData.isFree ? 0 : Number(formData.price || 0),
      currency: (formData.currency || "USD").toUpperCase(),
      requirements: formData.requirements,
      objectives: formData.objectives,
      tags: formData.tags,
      thumbnail: thumbnailUrl || undefined,
      previewVideo: formData.previewVideo?.trim() || undefined,
      leadershipVideo: formData.leadershipVideo?.trim() || undefined,
      ministryApplication: formData.ministryApplication?.trim() || undefined,
      skills: formData.skills,
      badgeName: formData.badgeName?.trim() || undefined,
      badgeImage: formData.badgeImage?.trim() || undefined,
      badgeDescription: formData.badgeDescription?.trim() || undefined,
    });
  };

  const addRequirement = () => {
    if (newRequirement.trim()) {
      setFormData({
        ...formData,
        requirements: [...(formData.requirements || []), newRequirement.trim()],
      });
      setNewRequirement("");
    }
  };

  const removeRequirement = (index: number) => {
    setFormData({
      ...formData,
      requirements: formData.requirements?.filter((_, i) => i !== index),
    });
  };

  const addObjective = () => {
    if (newObjective.trim()) {
      setFormData({
        ...formData,
        objectives: [...(formData.objectives || []), newObjective.trim()],
      });
      setNewObjective("");
    }
  };

  const removeObjective = (index: number) => {
    setFormData({
      ...formData,
      objectives: formData.objectives?.filter((_, i) => i !== index),
    });
  };

  const addTag = () => {
    if (newTag.trim() && !(formData.tags || []).includes(newTag.trim())) {
      setFormData({
        ...formData,
        tags: [...(formData.tags || []), newTag.trim()],
      });
      setNewTag("");
    }
  };

  const removeTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags?.filter((t) => t !== tag),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="hit-area" asChild>
          <Link href="/admin/courses">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create New Course</h1>
          <p className="text-[#3D4A68]">
            Fill in the details to create a new course.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Enter the basic details of the course.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Course Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter course title"
                    required
                  />
                  <p className="text-xs text-[#3D4A68]">
                    Minimum 3 characters ({formData.title.length}/3)
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe what students will learn in this course..."
                    rows={5}
                    required
                  />
                  <p className="text-xs text-[#3D4A68]">
                    Minimum 20 characters ({formData.description.length}/20)
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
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
              </CardContent>
            </Card>

            <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen} className="space-y-6">
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="flex w-full items-center justify-between rounded-lg border-[#0B1A44]/15 px-4 py-6 font-semibold"
                >
                  Advanced settings
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-150 ease-press",
                      advancedOpen && "rotate-180"
                    )}
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-6 data-[state=closed]:animate-none data-[state=open]:animate-none">
                <Card>
                  <CardHeader>
                    <CardTitle>Pricing &amp; visibility</CardTitle>
                    <CardDescription>Optional network, pricing, and duration details.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="network">Network</Label>
                      <Select
                        value={formData.network ?? ""}
                        onValueChange={(value) => setFormData({ ...formData, network: value || undefined })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select network (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          {networks.map((net) => (
                            <SelectItem key={net} value={net}>
                              {net}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-4 rounded-lg border p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="isFree">Free Course</Label>
                          <p className="text-xs text-[#3D4A68]">
                            Turn off for paid courses.
                          </p>
                        </div>
                        <input
                          id="isFree"
                          type="checkbox"
                          checked={formData.isFree ?? true}
                          onChange={(e) => {
                            const nextIsFree = e.target.checked;
                            setFormData({
                              ...formData,
                              isFree: nextIsFree,
                              price: nextIsFree ? 0 : formData.price || 0,
                            });
                          }}
                        />
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="price">Price</Label>
                          <Input
                            id="price"
                            type="number"
                            min={0}
                            step="0.01"
                            disabled={formData.isFree}
                            value={formData.price ?? 0}
                            onChange={(e) =>
                              setFormData({ ...formData, price: Number(e.target.value || 0) })
                            }
                            placeholder="0.00"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="currency">Currency</Label>
                          <Select
                            value={formData.currency || "USD"}
                            onValueChange={(value) => setFormData({ ...formData, currency: value })}
                          >
                            <SelectTrigger id="currency">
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
                        Duration is automatically calculated from the video lengths of all lessons in the course.
                      </p>
                    </div>
                  </CardContent>
                </Card>

            <Card>
              <CardHeader>
                <CardTitle>Welcome and Ministry Impact</CardTitle>
                <CardDescription>Set expectations, introduce leadership, and explain how learners will use the training.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="previewVideo">Welcome video URL</Label>
                    <Input id="previewVideo" type="url" value={formData.previewVideo || ""} onChange={(e) => setFormData({ ...formData, previewVideo: e.target.value })} placeholder="https://youtube.com/watch?v=..." />
                    <p className="text-xs text-[#3D4A68]">Recommended length: 1–2 minutes.</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="leadershipVideo">Leadership message URL</Label>
                    <Input id="leadershipVideo" type="url" value={formData.leadershipVideo || ""} onChange={(e) => setFormData({ ...formData, leadershipVideo: e.target.value })} placeholder="https://youtube.com/watch?v=..." />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="skills">Skills learners will gain</Label>
                  <Input id="skills" value={(formData.skills || []).join(", ")} onChange={(e) => setFormData({ ...formData, skills: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="Digital outreach, AI-assisted content, follow-up" />
                  <p className="text-xs text-[#3D4A68]">Separate skills with commas.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ministryApplication">How this applies to ministry</Label>
                  <Textarea id="ministryApplication" value={formData.ministryApplication || ""} onChange={(e) => setFormData({ ...formData, ministryApplication: e.target.value })} placeholder="Explain the practical ministry application of this course..." rows={4} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Completion Badge</CardTitle>
                <CardDescription>This badge is earned automatically when the course is completed.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="badgeName">Badge name</Label><Input id="badgeName" value={formData.badgeName || ""} onChange={(e) => setFormData({ ...formData, badgeName: e.target.value })} placeholder="Digital Evangelist" /></div>
                  <div className="space-y-2"><Label htmlFor="badgeImage">Badge image URL</Label><Input id="badgeImage" value={formData.badgeImage || ""} onChange={(e) => setFormData({ ...formData, badgeImage: e.target.value })} placeholder="https://.../badge.png" /></div>
                </div>
                <div className="space-y-2"><Label htmlFor="badgeDescription">Badge description</Label><Textarea id="badgeDescription" value={formData.badgeDescription || ""} onChange={(e) => setFormData({ ...formData, badgeDescription: e.target.value })} placeholder="Awarded for completing this course and demonstrating..." rows={3} /></div>
              </CardContent>
            </Card>

            {/* Requirements */}
            <Card>
              <CardHeader>
                <CardTitle>Requirements</CardTitle>
                <CardDescription>
                  What should students know before taking this course?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <Input
                    value={newRequirement}
                    onChange={(e) => setNewRequirement(e.target.value)}
                    placeholder="Add a requirement..."
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addRequirement())}
                  />
                  <Button type="button" className="h-10 w-10 shrink-0" onClick={addRequirement}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {(formData.requirements || []).length > 0 && (
                  <ul className="space-y-2">
                    {formData.requirements?.map((req, index) => (
                      <li key={index} className="flex items-center justify-between gap-3 rounded-lg border p-2">
                        <span className="text-sm">{req}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="hit-area h-10 w-10"
                          onClick={() => removeRequirement(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Course Outcomes */}
            <Card>
              <CardHeader>
                <CardTitle>Course Outcomes</CardTitle>
                <CardDescription>
                  What will students be able to do after completing this course?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <Input
                    value={newObjective}
                    onChange={(e) => setNewObjective(e.target.value)}
                    placeholder="Add an outcome (e.g., 'Understand the basics of...')"
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addObjective())}
                  />
                  <Button type="button" className="h-10 w-10 shrink-0" onClick={addObjective}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {(formData.objectives || []).length > 0 && (
                  <ul className="space-y-2">
                    {formData.objectives?.map((obj, index) => (
                      <li key={index} className="flex items-center justify-between gap-3 rounded-lg border p-2">
                        <span className="text-sm">{obj}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="hit-area h-10 w-10"
                          onClick={() => removeObjective(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Thumbnail */}
            <Card>
              <CardHeader>
                <CardTitle>Course Thumbnail</CardTitle>
                <CardDescription>
                  Upload an image for the course thumbnail.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {thumbnailPreview ? (
                    <div className="relative aspect-video rounded-lg overflow-hidden border">
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="w-full h-full object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-7 w-7"
                        onClick={() => {
                          setThumbnailFile(null);
                          setThumbnailPreview("");
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <label
                      htmlFor="thumbnail-upload"
                      className="flex flex-col items-center justify-center aspect-video border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                    >
                      <ImageIcon className="h-10 w-10 text-[#3D4A68] mb-2" />
                      <span className="text-sm text-[#3D4A68]">Click to upload</span>
                      <span className="text-xs text-[#3D4A68] mt-1">PNG, JPG up to 5MB</span>
                    </label>
                  )}
                  <input
                    id="thumbnail-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleThumbnailChange}
                  />
                  {!thumbnailPreview && (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => document.getElementById("thumbnail-upload")?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Thumbnail
                    </Button>
                  )}
                  <p className="text-xs text-[#3D4A68]">
                    Recommended: 1280x720px (16:9 ratio)
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Tags */}
            <Card>
              <CardHeader>
                <CardTitle>Tags</CardTitle>
                <CardDescription>
                  Add tags to help students find the course.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add a tag..."
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  />
                  <Button type="button" onClick={addTag} size="icon" className="h-10 w-10 shrink-0">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {(formData.tags || []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.tags?.map((tag) => (
                      <Badge key={tag} variant="secondary" className="pr-1">
                        {tag}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="hit-area ml-2 h-8 w-8 hover:bg-transparent"
                          onClick={() => removeTag(tag)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-6">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createMutation.isPending || isUploadingThumbnail}
                >
                  {isUploadingThumbnail ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Create Course
                    </>
                  )}
                </Button>
                <p className="text-xs text-[#3D4A68] text-center mt-3">
                  You can add modules and lessons after creating the course.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
