"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Video } from "lucide-react";
import { getVideoEmbedUrl, getVideoThumbnail, saveVideoProgress, getSavedVideoProgress } from "@/lib/utils/video";
import type { Lesson } from "@/types";
import { T } from "@/components/t";

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string,
        config: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: { onStateChange?: (event: { data: number }) => void };
        }
      ) => unknown;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  getPlayerState(): number;
  getCurrentTime(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
}

const YT_PLAYING = 1;
const SEEK_SECONDS = 10;

/** Keys should reach the player unless the learner is typing or has focus on another control. */
function shouldIgnoreKey(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey) return true;
  const target = e.target;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return Boolean(
    target.closest(
      'input, textarea, select, button, a[href], [role="button"], [role="tab"], [role="slider"], [role="menuitem"], [role="dialog"], [role="option"]'
    )
  );
}

export function LearningVideoPlayer({
  lesson,
  onVideoEnd,
  lessonId,
}: {
  lesson: Lesson | null;
  onVideoEnd?: () => void;
  lessonId?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const youtubePlayerRef = useRef<YouTubePlayer | null>(null);
  // The parent passes a new callback every render; keeping it in a ref stops the YouTube player being rebuilt.
  const onVideoEndRef = useRef(onVideoEnd);
  useEffect(() => {
    onVideoEndRef.current = onVideoEnd;
  }, [onVideoEnd]);
  const [ytApiLoaded, setYtApiLoaded] = useState(false);
  const [generatedPosterUrl, setGeneratedPosterUrl] = useState<string | undefined>(undefined);
  const [generatedPosterForVideoUrl, setGeneratedPosterForVideoUrl] = useState<string | null>(null);
  const lastSaveRef = useRef(0);
  const basePoster = lesson?.videoUrl ? getVideoThumbnail(lesson.videoUrl) : undefined;
  const videoPoster =
    generatedPosterForVideoUrl === lesson?.videoUrl
      ? generatedPosterUrl
      : basePoster;

  // Load YouTube API script
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const first = document.getElementsByTagName("script")[0];
      first?.parentNode?.insertBefore(tag, first);
      window.onYouTubeIframeAPIReady = () => setYtApiLoaded(true);
    } else {
      setYtApiLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!lesson?.videoUrl || !ytApiLoaded) return;
    const { type, embedUrl } = getVideoEmbedUrl(lesson.videoUrl);
    if (type !== "youtube") return;
    const videoIdMatch = embedUrl.match(/embed\/([^?]+)/);
    if (!videoIdMatch) return;
    const videoId = videoIdMatch[1];
    const containerId = `youtube-player-${lessonId || "default"}`;
    youtubePlayerRef.current = null;
    const t = setTimeout(() => {
      if (!document.getElementById(containerId) || !window.YT?.Player) return;
      youtubePlayerRef.current = new window.YT!.Player(containerId, {
        videoId,
        playerVars: { rel: 0, modestbranding: 1, autoplay: 1, controls: 1, fs: 1 },
        events: {
          onStateChange: (event: { data: number }) => {
            if (event.data === 0) onVideoEndRef.current?.();
          },
        },
      }) as YouTubePlayer;
    }, 100);
    return () => {
      clearTimeout(t);
      youtubePlayerRef.current = null;
    };
  }, [lesson?.videoUrl, ytApiLoaded, lessonId]);

  const handleVideoEnd = useCallback(() => {
    onVideoEndRef.current?.();
  }, []);

  // YouTube-style keys: Space/K play-pause, J/L or arrows seek, F fullscreen, M mute.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreKey(e)) return;
      const key = e.key.toLowerCase();
      if (![" ", "k", "j", "l", "arrowleft", "arrowright", "f", "m"].includes(key)) return;

      const video = videoRef.current;
      const yt = youtubePlayerRef.current;
      if (!video && !yt) return;
      e.preventDefault();

      if (key === " " || key === "k") {
        if (video) {
          if (video.paused) void video.play();
          else video.pause();
        } else if (yt) {
          if (yt.getPlayerState() === YT_PLAYING) yt.pauseVideo();
          else yt.playVideo();
        }
      } else if (key === "j" || key === "arrowleft" || key === "l" || key === "arrowright") {
        const delta = key === "j" || key === "arrowleft" ? -SEEK_SECONDS : SEEK_SECONDS;
        if (video) video.currentTime = Math.max(0, Math.min(video.duration || Infinity, video.currentTime + delta));
        else if (yt) yt.seekTo(Math.max(0, yt.getCurrentTime() + delta), true);
      } else if (key === "m") {
        if (video) video.muted = !video.muted;
        else if (yt) {
          if (yt.isMuted()) yt.unMute();
          else yt.mute();
        }
      } else if (key === "f") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void containerRef.current?.requestFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current && lessonId) {
      const v = videoRef.current;
      if (v.currentTime - lastSaveRef.current >= 5) {
        lastSaveRef.current = v.currentTime;
        saveVideoProgress(lessonId, v.currentTime, v.duration);
      }
    }
  }, [lessonId]);

  const handleLoadedMetadata = useCallback(() => {
    if (videoRef.current && lessonId) {
      const v = videoRef.current;
      const saved = getSavedVideoProgress(lessonId);
      if (saved != null && saved < v.duration - 5) {
        v.currentTime = saved;
      }
    }
  }, [lessonId]);

  const handleLoadedData = () => {
    if (!videoRef.current || videoPoster) return;
    const v = videoRef.current;
    const embedUrl = lesson?.videoUrl ? getVideoEmbedUrl(lesson.videoUrl).embedUrl : "";
    const temp = document.createElement("video");
    temp.crossOrigin = "anonymous";
    temp.src = v.currentSrc || embedUrl;
    temp.currentTime = Math.min(1, v.duration * 0.1);
    temp.addEventListener(
      "seeked",
      () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = temp.videoWidth || 1280;
          canvas.height = temp.videoHeight || 720;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(temp, 0, 0, canvas.width, canvas.height);
            setGeneratedPosterForVideoUrl(lesson?.videoUrl || null);
            setGeneratedPosterUrl(canvas.toDataURL("image/jpeg", 0.8));
          }
        } catch {
          // ignore
        }
        temp.remove();
      },
      { once: true }
    );
    temp.addEventListener("error", () => temp.remove(), { once: true });
  };

  if (!lesson) {
    return (
      <div className="aspect-video bg-[#00329C] flex items-center justify-center rounded-2xl">
        <p className="text-[#5A6780] font-sans"><T>Select a lesson to start learning</T></p>
      </div>
    );
  }

  if (!lesson.videoUrl) {
    return (
      <div className="aspect-video bg-[#00329C] flex items-center justify-center rounded-2xl">
        <div className="text-center">
          <Video className="h-16 w-16 text-white mx-auto mb-4" aria-hidden="true" />
          <p className="text-white"><T>No video for this lesson</T></p>
          {lesson.type === "text" && (
            <p className="mt-2 text-sm text-white"><T>This is a text-based lesson. See content below.</T></p>
          )}
        </div>
      </div>
    );
  }

  const { type, embedUrl } = getVideoEmbedUrl(lesson.videoUrl);

  if (type === "youtube") {
    const containerId = `youtube-player-${lessonId || "default"}`;
    return (
      <div ref={containerRef} className="aspect-video bg-[#0B1A44] rounded-2xl overflow-hidden">
        <div id={containerId} className="w-full h-full" />
      </div>
    );
  }

  if (type === "vimeo") {
    return (
      <div className="aspect-video bg-[#0B1A44] rounded-2xl overflow-hidden">
        <iframe
          src={`${embedUrl}?api=1&autoplay=1`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          title={lesson.title}
        />
      </div>
    );
  }

  if (embedUrl.includes("drive.google.com") || embedUrl.includes("loom.com")) {
    return (
      <div className="aspect-video bg-[#0B1A44] rounded-2xl overflow-hidden">
        <iframe
          src={embedUrl}
          className="w-full h-full"
          allow="autoplay; encrypted-media"
          allowFullScreen
          title={lesson.title}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="aspect-video bg-[#0B1A44] relative group rounded-2xl overflow-hidden">
      <video
        ref={videoRef}
        className="w-full h-full"
        controls
        controlsList="nodownload"
        playsInline
        autoPlay
        onEnded={handleVideoEnd}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onLoadedData={handleLoadedData}
        onPause={() => {
          if (lessonId && videoRef.current) {
            saveVideoProgress(lessonId, videoRef.current.currentTime, videoRef.current.duration);
          }
        }}
        poster={videoPoster}
      >
        <source src={embedUrl} type="video/mp4" />
        <source src={embedUrl} type="video/webm" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
}
