"use client";

import { useEffect, useState } from "react";
import ItineraryMasterDataPanel from "./ItineraryMasterDataPanel";
import type { MasterEntry, MasterType } from "@/app/lib/itineraryMasterData";

export default function ItineraryMasterDataInline({ initiallyOpen = false, onToggle }: {
  initiallyOpen?: boolean;
  onToggle?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <details open={open} className="print:hidden" onToggle={(event) => {
      const next = event.currentTarget.open;
      setOpen(next);
      onToggle?.(next);
    }}>
      <summary className="w-fit cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#23528e]">
        Master Data
      </summary>
      {open && <MasterDataContent />}
    </details>
  );
}

export function MasterDataContent({
  initialKind = "LOCATION",
  basePath,
  selectedLocationId,
  backHref,
}: {
  initialKind?: MasterType;
  basePath?: string;
  selectedLocationId?: string;
  backHref?: string;
} = {}) {
  const [data, setData] = useState<{ entries: MasterEntry[]; canManage: boolean }>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/itinerary-master-data", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load Master Data");
        const catalog = await response.json();
        if (!controller.signal.aborted) setData(catalog);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="rounded-2xl bg-slate-100/70 p-3 sm:p-4">
      {data && (
        <ItineraryMasterDataPanel
          initialEntries={data.entries}
          canManage={data.canManage}
          initialKind={initialKind}
          basePath={basePath}
          selectedLocationId={selectedLocationId}
          backHref={backHref}
        />
      )}
      {!data && (error ? (
        <p role="status" className="text-sm text-red-700">Could not load Master Data.{" "}
          <button type="button" className="underline" onClick={() => { setError(false); setAttempt((value) => value + 1); }}>Retry</button>
        </p>
      ) : <p role="status" className="text-sm text-slate-600">Loading Master Data…</p>)}
    </div>
  );
}
