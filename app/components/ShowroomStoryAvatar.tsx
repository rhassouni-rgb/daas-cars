"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  X,
  MessageCircle,
  Car,
  Pause,
  Play,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Share2,
  Check,
} from "lucide-react";

export interface ShowroomStory {
  _id: string;
  title: string;
  mediaType: "image" | "video";
  imageUrl?: string;
  videoUrl?: string;
  priceTag?: string;
  createdAt: string;
  linkedProductId?: string;
}

interface ShowroomStoryAvatarProps {
  logoUrl: string;
  showroomName?: string;
  whatsappNumber: string;
  stories: ShowroomStory[];
  onLogoClick: () => void;
  onSelectProduct?: (productId: string) => void;
}

// ================= ثوابت =================
const IMAGE_DURATION = 6000; // مدة عرض الصورة (ms)
const DISMISS_THRESHOLD = 110; // مسافة السحب لأسفل للإغلاق (px)
const SWIPE_X_THRESHOLD = 50; // مسافة السحب الأفقي للتنقل (px)
const CLOSE_MS = 240; // مدة أنيميشن الإغلاق

type TouchState = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  axis: "x" | "y" | null;
};

export default function ShowroomStoryAvatar({
  logoUrl,
  showroomName = "DAAS CARS",
  whatsappNumber,
  stories,
  onLogoClick,
  onSelectProduct,
}: ShowroomStoryAvatarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [hasUnseen, setHasUnseen] = useState(false);
  const [isPaused, setIsPaused] = useState(false); // إيقاف يدوي
  const [isHolding, setIsHolding] = useState(false); // إيقاف مؤقت أثناء الضغط المطوّل
  const [isMuted, setIsMuted] = useState(true);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambientRef = useRef<HTMLVideoElement | null>(null);
  const progressRef = useRef(0);
  const touchRef = useRef<TouchState | null>(null);
  const suppressClickUntil = useRef(0);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // === إضافة: تتبّع الستوري التي يشاهدها المستخدم الآن (لمزامنة الإضافة/الحذف) ===
  const viewingIdRef = useRef<string | null>(null);

  const hasActiveStories = Boolean(stories && stories.length > 0);
  const currentStory = hasActiveStories ? stories[currentIndex] : null;

  const currentId = currentStory?._id ?? null;
  const isVideo = Boolean(
    currentStory &&
      currentStory.mediaType === "video" &&
      currentStory.videoUrl &&
      errorId !== currentStory._id
  );

  const hasMedia = Boolean(
    currentStory && (isVideo || currentStory.imageUrl || currentStory.videoUrl)
  );

  const mediaReady =
    !hasMedia ||
    loadedId === currentId ||
    (currentId !== null && errorId === currentId);

  const paused = isPaused || isHolding || isDragging || isClosing;

  useEffect(() => {
    setMounted(true);

    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // ================= حالة "لم تُشاهد" =================
  useEffect(() => {
    if (!hasActiveStories) {
      setHasUnseen(false);
      return;
    }

    const latestStoryId = stories[0]._id;
    let seenStoryId: string | null = null;

    try {
      seenStoryId = localStorage.getItem("daas_last_seen_story");
    } catch {
      seenStoryId = null;
    }

    setHasUnseen(seenStoryId !== latestStoryId);
  }, [stories, hasActiveStories]);

  // ================= إصلاح: مزامنة العارض مع تغيّر الستوريات (إضافة/حذف) أثناء الفتح =================
  useEffect(() => {
    if (!isOpen) return;

    // اختفت كل الستوريات: أغلق العارض فوراً وأزل قفل التمرير
    if (stories.length === 0) {
      setIsOpen(false);
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      setIsHolding(false);
      return;
    }

    const id = viewingIdRef.current;
    const idx = id ? stories.findIndex((s) => s._id === id) : -1;

    if (idx >= 0) {
      // الستوري الحالية ما زالت موجودة: أبقِ المستخدم عليها حتى لو تغيّر ترتيبها
      if (idx !== currentIndex) setCurrentIndex(idx);
    } else if (currentIndex > stories.length - 1) {
      // حُذفت الستوري الحالية وكانت الأخيرة: انتقل لآخر ستوري متاحة
      progressRef.current = 0;
      setProgress(0);
      setCurrentIndex(stories.length - 1);
    } else {
      // حُذفت الستوري الحالية: ستظهر التي حلّت مكانها من البداية
      progressRef.current = 0;
      setProgress(0);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stories]);

  // يجب أن يبقى بعد تأثير المزامنة أعلاه (الأول يقرأ آخر ستوري قبل التغيير)
  useEffect(() => {
    viewingIdRef.current = isOpen ? currentStory?._id ?? null : null;
  });

  // ================= فتح / إغلاق =================
  const handleAvatarClick = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();

    if (hasActiveStories) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      setCurrentIndex(0);
      progressRef.current = 0;
      setProgress(0);
      setIsPaused(false);
      setIsHolding(false);
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      setIsOpen(true);
      setHasUnseen(false);

      try {
        localStorage.setItem("daas_last_seen_story", stories[0]._id);
      } catch {
        /* تجاهل */
      }
    } else {
      onLogoClick();
    }
  };

  const closeViewer = useCallback(() => {
    if (closeTimerRef.current) return;

    setIsClosing(true);

    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      setDragY(0);
      setIsDragging(false);
      setIsHolding(false);
      progressRef.current = 0;
      setProgress(0);
      closeTimerRef.current = null;
    }, CLOSE_MS);
  }, []);

  // ================= التنقل =================
  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      progressRef.current = 0;
      setProgress(0);
      setCurrentIndex((prev) => prev + 1);
    } else {
      closeViewer();
    }
  }, [currentIndex, stories.length, closeViewer]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      progressRef.current = 0;
      setProgress(0);
      setCurrentIndex((prev) => prev - 1);
    } else {
      // الستوري الأولى: إعادة التشغيل من البداية
      progressRef.current = 0;
      setProgress(0);

      if (videoRef.current) videoRef.current.currentTime = 0;
    }
  }, [currentIndex]);

  // ================= لوحة المفاتيح =================
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") handleNext(); // RTL: اليسار = التالي
      if (e.key === "ArrowRight") handlePrev(); // RTL: اليمين = السابق
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleNext, handlePrev, closeViewer]);

  // ================= قفل تمرير الصفحة أثناء العرض =================
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // ================= تحميل مسبق للستوري التالية =================
  useEffect(() => {
    if (!isOpen || !hasActiveStories) return;

    const next = stories[currentIndex + 1];

    if (next && next.imageUrl && next.mediaType !== "video") {
      const img = new Image();
      img.src = next.imageUrl;
    }
  }, [isOpen, currentIndex, stories, hasActiveStories]);

  // ================= تشغيل / إيقاف الفيديو =================
  useEffect(() => {
    if (!isOpen) return;

    const main = videoRef.current;
    const amb = ambientRef.current;

    if (paused || !mediaReady) {
      main?.pause();
      amb?.pause();
    } else {
      main?.play().catch(() => {
        // المتصفح منع التشغيل بالصوت: نعود للكتم
        setIsMuted(true);
      });

      amb?.play().catch(() => {});
    }
  }, [paused, mediaReady, currentIndex, isOpen]);

  // ================= كتم / إلغاء الكتم =================
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted, currentIndex, isOpen, mediaReady]);

  // ================= شريط التقدّم (فيديو حقيقي / صور بمؤقت) =================
  useEffect(() => {
    if (!isOpen || !hasActiveStories || paused || !mediaReady) return;

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const delta = now - last;
      last = now;

      let p = progressRef.current;
      const v = videoRef.current;

      if (isVideo && v && isFinite(v.duration) && v.duration > 0) {
        p = v.ended ? 100 : (v.currentTime / v.duration) * 100;
      } else {
        p += (delta / IMAGE_DURATION) * 100;
      }

      if (p >= 100) {
        progressRef.current = 100;
        setProgress(100);
        handleNext();
        return;
      }

      progressRef.current = p;
      setProgress(p);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [
    isOpen,
    currentIndex,
    hasActiveStories,
    paused,
    mediaReady,
    isVideo,
    handleNext,
  ]);

  // ================= الإيماءات (لمس) =================
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];

    touchRef.current = {
      x: t.clientX,
      y: t.clientY,
      dx: 0,
      dy: 0,
      axis: null,
    };

    setIsHolding(true);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const g = touchRef.current;
    if (!g) return;

    const t = e.touches[0];
    const dx = t.clientX - g.x;
    const dy = t.clientY - g.y;

    g.dx = dx;
    g.dy = dy;

    if (!g.axis) {
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        g.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x";
      } else {
        return;
      }
    }

    if (g.axis === "y") {
      setIsDragging(true);
      setDragY(Math.max(0, dy));
    }
  };

  const onTouchEnd = () => {
    const g = touchRef.current;
    touchRef.current = null;

    setIsHolding(false);

    if (!g) return;

    if (g.axis) suppressClickUntil.current = Date.now() + 350;

    if (g.axis === "y") {
      setIsDragging(false);

      if (g.dy > DISMISS_THRESHOLD) {
        setDragY(420);
        closeViewer();
      } else {
        setDragY(0);
      }
    } else if (g.axis === "x" && Math.abs(g.dx) > SWIPE_X_THRESHOLD) {
      // RTL: السحب لليسار = التالي، السحب لليمين = السابق
      if (g.dx < 0) handleNext();
      else handlePrev();
    }
  };

  // ================= الضغط المطوّل باستخدام Pointer Events =================
  // الضغط على مساحة الصورة يوقف الفيديو أو المؤقت ويخفي واجهة النصوص مؤقتاً.
  // بمجرد رفع الإصبع أو زر الفأرة، تعود الواجهة ويُستأنف العرض.
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    setIsHolding(true);
  };

  const onPointerUp = () => {
    setIsHolding(false);
  };

  const onPointerCancel = () => {
    setIsHolding(false);
  };

  const onTapPrev = () => {
    if (Date.now() < suppressClickUntil.current) return;
    handlePrev();
  };

  const onTapNext = () => {
    if (Date.now() < suppressClickUntil.current) return;
    handleNext();
  };

  const stopHold = {
    onMouseDown: (e: React.MouseEvent) => e.stopPropagation(),
    onTouchStart: (e: React.TouchEvent) => e.stopPropagation(),
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
    onPointerCancel: (e: React.PointerEvent) => e.stopPropagation(),
  };

  // ================= مشاركة / نسخ الرابط =================
  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();

    const url = typeof window !== "undefined" ? window.location.href : "";
    let ok = false;

    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      try {
        if (navigator.share) {
          await navigator.share({ title: showroomName, url });
          ok = true;
        }
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);

      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);

      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  // ================= أدوات مساعدة =================
  const getTimeAgo = (isoDate: string) => {
    const diffMinutes = Math.floor(
      (Date.now() - new Date(isoDate).getTime()) / (1000 * 60)
    );

    if (diffMinutes < 1) return "الآن";
    if (diffMinutes < 60) return `منذ ${diffMinutes} دقيقة`;

    const diffHours = Math.floor(diffMinutes / 60);

    if (diffHours === 1) return "منذ ساعة واحدة";
    if (diffHours === 2) return "منذ ساعتين";
    if (diffHours <= 10) return `منذ ${diffHours} ساعات`;

    return `منذ ${diffHours} ساعة`;
  };

  const getWhatsappUrl = (story: ShowroomStory) => {
    const text = encodeURIComponent(
      `السلام عليكم ${showroomName}، مهتم بالعرض الخاص في الستوري: "${story.title}"`
    );

    return `https://wa.me/${whatsappNumber}?text=${text}`;
  };

  const glassBtn: React.CSSProperties = {
    background: "rgba(255,255,255,0.12)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    border: "1px solid rgba(255,255,255,0.2)",
    borderRadius: "50%",
    width: "40px",
    height: "40px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    padding: 0,
    flexShrink: 0,
    transition:
      "background 0.25s ease, border-color 0.25s ease, transform 0.25s ease",
  };

  const backdropAlpha =
    0.96 * (1 - Math.min(dragY / 320, 1) * 0.75);

  const cardScale = 1 - Math.min(dragY / 700, 0.1);

  return (
    <>
      <style jsx global>{`
        @keyframes daasRingRotate {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes daasRingRotateRev {
          to {
            transform: rotate(-360deg);
          }
        }

        @keyframes daasBloom {
          0%,
          100% {
            opacity: 0.55;
            transform: scale(1);
          }

          50% {
            opacity: 1;
            transform: scale(1.25);
          }
        }

        @keyframes daasOverlayIn {
          from {
            opacity: 0;
          }

          to {
            opacity: 1;
          }
        }

        @keyframes daasOverlayOut {
          from {
            opacity: 1;
          }

          to {
            opacity: 0;
          }
        }

        @keyframes daasStageIn {
          from {
            opacity: 0;
            transform: scale(0.94) translateY(12px);
          }

          to {
            opacity: 1;
            transform: none;
          }
        }

        @keyframes daasStageOut {
          from {
            opacity: 1;
            transform: none;
          }

          to {
            opacity: 0;
            transform: scale(0.94);
          }
        }

        @keyframes daasSlideFade {
          from {
            opacity: 0;
            transform: scale(1.035);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes daasShimmer {
          0% {
            background-position: 200% 0;
          }

          100% {
            background-position: -200% 0;
          }
        }

        @keyframes daasCtaSweep {
          0% {
            transform: translateX(-120%) skewX(-20deg);
          }

          60%,
          100% {
            transform: translateX(260%) skewX(-20deg);
          }
        }

        @keyframes daasGoldGlow {
          0%,
          100% {
            box-shadow:
              0 0 4px rgba(255, 215, 0, 0.25),
              0 0 9px rgba(255, 215, 0, 0.12);
          }

          50% {
            box-shadow:
              0 0 7px rgba(255, 215, 0, 0.55),
              0 0 14px rgba(255, 215, 0, 0.2);
          }
        }

        .daas-bloom {
          position: absolute;
          inset: -10px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(255, 215, 0, 0.55) 0%,
            rgba(255, 190, 0, 0.18) 45%,
            transparent 70%
          );
          animation: daasBloom 2.2s ease-in-out infinite;
          pointer-events: none;
        }

        .daas-ring {
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg,
            #b8860b,
            #ffd700,
            #fff7b2,
            #ffea70,
            #b8860b,
            #ffd700,
            #b8860b
          );
          will-change: transform;
          animation: daasRingRotate 3s linear infinite;
        }

        .daas-ring-glow {
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          background: conic-gradient(
            from 90deg,
            #ffd700,
            #fff7b2,
            #b8860b,
            #ffea70,
            #ffd700
          );
          filter: blur(6px);
          opacity: 0.85;
          will-change: transform;
          animation: daasRingRotateRev 5s linear infinite;
        }

        .daas-badge {
          position: absolute;
          bottom: -6px;
          left: 50%;
          transform: translateX(-50%);
          padding: 1px 7px;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            #ffea70,
            #ffd700 50%,
            #b8860b
          );
          color: #000;
          font-size: 9px;
          font-weight: 900;
          line-height: 1.5;
          border: 1.5px solid #000;
          white-space: nowrap;
          z-index: 3;
        }

        .daas-overlay {
          animation: daasOverlayIn 0.25s ease-out both;
          overflow: hidden;
          overscroll-behavior: contain;
        }

        .daas-overlay.daas-closing {
          animation: daasOverlayOut ${CLOSE_MS}ms ease-in both;
        }

        .daas-stage {
          animation: daasStageIn 0.32s cubic-bezier(0.2, 0.9, 0.3, 1) both;
        }

        .daas-overlay.daas-closing .daas-stage {
          animation: daasStageOut ${CLOSE_MS}ms ease-in both;
        }

        .daas-slide {
          animation: daasSlideFade 0.35s ease-out both;
          will-change: opacity, transform;
        }

        .daas-shimmer {
          background: linear-gradient(
            110deg,
            #0a0a0a 30%,
            rgba(255, 215, 0, 0.14) 50%,
            #0a0a0a 70%
          );
          background-size: 200% 100%;
          animation: daasShimmer 1.4s linear infinite;
        }

        /* ================= أزرار الإجراءات ================= */

        .daas-cta {
          position: relative;
          overflow: hidden;
          transition:
            transform 0.18s ease,
            box-shadow 0.25s ease,
            filter 0.25s ease;
        }

        .daas-cta:hover {
          filter: brightness(1.08);
          box-shadow: 0 8px 25px rgba(255, 215, 0, 0.42);
        }

        .daas-cta:active {
          transform: scale(0.97);
        }

        .daas-cta::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          width: 40%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.65),
            transparent
          );
          animation: daasCtaSweep 2.8s ease-in-out infinite;
          pointer-events: none;
        }

        .daas-action-row {
          display: flex;
          flex-wrap: wrap;
          align-items: stretch;
          gap: 8px;
          width: 100%;
          min-width: 0;
        }

        .daas-action-row > * {
          min-width: 0;
        }

        .daas-action-button {
          min-height: 46px;
          transition:
            transform 0.18s ease,
            background 0.2s ease,
            border-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .daas-action-button:active {
          transform: scale(0.97);
        }

        /* ================= الأسهم الزجاجية المدمجة ================= */

        .daas-nav-btn {
          position: absolute !important;
          top: 50%;
          z-index: 30;
          display: flex !important;
          align-items: center;
          justify-content: center;
          width: 42px !important;
          height: 42px !important;
          border: 1px solid rgba(255, 215, 0, 0.42) !important;
          border-radius: 50% !important;
          background: rgba(10, 10, 10, 0.35) !important;
          backdrop-filter: blur(16px) saturate(1.4);
          -webkit-backdrop-filter: blur(16px) saturate(1.4);
          color: #ffd700;
          transform: translateY(-50%);
          box-shadow:
            0 4px 18px rgba(0, 0, 0, 0.2),
            inset 0 0 12px rgba(255, 215, 0, 0.05);
          transition:
            opacity 0.2s ease,
            background 0.25s ease,
            border-color 0.25s ease,
            box-shadow 0.25s ease,
            transform 0.25s ease;
          cursor: pointer;
        }

        .daas-nav-btn:hover {
          background: rgba(255, 215, 0, 0.16) !important;
          border-color: rgba(255, 215, 0, 0.85) !important;
          box-shadow:
            0 0 18px rgba(255, 215, 0, 0.2),
            inset 0 0 12px rgba(255, 215, 0, 0.1);
        }

        .daas-nav-btn:active {
          transform: translateY(-50%) scale(0.92);
        }

        .daas-nav-prev {
          right: 12px;
        }

        .daas-nav-next {
          left: 12px;
        }

        /* ================= تأثير إخفاء الواجهة أثناء الضغط ================= */

        .daas-story-ui {
          transition:
            opacity 0.2s ease,
            transform 0.2s ease;
        }

        .daas-story-ui.daas-ui-hidden {
          opacity: 0 !important;
          pointer-events: none !important;
          transform: translateY(5px);
        }

        /* ================= شريط التقدم ================= */

        .daas-progress-track {
          height: 3px;
          flex: 1;
          min-width: 0;
          background: rgba(255, 255, 255, 0.28);
          border-radius: 999px;
          overflow: hidden;
          box-shadow: 0 0 4px rgba(0, 0, 0, 0.2);
        }

        .daas-progress-fill {
          height: 100%;
          background: linear-gradient(
            90deg,
            #b8860b 0%,
            #ffd700 48%,
            #fff4ad 100%
          );
          border-radius: 999px;
          box-shadow:
            0 0 5px rgba(255, 215, 0, 0.8),
            0 0 10px rgba(255, 215, 0, 0.35);
          transition: width 0.08s linear;
          will-change: width;
        }

        /* ================= الهاتف: ملء الشاشة الحقيقي ================= */

        @media (max-width: 767px) {
          .daas-overlay {
            padding: 0 !important;
            align-items: stretch !important;
            justify-content: stretch !important;
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            min-height: 100dvh !important;
            border-radius: 0 !important;
          }

          .daas-stage {
            display: block !important;
            position: relative !important;
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            max-width: none !important;
            max-height: none !important;
            min-height: 100dvh !important;
            margin: 0 !important;
            padding: 0 !important;
            gap: 0 !important;
            transform-origin: center center;
          }

          .daas-story-card {
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            max-width: none !important;
            max-height: none !important;
            min-height: 100dvh !important;
            aspect-ratio: auto !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
          }

          .daas-story-top {
            padding-top: calc(16px + env(safe-area-inset-top)) !important;
            padding-left: 15px !important;
            padding-right: 15px !important;
          }

          .daas-story-bottom {
            padding-left: 15px !important;
            padding-right: 15px !important;
            padding-bottom: calc(18px + env(safe-area-inset-bottom)) !important;
          }

          .daas-nav-btn {
            width: 38px !important;
            height: 38px !important;
            opacity: 0.85;
          }

          .daas-nav-prev {
            right: 9px;
          }

          .daas-nav-next {
            left: 9px;
          }

          .daas-action-row {
            gap: 7px;
          }

          .daas-action-button {
            min-height: 44px;
          }
        }

        /* ================= الشاشات الكبيرة: بطاقة طولية 9:16 ================= */

        @media (min-width: 768px) {
          .daas-overlay {
            padding: 24px !important;
          }

          .daas-stage {
            display: block !important;
            position: relative !important;
            width: auto !important;
            height: min(88dvh, 746.6667px) !important;
            aspect-ratio: 9 / 16 !important;
            max-width: none !important;
            margin: auto !important;
            padding: 0 !important;
            gap: 0 !important;
          }

          .daas-story-card {
            width: 100% !important;
            height: 100% !important;
            max-width: none !important;
            max-height: none !important;
            aspect-ratio: 9 / 16 !important;
            border-radius: 22px !important;
            border: 1px solid rgba(255, 215, 0, 0.38) !important;
            box-shadow:
              0 25px 80px rgba(0, 0, 0, 0.55),
              0 0 45px rgba(255, 215, 0, 0.12),
              inset 0 0 1px rgba(255, 255, 255, 0.15) !important;
          }
        }

        /* ================= الشاشات الضيقة جداً ================= */

        @media (max-width: 360px) {
          .daas-story-bottom {
            padding-left: 11px !important;
            padding-right: 11px !important;
          }

          .daas-action-row {
            gap: 6px;
          }

          .daas-action-row .daas-cta {
            flex-basis: 125px !important;
            font-size: 12px !important;
          }

          .daas-action-row button {
            font-size: 12px !important;
          }

          .daas-price-tag {
            font-size: 11px !important;
          }
        }

        /* ================= احترام تقليل الحركة ================= */

        @media (prefers-reduced-motion: reduce) {
          .daas-ring,
          .daas-ring-glow,
          .daas-bloom,
          .daas-shimmer,
          .daas-cta::after {
            animation: none !important;
          }

          .daas-overlay,
          .daas-stage,
          .daas-slide,
          .daas-story-ui,
          .daas-nav-btn,
          .daas-cta {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* ================= الأفاتار في الهيدر ================= */}
      <div
        onClick={handleAvatarClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleAvatarClick(e);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={hasActiveStories ? "مشاهدة عروض 24 ساعة" : showroomName}
        style={{
          position: "relative",
          width: "52px",
          height: "52px",
          marginBottom: "5px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        {hasActiveStories && (
          <>
            <div
              className="daas-bloom"
              style={{ opacity: hasUnseen ? 1 : 0.4 }}
            />

            <div
              className="daas-ring-glow"
              style={{ opacity: hasUnseen ? 0.85 : 0.35 }}
            />

            <div
              className="daas-ring"
              style={{ opacity: hasUnseen ? 1 : 0.7 }}
            />
          </>
        )}

        <div
          style={{
            position: "relative",
            width: "50px",
            height: "50px",
            borderRadius: "50%",
            backgroundColor: "#000",
            padding: hasActiveStories ? "2px" : "0px",
            zIndex: 2,
            overflow: "hidden",
          }}
        >
          <img
            src={logoUrl}
            alt={showroomName}
            style={{
              height: "100%",
              width: "100%",
              borderRadius: "50%",
              objectFit: "cover",
              border: hasActiveStories ? "none" : "2px solid #FFD700",
            }}
          />
        </div>

        {hasActiveStories && hasUnseen && (
          <span className="daas-badge">عرض</span>
        )}
      </div>

      {/* ================= عارض الستوري (Portal) ================= */}
      {mounted &&
        isOpen &&
        currentStory &&
        createPortal(
          <div
            dir="rtl"
            className={`daas-overlay${isClosing ? " daas-closing" : ""}`}
            onClick={(e) => {
              e.stopPropagation();

              if (e.target === e.currentTarget) closeViewer();
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 2147483647,
              backgroundColor: `rgba(0, 0, 0, ${backdropAlpha})`,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              overscrollBehavior: "contain",
              touchAction: "none",
            }}
          >
            <div
              className="daas-stage"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeViewer();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "18px",
                width: "100%",
                maxWidth: "570px",
              }}
            >
              {/* ================= بطاقة الستوري ================= */}
              <div
                className="daas-story-card"
                onMouseDown={() => setIsHolding(true)}
                onMouseUp={() => setIsHolding(false)}
                onMouseLeave={() => setIsHolding(false)}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onPointerLeave={() => setIsHolding(false)}
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
                onTouchCancel={onTouchEnd}
                style={{
                  position: "relative",
                  width: "100%",
                  maxWidth: "420px",
                  height: "85vh",
                  maxHeight: "760px",
                  borderRadius: "24px",
                  overflow: "hidden",
                  backgroundColor: "#0a0a0a",
                  border: "1px solid rgba(255, 215, 0, 0.45)",
                  boxShadow: "0 0 50px rgba(255, 215, 0, 0.25)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  userSelect: "none",
                  WebkitUserSelect: "none",
                  touchAction: "none",
                  willChange: "transform",
                  transform: `translateY(${dragY}px) scale(${cardScale})`,
                  transition: isDragging
                    ? "none"
                    : "transform 0.32s cubic-bezier(0.2, 0.9, 0.3, 1)",
                  isolation: "isolate",
                }}
              >
                {/* ===== الشريط العلوي ===== */}
                <div
                  className={`daas-story-top daas-story-ui${
                    isHolding ? " daas-ui-hidden" : ""
                  }`}
                  style={{
                    position: "relative",
                    zIndex: 25,
                    padding: "16px",
                    background:
                      "linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.82) 28%, rgba(0,0,0,0.48) 68%, transparent 100%)",
                  }}
                >
                  {/* أشرطة التقدم */}
                  <div
                    style={{
                      display: "flex",
                      gap: "5px",
                      marginBottom: "13px",
                      width: "100%",
                    }}
                  >
                    {stories.map((st, idx) => (
                      <div key={st._id} className="daas-progress-track">
                        <div
                          className="daas-progress-fill"
                          style={{
                            width:
                              idx < currentIndex
                                ? "100%"
                                : idx === currentIndex
                                  ? `${progress}%`
                                  : "0%",
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  {/* معلومات المعرض وأزرار التحكم */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        minWidth: 0,
                      }}
                    >
                      <img
                        src={logoUrl}
                        alt={showroomName}
                        style={{
                          width: "38px",
                          height: "38px",
                          borderRadius: "50%",
                          objectFit: "cover",
                          border: "1.5px solid #FFD700",
                          boxShadow: "0 0 12px rgba(255,215,0,0.18)",
                          flexShrink: 0,
                        }}
                      />

                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            color: "#fff",
                            fontWeight: "bold",
                            fontSize: "14px",
                            letterSpacing: "0.2px",
                            textShadow: "0 2px 8px rgba(0,0,0,0.7)",
                          }}
                        >
                          {showroomName}
                        </div>

                        <div
                          style={{
                            color: "#FFD700",
                            fontSize: "11px",
                            marginTop: "2px",
                            textShadow: "0 1px 5px rgba(0,0,0,0.8)",
                          }}
                        >
                          {getTimeAgo(currentStory.createdAt)} • عرض 24 ساعة
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "7px",
                        flexShrink: 0,
                      }}
                    >
                      {isVideo && (
                        <button
                          type="button"
                          aria-label={isMuted ? "تشغيل الصوت" : "كتم الصوت"}
                          {...stopHold}
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsMuted((m) => !m);
                          }}
                          style={{
                            ...glassBtn,
                            color: "#FFD700",
                          }}
                        >
                          {isMuted ? (
                            <VolumeX size={17} />
                          ) : (
                            <Volume2 size={17} />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label={isPaused ? "تشغيل" : "إيقاف مؤقت"}
                        {...stopHold}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsPaused((p) => !p);
                        }}
                        style={{
                          ...glassBtn,
                          color: "#FFD700",
                        }}
                      >
                        {isPaused ? (
                          <Play size={16} />
                        ) : (
                          <Pause size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label="إغلاق"
                        {...stopHold}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeViewer();
                        }}
                        style={{
                          ...glassBtn,
                          color: "#fff",
                        }}
                      >
                        <X size={20} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* ===== الوسائط ===== */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 10,
                    backgroundColor: "#000",
                    overflow: "hidden",
                  }}
                >
                  <div
                    key={currentStory._id}
                    className="daas-slide"
                    style={{
                      position: "absolute",
                      inset: 0,
                    }}
                  >
                    {/* خلفية ضبابية سينمائية (نسخة من الوسائط) */}
                    {isVideo ? (
                      <video
                        ref={ambientRef}
                        src={currentStory.videoUrl}
                        muted
                        loop
                        playsInline
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          inset: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          filter: "blur(28px) saturate(1.25)",
                          transform: "scale(1.25)",
                          opacity: 0.55,
                          pointerEvents: "none",
                        }}
                      />
                    ) : (
                      currentStory.imageUrl && (
                        <img
                          src={currentStory.imageUrl}
                          alt=""
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            filter: "blur(28px) saturate(1.25)",
                            transform: "scale(1.25)",
                            opacity: 0.55,
                            pointerEvents: "none",
                          }}
                        />
                      )
                    )}

                    {/* الوسائط الرئيسية */}
                    {isVideo ? (
                      <video
                        ref={videoRef}
                        src={currentStory.videoUrl}
                        playsInline
                        muted={isMuted}
                        preload="auto"
                        onLoadedData={() => setLoadedId(currentStory._id)}
                        onError={() => setErrorId(currentStory._id)}
                        style={{
                          position: "relative",
                          zIndex: 1,
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                          opacity: mediaReady ? 1 : 0,
                          transition: "opacity 0.4s ease",
                        }}
                      />
                    ) : (
                      currentStory.imageUrl && (
                        <img
                          src={currentStory.imageUrl}
                          alt={currentStory.title}
                          onLoad={() => setLoadedId(currentStory._id)}
                          onError={() => setErrorId(currentStory._id)}
                          style={{
                            position: "relative",
                            zIndex: 1,
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                            opacity: mediaReady ? 1 : 0,
                            transition: "opacity 0.4s ease",
                          }}
                        />
                      )
                    )}
                  </div>

                  {/* هيكل التحميل الذهبي */}
                  {!mediaReady && (
                    <div
                      className="daas-shimmer"
                      style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 11,
                      }}
                    />
                  )}
                </div>

                {/* ===== مناطق اللمس الذكية (RTL) ===== */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    top: "16%",
                    bottom: "34%",
                    zIndex: 15,
                    pointerEvents: isHolding ? "auto" : "auto",
                  }}
                >
                  {/* الثلث الأيمن = السابق */}
                  <div
                    onClick={onTapPrev}
                    aria-label="الانتقال إلى الستوري السابقة"
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      width: "33.333%",
                      height: "100%",
                      cursor: "pointer",
                      background: "transparent",
                      touchAction: "none",
                    }}
                  />

                  {/* الثلث الأيسر = التالي */}
                  <div
                    onClick={onTapNext}
                    aria-label="الانتقال إلى الستوري التالية"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "33.333%",
                      height: "100%",
                      cursor: "pointer",
                      background: "transparent",
                      touchAction: "none",
                    }}
                  />
                </div>

                {/* ===== السهم الأيمن = السابق (داخل البطاقة) ===== */}
                <button
                  type="button"
                  className={`daas-nav-btn daas-nav-prev daas-story-ui${
                    isHolding ? " daas-ui-hidden" : ""
                  }`}
                  aria-label="السابق"
                  {...stopHold}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrev();
                  }}
                  style={{
                    color: "#FFD700",
                    visibility:
                      currentIndex === 0 ? "hidden" : "visible",
                  }}
                >
                  <ChevronRight size={23} />
                </button>

                {/* ===== السهم الأيسر = التالي (داخل البطاقة) ===== */}
                <button
                  type="button"
                  className={`daas-nav-btn daas-nav-next daas-story-ui${
                    isHolding ? " daas-ui-hidden" : ""
                  }`}
                  aria-label="التالي"
                  {...stopHold}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNext();
                  }}
                  style={{
                    color: "#FFD700",
                  }}
                >
                  <ChevronLeft size={23} />
                </button>

                {/* ===== شريط الإجراءات السفلي ===== */}
                <div
                  className={`daas-story-bottom daas-story-ui${
                    isHolding ? " daas-ui-hidden" : ""
                  }`}
                  {...stopHold}
                  style={{
                    position: "relative",
                    zIndex: 25,
                    padding: "65px 20px 20px",
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.99) 0%, rgba(0,0,0,0.94) 24%, rgba(0,0,0,0.78) 48%, rgba(0,0,0,0.38) 76%, rgba(0,0,0,0) 100%)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  {/* السعر */}
                  {currentStory.priceTag && (
                    <span
                      className="daas-price-tag"
                      style={{
                        alignSelf: "flex-start",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "6px 13px",
                        borderRadius: "20px",
                        background:
                          "linear-gradient(135deg, rgba(255,215,0,0.2), rgba(184,134,11,0.16))",
                        backdropFilter: "blur(12px)",
                        WebkitBackdropFilter: "blur(12px)",
                        border: "1px solid rgba(255,215,0,0.75)",
                        color: "#FFD700",
                        fontSize: "13px",
                        fontWeight: 800,
                        letterSpacing: "0.3px",
                        textShadow: "0 1px 8px rgba(0,0,0,0.5)",
                        boxShadow: "0 3px 14px rgba(0,0,0,0.2)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      🔥 {currentStory.priceTag}
                    </span>
                  )}

                  {/* عنوان الستوري */}
                  <h3
                    style={{
                      color: "#fff",
                      fontSize: "19px",
                      fontWeight: 800,
                      margin: 0,
                      lineHeight: 1.5,
                      textShadow:
                        "0 2px 5px rgba(0,0,0,0.9), 0 3px 15px rgba(0,0,0,0.65)",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {currentStory.title}
                  </h3>

                  {/* أزرار الإجراءات */}
                  <div
                    className="daas-action-row"
                    style={{
                      marginTop: "5px",
                    }}
                  >
                    {/* واتساب */}
                    <a
                      href={getWhatsappUrl(currentStory)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="daas-cta daas-action-button"
                      style={{
                        flex: "1 1 135px",
                        minWidth: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "7px",
                        padding: "12px 9px",
                        borderRadius: "12px",
                        background:
                          "linear-gradient(135deg, #ffe978 0%, #FFD700 45%, #d4a600 100%)",
                        color: "#000",
                        fontWeight: 800,
                        fontSize: "13px",
                        textDecoration: "none",
                        whiteSpace: "nowrap",
                        boxShadow: "0 6px 20px rgba(255, 215, 0, 0.3)",
                        border: "1px solid rgba(255,255,255,0.3)",
                      }}
                    >
                      <MessageCircle size={18} style={{ flexShrink: 0 }} />
                      <span>احجز عبر واتساب</span>
                    </a>

                    {/* مواصفات السيارة */}
                    {currentStory.linkedProductId && onSelectProduct && (
                      <button
                        type="button"
                        className="daas-action-button"
                        onClick={() => {
                          const productId = currentStory.linkedProductId!;
                          closeViewer();
                          setTimeout(
                            () => onSelectProduct(productId),
                            CLOSE_MS
                          );
                        }}
                        style={{
                          flex: "1 1 135px",
                          minWidth: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          padding: "12px 9px",
                          borderRadius: "12px",
                          background:
                            "linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.07))",
                          backdropFilter: "blur(14px)",
                          WebkitBackdropFilter: "blur(14px)",
                          border: "1px solid rgba(255,255,255,0.3)",
                          color: "#fff",
                          fontWeight: "bold",
                          fontSize: "13px",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                          boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
                        }}
                      >
                        <Car color="#FFD700" size={18} />
                        <span>مواصفات السيارة</span>
                      </button>
                    )}

                    {/* مشاركة الرابط */}
                    <button
                      type="button"
                      aria-label={copied ? "تم النسخ" : "مشاركة الرابط"}
                      onClick={handleShare}
                      className="daas-action-button"
                      style={{
                        ...glassBtn,
                        width: "46px",
                        minWidth: "46px",
                        height: "46px",
                        minHeight: "46px",
                        borderRadius: "12px",
                        flex: "0 0 46px",
                        color: copied ? "#4ade80" : "#FFD700",
                        borderColor: copied
                          ? "rgba(74,222,128,0.6)"
                          : "rgba(255,255,255,0.25)",
                        background: copied
                          ? "rgba(74,222,128,0.12)"
                          : "rgba(255,255,255,0.12)",
                        transition:
                          "color 0.2s ease, border-color 0.2s ease, background 0.2s ease, transform 0.2s ease",
                      }}
                    >
                      {copied ? <Check size={19} /> : <Share2 size={19} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}