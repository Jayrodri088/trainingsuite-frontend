"use client";

import { WordmarkShader } from "@/components/layout/wordmark-shader";
import { QueryError } from "@/components/ui/query-error";
import { useState, useEffect, Suspense, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Search, LayoutGrid, List, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCategories, useEnrollments } from "@/hooks";
import { adminApi } from "@/lib/api/admin";
import { coursesApi } from "@/lib/api/courses";
import type { Course, CourseFilters, Enrollment } from "@/types";
import { cn } from "@/lib/utils";
import { T, usePageTranslation, useT } from "@/components/t";
import { CourseCardPublic, CourseCardPublicSkeleton } from "@/components/courses/course-card-public";
import { COURSE_LANGUAGES } from "@/components/courses/courses-filter-sidebar";
import { siteFonts } from "@/lib/fonts";
import { CoursesLoading } from "@/components/courses/courses-loading";
import { normalizeSearchQuery } from "@/lib/normalize";

const COURSES_VIEW_MODE_STORAGE_KEY = "trainingsuite:courses-view-mode";

function CoursesContent() {
  const searchParams = useSearchParams();
  const { t } = useT();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COURSES_VIEW_MODE_STORAGE_KEY);
      if (raw === "grid" || raw === "list") setViewMode(raw);
    } catch {
      /* ignore */
    }
  }, []);

  const setViewModeAndPersist = (mode: "grid" | "list") => {
    setViewMode(mode);
    try {
      localStorage.setItem(COURSES_VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      /* ignore */
    }
  };
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const normalizedSearch = useMemo(
    () => (searchQuery.trim() ? normalizeSearchQuery(searchQuery) : ""),
    [searchQuery]
  );
  const [filters, setFilters] = useState<CourseFilters>({
    status: "published",
    sort: "createdAt",
    order: "desc",
    limit: 200,
  });

  const sortOptions = [
    { value: "enrollmentCount", label: t("Most Popular") },
    { value: "rating", label: t("Highest Rated") },
    { value: "createdAt", label: t("Newest") },
    { value: "title", label: t("Title") },
  ];

  const { data: coursesResponse, isLoading, isError, refetch } = useQuery({
    queryKey: ["public-courses", filters, normalizedSearch],
    queryFn: () =>
      coursesApi.getAllPublic({ ...filters, search: normalizedSearch || undefined }),
  });

  const { data: categoriesResponse } = useCategories();
  const { data: enrollmentsResponse } = useEnrollments();
  const { data: configResponse } = useQuery({
    queryKey: ["site-config"],
    queryFn: adminApi.getConfig,
  });

  const courses = ((coursesResponse?.data || []) as Course[]).filter(
    (course) => Boolean(course?._id && course.title)
  );
  const categories = categoriesResponse?.data || [];
  const networks = configResponse?.data?.networks || [];

  const enrollmentMap = useMemo(() => {
  const enrollments = enrollmentsResponse?.data || [];
    const map = new Map<string, Enrollment>();
  enrollments.forEach((enrollment) => {
    const courseId = typeof enrollment.course === "object" && enrollment.course ? enrollment.course._id : enrollment.course;
      map.set(courseId, enrollment);
    });
    return map;
  }, [enrollmentsResponse?.data]);

  const activeFiltersCount = [filters.category, filters.network, filters.language].filter(Boolean).length;
  const dynamicCourseTexts = courses.flatMap((course) =>
    [course.title, course.description].filter(Boolean) as string[]
  );
  const dynamicCategoryTexts = categories.map((category) => category.name).filter(Boolean);
  const dynamicNetworkTexts = networks.filter((network): network is string => Boolean(network));

  usePageTranslation([
    ...dynamicCourseTexts,
    ...dynamicCategoryTexts,
    ...dynamicNetworkTexts,
  ]);

  const clearAll = () => {
    setSearchQuery("");
    setFilters({ status: "published", sort: "createdAt", order: "desc", limit: 200 });
  };
  const filterTrigger = "data-[size=default]:h-10 w-full gap-2 rounded-full border-0 bg-[#F1F5FB] px-4 text-[15px] font-medium text-[#0B1A44] shadow-none transition-colors duration-150 hover:bg-[#E9EFF9] sm:w-auto";
  const activeTrigger = "!bg-[#0052CC]/10 !text-[#0052CC] [&_svg]:!text-[#0052CC]";
  const viewButton = (mode: "grid" | "list") =>
    `inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ${viewMode === mode ? "bg-white text-[#0052CC] shadow-[0_1px_2px_rgb(11_26_68/0.12)]" : "text-[#3D4A68] hover:text-[#0B1A44]"}`;

  if (isError) return <QueryError onRetry={() => refetch()} padded />;

  return (
    <div className={`${siteFonts} min-h-screen bg-white`}>
      <section className="bg-[#00329C] text-white">
        <div className="site-wrap grid grid-cols-1 gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:items-end lg:gap-16 lg:py-20">
          <div>
            <WordmarkShader as="h1" text={t("Courses")} className="display text-[clamp(44px,6vw,88px)] !leading-[0.95] text-white" />
            <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-white/80">
              <T>Browse our training resources and start your preparation</T>
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3D4A68]" aria-hidden="true" />
            <input
              type="search"
              aria-label={t("Search courses...")}
              placeholder={t("Search courses...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 w-full rounded-lg bg-white pl-12 pr-12 text-base text-[#0B1A44] outline-none placeholder:text-[#3D4A68] focus-visible:ring-2 focus-visible:ring-[#FFC42E] [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={t("Clear search")}
                onClick={() => setSearchQuery("")}
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-[#3D4A68] transition-colors duration-150 hover:text-[#0B1A44]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="site-wrap py-10 lg:py-16">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {categories.length > 0 && (
            <Select value={filters.category || "all"} onValueChange={(v) => setFilters({ ...filters, category: v === "all" ? undefined : v })}>
              <SelectTrigger aria-label={t("Category")} className={cn(filterTrigger, filters.category && activeTrigger)}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all"><T>All categories</T></SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category._id}>{t(category.name)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {networks.length > 0 && (
            <Select value={filters.network || "all"} onValueChange={(v) => setFilters({ ...filters, network: v === "all" ? undefined : v })}>
              <SelectTrigger aria-label={t("Network")} className={cn(filterTrigger, filters.network && activeTrigger)}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all"><T>All networks</T></SelectItem>
                {networks.map((network) => (
                  <SelectItem key={network} value={network}>{t(network)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select value={filters.language || "all"} onValueChange={(v) => setFilters({ ...filters, language: v === "all" ? undefined : v })}>
            <SelectTrigger aria-label={t("Language")} className={cn(filterTrigger, filters.language && activeTrigger)}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all"><T>All languages</T></SelectItem>
              {COURSE_LANGUAGES.map((lang) => (
                <SelectItem key={lang.code} value={lang.code}>{lang.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {activeFiltersCount > 0 && (
            <button type="button" onClick={clearAll} className="min-h-10 px-2 text-[15px] font-semibold text-[#0052CC] transition-colors duration-150 hover:text-[#003D99]">
              <T>Clear Filters</T>
            </button>
          )}
          <div className="flex items-center gap-2 sm:ml-auto">
          <Select value={filters.sort} onValueChange={(value) => setFilters({ ...filters, sort: value as CourseFilters["sort"] })}>
            <SelectTrigger aria-label={t("Sort by")} className={filterTrigger}><SelectValue placeholder={t("Sort by")} /></SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="hidden rounded-full bg-[#F1F5FB] p-1 sm:flex">
            <button type="button" aria-label={t("Grid view")} aria-pressed={viewMode === "grid"} className={viewButton("grid")} onClick={() => setViewModeAndPersist("grid")}>
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" aria-label={t("List view")} aria-pressed={viewMode === "list"} className={viewButton("list")} onClick={() => setViewModeAndPersist("list")}>
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          </div>
        </div>

        <p className="mb-6 text-sm text-[#3D4A68]">
          {isLoading ? (
            <T>Loading...</T>
          ) : (
            <>
              <T>Showing</T> <span className="font-semibold text-[#0B1A44]">{courses.length}</span>
              {coursesResponse?.pagination?.total ? <> {t("of")} {coursesResponse.pagination.total}</> : null} <T>courses</T>
              {normalizedSearch ? (
                <>
                  {" "}
                  <T>for</T>{" "}
                  <span className="font-semibold text-[#0B1A44]">&ldquo;{normalizedSearch}&rdquo;</span>
                </>
              ) : null}
            </>
          )}
        </p>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((i) => <CourseCardPublicSkeleton key={i} />)}
          </div>
        ) : courses.length > 0 ? (
          <div className={viewMode === "grid" ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-4"}>
            {courses.map((course: Course) => (
              <CourseCardPublic
                key={course._id}
                course={course}
                enrollment={enrollmentMap.get(course._id)}
                viewMode={viewMode}
                languages={COURSE_LANGUAGES}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#F1F5FB] px-6 py-16 text-center">
            <p className="display mb-2 text-[28px] text-[#0B1A44]"><T>No courses found.</T></p>
            <p className="mb-6 text-lg text-[#3D4A68]"><T>Try adjusting your search or filters.</T></p>
            <button type="button" onClick={clearAll} className="inline-flex h-12 items-center rounded-lg bg-[#0052CC] px-6 text-base font-semibold text-white transition-[background-color,scale] duration-150 hover:bg-[#003D99] active:scale-[0.97]">
              <T>Clear all filters</T>
            </button>
          </div>
        )}

        {coursesResponse?.pagination && coursesResponse.pagination.totalPages > 1 && (
          <p className="mt-8 text-center text-base text-[#3D4A68]">
            <T>Page</T> {coursesResponse.pagination.page} <T>of</T> {coursesResponse.pagination.totalPages}
          </p>
        )}
      </section>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<CoursesLoading />}>
      <CoursesContent />
    </Suspense>
  );
}
