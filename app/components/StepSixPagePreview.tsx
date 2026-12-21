"use client";

import { useState, type ChangeEvent } from "react";
import { Pencil, Check, Plus, Upload, X, LayoutGrid, Columns2, Columns4 } from "lucide-react";
import {
  formatQuotationMoney,
  getDayHotelSentence,
  getDayTransportSentence,
  getQuotationPricing,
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
  const [uploadingDayIdx, setUploadingDayIdx] = useState<number | null>(null);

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
    fallbackStep?: number
  ) => {
    const isEditing = editingPage === pageId;
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#6D28D9] px-2.5 py-0.5 text-[11px] font-bold text-white">
            Page {pageNum}
          </span>
          <h4 className="text-xs sm:text-sm font-bold text-[#081F3A]">{title}</h4>
        </div>
        <div className="flex items-center gap-2">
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
              onClick={() => setEditingPage(isEditing ? null : pageId)}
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
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs print:hidden">
        {pageTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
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

      {/* PAGE 1: COVER */}
      {show("cover") && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {renderHeader("cover", 1, "Cover Page", true, 2)}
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
                <button
                  type="button"
                  onClick={() =>
                    onChangeForm((prev) => ({
                      ...prev,
                      package_info: {
                        ...prev.package_info,
                        cover_text_theme: prev.package_info.cover_text_theme === "dark" ? "light" : "dark",
                      },
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Text: {isDarkText ? "Dark Navy" : "White"}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-800">
                  <Upload size={13} /> Upload Cover Image
                  <input type="file" accept="image/*" onChange={onUploadCover} className="hidden" />
                </label>
              </div>
            </div>
          )}
          <div
            className="relative flex min-h-[380px] flex-col justify-between overflow-hidden border-l-[10px] border-l-[#d71920] p-6 sm:p-8"
            style={{
              background: coverImage
                ? `url("${coverImage}") center / cover no-repeat`
                : "linear-gradient(155deg, #040d21 0%, #0a2458 48%, #103d85 100%)",
              color: isDarkText ? "#081F3A" : "#ffffff",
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
          {renderHeader("overview", 2, "Overview (Who We Are)", false)}
          <div className="space-y-4 bg-white p-4 sm:p-6">
            <div className="space-y-3 rounded-2xl bg-[#1582c4] px-6 py-7 text-center text-white">
              <h3 className="text-3xl font-black uppercase tracking-wide sm:text-4xl">WHO WE ARE</h3>
              <p className="mx-auto max-w-2xl text-xs leading-relaxed text-white/95 sm:text-sm">
                At Aspire Holidays, we prioritize respect and humility towards our clients, ensuring a
                successful journey. We provide transparent and economical solutions for business and
                leisure travelers.
              </p>
              <div className="grid grid-cols-3 gap-1.5 pt-2 text-[10px] font-bold uppercase tracking-wide sm:grid-cols-6">
                {[
                  ["Respect", "#0f2d59"],
                  ["Excellence", "#1b78b8"],
                  ["Dedication", "#137a7f"],
                  ["Integrity", "#65ad45"],
                  ["Humility", "#f49c14"],
                  ["Care & Guidance", "#ea6b1f"],
                ].map(([label, bg]) => (
                  <div key={label} className="rounded-lg px-2 py-2.5 text-white shadow-xs" style={{ background: bg }}>
                    {label}
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 rounded-2xl bg-[#f58220] px-5 py-4 text-center text-xs font-extrabold text-white sm:text-sm">
              <span>15+ YEARS EXPERIENCE</span>
              <span>100+ COUNTRIES</span>
              <span>25,000+ TRAVELERS</span>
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
        const { paragraphs, points } = splitDayNotes(day.notes);
        const bgImage = idx % 2 === 0 ? "/images/day-bg/day-bg-1.jpg" : "/images/day-bg/day-bg-2.jpg";
        const transportSentence = getDayTransportSentence(day);
        const hotelSentence = getDayHotelSentence(day);
        const images = (day.images ?? []).slice(0, 4);
        const layout = day.image_layout === "1x4" ? "1x4" : day.image_layout === "1x2" ? "1x2" : "2x2";
        const heading =
          day.location && day.title && !day.title.toLowerCase().includes(day.location.toLowerCase())
            ? `${day.location} — ${day.title}`
            : day.title || day.location || "Sightseeing & leisure";

        return (
          <section
            key={pageId}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            {renderHeader(
              pageId,
              3 + idx,
              `Day ${idx + 1}${day.title ? `: ${day.title}` : ""}`,
              true,
              3
            )}

            {/* Day Page Content with Alternating Background Image */}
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
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                    {paragraphs.length === 0 && points.length === 0 ? (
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
                        {points.length > 0 && (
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
                        className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Day ${idx + 1} photo ${imgIdx + 1}`}
                          className={`w-full object-cover ${layout === "1x4" ? "h-32" : "h-44"}`}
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
                      <input
                        key={idx}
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
                      <input
                        key={idx}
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
                {form.terms_info.booking_policy && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h5 className="mb-1 text-xs font-extrabold uppercase tracking-wide text-[#1582c4]">
                      Payment Mode &amp; Booking Policy
                    </h5>
                    <p className="whitespace-pre-wrap text-xs text-slate-700 sm:text-sm">
                      {form.terms_info.booking_policy}
                    </p>
                  </div>
                )}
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
          <div className="space-y-4 bg-gradient-to-br from-[#061b34] via-[#0d3a6b] to-[#082342] p-6 text-white">
            <div className="space-y-1 text-center">
              <h5 className="text-xl font-extrabold">Valuable Feedback from Our Customers</h5>
              <p className="text-sm font-semibold text-amber-300">Google Reviews 4.8 ★★★★★</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Priya & Karthik", "A Great Way to Explore Goa"],
                ["Ramesh Sundaram", "An Unforgettable Holiday"],
                ["Lakshmi Narayanan", "Highly Recommend to Family"],
              ].map(([name, title]) => (
                <div key={name} className="rounded-xl border border-white/20 bg-white/10 p-3.5 text-xs">
                  <p className="font-semibold text-sky-200">{name}</p>
                  <p className="mt-0.5 font-bold text-white">&ldquo;{title}&rdquo;</p>
                  <p className="mt-1 text-amber-300">★★★★★</p>
                </div>
              ))}
            </div>
          </div>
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
              className="w-full max-w-xl rounded-xl object-cover shadow-md"
            />
          </div>
        </section>
      )}
    </div>
  );
}
