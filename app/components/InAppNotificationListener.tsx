"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Bell, X } from "lucide-react";

type Notification = {
  id: string;
  event_type?: string;
  title: string;
  message: string;
  lead_id: string | null;
  is_read: boolean;
  created_at: string;
};

const PERSISTENT_EVENT_TYPES = new Set(["TODAY_FOLLOW_UP", "10_MIN_REMINDER"]);
const isPersistentFollowup = (notif: Notification) =>
  Boolean(notif.event_type && PERSISTENT_EVENT_TYPES.has(notif.event_type));

export default function InAppNotificationListener() {
  const [activeToasts, setActiveToasts] = useState<Notification[]>([]);
  const router = useRouter();
  const initialized = useRef(false);

  useEffect(() => {
    let isMounted = true;

    const fetchNotifications = async () => {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) return;
        const data = await res.json();
        if (!isMounted) return;

        const notifications: Notification[] = data.notifications || [];
        const storedSeen = JSON.parse(localStorage.getItem("toast_seen_ids") || "[]");
        const seenSet = new Set(storedSeen);

        const persistentUnread = notifications.filter(
          (notif) => !notif.is_read && isPersistentFollowup(notif)
        );

        let hasNewSound = false;
        const newTransientToasts: Notification[] = [];

        for (const notif of notifications) {
          if (notif.is_read) continue;
          if (isPersistentFollowup(notif)) {
            if (!seenSet.has(notif.id)) {
              seenSet.add(notif.id);
              hasNewSound = true;
            }
            continue;
          }
          if (!seenSet.has(notif.id)) {
            seenSet.add(notif.id);
            if (initialized.current) {
              hasNewSound = true;
              newTransientToasts.push(notif);
            }
          }
        }

        let seenArray = Array.from(seenSet);
        if (seenArray.length > 1000) {
          seenArray = seenArray.slice(seenArray.length - 1000);
        }
        localStorage.setItem("toast_seen_ids", JSON.stringify(seenArray));

        if (hasNewSound) {
          playSound();
        }

        setActiveToasts((prev) => {
          const prevTransient = prev.filter((t) => !isPersistentFollowup(t));
          const mergedTransient = [...prevTransient];
          for (const t of newTransientToasts) {
            if (!mergedTransient.some((x) => x.id === t.id)) {
              mergedTransient.push(t);
            }
          }
          return [...persistentUnread, ...mergedTransient];
        });

        newTransientToasts.forEach((toast) => {
          setTimeout(() => {
            setActiveToasts((current) => current.filter((t) => t.id !== toast.id));
          }, 6000);
        });

        if (!initialized.current) {
          initialized.current = true;
        }

      } catch (e) {
        console.error("Error polling notifications:", e);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const playSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
      console.log("Audio play blocked or unsupported", e);
    }
  };

  const dismissToast = async (toast: Notification) => {
    setActiveToasts((current) => current.filter((t) => t.id !== toast.id));
    try {
      await fetch(`/api/notifications/${toast.id}/read`, { method: "PATCH" });
    } catch (e) {
      console.error("Failed to mark notification as read:", e);
    }
  };

  if (activeToasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 sm:right-6 z-[100] flex flex-col gap-3">
      {activeToasts.map((toast) => {
        const persistent = isPersistentFollowup(toast);
        return (
        <div key={toast.id} className="animate-in slide-in-from-right-8 fade-in duration-300">
          <div className={`bg-white rounded-xl shadow-2xl border p-4 flex gap-4 w-80 cursor-pointer hover:bg-slate-50 transition-colors ${persistent ? "border-amber-300 ring-1 ring-amber-200" : "border-slate-200/60"}`} onClick={() => {
            if (toast.lead_id) {
              router.push(`/dashboard/leads/${toast.lead_id}`);
            }
            if (!persistent) {
              setActiveToasts((current) => current.filter((t) => t.id !== toast.id));
            }
          }}>
            <div className={`rounded-full h-10 w-10 flex items-center justify-center shrink-0 ${persistent ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-600"}`}>
              <Bell size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-slate-900 font-bold text-sm truncate">{toast.title}</h4>
              <p className="text-slate-500 text-sm mt-0.5 line-clamp-3 leading-snug whitespace-pre-line">{toast.message}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                {toast.lead_id ? (
                  <span className="text-indigo-600 font-bold text-xs flex items-center gap-1">
                    View Lead &rarr;
                  </span>
                ) : <span />}
                {persistent && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void dismissToast(toast);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-600 self-start shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                void dismissToast(toast);
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
        );
      })}
    </div>
  );
}
