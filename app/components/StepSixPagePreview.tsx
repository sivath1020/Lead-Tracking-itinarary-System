"use client";

import { useState, type ChangeEvent } from "react";
import { Pencil, Check, Plus, Upload, X, LayoutGrid, Columns2, Columns4, ChevronDown } from "lucide-react";
import { itineraryPaperStyles } from "./ItineraryPrintDocument";
import {
  formatDayActivitySentence,
  getDayCruiseSentence,
  formatQuotationMoney,
  getDayHotelSentence,
  getDayTransportSentence,
  getQuotationPricing,
  getItineraryBankDetails,
  COVER_TEXT_COLORS,
  getCoverTextHex,
  type CoverTextColor,
  splitDayNotes,
  type ItineraryDay,
  type ItineraryFormState,
} from "@/app/lib/itinerary";

type PageTab = string; // "all" | "cover" | "overview" | `day-${number}` | "policies" | "feedback" | "closing"

function compressImageToDataUrl(file: File, maxSize = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Could not load image file."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(typeof reader.result === "string" ? reader.result : "");
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.readAsDataURL(file);
  });
}

export default function StepSixPagePreview({
  form,
  advisorName,
  onChangeForm,
  onJumpToStep,
  onUploadCover,
}: {
  form: ItineraryFormState;
  advisorName: string | null;
  onChangeForm: (updater: (prev: ItineraryFormState) => ItineraryFormState) => void;
  onJumpToStep: (step: number) => void;
  onUploadCover: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const [activeTab, setActiveTab] = useState<PageTab>("all");
  const [editingPage, setEditingPage] = useState<PageTab | null>(null);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({});
  const [uploadingDayIdx, setUploadingDayIdx] = useState<number | null>(null);

  const isDayExpanded = (idx: number) => activeTab === `day-${idx}` || Boolean(expandedDays[idx]);
  const toggleDay = (idx: number) =>
    setExpandedDays((prev) => ({ ...prev, [idx]: !prev[idx] }));
  const allDaysExpanded = form.days.length > 0 && form.days.every((_, idx) => Boolean(expandedDays[idx]));

  const destination = form.destination || form.title || "Travel itinerary";
  const welcomeText = (form.welcome_message || "").replace(/Neo Aspire Journeys/gi, "Aspire Holidays");
  const nights = form.trip_details.nights;
  const daysCount = form.trip_details.days_count;
  const durationBadge =
    nights !== null && daysCount !== null
      ? `${nights} NIGHTS / ${daysCount} DAYS`
      : `${form.days.length} DAYS TOUR`;
  const durationLine =
    nights !== null && daysCount !== null
      ? `${String(nights).padStart(2, "0")} ${nights === 1 ? "Night" : "Nights"} and ${String(daysCount).padStart(2, "0")} ${daysCount === 1 ? "Day" : "Days"}`
      : `${form.days.length} ${form.days.length === 1 ? "Day" : "Days"}`;

  const highlightItems = [
    ...form.package_info.highlights
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean),
    ...form.days.map((d) => d.location?.trim() || d.title.trim()).filter(Boolean),
  ];
  const uniqueHighlights = Array.from(new Set(highlightItems)).slice(0, 6);
  const coverImage = form.package_info.cover_image?.trim() || "";
  const isDarkText = form.package_info.cover_text_theme === "dark";
  const coverTextColor = getCoverTextHex(form.package_info.cover_text_theme);
  const pricing = getQuotationPricing(form);
  const formattedTotal = formatQuotationMoney(pricing.total, form.pricing_details.currency);

  const pageTabs: { id: PageTab; label: string }[] = [
    { id: "all", label: "All Pages" },
    { id: "cover", label: "Cover" },
    { id: "overview", label: "Overview" },
    ...form.days.map((_, idx) => ({ id: `day-${idx}`, label: `Day ${idx + 1}` })),
    { id: "policies", label: "Policies" },
    { id: "feedback", label: "Feedback" },
    { id: "closing", label: "Closing" },
  ];

  const show = (id: PageTab) => activeTab === "all" || activeTab === id;

  const updateDay = (idx: number, patch: Partial<ItineraryDay>) => {
    onChangeForm((prev) => ({
      ...prev,
      days: prev.days.map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }));
  };

  async function handleDayImagesUpload(dayIdx: number, event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    const current = form.days[dayIdx]?.images ?? [];
    const remaining = Math.max(0, 4 - current.length);
    if (remaining <= 0) return;

    setUploadingDayIdx(dayIdx);
    try {
      const slice = files.slice(0, remaining);
      const dataUrls = await Promise.all(slice.map((file) => compressImageToDataUrl(file)));
      onChangeForm((prev) => ({
        ...prev,
        days: prev.days.map((d, i) => {
          if (i !== dayIdx) return d;
          const nextImages = [...(d.images ?? []), ...dataUrls.filter(Boolean)].slice(0, 4);
          return { ...d, images: nextImages, image_layout: d.image_layout ?? "2x2" };
        }),
      }));
    } catch {
      // ignore failed image reads
    } finally {
      setUploadingDayIdx(null);
    }
  }

  function removeDayImage(dayIdx: number, imgIdx: number) {
    onChangeForm((prev) => ({
      ...prev,
      days: prev.days.map((d, i) =>
        i === dayIdx
          ? { ...d, images: (d.images ?? []).filter((_, index) => index !== imgIdx) }
          : d
      ),
    }));
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20";

  const renderHeader = (
    pageId: PageTab,
    pageNum: number,
    title: string,
    editable: boolean,
    fallbackStep?: number,
    collapseOpts?: { isOpen: boolean; onToggle: () => void; onEnsureOpen?: () => void }
  ) => {
    const isEditing = editingPage === pageId;
    return (
      <div
        onClick={collapseOpts?.onToggle}
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-4 py-2.5 ${
          collapseOpts ? "cursor-pointer select-none" : ""
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#6D28D9] px-2.5 py-0.5 text-[11px] font-bold text-white">
            Page {pageNum}
          </span>
          <h4 className="text-xs sm:text-sm font-bold text-[#081F3A]">{title}</h4>
          {collapseOpts && (
            <ChevronDown
              size={16}
              className={`text-slate-500 transition-transform ${collapseOpts.isOpen ? "rotate-180" : ""}`}
            />
          )}
        </div>
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {fallbackStep && (
            <button
              type="button"
              onClick={() => onJumpToStep(fallbackStep)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Open Step {fallbackStep}
            </button>
          )}
          {editable && (
            <button
              type="button"
              onClick={() => {
                if (!isEditing) collapseOpts?.onEnsureOpen?.();
                setEditingPage(isEditing ? null : pageId);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                isEditing
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "border border-violet-200 bg-white text-[#6D28D9] hover:bg-violet-50"
              }`}
            >
              {isEditing ? <Check size={13} /> : <Pencil size={12} />}
              {isEditing ? "Done" : "Edit Page"}
            </button>
          )}
        </div>
      </div>
    );
  };

  const policiesPageNum = 3 + form.days.length;
  const feedbackPageNum = policiesPageNum + 1;
  const closingPageNum = policiesPageNum + 2;

  return (
    <div className="space-y-4">
      {/* Page-wise selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {pageTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id.startsWith("day-")) {
                    const dayIdx = Number(tab.id.replace("day-", ""));
                    if (Number.isFinite(dayIdx)) {
                      setExpandedDays((prev) => ({ ...prev, [dayIdx]: true }));
                    }
                  }
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#6D28D9] text-white shadow-xs"
                    : "text-slate-600 hover:bg-violet-50 hover:text-violet-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        {activeTab === "all" && form.days.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const nextState: Record<number, boolean> = {};
              form.days.forEach((_, idx) => {
                nextState[idx] = !allDaysExpanded;
              });
              setExpandedDays(nextState);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            {allDaysExpanded ? "Collapse All Days" : "Expand All Days"}
          </button>
        )}
      </div>

      {/* PAGE 1: COVER */}
      {show("cover") && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {renderHeader("cover", 1, "Cover Page", true, 2)}
          {/* Cover Background Image Picker inside Page 1 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-200/80 bg-violet-50/35 px-4 py-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-950">Cover Background:</span>
              {[
                { label: "Goa Beach (HD)", value: "/images/cover-goa-hd.jpg", theme: "light" as const },
                { label: "City Skyline (HD)", value: "/images/cover-skyline-hd.jpg", theme: "light" as const },
                { label: "Hills / Ooty", value: "/ooty.jpg.jpg", theme: "dark" as const },
                { label: "Dark Navy", value: "", theme: "light" as const },
              ].map((preset) => {
                const active = (form.package_info.cover_image ?? "") === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChangeForm((prev) => ({
                        ...prev,
                        package_info: {
                          ...prev.package_info,
                          cover_image: preset.value,
                          cover_text_theme: preset.theme,
                        },
                      }))
                    }
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-[#6D28D9] bg-[#6D28D9] text-white shadow-xs"
                        : "border-slate-300 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Cover text color"
                value={form.package_info.cover_text_theme ?? "light"}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    package_info: {
                      ...prev.package_info,
                      cover_text_theme: e.target.value as CoverTextColor,
                    },
                  }))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                {COVER_TEXT_COLORS.map((c) => (
                  <option key={c.id} value={c.id}>
                    Text: {c.label}
                  </option>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-violet-800">
                <Upload size={13} />
                Upload Background Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={onUploadCover}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          {editingPage === "cover" && (
            <div className="grid grid-cols-1 gap-3 border-b border-violet-200/70 bg-violet-50/40 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Itinerary Title
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => onChangeForm((prev) => ({ ...prev, title: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Destination Heading
                </label>
                <input
                  type="text"
                  value={form.destination}
                  onChange={(e) => onChangeForm((prev) => ({ ...prev, destination: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Highlights Subtitle
                </label>
                <input
                  type="text"
                  value={form.package_info.highlights}
                  onChange={(e) =>
                    onChangeForm((prev) => ({
                      ...prev,
                      package_info: { ...prev.package_info, highlights: e.target.value },
                    }))
                  }
                  placeholder="North Goa | South Goa | Cruises"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-3">
                <select
                  aria-label="Cover text color"
                  value={form.package_info.cover_text_theme ?? "light"}
                  onChange={(e) =>
                    onChangeForm((prev) => ({
                      ...prev,
                      package_info: {
                        ...prev.package_info,
                        cover_text_theme: e.target.value as CoverTextColor,
                      },
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {COVER_TEXT_COLORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      Text: {c.label}
                    </option>
                  ))}
                </select>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-800">
                  <Upload size={13} /> Upload Cover Image
                  <input type="file" accept="image/*" onChange={onUploadCover} className="hidden" />
                </label>
                {coverImage && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeForm((prev) => ({
                        ...prev,
                        package_info: { ...prev.package_info, cover_image: "" },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <X size={13} /> Remove Cover Image
                  </button>
                )}
              </div>
            </div>
          )}
          <div
            className="relative flex min-h-[460px] flex-col justify-between overflow-hidden p-6 sm:p-8"
            style={{
              background: coverImage
                ? `url("${coverImage}") center / cover no-repeat`
                : "linear-gradient(155deg, #040d21 0%, #0a2458 48%, #103d85 100%)",
              color: coverTextColor,
            }}
          >
            <div className="relative z-10 max-w-xl space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={isDarkText ? "/images/aspire-logo-transparent-dark.png" : "/images/aspire-logo-transparent.png"}
                alt="Aspire Holidays"
                className="h-14 w-auto object-contain"
              />
              <h2 className="text-4xl font-black uppercase tracking-wide sm:text-5xl">{destination}</h2>
              <p className="text-sm font-medium opacity-95 sm:text-base">
                {uniqueHighlights.join(" | ") || form.title || "Curated Holiday Experience"}
              </p>
              <p className="text-xl font-extrabold uppercase tracking-wider">{durationBadge}</p>
            </div>
            <div className="relative z-10 mt-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/trust-stamp-card.png?v=3"
                alt="Aspire Holidays Google Reviews 4.8"
                className="w-64 max-w-full object-contain drop-shadow-md"
              />
            </div>
          </div>
        </section>
      )}

      {/* PAGE 2: OVERVIEW (WHO WE ARE) */}
      {show("overview") && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {renderHeader("overview", 2, "Overview (Who We Are)", true, 2)}
          {editingPage === "overview" && (
            <div className="space-y-3 border-b border-violet-200/70 bg-violet-50/40 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Itinerary Title
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => onChangeForm((prev) => ({ ...prev, title: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Guest Name
                  </label>
                  <input
                    type="text"
                    value={form.customer_name}
                    onChange={(e) =>
                      onChangeForm((prev) => ({ ...prev, customer_name: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Adults
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.trip_details.adults}
                    onChange={(e) =>
                      onChangeForm((prev) => ({
                        ...prev,
                        trip_details: {
                          ...prev.trip_details,
                          adults: Math.max(0, Number(e.target.value) || 0),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Children
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.trip_details.children}
                    onChange={(e) =>
                      onChangeForm((prev) => ({
                        ...prev,
                        trip_details: {
                          ...prev.trip_details,
                          children: Math.max(0, Number(e.target.value) || 0),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Welcome Note
                </label>
                <textarea
                  rows={3}
                  value={form.welcome_message}
                  onChange={(e) =>
                    onChangeForm((prev) => ({ ...prev, welcome_message: e.target.value }))
                  }
                  placeholder="Write a warm welcome message for the guest..."
                  className={inputClass}
                />
              </div>
            </div>
          )}
          <div className="space-y-4 bg-white p-4 sm:p-6">
            <div className="overflow-x-auto border border-slate-200 bg-white">
              <style>{itineraryPaperStyles}</style>
              <div className="mx-auto w-fit">
                <section className="itinerary-brochure-page itinerary-brochure-front itinerary-who-page">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/who-we-are-bg.jpg" alt="Aspire Holidays — Who We Are" className="itinerary-who-bg" />

                  <div className="itinerary-who-slot itinerary-who-logo-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/aspire-cover-torn-logo.png" alt="Aspire Holidays" />
                  </div>

                  <div className="itinerary-who-slot itinerary-who-stamp itinerary-who-stamp-3">
                    <span className="itinerary-who-stamp-top">PASSPORT</span>
                    <span className="itinerary-who-stamp-date">20 JULY 2025</span>
                    <span className="itinerary-who-stamp-bot">ARRIVAL</span>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-stamp itinerary-who-stamp-2">
                    <span className="itinerary-who-stamp-top">PASSPORT POST</span>
                    <span className="itinerary-who-stamp-date">16 JULY 2025</span>
                    <span className="itinerary-who-stamp-bot">ARRIVAL</span>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-stamp itinerary-who-stamp-1">
                    <span className="itinerary-who-stamp-top">ENTRY</span>
                    <span className="itinerary-who-stamp-date">26 SEP 2025</span>
                    <span className="itinerary-who-stamp-bot">ASPIRE HOLIDAYS</span>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-hero">
                    <h2 className="itinerary-who-title">WHO WE ARE</h2>
                    <p className="itinerary-who-subtitle">A JOURNEY OF TRUST &amp; EXCELLENCE</p>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-copy">
                    <p>
                      At Aspire Holidays, we prioritize respect and humility towards our clients, ensuring a
                      successful journey. We provide transparent and economical solutions for business and
                      leisure travelers.
                    </p>
                    <p>
                      Our all-inclusive group tours cover global meals, 4-star accommodations, entry fees, and
                      transport, guaranteeing no hidden costs. Our experienced tour managers travel with the
                      group, offering a fully guided, seamless experience.
                    </p>
                    <p>
                      With flexible, customizable payment options and tailor-made holiday choices, we provide
                      an unmatched all-inclusive travel experience at an unbeatable value.
                    </p>
                    <div className="itinerary-who-signoff">
                      <p className="itinerary-who-signoff-lead">Enjoy your travel with us :</p>
                      <p className="itinerary-who-signoff-team">Aspire Holidays Leadership Team</p>
                    </div>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-cv-heading">OUR CORE VALUES</div>

                  <div className="itinerary-who-slot itinerary-who-cv-card-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/aspire-holidays-logo.png" alt="Aspire Holidays" />
                    <span>
                      Core
                      <br />
                      Values
                    </span>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-cv-labels">
                    <span>Respect</span>
                    <span>Excellence</span>
                    <span>Dedication</span>
                    <span>Integrity</span>
                    <span>Humility</span>
                    <span>
                      Care &amp;
                      <br />
                      Guidance
                    </span>
                  </div>

                  <h3 className="itinerary-who-slot itinerary-who-features-title">Special Features</h3>

                  <div className="itinerary-who-slot itinerary-who-features-labels">
                    <span>
                      Various
                      <br />
                      Itineraries
                    </span>
                    <span>
                      Flexible
                      <br />
                      Dates
                    </span>
                    <span>
                      Best
                      <br />
                      Hotels
                    </span>
                    <span>
                      Luxury
                      <br />
                      Transport
                    </span>
                    <span>
                      Curated
                      <br />
                      Dining
                    </span>
                    <span>
                      Top
                      <br />
                      Attractions
                    </span>
                    <span>
                      Expert Tour
                      <br />
                      Managers
                    </span>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-stats">
                    <div className="itinerary-who-stat">
                      <span className="itinerary-who-stat-num">
                        15<span>+</span>
                      </span>
                      <span className="itinerary-who-stat-label">
                        YEARS
                        <br />
                        EXPERIENCE
                      </span>
                    </div>
                    <div className="itinerary-who-stat">
                      <span className="itinerary-who-stat-num">
                        100<span>+</span>
                      </span>
                      <span className="itinerary-who-stat-label">
                        COUNTRIES
                        <br />
                        WORLDWIDE
                      </span>
                    </div>
                    <div className="itinerary-who-stat">
                      <span className="itinerary-who-stat-num">
                        25,000<span>+</span>
                      </span>
                      <span className="itinerary-who-stat-label">
                        HAPPY
                        <br />
                        TRAVELERS
                      </span>
                    </div>
                  </div>

                  <div className="itinerary-who-slot itinerary-who-pills">
                    <span style={{ color: "#1582c4" }}>GROUP TOURS</span>
                    <span className="itinerary-who-pill-sep" />
                    <span style={{ color: "#f58220" }}>TAILOR MADE HOLIDAYS</span>
                    <span className="itinerary-who-pill-sep" />
                    <span style={{ color: "#1582c4" }}>CORPORATE TRAVEL</span>
                  </div>
                </section>
              </div>
            </div>
            {welcomeText && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 sm:text-sm">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#081F3A]">
                  Welcome Note · {form.title || destination}
                </p>
                <p>{welcomeText}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ONE DAY = ONE PAGE */}
      {form.days.map((day, idx) => {
        const pageId = `day-${idx}`;
        if (!show(pageId)) return null;
        const isEditing = editingPage === pageId;
        const { paragraphs, points } = splitDayNotes(day.notes, day.sightseeing_format);
        const bgImage = idx % 2 === 0 ? "/images/day-bg/day-bg-1.jpg" : "/images/day-bg/day-bg-2.jpg";
        const transportSentence = getDayTransportSentence(day);
        const hotelSentence = getDayHotelSentence(day);
        const images = (day.images ?? []).slice(0, 4);
        const layout = day.image_layout === "1x4" ? "1x4" : day.image_layout === "1x2" ? "1x2" : "2x2";
        const cleanTitle = (day.title || "").replace(/^day\s*\d+\s*[:\-–—.]?\s*/i, "").trim();
        const heading =
          day.location && cleanTitle && !cleanTitle.toLowerCase().includes(day.location.toLowerCase())
            ? `${day.location} — ${cleanTitle}`
            : cleanTitle || day.location || "Sightseeing & leisure";

        const dayOpen = isDayExpanded(idx);
        return (
          <section
            key={pageId}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            {renderHeader(
              pageId,
              3 + idx,
              `Day ${idx + 1}${cleanTitle ? `: ${cleanTitle}` : ""}`,
              true,
              3,
              {
                isOpen: dayOpen,
                onToggle: () => toggleDay(idx),
                onEnsureOpen: () => setExpandedDays((prev) => ({ ...prev, [idx]: true })),
              }
            )}

            {/* Day Page Content with Alternating Background Image */}
            {dayOpen && (
            <div
              className="relative min-h-[520px] space-y-4 overflow-hidden bg-cover bg-center p-4 pb-28 sm:p-6 sm:pb-32"
              style={{ backgroundImage: `url("${bgImage}")` }}
            >
              {/* Letterhead */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#081F3A] pb-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/aspire-holidays-logo.png" alt="Aspire Holidays" className="h-10 w-auto object-contain" />
                <div className="text-right text-[11px] text-[#081F3A]">
                  <p className="font-bold uppercase tracking-wide">{form.title || destination}</p>
                  <p className="text-slate-600">
                    {form.customer_name || "Guest"} · {durationLine}
                    {advisorName ? ` · Advisor: ${advisorName}` : ""}
                  </p>
                </div>
              </div>

              {isEditing ? (
                <div className="space-y-3 rounded-xl border border-violet-200 bg-white p-4 shadow-2xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Day {idx + 1} Title
                      </label>
                      <input
                        type="text"
                        value={day.title}
                        onChange={(e) => updateDay(idx, { title: e.target.value })}
                        placeholder={`Day ${idx + 1} Title`}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Location
                      </label>
                      <input
                        type="text"
                        value={day.location ?? ""}
                        onChange={(e) => updateDay(idx, { location: e.target.value })}
                        placeholder="e.g. North Goa"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Day Plan &amp; Sightseeing Content
                    </label>
                    <textarea
                      rows={4}
                      value={day.notes}
                      onChange={(e) => updateDay(idx, { notes: e.target.value })}
                      placeholder="Write the day itinerary plan..."
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Meal Plan
                      </label>
                      <input
                        type="text"
                        value={day.meal_plan ?? ""}
                        onChange={(e) => updateDay(idx, { meal_plan: e.target.value })}
                        placeholder="e.g. MAP / CP"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Meals
                      </label>
                      <input
                        type="text"
                        value={day.meals ?? ""}
                        onChange={(e) => updateDay(idx, { meals: e.target.value })}
                        placeholder="e.g. Breakfast & Dinner"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Transport
                      </label>
                      <input
                        type="text"
                        value={day.transport_note ?? ""}
                        onChange={(e) => updateDay(idx, { transport_note: e.target.value })}
                        placeholder="e.g. Private Dzire AC"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Hotel / Stay
                      </label>
                      <input
                        type="text"
                        value={day.hotel ?? ""}
                        onChange={(e) => updateDay(idx, { hotel: e.target.value })}
                        placeholder="Hotel name"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Day {idx + 1} Activities
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDay(idx, {
                            activities: [
                              ...(day.activities ?? []),
                              {
                                name: "",
                                adult_price: 0,
                                adults_count: Math.max(0, form.trip_details.adults || 0),
                                child_price: 0,
                                children_count: Math.max(0, form.trip_details.children || 0),
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-[#6D28D9] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-800"
                      >
                        <Plus size={12} /> Add Activity
                      </button>
                    </div>
                    {(day.activities ?? []).map((act, actIdx) => (
                      <div key={actIdx} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
                        <input
                          type="text"
                          value={act.name}
                          onChange={(e) =>
                            updateDay(idx, {
                              activities: (day.activities ?? []).map((item, i) =>
                                i === actIdx ? { ...item, name: e.target.value } : item
                              ),
                            })
                          }
                          placeholder="Activity name"
                          className={`${inputClass} sm:col-span-5`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={act.adult_price || ""}
                          onChange={(e) =>
                            updateDay(idx, {
                              activities: (day.activities ?? []).map((item, i) =>
                                i === actIdx
                                  ? { ...item, adult_price: Math.max(0, Number(e.target.value) || 0) }
                                  : item
                              ),
                            })
                          }
                          placeholder="Adult price"
                          className={`${inputClass} sm:col-span-3`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={act.child_price || ""}
                          onChange={(e) =>
                            updateDay(idx, {
                              activities: (day.activities ?? []).map((item, i) =>
                                i === actIdx
                                  ? { ...item, child_price: Math.max(0, Number(e.target.value) || 0) }
                                  : item
                              ),
                            })
                          }
                          placeholder="Child price"
                          className={`${inputClass} sm:col-span-3`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDay(idx, {
                              activities: (day.activities ?? []).filter((_, i) => i !== actIdx),
                            })
                          }
                          aria-label="Remove activity"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <h5 className="text-base font-extrabold text-[#1582c4] sm:text-lg">
                    <span className="mr-2 uppercase text-[#f58220]">
                      Day {String(idx + 1).padStart(2, "0")}:
                    </span>
                    {heading}
                  </h5>
                  <div className="space-y-2.5">
                    {paragraphs.length === 0 &&
                    points.length === 0 &&
                    !getDayCruiseSentence(day.cruise) &&
                    !(day.activities && day.activities.some((a) => a.name.trim())) ? (
                      <p className="text-xs italic text-slate-400">
                        No description added yet. Click &ldquo;Edit Page&rdquo; to add content.
                      </p>
                    ) : (
                      <>
                        {paragraphs.map((para, i) => (
                          <p key={`p-${i}`} className="text-xs leading-relaxed text-slate-800 sm:text-sm">
                            {para}
                          </p>
                        ))}
                        {(points.length > 0 || Boolean(getDayCruiseSentence(day.cruise)) || (day.activities && day.activities.some((a) => a.name.trim()))) && (
                          <ul className="space-y-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                            {points.map((pt, i) => (
                              <li key={`li-${i}`} className="flex items-start gap-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src="/images/bullet-arrow.png"
                                  alt=""
                                  aria-hidden="true"
                                  className="mt-1 h-3.5 w-3.5 shrink-0 object-contain"
                                />
                                <span>{pt}</span>
                              </li>
                            ))}
                            {getDayCruiseSentence(day.cruise) && (
                              <li key="cruise-item" className="flex items-start gap-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src="/images/bullet-arrow.png"
                                  alt=""
                                  aria-hidden="true"
                                  className="mt-1 h-3.5 w-3.5 shrink-0 object-contain"
                                />
                                <span>{getDayCruiseSentence(day.cruise)}</span>
                              </li>
                            )}
                            {(day.activities ?? [])
                              .filter((a) => a.name.trim())
                              .map((a, i) => (
                                <li key={`act-${i}`} className="flex items-start gap-2">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src="/images/bullet-arrow.png"
                                    alt=""
                                    aria-hidden="true"
                                    className="mt-1 h-3.5 w-3.5 shrink-0 object-contain"
                                  />
                                  <span>
                                    {formatDayActivitySentence(a, form.pricing_details.currency)}
                                  </span>
                                </li>
                              ))}
                          </ul>
                        )}
                      </>
                    )}
                  </div>
                  {(day.meal_plan || day.meals || transportSentence || hotelSentence) && (
                    <div className="space-y-1 border-l-2 border-sky-400 bg-sky-50/40 px-3.5 py-2.5 text-xs text-slate-700 rounded-r-lg">
                      {(day.meal_plan || day.meals) && (
                        <p>
                          <strong>Meals:</strong> {[day.meal_plan, day.meals].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {transportSentence && (
                        <p>
                          <strong>Transport:</strong> {transportSentence}
                        </p>
                      )}
                      {hotelSentence && (
                        <p>
                          <strong>Stay:</strong> {hotelSentence}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Day Images (4 max) with 2x2 / 1x4 Layout Switcher */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#081F3A]">
                      Day {idx + 1} Images
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {images.length} / 4
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateDay(idx, { image_layout: "2x2" })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition ${
                          layout === "2x2"
                            ? "bg-[#6D28D9] text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <LayoutGrid size={12} /> 2×2
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDay(idx, { image_layout: "1x2" })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition ${
                          layout === "1x2"
                            ? "bg-[#6D28D9] text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <Columns2 size={12} /> 1×2
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDay(idx, { image_layout: "1x4" })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition ${
                          layout === "1x4"
                            ? "bg-[#6D28D9] text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <Columns4 size={12} /> 1×4
                      </button>
                    </div>
                    {images.length < 4 && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-violet-800">
                        <Upload size={12} />
                        {uploadingDayIdx === idx ? "Adding..." : "Add Photos"}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => void handleDayImagesUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {images.length > 0 ? (
                  <div
                    className={`grid gap-3 ${
                      layout === "1x4" ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"
                    }`}
                  >
                    {images.map((src, imgIdx) => (
                      <div
                        key={imgIdx}
                        className="group relative flex items-center justify-center overflow-hidden border border-slate-200 bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Day ${idx + 1} photo ${imgIdx + 1}`}
                          className={`w-full object-contain ${layout === "1x4" ? "max-h-44" : "max-h-64"} h-auto`}
                        />
                        <button
                          type="button"
                          onClick={() => removeDayImage(idx, imgIdx)}
                          aria-label={`Remove Day ${idx + 1} photo ${imgIdx + 1}`}
                          className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition hover:bg-red-600"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
                    Upload up to 4 images for Day {idx + 1}. Choose <strong>2×2</strong> grid or{" "}
                    <strong>1×4</strong> single-row layout.
                  </p>
                )}
              </div>
            </div>
            )}
          </section>
        );
      })}

      {/* POLICIES & TOTAL COST */}
      {show("policies") && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {renderHeader("policies", policiesPageNum, "Pricing, Privacy & Policies", true, 5)}
          <div className="space-y-4 bg-[#faf9f7] p-4 sm:p-6">
            <div className="rounded-xl bg-gradient-to-r from-[#081F3A] to-[#1582c4] px-5 py-4 text-center text-white shadow-sm">
              <p className="text-sm font-extrabold sm:text-base">
                Total Package Cost (After GST): {formattedTotal}
              </p>
              <p className="mt-1 text-xs text-sky-100">
                {durationLine}
                {form.trip_details.adults ? ` · ${form.trip_details.adults} Adult(s)` : ""}
                {form.trip_details.children ? ` · ${form.trip_details.children} Child(ren)` : ""}
              </p>
            </div>

            {editingPage === "policies" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-emerald-900">Inclusions</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeForm((prev) => ({
                            ...prev,
                            package_info: {
                              ...prev.package_info,
                              inclusions: [...prev.package_info.inclusions, ""],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white"
                      >
                        <Plus size={11} /> Add
                      </button>
                    </div>
                    {form.package_info.inclusions.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) =>
                            onChangeForm((prev) => ({
                              ...prev,
                              package_info: {
                                ...prev.package_info,
                                inclusions: prev.package_info.inclusions.map((v, i) =>
                                  i === idx ? e.target.value : v
                                ),
                              },
                            }))
                          }
                          className={inputClass}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeForm((prev) => ({
                              ...prev,
                              package_info: {
                                ...prev.package_info,
                                inclusions: prev.package_info.inclusions.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          aria-label="Remove inclusion"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 rounded-xl border border-rose-200 bg-white p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-rose-900">Exclusions</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeForm((prev) => ({
                            ...prev,
                            package_info: {
                              ...prev.package_info,
                              exclusions: [...prev.package_info.exclusions, ""],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white"
                      >
                        <Plus size={11} /> Add
                      </button>
                    </div>
                    {form.package_info.exclusions.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) =>
                            onChangeForm((prev) => ({
                              ...prev,
                              package_info: {
                                ...prev.package_info,
                                exclusions: prev.package_info.exclusions.map((v, i) =>
                                  i === idx ? e.target.value : v
                                ),
                              },
                            }))
                          }
                          className={inputClass}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeForm((prev) => ({
                              ...prev,
                              package_info: {
                                ...prev.package_info,
                                exclusions: prev.package_info.exclusions.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          aria-label="Remove exclusion"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Terms &amp; Privacy Policy
                  </label>
                  <textarea
                    rows={3}
                    value={form.terms_info.terms_conditions}
                    onChange={(e) =>
                      onChangeForm((prev) => ({
                        ...prev,
                        terms_info: { ...prev.terms_info, terms_conditions: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Cancellation Policy
                  </label>
                  <textarea
                    rows={3}
                    value={form.terms_info.cancellation_policy}
                    onChange={(e) =>
                      onChangeForm((prev) => ({
                        ...prev,
                        terms_info: { ...prev.terms_info, cancellation_policy: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Payment &amp; Booking Policy
                  </label>
                  <textarea
                    rows={3}
                    value={form.terms_info.booking_policy}
                    onChange={(e) =>
                      onChangeForm((prev) => ({
                        ...prev,
                        terms_info: { ...prev.terms_info, booking_policy: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h5 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#1582c4]">
                      Inclusion
                    </h5>
                    <ul className="space-y-1 text-xs text-slate-700 sm:text-sm">
                      {form.package_info.inclusions.filter(Boolean).map((item, i) => (
                        <li key={i}>
                          <span className="mr-1.5 font-bold text-[#f58220]">▸</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h5 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#1582c4]">
                      Exclusion
                    </h5>
                    <ul className="space-y-1 text-xs text-slate-700 sm:text-sm">
                      {form.package_info.exclusions.filter(Boolean).map((item, i) => (
                        <li key={i}>
                          <span className="mr-1.5 font-bold text-[#f58220]">▸</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                  <h5 className="text-xs font-extrabold uppercase tracking-wide text-[#1582c4]">
                    Payment Mode &amp; Booking Policy
                  </h5>
                  {form.terms_info.booking_policy && (
                    <p className="whitespace-pre-wrap text-xs text-slate-700 sm:text-sm">
                      {form.terms_info.booking_policy}
                    </p>
                  )}
                  {(() => {
                    const bank = getItineraryBankDetails(form);
                    return (
                      <div className="overflow-x-auto pt-1">
                        <table className="w-full border-collapse border border-slate-800 text-xs sm:text-sm">
                          <tbody>
                            <tr>
                              <th scope="row" className="w-2/5 border border-slate-800 px-3 py-1.5 text-left font-bold text-[#1e4e79]">
                                Beneficiary Name
                              </th>
                              <td className="border border-slate-800 px-3 py-1.5 text-slate-800">
                                {bank.beneficiary_name}
                              </td>
                            </tr>
                            <tr>
                              <th scope="row" className="border border-slate-800 px-3 py-1.5 text-left font-bold text-[#1e4e79]">
                                Bank Name
                              </th>
                              <td className="border border-slate-800 px-3 py-1.5 text-slate-800">
                                {bank.bank_name}
                              </td>
                            </tr>
                            <tr>
                              <th scope="row" className="border border-slate-800 px-3 py-1.5 text-left font-bold text-[#1e4e79]">
                                Account No
                              </th>
                              <td className="border border-slate-800 px-3 py-1.5 font-bold text-[#1e4e79]">
                                {bank.account_no}
                              </td>
                            </tr>
                            <tr>
                              <th scope="row" className="border border-slate-800 px-3 py-1.5 text-left font-bold text-[#1e4e79]">
                                IFSC Code
                              </th>
                              <td className="border border-slate-800 px-3 py-1.5 text-slate-800">
                                {bank.ifsc_code}
                              </td>
                            </tr>
                            <tr>
                              <th scope="row" className="border border-slate-800 px-3 py-1.5 text-left font-bold text-[#1e4e79]">
                                Currency
                              </th>
                              <td className="border border-slate-800 px-3 py-1.5 text-slate-800">
                                {bank.currency}
                              </td>
                            </tr>
                            <tr>
                              <th scope="row" className="border border-slate-800 px-3 py-1.5 text-left font-bold text-[#1e4e79]">
                                Branch Address
                              </th>
                              <td className="border border-slate-800 px-3 py-1.5 text-slate-800">
                                {bank.branch_address}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>
                {form.terms_info.terms_conditions && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h5 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-[#1582c4]">
                      Terms &amp; Privacy Policy
                    </h5>
                    <p className="whitespace-pre-wrap text-xs text-slate-700 sm:text-sm">
                      {form.terms_info.terms_conditions}
                    </p>
                  </div>
                )}
                {form.terms_info.cancellation_policy && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h5 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-[#1582c4]">
                      Cancellation Policy
                    </h5>
                    <p className="whitespace-pre-wrap text-xs text-slate-700 sm:text-sm">
                      {form.terms_info.cancellation_policy}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* FEEDBACK */}
      {show("feedback") && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {renderHeader("feedback", feedbackPageNum, "Customer Feedback & Google Reviews", false)}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs">
            <span className="font-medium text-slate-600">
              {form.package_info.show_feedback_page
                ? "Feedback page is currently shown in the PDF."
                : "Feedback page is hidden in the PDF by default."}
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-800 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={Boolean(form.package_info.show_feedback_page)}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    package_info: {
                      ...prev.package_info,
                      show_feedback_page: e.target.checked,
                    },
                  }))
                }
                className="h-3.5 w-3.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
              />
              Show in PDF
            </label>
          </div>
          {form.package_info.show_feedback_page && (
          <div className="overflow-x-auto bg-slate-100 p-4">
            <style>{itineraryPaperStyles}</style>
            <div className="mx-auto w-fit shadow-md">
              <section className="itinerary-brochure-page itinerary-brochure-back itinerary-feedback-page">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/feedback-page-bg.jpg?v=2"
                  alt="What Our Travelers Say"
                  className="itinerary-fb-bg"
                />
                {[
                  {
                    author: "Priya & Karthik",
                    title: "A Great Way to Explore Goa",
                    body: "Every transfer, hotel check-in, and sightseeing stop was smoothly coordinated. Our family had a stress-free holiday from start to finish.",
                    style: { left: "13%", top: "28%", width: "35%", height: "28%" },
                    small: false,
                  },
                  {
                    author: "Ramesh Sundaram",
                    title: "An Unforgettable Holiday",
                    body: "Transparent pricing with zero hidden charges. The tour manager stayed in touch throughout and made the entire trip effortless.",
                    style: { left: "52%", top: "28%", width: "35%", height: "28%" },
                    small: false,
                  },
                  {
                    author: "Lakshmi Narayanan",
                    title: "Highly Recommended",
                    body: "Comfortable hotels, clean vehicles, and well-paced sightseeing days. We will book again with Aspire Holidays.",
                    style: { left: "7.5%", top: "59.5%", width: "26%", height: "23%" },
                    small: true,
                  },
                  {
                    author: "Arun Prakash",
                    title: "Well-Organized Team",
                    body: "Everything was delivered exactly as promised in the itinerary. Timely pickups and wonderful hospitality.",
                    style: { left: "37%", top: "59.5%", width: "26%", height: "23%" },
                    small: true,
                  },
                  {
                    author: "Meena & Suresh",
                    title: "Memorable Family Trip",
                    body: "Thank you to Aspire Holidays for customizing our trip around our parents' comfort and kids' interests.",
                    style: { left: "66.5%", top: "59.5%", width: "26%", height: "23%" },
                    small: true,
                  },
                ].map((review) => (
                  <div
                    key={review.author}
                    className={`itinerary-fb-slot${review.small ? " is-sm" : ""}`}
                    style={review.style}
                  >
                    <div className="itinerary-fb-slot-top">
                      <p className="itinerary-fb-author">{review.author}</p>
                      <p className="itinerary-fb-quote-title">&ldquo;{review.title}&rdquo;</p>
                      <div className="itinerary-fb-stars">★★★★★</div>
                    </div>
                    <div className="itinerary-fb-slot-bottom">
                      <p className="itinerary-fb-body">{review.body}</p>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </div>
          )}
        </section>
      )}

      {/* CLOSING */}
      {show("closing") && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {renderHeader("closing", closingPageNum, "Closing Brand Page", false)}
          <div className="flex justify-center bg-slate-100 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/closing-page.jpg"
              alt="Travel Beyond Boundaries with Aspire Holidays"
              className="h-auto w-full max-w-2xl object-contain shadow-md"
            />
          </div>
        </section>
      )}
    </div>
  );
}
