"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Download, X, Share, PlusSquare, MonitorDown, CheckCircle2 } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaInstallButton() {
  const pathname = usePathname();
  const isStudio = pathname?.startsWith("/studio");

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent;
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIOS(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuideModal(true);
    }
  };

  // وضع الزر في أسفل اليسار داخل لوحة التحكم بعيداً عن زر النشر (Publish)
  const studioPositionStyle: React.CSSProperties = isStudio
    ? {
        position: "fixed",
        bottom: "14px",
        left: "14px",
        zIndex: 40,
      }
    : {};

  const buttonElement = isInstalled ? (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "8px 14px",
        borderRadius: "999px",
        backgroundColor: "rgba(255, 215, 0, 0.12)",
        border: "1px solid rgba(255, 215, 0, 0.4)",
        color: "#FFD700",
        fontSize: "12px",
        fontWeight: "bold",
        ...studioPositionStyle,
      }}
    >
      <CheckCircle2 size={15} />
      <span>التطبيق مثبّت</span>
    </div>
  ) : (
    <button
      type="button"
      onClick={handleInstallClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "8px 16px",
        borderRadius: "999px",
        backgroundColor: "#FFD700",
        color: "#000",
        fontWeight: "bold",
        fontSize: "13px",
        border: "none",
        cursor: "pointer",
        boxShadow: "0 0 15px rgba(255, 215, 0, 0.35)",
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
        ...studioPositionStyle,
      }}
    >
      <Download size={16} />
      <span>تثبيت التطبيق</span>
    </button>
  );

  return (
    <>
      {/* في لوحة التحكم ننقله عبر Portal إلى body ليتحرر من أي حاوية ثابتة في layout.tsx */}
      {isStudio && mounted ? createPortal(buttonElement, document.body) : buttonElement}

      {mounted &&
        showGuideModal &&
        createPortal(
          <div
            dir="rtl"
            onClick={() => setShowGuideModal(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 2147483647,
              backgroundColor: "rgba(0, 0, 0, 0.85)",
              backdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "relative",
                width: "100%",
                maxWidth: "400px",
                borderRadius: "24px",
                backgroundColor: "#111111",
                border: "1px solid rgba(255, 215, 0, 0.45)",
                boxShadow: "0 0 40px rgba(255, 215, 0, 0.2)",
                padding: "24px",
                textAlign: "center",
                color: "#fff",
              }}
            >
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="إغلاق"
                style={{
                  position: "absolute",
                  top: "14px",
                  left: "14px",
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  border: "none",
                  backgroundColor: "rgba(255,255,255,0.1)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>

              <div
                style={{
                  width: "54px",
                  height: "54px",
                  margin: "0 auto 14px",
                  borderRadius: "50%",
                  backgroundColor: "rgba(255, 215, 0, 0.15)",
                  border: "1px solid #FFD700",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#FFD700",
                }}
              >
                <MonitorDown size={26} />
              </div>

              <h3 style={{ color: "#FFD700", fontSize: "18px", fontWeight: "bold", marginBottom: "8px" }}>
                تثبيت تطبيق DAAS CARS
              </h3>

              <p style={{ color: "#ccc", fontSize: "13px", lineHeight: 1.6, marginBottom: "18px" }}>
                {isIOS
                  ? "أضف المعرض إلى شاشتك الرئيسية لتصفح السيارات والعروض بلمسة واحدة:"
                  : "لتثبيت التطبيق مباشرة على جهازك، اتبع الخطوة السريعة التالية:"}
              </p>

              <div
                style={{
                  backgroundColor: "rgba(255,255,255,0.06)",
                  borderRadius: "14px",
                  padding: "14px",
                  textAlign: "right",
                  fontSize: "13px",
                  lineHeight: 1.8,
                  marginBottom: "18px",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                {isIOS ? (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <Share size={16} color="#FFD700" />
                      <span>1. اضغط على زر المشاركة (Share) في شريط المتصفح.</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <PlusSquare size={16} color="#FFD700" />
                      <span>2. اختر &quot;إضافة إلى الصفحة الرئيسية&quot; (Add to Home Screen).</span>
                    </div>
                  </>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <MonitorDown size={18} color="#FFD700" style={{ flexShrink: 0 }} />
                    <span>
                      اضغط على أيقونة التثبيت الموجودة في أعلى شريط العنوان بالمتصفح (بجانب علامة النجمة)، ثم اختر <strong>تثبيت (Install)</strong>.
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "12px",
                  backgroundColor: "#FFD700",
                  color: "#000",
                  fontWeight: "bold",
                  fontSize: "14px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                حسناً، فهمت
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}