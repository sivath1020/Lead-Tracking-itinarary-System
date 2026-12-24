"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

export interface MasterSelectOption {
  id: string;
  name: string;
  subtitle?: string;
}

export default function SearchableMasterSelect({
  value,
  onChange,
  options,
  placeholder,
  emptyMessage = "No matching options found",
}: {
  value: string;
  onChange: (nextValue: string) => void;
  options: MasterSelectOption[];
  placeholder?: string;
  emptyMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const sortedOptions = useMemo(() => {
    return [...options].sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
    );
  }, [options]);

  const filteredOptions = useMemo(() => {
    const innerQuery = search.trim().toLowerCase();
    const outerText = value.trim().toLowerCase();
    const outerIsExactMatch = sortedOptions.some(
      (opt) => opt.name.trim().toLowerCase() === outerText,
    );
    const q = innerQuery || (!outerIsExactMatch ? outerText : "");
    if (!q) return sortedOptions;
    return sortedOptions.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)),
    );
  }, [sortedOptions, search, value]);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={placeholder}
          className="w-full rounded-md border border-slate-300 bg-white py-2 pl-3 pr-14 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setSearch("");
              }}
              aria-label="Clear selection"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle options"
            className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 bg-slate-50 p-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search A–Z..."
                className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto divide-y divide-slate-100 py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = value.trim().toLowerCase() === opt.name.trim().toLowerCase();
                return (
                  <li key={opt.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt.name);
                        setSearch("");
                        setOpen(false);
                      }}
                      className={`flex w-full flex-col px-3 py-2 text-left transition ${
                        isSelected
                          ? "bg-blue-50 text-blue-900"
                          : "hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <span className="text-xs font-semibold">{opt.name}</span>
                      {opt.subtitle && (
                        <span className="text-[11px] text-slate-500">{opt.subtitle}</span>
                      )}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-3 text-center text-xs text-slate-500">{emptyMessage}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
