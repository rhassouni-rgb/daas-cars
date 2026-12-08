"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushBadgeManager() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // 1. تصفير الشارة الحمراء (1) فور فتح التطبيق
    if ("clearAppBadge" in navigator) {
      navigator.clearAppBadge().catch(() => {});
    }

    // 2. تسجيل Service Worker والتحقق من حالة الإشعارات
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});

      const dismissed = localStorage.getItem("daas_push_dismissed");
      if (Notification.permission === "default" && !dismissed) {
        const timer = setTimeout(() => setShowPrompt(true), 2000);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleEnableNotifications = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setShowPrompt(false);
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        setErrorMsg("مفتاح الإشعارات غير مهيأ على الخادم.");
        return;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });

      if (!res.ok) {
        throw new Error("فشل حفظ الاشتراك");
      }

      setShowPrompt(false);
    } catch (error) {
      console.error("Push setup failed:", error);
      setErrorMsg("تعذّر التفعيل، تأكد من فتح التطبيق من الشاشة الرئيسية.");
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem("daas_push_dismissed", "true");
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div
      dir="rtl"
      className="fixed bottom-24 left-4 right-4 z-[9999] mx-auto max-w-md rounded-2xl border border-amber-500/40 bg-neutral-950/95 p-3.5 text-white shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs leading-relaxed">
          <p className="font-bold text-amber-400">فعّل تنبيهات السيارات الجديدة 🔔</p>
          <p className="text-neutral-300">
            يظهر لك إشعار فور إضافة أي سيارة أو ستوري جديدة في المعرض.
          </p>
          {errorMsg && <p className="mt-1 text-[11px] text-red-400">{errorMsg}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={handleEnableNotifications}
            disabled={loading}
            className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-black transition hover:bg-amber-400 disabled:opacity-50"
          >
            {loading ? "..." : "تفعيل"}
          </button>
          <button
            onClick={handleDismiss}
            aria-label="إغلاق"
            className="rounded-xl px-2 py-1.5 text-xs text-neutral-400 hover:bg-neutral-800"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}