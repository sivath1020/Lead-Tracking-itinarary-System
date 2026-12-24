"use client";

import { useState, type ChangeEvent } from "react";
import { ChevronDown, Columns2, Columns4, Image as ImageIcon, LayoutGrid, Upload, X } from "lucide-react";

function compressImageToDataUrl(file: File, maxSize = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export default function DayImagesEditor({
  dayNumber,
  images,
  layout,
  onChange,
  onError,
  onSuccess,
}: {
  dayNumber: number;
  images: string[];
  layout: "2x2" | "1x2" | "1x4";
  onChange: (patch: { images?: string[]; image_layout?: "2x2" | "1x2" | "1x4" }) => void;
  onError?: (msg: string) => void;
  onSuccess?: (msg: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remaining = Math.max(0, 4 - images.length);
    if (remaining === 0) {
      onError?.(`Day ${dayNumber} already has the maximum of 4 images.`);
      return;
    }

    const slice = files.slice(0, remaining);
    setUploading(true);
    try {
      const dataUrls = await Promise.all(slice.map((file) => compressImageToDataUrl(file)));
      onChange({
        images: [...images, ...dataUrls].slice(0, 4),
        image_layout: layout,
      });
      onSuccess?.(`Added ${dataUrls.length} image(s) to Day ${dayNumber}.`);
      setIsOpen(true);
    } catch {
      onError?.("Could not load one or more selected images.");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (imgIdx: number) => {
    onChange({ images: images.filter((_, i) => i !== imgIdx) });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className="flex cursor-pointer flex-wrap items-center justify-between gap-2 select-none"
      >
        <div className="flex items-center gap-2">
          <ImageIcon size={14} className="text-[#6D28D9]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#081F3A]">
            Day {dayNumber} Images
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            {images.length} / 4
          </span>
          <ChevronDown
            size={15}
            className={`text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </div>
        <div
          className="flex flex-wrap items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => {
                onChange({ image_layout: "2x2" });
                setIsOpen(true);
              }}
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
              onClick={() => {
                onChange({ image_layout: "1x2" });
                setIsOpen(true);
              }}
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
              onClick={() => {
                onChange({ image_layout: "1x4" });
                setIsOpen(true);
              }}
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
              {uploading ? "Adding..." : "Add Photos"}
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => void handleUpload(e)}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="mt-3">
          {images.length > 0 ? (
            <div
              className={`grid gap-2.5 ${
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
                    alt={`Day ${dayNumber} photo ${imgIdx + 1}`}
                    className={`w-full h-auto object-contain ${layout === "1x4" ? "max-h-36" : "max-h-52"}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(imgIdx)}
                    aria-label={`Remove Day ${dayNumber} photo ${imgIdx + 1}`}
                    className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition hover:bg-red-600"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500">
              Upload up to 4 images for Day {dayNumber}. Choose <strong>2×2</strong>,{" "}
              <strong>1×2</strong>, or <strong>1×4</strong> layout. These sync automatically with Preview &amp; PDF.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
