"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Printer,
  Check,
  CheckCircle2,
  X,
  Sparkles,
  MapPin,
  CalendarDays,
  Users,
  Pencil,
} from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import { GROUP_TYPES } from "@/app/lib/groupTypes";
import { paginateItinerary } from "@/app/lib/paginateItinerary";
import ItineraryPrintDocument, { itineraryPaperStyles, printItineraryDocument } from "./ItineraryPrintDocument";
import ItineraryLeadDetails from "./ItineraryLeadDetails";
import { MasterDataContent } from "./ItineraryMasterDataInline";
import DaySentenceBuilder from "./DaySentenceBuilder";
import ConfirmDialog from "./ConfirmDialog";
import StepSixPagePreview from "./StepSixPagePreview";
import DayImagesEditor from "./DayImagesEditor";
import { appendDayActivities } from "@/app/lib/itinerarySuggestions";
import { HOTEL_CATEGORIES, formatMasterPrice, type MasterEntry } from "@/app/lib/itineraryMasterData";
import ItineraryQuotationSummary from "./ItineraryQuotationSummary";
import {
  ITINERARY_STEPS,
  getItineraryStepSlug,
  DAY_MEAL_PLANS,
  FLEET_RATE_GUIDE,
  calculateFleetTransportFare,
  calculateHotelSubtotal,
  getQuotationPricing,
  getItineraryBankDetails,
  getDayCruiseTotal,
  COVER_TEXT_COLORS,
  type CoverTextColor,
  getDayHotelSentence,
  getDayHotelStay,
  getDayHotelAllocations,
  getDayMasterTransportRate,
  getDayTransportSentence,
  createEmptyItineraryState,
  hydrateItineraryState,
  getTourDuration,
  withTourDuration,
  type AdvisorOption,
  type ItineraryDay,
  type ItineraryFormState,
  type LeadOptionForItinerary,
} from "@/app/lib/itinerary";

interface ItineraryBuilderProps {
  initialItinerary?: Record<string, unknown> | null;
  lockedLead?: LeadOptionForItinerary | null;
  leads?: LeadOptionForItinerary[];
  advisors?: AdvisorOption[];
  initialStep?: number;
  stepBasePath?: string;
  backControl?: ReactNode;
  onSaved?: (savedItinerary: Record<string, unknown>) => void;
  onCancel?: () => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-300/90 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 hover:border-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20";
const labelClass = "block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5";

export default function ItineraryBuilder({
  initialItinerary = null,
  lockedLead = null,
  leads = [],
  advisors = [],
  initialStep = 1,
  stepBasePath,
  backControl,
  onSaved,
  onCancel,
}: ItineraryBuilderProps) {
  const { success, error: toastError } = useToast();
  const dayFieldId = useId();
  const searchParams = useSearchParams();
  const draftStorageKey = `itinerary_step_draft_${typeof initialItinerary?.id === "string" ? initialItinerary.id : lockedLead?.id ?? "new"
    }`;

  const [form, setForm] = useState<ItineraryFormState>(() => {
    if (initialItinerary) {
      return hydrateItineraryState(initialItinerary, lockedLead);
    }
    return createEmptyItineraryState(lockedLead);
  });

  const [localStep, setLocalStep] = useState<number>(initialStep);
  const currentStep = localStep;
  const [expandedDays, setExpandedDays] = useState<number[]>([]);
  const [expandedActivitiesDays, setExpandedActivitiesDays] = useState<number[]>([]);
  const [expandedLocationDays, setExpandedLocationDays] = useState<number[]>([]);
  const [expandedHotelDays, setExpandedHotelDays] = useState<number[]>([]);
  const [expandedDayTransportDays, setExpandedDayTransportDays] = useState<number[]>([]);
  const [confirmAction, setConfirmAction] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const draftRestoredRef = useRef(false);

  useEffect(() => {
    if (draftRestoredRef.current) return;
    draftRestoredRef.current = true;
    try {
      const cached = localStorage.getItem(draftStorageKey);
      if (cached) {
        const parsed = JSON.parse(cached) as ItineraryFormState;
        void Promise.resolve().then(() => setForm(parsed));
      }
      if (!stepBasePath) {
        const cachedStep = localStorage.getItem(`${draftStorageKey}_step`);
        if (cachedStep) {
          const stepNum = Number(cachedStep);
          if (Number.isFinite(stepNum) && stepNum >= 1 && stepNum <= ITINERARY_STEPS.length) {
            void Promise.resolve().then(() => setLocalStep(stepNum));
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [draftStorageKey, stepBasePath]);

  useEffect(() => {
    if (!draftRestoredRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        const serialized = JSON.stringify(form);
        if (serialized.length < 1_500_000) {
          localStorage.setItem(draftStorageKey, serialized);
        }
      } catch {
        // ignore storage errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [form, draftStorageKey]);

  useEffect(() => {
    if (!draftRestoredRef.current || stepBasePath) return;
    try {
      localStorage.setItem(`${draftStorageKey}_step`, String(localStep));
    } catch {
      // ignore storage errors
    }
  }, [localStep, draftStorageKey, stepBasePath]);

  function goToStep(stepId: number) {
    const clamped = Math.min(ITINERARY_STEPS.length, Math.max(1, stepId));
    setLocalStep(clamped);
    if (stepBasePath && typeof window !== "undefined") {
      const slug = getItineraryStepSlug(clamped);
      const qs = searchParams.toString();
      const targetUrl = `${stepBasePath}/${slug}${qs ? `?${qs}` : ""}`;
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.replaceState(null, "", targetUrl);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
  const [saving, setSaving] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const printContent = useRef<HTMLDivElement>(null);
  const previewPages = useRef<HTMLDivElement>(null);
  const [pdfReady, setPdfReady] = useState(false);
  const [pdfError, setPdfError] = useState("");

  useEffect(() => {
    if (!showPdfModal) return;
    const source = printContent.current?.firstElementChild;
    const target = previewPages.current;
    if (!(source instanceof HTMLElement) || !target) return;
    let cancelled = false;
    async function preparePreview() {
      if (!(source instanceof HTMLElement) || !target) return;
      await Promise.allSettled(Array.from(source.querySelectorAll("img"), (image) => image.decode()));
      await document.fonts.ready;
      if (cancelled) return;
      try {
        paginateItinerary(source, target);
        setPdfReady(true);
      } catch {
        setPdfError("Unable to lay out this itinerary for PDF.");
      }
    }
    void preparePreview();
    return () => { cancelled = true; };
  }, [showPdfModal, form]);

  function openPdfPreview() {
    setPdfReady(false);
    setPdfError("");
    setShowPdfModal(true);
  }

  function handleCoverImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toastError("Please select an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      const probe = new window.Image();
      probe.onload = () => {
        let detectedTheme: "light" | "dark" = "light";
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 32;
          canvas.height = 16;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(probe, 0, 0, probe.naturalWidth, Math.max(1, Math.floor(probe.naturalHeight * 0.4)), 0, 0, 32, 16);
            const pixels = ctx.getImageData(0, 0, 32, 16).data;
            let totalLum = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              totalLum += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
            }
            const avgLum = totalLum / (pixels.length / 4);
            detectedTheme = avgLum > 150 ? "dark" : "light";
          }
        } catch {
          detectedTheme = "light";
        }
        setForm((prev) => ({
          ...prev,
          package_info: { ...prev.package_info, cover_image: result, cover_text_theme: detectedTheme },
        }));
        success("Cover background image updated.");
      };
      probe.onerror = () => {
        setForm((prev) => ({
          ...prev,
          package_info: { ...prev.package_info, cover_image: result },
        }));
        success("Cover background image updated.");
      };
      probe.src = result;
    };
    reader.readAsDataURL(file);
  }
  const [editingRates, setEditingRates] = useState(false);

  const hasTourDuration = Boolean(getTourDuration(form.travel_date, form.trip_details.end_date));
  const [master, setMaster] = useState<{ entries: MasterEntry[] } | null>(null);
  const [masterError, setMasterError] = useState("");
  const [masterRetry, setMasterRetry] = useState(0);
  const [showMaster, setShowMaster] = useState(false);
  const needsMaster = currentStep === 3 && !showMaster;

  useEffect(() => {
    if (!needsMaster) return;
    let request: AbortController | undefined;
    function loadMaster() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      fetch("/api/itinerary-master-data", { signal: controller.signal, cache: "no-store" }).then(async (response) => {
        if (!response.ok) throw new Error("Could not load master data.");
        const data = await response.json();
        if (!controller.signal.aborted) {
          setMaster(data);
          setMasterError("");
        }
      }).catch(() => {
        if (!controller.signal.aborted) setMasterError("Could not load master data.");
      });
    }
    loadMaster();
    return () => {
      request?.abort();
    };
  }, [needsMaster, masterRetry]);

  useEffect(() => {
    if (!master?.entries?.length) return;
    const entries = master.entries;
    setForm((prev) => {
      if (prev.pricing_details.currency !== "INR") return prev;
      let changed = false;
      const nextDays = prev.days.map((d) => {
        let updated = d;
        const hotelName = (d.hotel || "").trim().toLowerCase();
        if (hotelName) {
          const matchedHotel = entries.find(
            (e) =>
              e.kind === "HOTEL" &&
              (e.name.trim().toLowerCase() === hotelName ||
                hotelName.startsWith(e.name.trim().toLowerCase() + " (") ||
                hotelName.includes(e.name.trim().toLowerCase())),
          );
          if (matchedHotel) {
            const stay = getDayHotelStay(d);
            if (!stay.nightly_rate || stay.nightly_rate === 0) {
              const season = stay.season_type ?? "off-season";
              const rate =
                season === "seasonal"
                  ? (matchedHotel.seasonalPrice ?? matchedHotel.offSeasonPrice ?? 0)
                  : (matchedHotel.offSeasonPrice ?? matchedHotel.seasonalPrice ?? 0);
              if (rate > 0) {
                changed = true;
                updated = {
                  ...updated,
                  hotel_stay: {
                    ...stay,
                    enabled: true,
                    location: stay.location || matchedHotel.location?.name || d.location || "",
                    hotel_category: stay.hotel_category || matchedHotel.hotelCategory || undefined,
                    bed_sharing: stay.bed_sharing || matchedHotel.bedSharing || "2 Bed Sharing",
                    nightly_rate: rate,
                  },
                };
              }
            }
          }
        }
        const vehName = (updated.transport_note || "").trim().toLowerCase();
        const matchedVeh = entries.find(
          (e) =>
            e.kind === "TRANSPORT" &&
            (e.id === updated.master_vehicle_id ||
              (vehName && e.name.trim().toLowerCase() === vehName)),
        );
        if (matchedVeh) {
          const nextVehId = updated.master_vehicle_id || matchedVeh.id;
          const nextVehRate =
            updated.master_transport_rate !== undefined
              ? updated.master_transport_rate
              : (matchedVeh.offSeasonPrice ?? matchedVeh.seasonalPrice ?? undefined);
          if (nextVehId !== updated.master_vehicle_id || nextVehRate !== updated.master_transport_rate) {
            changed = true;
            updated = {
              ...updated,
              master_vehicle_id: nextVehId,
              master_transport_rate: nextVehRate,
            };
          }
        }
        return updated;
      });
      return changed ? { ...prev, days: nextDays } : prev;
    });
  }, [master]);

  const dayTransportRates = form.days.map(getDayMasterTransportRate).filter((rate): rate is number => rate !== undefined);
  const dayTransportTotal = dayTransportRates.reduce((total, rate) => total + rate, 0);
  const linkedCustomer = Boolean(form.lead_id);
  const customerInputClass = `${inputClass} read-only:bg-slate-50`;

  const quotation = getQuotationPricing(form);

  const selectedAdvisor = useMemo(
    () => advisors.find((a) => a.id === form.advisor_id) ?? null,
    [advisors, form.advisor_id]
  );

  const selectedFleetVehicle = useMemo(
    () =>
      FLEET_RATE_GUIDE.find(
        (v) => v.name.toLowerCase() === form.transport_details.vehicle_type.trim().toLowerCase()
      ) ?? null,
    [form.transport_details.vehicle_type]
  );

  const transportCalc = useMemo(
    () =>
      calculateFleetTransportFare({
        vehicleName: form.transport_details.vehicle_type,
        totalKm: form.transport_details.estimated_km,
        days: form.transport_details.transport_days || form.trip_details.days_count || form.days.length,
        keralaPermit: form.transport_details.kerala_permit,
        karnatakaPermit: form.transport_details.karnataka_permit,
        manualPermitAmount: form.transport_details.manual_permit_amount,
        includeExpenses: form.transport_details.include_expenses_in_total,
        tollCount: form.transport_details.toll_count,
        pricePerToll: form.transport_details.price_per_toll,
        parkingAmount: form.transport_details.parking_amount,
        otherExpenses: form.transport_details.other_expenses,
        customRates: form.transport_details.custom_rates,
        permit: form.transport_details.interstate_permit,
      }),
    [form.transport_details, form.trip_details.days_count, form.days.length]
  );

  // Merge lockedLead into leads dropdown options so it always appears
  const customerOptions = useMemo(() => {
    const map = new Map<string, LeadOptionForItinerary>();
    if (lockedLead) map.set(lockedLead.id, lockedLead);
    for (const l of leads) map.set(l.id, l);
    return Array.from(map.values());
  }, [lockedLead, leads]);

  const selectedLead = customerOptions.find((lead) => lead.id === form.lead_id);

  function handleSelectLead(leadId: string) {
    if (!leadId) {
      setForm((prev) => ({
        ...prev,
        lead_id: null,
        advisor_id: null,
        customer_details: { ...prev.customer_details, lead_number: "" },
      }));
      return;
    }
    const found = customerOptions.find((l) => l.id === leadId);
    if (!found) return;

    const childAges = Array.isArray(found.child_ages)
      ? found.child_ages.map((a) => Number(a)).filter((n) => !Number.isNaN(n))
      : [];
    const dest = found.destination?.trim() || "";

    setForm((prev) => withTourDuration({
      ...prev,
      lead_id: found.id,
      advisor_id: found.employee_id ?? null,
      customer_name: found.customer_name,
      destination: dest || prev.destination,
      travel_date: found.travel_date || prev.travel_date,
      title: prev.title || (dest ? `${dest} Tour Package` : ""),
      customer_details: {
        phone: found.phone ?? "",
        whatsapp: found.whatsapp ?? "",
        email: found.email ?? "",
        customer_location: found.customer_location ?? "",
        lead_number: found.lead_number ?? "",
      },
      trip_details: {
        ...prev.trip_details,
        destination_type: found.destination_type ?? prev.trip_details.destination_type,
        departure_city: found.departure_city ?? prev.trip_details.departure_city,
        adults: typeof found.adults === "number" && found.adults > 0 ? found.adults : prev.trip_details.adults,
        children: typeof found.children === "number" && found.children >= 0 ? found.children : prev.trip_details.children,
        child_ages: childAges.length ? childAges : prev.trip_details.child_ages,
        group_type: found.group_type ?? prev.trip_details.group_type,
      },
      transport_details: {
        ...prev.transport_details,
        pickup_location: prev.transport_details.pickup_location || found.pickup_location || found.departure_city || "",
        dropoff_location: prev.transport_details.dropoff_location || found.drop_location || dest,
        vehicle_type: prev.transport_details.vehicle_type || found.vehicle_preference || "",
      },
      days: prev.days.map((d) => {
        const leadVehicleName = found.vehicle_preference?.trim() || "";
        const matchedVeh = leadVehicleName
          ? (master?.entries ?? []).find(
              (e) =>
                e.kind === "TRANSPORT" &&
                e.name.trim().toLowerCase() === leadVehicleName.toLowerCase(),
            )
          : undefined;
        const leadHotelName = found.hotel_preference?.trim() || "";
        const matchedHot = leadHotelName
          ? (master?.entries ?? []).find(
              (e) =>
                e.kind === "HOTEL" &&
                (e.name.trim().toLowerCase() === leadHotelName.toLowerCase() ||
                  leadHotelName.toLowerCase().startsWith(e.name.trim().toLowerCase() + " (")),
            )
          : undefined;
        const seasonType =
          found.season_type === "off-season" || found.season_type === "seasonal"
            ? found.season_type
            : "off-season";
        const hotelRate =
          matchedHot && prev.pricing_details.currency === "INR"
            ? seasonType === "seasonal"
              ? (matchedHot.seasonalPrice ?? matchedHot.offSeasonPrice ?? 0)
              : (matchedHot.offSeasonPrice ?? matchedHot.seasonalPrice ?? 0)
            : 0;
        const vehRate =
          matchedVeh && prev.pricing_details.currency === "INR"
            ? (matchedVeh.offSeasonPrice ?? matchedVeh.seasonalPrice ?? undefined)
            : undefined;
        return {
          ...d,
          hotel: d.hotel || leadHotelName,
          hotel_stay:
            d.hotel_stay ??
            (leadHotelName || found.hotel_category
              ? {
                  enabled: Boolean(leadHotelName),
                  location: matchedHot?.location?.name || dest,
                  hotel_category: found.hotel_category || matchedHot?.hotelCategory || undefined,
                  season_type: seasonType,
                  bed_sharing: matchedHot?.bedSharing || "2 Bed Sharing",
                  room_type: matchedHot?.bedSharing || "2 Bed Sharing",
                  rooms: 1,
                  nights: 1,
                  nightly_rate: hotelRate,
                }
              : undefined),
          master_vehicle_id: d.master_vehicle_id || matchedVeh?.id,
          master_transport_rate: d.master_transport_rate ?? vehRate,
          transport_note: d.transport_note || leadVehicleName,
        };
      }),
    }));
  }

  function updateDay(index: number, patch: Partial<ItineraryDay>) {
    setForm((prev) => ({
      ...prev,
      days: prev.days.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    }));
  }

  function addDay() {
    if (form.days.length >= 60) return;
    const newIndex = form.days.length;
    setForm((prev) => {
      const templateDay = prev.days[0];
      const defaultHotel = selectedLead?.hotel_preference || templateDay?.hotel || "";
      const defaultVehicle = selectedLead?.vehicle_preference || templateDay?.transport_note || "";
      const defaultHotelStay = templateDay?.hotel_stay
        ? { ...templateDay.hotel_stay }
        : selectedLead?.hotel_preference || selectedLead?.hotel_category
        ? {
            enabled: Boolean(selectedLead?.hotel_preference),
            location: prev.destination || "",
            hotel_category: selectedLead?.hotel_category || undefined,
            season_type:
              selectedLead?.season_type === "off-season" || selectedLead?.season_type === "seasonal"
                ? (selectedLead.season_type as "seasonal" | "off-season")
                : undefined,
            bed_sharing: "2 Bed Sharing",
            room_type: "2 Bed Sharing",
            rooms: 1,
            nights: 1,
            nightly_rate: 0,
          }
        : undefined;
      return {
        ...prev,
        days: [
          ...prev.days,
          {
            title: "Sightseeing & Leisure",
            notes: "",
            hotel: defaultHotel,
            hotel_stay: defaultHotelStay,
            master_vehicle_id: templateDay?.master_vehicle_id,
            master_transport_rate: templateDay?.master_transport_rate,
            transport_note: defaultVehicle,
          },
        ],
      };
    });
    setExpandedDays((prev) => (prev.includes(newIndex) ? prev : [...prev, newIndex]));
  }

  function toggleDayExpanded(index: number) {
    setExpandedDays((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  }

  function removeDay(index: number) {
    if (form.days.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      days: prev.days.filter((_, i) => i !== index),
    }));
    setExpandedDays((prev) =>
      prev.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))
    );
  }


  function syncDaysWithTripCount() {
    const count = Math.min(60, Math.max(1, Number(form.trip_details.days_count) || 1));
    setForm((prev) => {
      const current = [...prev.days];
      const templateDay = current[0];
      const defaultHotel = selectedLead?.hotel_preference || templateDay?.hotel || "";
      const defaultVehicle = selectedLead?.vehicle_preference || templateDay?.transport_note || "";
      while (current.length < count) {
        const defaultHotelStay = templateDay?.hotel_stay
          ? { ...templateDay.hotel_stay }
          : selectedLead?.hotel_preference || selectedLead?.hotel_category
          ? {
              enabled: Boolean(selectedLead?.hotel_preference),
              location: prev.destination || "",
              hotel_category: selectedLead?.hotel_category || undefined,
              season_type:
                selectedLead?.season_type === "off-season" || selectedLead?.season_type === "seasonal"
                  ? (selectedLead.season_type as "seasonal" | "off-season")
                  : undefined,
              bed_sharing: "2 Bed Sharing",
              room_type: "2 Bed Sharing",
              rooms: 1,
              nights: 1,
              nightly_rate: 0,
            }
          : undefined;
        current.push({
          title:
            current.length === count - 1
              ? `Departure from ${prev.destination || "Destination"}`
              : "Local Sightseeing",
          notes: "",
          hotel: defaultHotel,
          hotel_stay: defaultHotelStay,
          master_vehicle_id: templateDay?.master_vehicle_id,
          master_transport_rate: templateDay?.master_transport_rate,
          transport_note: defaultVehicle,
        });
      }
      return { ...prev, days: current.slice(0, count) };
    });
    success(`Synced day-wise plan to ${count} days.`);
  }

  async function saveItinerary(targetStatus: "DRAFT" | "FINAL") {
    if (quotation.hotels > 0 && form.pricing_details.currency !== "INR") {
      toastError("Set the quotation currency to INR before saving hotel charges.");
      goToStep(4);
      return;
    }
    if (!form.customer_name.trim()) {
      toastError("Please select or enter a customer name in Step 1.");
      goToStep(1);
      return;
    }
    if (targetStatus === "FINAL" && !form.destination.trim()) {
      toastError("Please enter a destination in Step 2 before finalizing.");
      goToStep(2);
      return;
    }

    if (form.travel_date && form.trip_details.end_date && form.trip_details.end_date < form.travel_date) {
      toastError("Tour end date must be on or after the tour start date.");
      goToStep(2);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        status: targetStatus,
        pricing_details: {
          ...form.pricing_details,
          total_cost: quotation.total,
        },
      };

      const url = form.id ? `/api/itineraries/${form.id}` : "/api/itineraries";
      const method = form.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save itinerary");
      }

      const saved = data.itinerary;
      setForm((prev) => ({
        ...prev,
        id: saved.id,
        status: saved.status === "FINAL" ? "FINAL" : "DRAFT",
        title: saved.title,
        customer_name: saved.customer_name,
        customer_details: saved.customer_details ?? prev.customer_details,
      }));

      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem(draftStorageKey);
          localStorage.removeItem(`${draftStorageKey}_step`);
        } catch {
          // ignore
        }
      }
      success(
        targetStatus === "DRAFT"
          ? "Itinerary draft saved!"
          : "Itinerary finalized and saved!"
      );
      if (onSaved) {
        onSaved(saved);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not save itinerary";
      toastError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePrintPdf() {
    const pages = previewPages.current;
    if (!pdfReady || !pages?.childElementCount) return;
    try {
      await printItineraryDocument(pages, form.title || form.destination || "Travel itinerary");
    } catch (error) {
      toastError(error instanceof Error ? error.message : "Unable to open the print preview.");
    }
  }

  if (showMaster) {
    return (
      <section aria-labelledby="builder-master-data-title" className="space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="builder-master-data-title" className="text-xl font-bold text-[#081F3A]">Master Data</h2>
          <button type="button" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#23528e]"
            onClick={() => setShowMaster(false)}
          >Back to Itinerary Builder</button>
        </div>
        <MasterDataContent basePath="/dashboard/itineraries/master-data" />
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Header Bar matching reference image */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="flex items-center gap-2.5">
            {backControl}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#081F3A]">
              {form.id ? "Edit Itinerary Builder" : "New Itinerary Builder"}
            </h2>
            {form.status === "FINAL" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 size={12} /> Finalized
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                Draft
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveItinerary("DRAFT")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/actions/save-icon.png" alt="" className="h-4 w-4 object-contain" />
            {saving ? "Saving..." : "Save Draft"}
          </button>

          <button type="button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#23528e] shadow-xs hover:bg-slate-50"
            onClick={() => setShowMaster(true)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/actions/master-data-icon.png" alt="" className="h-4 w-4 object-contain" />
            Master Data
          </button>

          <button
            type="button"
            onClick={openPdfPreview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/actions/preview-icon.png" alt="" className="h-4 w-4 object-contain" />
            Preview PDF
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Stepper and progress */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm print:hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {ITINERARY_STEPS.map((step) => {
            const isActive = currentStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => goToStep(step.id)}
                className={`w-full px-2 py-3 text-center text-xs sm:text-[13px] font-semibold transition ${isActive
                  ? "bg-[#6D28D9] text-white"
                  : "text-slate-600 hover:bg-violet-50 hover:text-violet-800"
                  }`}
              >
                {step.shortLabel}
              </button>
            );
          })}
        </div>
        <div className="h-1 w-full bg-slate-200">
          <div
            className="h-full bg-[#6D28D9] transition-all duration-300"
            style={{ width: `${(currentStep / ITINERARY_STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {needsMaster && masterError && (
        <p role="status" className="text-sm text-red-700">{masterError} <button type="button" className="underline" onClick={() => { setMasterError(""); setMasterRetry((count) => count + 1); }}>Retry</button></p>
      )}
      {needsMaster && !master && !masterError && <p role="status" className="text-sm text-slate-600">Loading master data…</p>}

      {/* Step Content Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm print:border-0 print:p-0 print:shadow-none">
        {/* STEP 1: CUSTOMER DETAILS */}
        {currentStep === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 border-l-4 border-l-[#6D28D9] bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-5 py-4 text-[#081F3A] shadow-xs">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/steps/customer-icon.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
                <div>
                  <h3 className="text-base font-bold tracking-tight sm:text-lg text-[#081F3A]">
                    Step 1: Customer Details
                  </h3>
                  <p className="text-xs text-slate-600">
                    Select a linked lead or enter traveler contact details and welcome message.
                  </p>
                </div>
              </div>
              {linkedCustomer && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 size={12} className="text-emerald-600" /> Linked to Lead
                </span>
              )}
            </div>

            {!lockedLead && (
              <div className="rounded-xl border border-violet-200/80 border-l-4 border-l-violet-500 bg-violet-50/35 p-4 shadow-2xs">
                <label className="block">
                  <span className={labelClass}>Select Customer</span>
                  <select
                    value={form.lead_id ?? ""}
                    onChange={(e) => handleSelectLead(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Enter customer details manually</option>
                    {customerOptions.map((lead) => (
                      <option key={lead.id} value={lead.id}>
                        {lead.customer_name} ({lead.lead_number})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {selectedLead && <ItineraryLeadDetails lead={selectedLead} />}

            <div className="rounded-xl border border-sky-200/80 border-l-4 border-l-sky-500 bg-sky-50/25 p-4 sm:p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/60 pb-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-950">
                  Contact Information
                </h4>
                {linkedCustomer && (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
                    To change customer details, use Edit Lead
                  </span>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="block">
                  <span className={labelClass}>Customer Name *</span>
                  <input
                    name="customer_name"
                    autoComplete="name"
                    value={form.customer_name}
                    readOnly={linkedCustomer}
                    onChange={(e) => setForm((prev) => ({ ...prev, customer_name: e.target.value }))}
                    className={customerInputClass}
                  />
                </label>
                {([
                  ["phone", "Phone Number", "tel"],
                  ["whatsapp", "WhatsApp Number", "tel"],
                  ["email", "Email", "email"],
                ] as const).map(([field, label, type]) => (
                  <label key={field} className="block">
                    <span className={labelClass}>{label}</span>
                    <input
                      name={field}
                      type={type}
                      value={form.customer_details[field]}
                      readOnly={linkedCustomer}
                      onChange={(e) => setForm((prev) => ({
                        ...prev,
                        customer_details: { ...prev.customer_details, [field]: e.target.value },
                      }))}
                      className={customerInputClass}
                    />
                  </label>
                ))}
                {form.customer_details.lead_number && (
                  <label className="block">
                    <span className={labelClass}>Lead Number</span>
                    <input
                      value={form.customer_details.lead_number}
                      readOnly
                      className={customerInputClass}
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200/80 border-l-4 border-l-emerald-500 bg-emerald-50/25 p-4 sm:p-5 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                  Customer Welcome Message
                </label>
                <span className="text-[11px] font-medium text-emerald-800/80">Shown on PDF itinerary</span>
              </div>
              <textarea
                rows={3}
                value={form.welcome_message}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, welcome_message: e.target.value }))
                }
                className={inputClass}
                placeholder="Enter personalized welcome message for the customer..."
              />
            </div>
          </div>
        )}

        {/* STEP 2: TRIP DETAILS */}
        {currentStep === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 border-l-4 border-l-[#6D28D9] bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-5 py-4 text-[#081F3A] shadow-xs">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/steps/trip-icon.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
                <div>
                  <h3 className="text-base font-bold tracking-tight sm:text-lg text-[#081F3A]">
                    Step 2: Trip Details
                  </h3>
                  <p className="text-xs text-slate-600">
                    Configure destination, travel schedule, duration, and traveler counts.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={syncDaysWithTripCount}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3.5 py-2 text-xs font-bold text-[#6D28D9] shadow-2xs transition hover:bg-violet-50"
              >
                <Sparkles size={13} className="text-violet-600" />
                Sync {form.trip_details.days_count ?? form.days.length} Days to Plan
              </button>
            </div>

            {/* Destination & Route */}
            <div className="rounded-xl border border-sky-200/80 border-l-4 border-l-sky-500 bg-sky-50/25 p-4 sm:p-5 shadow-2xs space-y-4">
              <h4 className="flex items-center gap-2 border-b border-sky-200/60 pb-2 text-xs font-bold uppercase tracking-wider text-sky-950">
                <MapPin size={14} className="text-sky-600" />
                Destination &amp; Route
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className={labelClass}>Itinerary Title *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Bali Romantic Getaway"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Destination *</label>
                  <input
                    type="text"
                    value={form.destination}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, destination: e.target.value }))
                    }
                    placeholder="e.g. Bali, Kerala, Thailand"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Destination Type</label>
                  <select
                    value={form.trip_details.destination_type}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        trip_details: { ...prev.trip_details, destination_type: e.target.value },
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select Type</option>
                    {[
                      "Domestic South",
                      "Domestic North",
                      "International",
                      "Asian Country",
                      "European Country",
                      "North East",
                      "Pilgrim",
                      "Others",
                      "Group",
                    ].map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                    {form.trip_details.destination_type &&
                      ![
                        "Domestic South",
                        "Domestic North",
                        "International",
                        "Asian Country",
                        "European Country",
                        "North East",
                        "Pilgrim",
                        "Others",
                        "Group",
                      ].includes(form.trip_details.destination_type) && (
                        <option value={form.trip_details.destination_type}>
                          {form.trip_details.destination_type}
                        </option>
                      )}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Departure City</label>
                  <input
                    type="text"
                    value={form.trip_details.departure_city}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        trip_details: { ...prev.trip_details, departure_city: e.target.value },
                      }))
                    }
                    placeholder="e.g. Chennai, Bengaluru"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Schedule & Duration */}
            <div className="rounded-xl border border-violet-200/80 border-l-4 border-l-violet-500 bg-violet-50/25 p-4 sm:p-5 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200/60 pb-2">
                <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-950">
                  <CalendarDays size={14} className="text-violet-600" />
                  Schedule &amp; Duration
                </h4>
                {hasTourDuration && (
                  <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                    {form.trip_details.nights} Nights / {form.trip_details.days_count} Days
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={labelClass} htmlFor="itinerary-start-date">Tour Start Date</label>
                  <input
                    id="itinerary-start-date"
                    type="date"
                    value={form.travel_date}
                    onChange={(e) =>
                      setForm((prev) => withTourDuration({ ...prev, travel_date: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="itinerary-end-date">Tour End Date</label>
                  <input
                    id="itinerary-end-date"
                    type="date"
                    min={form.travel_date || undefined}
                    value={form.trip_details.end_date}
                    onChange={(e) =>
                      setForm((prev) => withTourDuration({
                        ...prev,
                        trip_details: { ...prev.trip_details, end_date: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="itinerary-nights">Nights</label>
                  <input
                    id="itinerary-nights"
                    type="number"
                    min={0}
                    max={59}
                    value={form.trip_details.nights ?? ""}
                    placeholder="Auto from dates"
                    readOnly={hasTourDuration}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (raw === "") {
                        setForm((prev) => ({
                          ...prev,
                          trip_details: { ...prev.trip_details, nights: null, days_count: null },
                        }));
                        return;
                      }
                      const nights = Math.max(0, Number(raw) || 0);
                      setForm((prev) => ({
                        ...prev,
                        trip_details: {
                          ...prev.trip_details,
                          nights,
                          days_count: nights + 1,
                        },
                      }));
                    }}
                    className={`${inputClass} read-only:bg-slate-100 read-only:font-semibold`}
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="itinerary-days">Days</label>
                  <input
                    id="itinerary-days"
                    type="number"
                    min={1}
                    max={60}
                    value={form.trip_details.days_count ?? ""}
                    placeholder="Auto from dates"
                    readOnly={hasTourDuration}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (raw === "") {
                        setForm((prev) => ({
                          ...prev,
                          trip_details: { ...prev.trip_details, days_count: null },
                        }));
                        return;
                      }
                      const days_count = Math.min(60, Math.max(1, Number(raw) || 1));
                      setForm((prev) => ({
                        ...prev,
                        trip_details: { ...prev.trip_details, days_count },
                      }));
                    }}
                    className={`${inputClass} read-only:bg-slate-100 read-only:font-semibold`}
                  />
                </div>
              </div>
            </div>

            {/* Travelers & Group */}
            <div className="rounded-xl border border-amber-200/80 border-l-4 border-l-amber-500 bg-amber-50/25 p-4 sm:p-5 shadow-2xs space-y-4">
              <h4 className="flex items-center gap-2 border-b border-amber-200/60 pb-2 text-xs font-bold uppercase tracking-wider text-amber-950">
                <Users size={14} className="text-amber-600" />
                Travelers &amp; Group
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass} htmlFor="itinerary-group-type">Group Type</label>
                  <select
                    id="itinerary-group-type"
                    value={form.trip_details.group_type}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        trip_details: { ...prev.trip_details, group_type: e.target.value },
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select Group Type</option>
                    {GROUP_TYPES.map((type) => <option key={type}>{type}</option>)}
                    {form.trip_details.group_type && !GROUP_TYPES.some((type) => type === form.trip_details.group_type) && (
                      <option>{form.trip_details.group_type}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Adults</label>
                  <input
                    type="number"
                    min={1}
                    value={form.trip_details.adults}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        trip_details: {
                          ...prev.trip_details,
                          adults: Math.max(1, Number(e.target.value) || 1),
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Children</label>
                  <input
                    type="number"
                    min={0}
                    value={form.trip_details.children}
                    onChange={(e) =>
                      setForm((prev) => ({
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
            </div>
          </div>
        )}

        {/* DAY-WISE PLAN */}
        {currentStep === 3 && (
          <section aria-label="Day-wise Plan" className="space-y-4">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#081F3A]">
                    Day-wise Plan ({form.days.length} Days)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Add the location, hotel, activities, and transfers for each day.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addDay}
                  disabled={form.days.length >= 60}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                >
                  <Plus size={15} /> Add Day
                </button>
              </div>

              <div className="space-y-3">
                {form.days.map((day, idx) => {
                  const isExpanded = expandedDays.includes(idx);
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden transition-shadow hover:shadow-md"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onClick={() => toggleDayExpanded(idx)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleDayExpanded(idx);
                          }
                        }}
                        className="flex cursor-pointer items-stretch justify-between gap-2 bg-gradient-to-r from-slate-50 via-white to-violet-50/50 pr-3 hover:from-violet-50/50 transition"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-full shrink-0 items-center gap-1.5 bg-[#6D28D9] px-3.5 py-3.5 text-xs font-bold text-white">
                            <ChevronDown
                              size={15}
                              className={`shrink-0 text-white/90 transition-transform ${isExpanded ? "rotate-0" : "-rotate-90"
                                }`}
                            />
                            Day {idx + 1}
                          </span>
                          <span className="truncate text-sm font-bold text-[#081F3A] py-3">
                            {(day.title || "").replace(/^day\s*\d+\s*[:\-–—.]?\s*/i, "").trim() || "Click to add day plan"}
                          </span>
                          {day.location && (
                            <span className="hidden sm:inline-flex shrink-0 items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 border border-sky-200/70">
                              {day.location}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 py-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                title: `Delete Day ${idx + 1}?`,
                                message: `Are you sure you want to delete Day ${idx + 1}${day.title ? ` ("${day.title}")` : ""}? This action cannot be undone.`,
                                onConfirm: () => removeDay(idx),
                              })
                            }
                            disabled={form.days.length <= 1}
                            title="Remove day"
                            className="inline-flex items-center justify-center transition hover:opacity-85 disabled:opacity-30"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="/images/actions/delete-icon.png" alt="" className="h-7 w-7 object-contain" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (() => {
                        const allMasterLocations = master?.entries.filter((e) => e.kind === "LOCATION") ?? [];
                        const destTerm = (form.destination || "").trim().toLowerCase();
                        const matchedDestParent = destTerm
                          ? allMasterLocations.find(
                            (l) =>
                              !l.locationId &&
                              (l.name.trim().toLowerCase() === destTerm ||
                                destTerm.includes(l.name.trim().toLowerCase())),
                          )
                          : undefined;
                        const destSubLocations = matchedDestParent
                          ? allMasterLocations.filter((l) => l.locationId === matchedDestParent.id)
                          : [];
                        const masterLocations = matchedDestParent
                          ? destSubLocations.length > 0
                            ? destSubLocations
                            : [matchedDestParent]
                          : allMasterLocations;
                        const selectedLocs = (() => {
                          const ids = Array.isArray(day.master_location_ids) && day.master_location_ids.length > 0
                            ? day.master_location_ids
                            : day.master_location_id
                            ? [day.master_location_id]
                            : [];
                          const byId = allMasterLocations.filter((l) => ids.includes(l.id));
                          if (byId.length > 0) return byId;
                          if (day.location) {
                            const parts = day.location.split(/\s*(?:&|,|→|\/|\+)\s*/).map((s) => s.trim().toLowerCase()).filter(Boolean);
                            const byName = allMasterLocations.filter((l) => parts.includes(l.name.trim().toLowerCase()));
                            if (byName.length > 0) return byName;
                          }
                          return [];
                        })();
                        const matchedLoc = selectedLocs[0];
                        const selectedLocIdsSet = new Set(selectedLocs.map((l) => l.id));
                        const selectedLocNamesSet = new Set(selectedLocs.map((l) => l.name.trim().toLowerCase()));
                        const locationSightseeing = (master?.entries ?? []).filter(
                          (e) =>
                            e.kind === "SIGHTSEEING" &&
                            selectedLocs.length > 0 &&
                            ((e.locationId && selectedLocIdsSet.has(e.locationId)) ||
                              (e.location?.name && selectedLocNamesSet.has(e.location.name.trim().toLowerCase())))
                        );
                        const destLocationIds = matchedDestParent
                          ? new Set([matchedDestParent.id, ...destSubLocations.map((s) => s.id)])
                          : null;
                        const locationHotels = (master?.entries ?? []).filter(
                          (e) =>
                            e.kind === "HOTEL" &&
                            (selectedLocs.length > 0
                              ? (e.locationId && selectedLocIdsSet.has(e.locationId)) ||
                                (e.location?.name && selectedLocNamesSet.has(e.location.name.trim().toLowerCase()))
                              : !destLocationIds || (e.locationId ? destLocationIds.has(e.locationId) : false))
                        );

                        return (
                          <div className="border-t border-slate-200 bg-white p-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <div className="md:col-span-3 space-y-2">
                                <label className={labelClass}>Day Title</label>
                                <input
                                  type="text"
                                  value={day.title}
                                  onChange={(e) => updateDay(idx, { title: e.target.value })}
                                  placeholder={`Day ${idx + 1} Title`}
                                  className={inputClass}
                                />
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {(["Arrival", "Leisure", "Sightseeing", "Stay", "Departure"] as const).map((tag) => {
                                    const currentTags = day.title
                                      .split(/\s*\+\s*/)
                                      .map((t) => t.trim())
                                      .filter(Boolean);
                                    const isSelected = currentTags.some(
                                      (t) => t.toLowerCase() === tag.toLowerCase(),
                                    );
                                    return (
                                      <button
                                        key={tag}
                                        type="button"
                                        onClick={() => {
                                          const nextTags = isSelected
                                            ? currentTags.filter((t) => t.toLowerCase() !== tag.toLowerCase())
                                            : [...currentTags, tag];
                                          updateDay(idx, { title: nextTags.join(" + ") });
                                        }}
                                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                                          isSelected
                                            ? "border-[#6D28D9] bg-[#6D28D9] text-white"
                                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-[#6D28D9]"
                                        }`}
                                      >
                                        <Plus size={11} /> {tag}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <DaySentenceBuilder
                                day={day}
                                destination={form.destination}
                                masterEntries={master?.entries ?? []}
                                onApplySentence={(sentence, updates) => {
                                  const existingLines = day.notes
                                    .split(/\r?\n/)
                                    .map((l) => l.trim())
                                    .filter((l) => l && l.toLowerCase() !== sentence.trim().toLowerCase());
                                  const nextNotes = [sentence.trim(), ...existingLines].join("\n");
                                  updateDay(idx, {
                                    ...updates,
                                    notes: nextNotes,
                                  });
                                  setExpandedActivitiesDays((prev) =>
                                    prev.includes(idx) ? prev : [...prev, idx],
                                  );
                                  success("Sentence added to Day Plan!");
                                }}
                              />

                              {/* 1. Location & Sightseeing section (click to open) */}
                              <div className="md:col-span-3 rounded-xl border border-sky-200/80 border-l-4 border-l-sky-500 bg-sky-50/30 shadow-2xs">
                                <button
                                  type="button"
                                  aria-expanded={expandedLocationDays.includes(idx)}
                                  onClick={() =>
                                    setExpandedLocationDays((prev) =>
                                      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
                                    )
                                  }
                                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left rounded-xl hover:bg-sky-50/70 transition"
                                >
                                  <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-950">
                                    <ChevronDown
                                      size={15}
                                      className={`text-sky-600 transition-transform ${expandedLocationDays.includes(idx) ? "rotate-180" : "-rotate-90"
                                        }`}
                                    />
                                    Location &amp; Sightseeing
                                  </span>
                                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 border border-sky-200/80 shadow-2xs">
                                    {selectedLocs.length > 0 ? selectedLocs.map((l) => l.name).join(" & ") : day.location || "Select location"}
                                  </span>
                                </button>
                                {expandedLocationDays.includes(idx) && (
                                  <div className="border-t border-sky-200/60 p-3.5 space-y-3 bg-white/60 rounded-b-xl">
                                    <div className="space-y-1.5">
                                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                        Select Locations for Day {idx + 1} (can select multiple)
                                      </p>
                                      <div className="flex flex-wrap gap-1.5">
                                        {masterLocations.map((loc) => {
                                          const isSelected = selectedLocIdsSet.has(loc.id);
                                          return (
                                            <button
                                              key={loc.id}
                                              type="button"
                                              onClick={() => {
                                                const nextLocs = isSelected
                                                  ? selectedLocs.filter((l) => l.id !== loc.id)
                                                  : [...selectedLocs, loc];
                                                updateDay(idx, {
                                                  location: nextLocs.map((l) => l.name).join(" & "),
                                                  master_location_id: nextLocs[0]?.id,
                                                  master_location_ids: nextLocs.map((l) => l.id),
                                                });
                                              }}
                                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                                                isSelected
                                                  ? "border-sky-600 bg-sky-600 text-white shadow-2xs"
                                                  : "border-slate-200 bg-white text-slate-700 hover:bg-sky-50 hover:border-sky-300"
                                              }`}
                                            >
                                              {isSelected ? <Check size={12} /> : <Plus size={12} />}
                                              {loc.name}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {selectedLocs.length > 0 && (
                                      <div className="space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <p className="text-xs font-semibold text-slate-700">
                                            Tourist Places / Sightseeing in {selectedLocs.map((l) => l.name).join(" & ")} (click to add / remove):
                                          </p>
                                          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                                              <input
                                                type="checkbox"
                                                checked={(day.sightseeing_format ?? "keypoints") === "keypoints"}
                                                onChange={() => {
                                                  const nextLines = day.notes
                                                    .split(/\r?\n|(?<=[.!?])\s+(?=[A-Z0-9•*-])/)
                                                    .map((line) => line.replace(/^[•*-]\s+/, "").trim())
                                                    .filter(Boolean)
                                                    .map((line) => `• ${line}`)
                                                    .join("\n");
                                                  updateDay(idx, {
                                                    sightseeing_format: "keypoints",
                                                    notes: nextLines,
                                                  });
                                                }}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                                              />
                                              Keypoints
                                            </label>
                                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                                              <input
                                                type="checkbox"
                                                checked={day.sightseeing_format === "paragraph"}
                                                onChange={() => {
                                                  const cleaned = day.notes
                                                    .split(/\r?\n/)
                                                    .map((line) => line.replace(/^[•*-]\s+/, "").trim())
                                                    .filter(Boolean)
                                                    .join(" ");
                                                  updateDay(idx, {
                                                    sightseeing_format: "paragraph",
                                                    notes: cleaned,
                                                  });
                                                }}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                                              />
                                              Paragraph
                                            </label>
                                          </div>
                                        </div>
                                        {locationSightseeing.length > 0 ? (
                                          <div className="flex flex-wrap gap-1.5">
                                            {locationSightseeing.map((place) => {
                                              const text = place.description?.trim() || `Visit ${place.name}.`;
                                              const nameLower = place.name.trim().toLowerCase();
                                              const textLower = text.toLowerCase();
                                              const alreadyAdded =
                                                day.notes.toLowerCase().includes(nameLower) ||
                                                day.notes.toLowerCase().includes(textLower);
                                              return (
                                                <button
                                                  key={place.id}
                                                  type="button"
                                                  onClick={() => {
                                                    if (!alreadyAdded) {
                                                      if (day.sightseeing_format === "paragraph") {
                                                        const trimmed = day.notes.trim();
                                                        updateDay(idx, {
                                                          notes: trimmed ? `${trimmed} ${text}` : text,
                                                        });
                                                      } else {
                                                        updateDay(idx, {
                                                          notes: appendDayActivities(day.notes, [`• ${text}`]),
                                                        });
                                                      }
                                                      return;
                                                    }
                                                    if (day.sightseeing_format === "paragraph") {
                                                      const escapedText = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                                                      const nextNotes = day.notes
                                                        .replace(new RegExp(`\\s*${escapedText}\\s*`, "gi"), " ")
                                                        .replace(/[ \t]{2,}/g, " ")
                                                        .trim();
                                                      updateDay(idx, { notes: nextNotes });
                                                      return;
                                                    }
                                                    const textLines = new Set(
                                                      text
                                                        .split(/\r?\n/)
                                                        .map((line) => line.trim().toLowerCase())
                                                        .filter(Boolean),
                                                    );
                                                    const nextNotes = day.notes
                                                      .split(/\r?\n/)
                                                      .filter((line) => {
                                                        const normalized = line.trim().toLowerCase();
                                                        if (!normalized) return false;
                                                        if (textLines.has(normalized)) return false;
                                                        if (normalized.includes(nameLower)) return false;
                                                        return true;
                                                      })
                                                      .join("\n");
                                                    updateDay(idx, { notes: nextNotes });
                                                  }}
                                                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold shadow-2xs transition ${alreadyAdded
                                                    ? "border-emerald-600 bg-emerald-500 text-white hover:bg-emerald-600"
                                                    : "border-sky-200 bg-white text-sky-900 hover:bg-sky-50 hover:border-sky-300"
                                                    }`}
                                                >
                                                  {alreadyAdded ? "✓" : "+"} {place.name}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        ) : (
                                          <p className="text-xs text-slate-500">
                                            No sightseeing places saved for {matchedLoc.name} yet. You can add them manually below.
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    <div className="rounded-lg border border-slate-200 bg-white">
                                      <button
                                        type="button"
                                        aria-expanded={expandedActivitiesDays.includes(idx)}
                                        onClick={() =>
                                          setExpandedActivitiesDays((prev) =>
                                            prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
                                          )
                                        }
                                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-lg"
                                      >
                                        <span className="flex items-center gap-1.5">
                                          <ChevronDown
                                            size={15}
                                            className={`text-slate-500 transition-transform ${expandedActivitiesDays.includes(idx) ? "rotate-180" : "-rotate-90"
                                              }`}
                                          />
                                          Day Activities &amp; Sightseeing Plan (Editable)
                                        </span>
                                        <span className="text-[11px] font-medium text-slate-500">
                                          {day.notes.trim()
                                            ? `${day.notes.split(/\r?\n/).filter((l) => l.trim()).length} line(s)`
                                            : "Empty"}
                                        </span>
                                      </button>
                                      {expandedActivitiesDays.includes(idx) && (
                                        <div className="border-t border-slate-200 p-3">
                                          <textarea
                                            id={dayFieldId + "-notes-" + idx}
                                            rows={4}
                                            value={day.notes}
                                            onChange={(e) => updateDay(idx, { notes: e.target.value })}
                                            placeholder="Sightseeing spots, arrival/departure notes, leisure time..."
                                            className={inputClass}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* 2. Hotel & Stay section (click to open) */}
                              {(() => {
                                const isLastDay = form.days.length > 1 && idx === form.days.length - 1;
                                const stay = getDayHotelStay(day);
                                const seasonType = stay.season_type ?? "off-season";
                                const selectedCategory = stay.hotel_category ?? "";
                                const matchedHotel = locationHotels.find((h) => h.name === day.hotel) ?? null;
                                const dayHotelTotal = isLastDay ? 0 : calculateHotelSubtotal(stay);
                                const isHotelOpen = expandedHotelDays.includes(idx);

                                return (
                                  <div className="md:col-span-3 rounded-xl border border-emerald-200/80 border-l-4 border-l-emerald-500 bg-emerald-50/30 shadow-2xs">
                                    <button
                                      type="button"
                                      aria-expanded={isHotelOpen}
                                      onClick={() =>
                                        setExpandedHotelDays((prev) =>
                                          prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
                                        )
                                      }
                                      className="flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left rounded-xl hover:bg-emerald-50/70 transition"
                                    >
                                      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-950">
                                        <ChevronDown
                                          size={15}
                                          className={`text-emerald-600 transition-transform ${isHotelOpen ? "rotate-180" : "-rotate-90"
                                            }`}
                                        />
                                        {isLastDay
                                          ? "Meals Included (Check-out Day)"
                                          : `Hotel & Stay ${matchedLoc ? `(${matchedLoc.name})` : ""}`}
                                      </span>
                                      <span className="flex items-center gap-2">
                                        {isLastDay ? (
                                          day.meal_plan && (
                                            <span className="text-xs font-medium text-emerald-900">{day.meal_plan}</span>
                                          )
                                        ) : (
                                          <>
                                            {day.hotel && (
                                              <span className="text-xs font-medium text-emerald-900">{day.hotel}</span>
                                            )}
                                            {stay.enabled && dayHotelTotal > 0 && (
                                              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                                                One Day Cost: {formatMasterPrice(dayHotelTotal)}
                                              </span>
                                            )}
                                          </>
                                        )}
                                      </span>
                                    </button>

                                    {isHotelOpen && (
                                      <div className="border-t border-emerald-200/60 p-3.5 space-y-3 bg-white/60 rounded-b-xl">
                                        {isLastDay ? (
                                          <div className="max-w-sm">
                                            <label className={labelClass} htmlFor={dayFieldId + "-meal-plan-" + idx}>
                                              Meals Included
                                            </label>
                                            <select
                                              id={dayFieldId + "-meal-plan-" + idx}
                                              value={day.meal_plan ?? ""}
                                              onChange={(e) => updateDay(idx, { meal_plan: e.target.value })}
                                              className={inputClass}
                                            >
                                              <option value="">Select a meal plan</option>
                                              {day.meal_plan && !DAY_MEAL_PLANS.some((plan) => plan === day.meal_plan) && (
                                                <option value={day.meal_plan}>{day.meal_plan}</option>
                                              )}
                                              {DAY_MEAL_PLANS.map((plan) => (
                                                <option key={plan} value={plan}>
                                                  {plan}
                                                </option>
                                              ))}
                                            </select>
                                          </div>
                                        ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                          {/* 1. Hotel / Hostel Name */}
                                          <div>
                                            <label className={labelClass} htmlFor={dayFieldId + "-hotel-select-" + idx}>
                                              Hotel / Hostel Name {matchedLoc ? `(${matchedLoc.name})` : ""}
                                            </label>
                                            <select
                                              id={dayFieldId + "-hotel-select-" + idx}
                                              value={matchedHotel?.id ?? ""}
                                              onChange={(e) => {
                                                const hId = e.target.value;
                                                const selected = locationHotels.find((h) => h.id === hId);
                                                if (!selected) {
                                                  updateDay(idx, {
                                                    hotel: "",
                                                    hotel_stay: {
                                                      ...stay,
                                                      enabled: false,
                                                      nightly_rate: 0,
                                                    },
                                                  });
                                                  return;
                                                }
                                                const rate =
                                                  seasonType === "seasonal"
                                                    ? (selected.seasonalPrice ?? selected.offSeasonPrice ?? 0)
                                                    : (selected.offSeasonPrice ?? selected.seasonalPrice ?? 0);
                                                updateDay(idx, {
                                                  hotel: selected.name,
                                                  hotel_stay:
                                                    form.pricing_details.currency === "INR"
                                                      ? {
                                                        ...stay,
                                                        enabled: true,
                                                        location: selected.location?.name ?? day.location ?? "",
                                                        hotel_category: selected.hotelCategory ?? stay.hotel_category ?? "",
                                                        bed_sharing: selected.bedSharing ?? stay.bed_sharing ?? "2 Bed Sharing",
                                                        season_type: seasonType,
                                                        nightly_rate: rate,
                                                        sentence: undefined,
                                                      }
                                                      : {
                                                        ...stay,
                                                        hotel_category: selected.hotelCategory ?? stay.hotel_category ?? "",
                                                        bed_sharing: selected.bedSharing ?? stay.bed_sharing ?? "2 Bed Sharing",
                                                      },
                                                });
                                              }}
                                              className={inputClass}
                                            >
                                              <option value="">
                                                {matchedLoc
                                                  ? locationHotels.length
                                                    ? `Choose hotel in ${matchedLoc.name}`
                                                    : `No hotels in ${matchedLoc.name}`
                                                  : "Choose hotel (select location first)"}
                                              </option>
                                              {locationHotels.map((h) => (
                                                <option key={h.id} value={h.id}>
                                                  {h.name}{h.hotelCategory ? ` (${h.hotelCategory})` : ""}
                                                </option>
                                              ))}
                                            </select>
                                          </div>

                                          {/* 2. Seasonal / Unseasonal */}
                                          <div>
                                            <label className={labelClass} htmlFor={dayFieldId + "-season-type-" + idx}>
                                              Seasonal / Unseasonal
                                            </label>
                                            <select
                                              id={dayFieldId + "-season-type-" + idx}
                                              value={seasonType}
                                              onChange={(e) => {
                                                const nextSeason = e.target.value === "seasonal" ? "seasonal" : "off-season";
                                                const detectedRate = matchedHotel
                                                  ? nextSeason === "seasonal"
                                                    ? (matchedHotel.seasonalPrice ?? matchedHotel.offSeasonPrice ?? stay.nightly_rate)
                                                    : (matchedHotel.offSeasonPrice ?? matchedHotel.seasonalPrice ?? stay.nightly_rate)
                                                  : stay.nightly_rate;
                                                updateDay(idx, {
                                                  hotel_stay: {
                                                    ...stay,
                                                    season_type: nextSeason,
                                                    nightly_rate: detectedRate,
                                                  },
                                                });
                                              }}
                                              className={inputClass}
                                            >
                                              <option value="off-season">Unseasonal</option>
                                              <option value="seasonal">Seasonal</option>
                                            </select>
                                          </div>

                                          {/* 3. Hotel Category */}
                                          <div>
                                            <label className={labelClass} htmlFor={dayFieldId + "-hotel-cat-" + idx}>
                                              Hotel Category
                                            </label>
                                            <select
                                              id={dayFieldId + "-hotel-cat-" + idx}
                                              value={selectedCategory}
                                              onChange={(e) => {
                                                const nextCat = e.target.value;
                                                updateDay(idx, {
                                                  hotel_stay: {
                                                    ...stay,
                                                    hotel_category: nextCat,
                                                  },
                                                });
                                              }}
                                              className={inputClass}
                                            >
                                              <option value="">Select Category</option>
                                              {HOTEL_CATEGORIES.map((cat) => (
                                                <option key={cat} value={cat}>
                                                  {cat}
                                                </option>
                                              ))}
                                            </select>
                                          </div>

                                          {/* 4. Meals Included */}
                                          <div>
                                            <label className={labelClass} htmlFor={dayFieldId + "-meal-plan-" + idx}>
                                              Meals Included
                                            </label>
                                            <select
                                              id={dayFieldId + "-meal-plan-" + idx}
                                              value={day.meal_plan ?? ""}
                                              onChange={(e) => updateDay(idx, { meal_plan: e.target.value })}
                                              className={inputClass}
                                            >
                                              <option value="">Select a meal plan</option>
                                              {day.meal_plan && !DAY_MEAL_PLANS.some((plan) => plan === day.meal_plan) && (
                                                <option value={day.meal_plan}>{day.meal_plan}</option>
                                              )}
                                              {DAY_MEAL_PLANS.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
                                            </select>
                                          </div>

                                          <div>
                                            <label className={labelClass} htmlFor={dayFieldId + "-nights-" + idx}>
                                              Nights
                                            </label>
                                            <input
                                              id={dayFieldId + "-nights-" + idx}
                                              type="number"
                                              min={1}
                                              value={stay.nights}
                                              onChange={(e) =>
                                                updateDay(idx, {
                                                  hotel_stay: {
                                                    ...stay,
                                                    enabled: stay.enabled || Boolean(day.hotel?.trim()),
                                                    nights: Math.max(1, Number(e.target.value) || 1),
                                                  },
                                                })
                                              }
                                              className={inputClass}
                                            />
                                          </div>

                                          <div>
                                            <label className={labelClass} htmlFor={dayFieldId + "-nightly-rate-" + idx}>
                                              One Day Room Rate (₹)
                                            </label>
                                            <input
                                              id={dayFieldId + "-nightly-rate-" + idx}
                                              type="number"
                                              min={0}
                                              step="0.01"
                                              value={stay.nightly_rate || ""}
                                              placeholder="Enter 1-day room rate"
                                              onChange={(e) =>
                                                updateDay(idx, {
                                                  hotel_stay: {
                                                    ...stay,
                                                    enabled: stay.enabled || Boolean(day.hotel?.trim()),
                                                    nightly_rate: Math.max(0, Number(e.target.value) || 0),
                                                  },
                                                })
                                              }
                                              className={inputClass}
                                            />
                                          </div>

                                          {/* 5. Bed Sharing & Rooms (supports + Add for mixed 2 Bed + 3 Bed sharing) */}
                                          {(() => {
                                            const allocations = getDayHotelAllocations(stay);
                                            const syncAllocations = (nextAllocs: typeof allocations) => {
                                              const first = nextAllocs[0];
                                              const totalRooms = nextAllocs.reduce((sum, a) => sum + Math.max(1, a.rooms), 0);
                                              updateDay(idx, {
                                                hotel_stay: {
                                                  ...stay,
                                                  enabled: stay.enabled || Boolean(day.hotel?.trim()),
                                                  room_allocations: nextAllocs,
                                                  bed_sharing: first?.bed_sharing ?? "2 Bed Sharing",
                                                  custom_bed_label: first?.custom_bed_label,
                                                  room_type:
                                                    first?.bed_sharing === "Custom"
                                                      ? (first.custom_bed_label ?? "")
                                                      : (first?.bed_sharing ?? ""),
                                                  rooms: totalRooms,
                                                },
                                              });
                                            };

                                            return (
                                              <div className="sm:col-span-2 lg:col-span-3 space-y-2 rounded-lg border border-sky-200/80 bg-white p-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                                                    Bed Sharing &amp; Rooms
                                                  </span>
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const hasTwoBed = allocations.some((a) => a.bed_sharing === "2 Bed Sharing");
                                                      syncAllocations([
                                                        ...allocations,
                                                        {
                                                          bed_sharing: hasTwoBed ? "3 Bed Sharing (2 + 1 Bed)" : "2 Bed Sharing",
                                                          rooms: 1,
                                                        },
                                                      ]);
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-sky-700"
                                                  >
                                                    <Plus size={13} /> Add Room Sharing
                                                  </button>
                                                </div>

                                                <div className="space-y-2">
                                                  {allocations.map((alloc, allocIdx) => (
                                                    <div
                                                      key={allocIdx}
                                                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5"
                                                    >
                                                      <div className={alloc.bed_sharing === "Custom" ? "sm:col-span-5" : "sm:col-span-8"}>
                                                        <label
                                                          className={labelClass}
                                                          htmlFor={`${dayFieldId}-bed-sharing-${idx}-${allocIdx}`}
                                                        >
                                                          Bed Sharing {allocations.length > 1 ? `#${allocIdx + 1}` : ""}
                                                        </label>
                                                        <select
                                                          id={`${dayFieldId}-bed-sharing-${idx}-${allocIdx}`}
                                                          value={alloc.bed_sharing}
                                                          onChange={(e) => {
                                                            const next = allocations.map((item, i) =>
                                                              i === allocIdx
                                                                ? { ...item, bed_sharing: e.target.value }
                                                                : item,
                                                            );
                                                            syncAllocations(next);
                                                          }}
                                                          className={inputClass}
                                                        >
                                                          <option value="2 Bed Sharing">2 Bed Sharing</option>
                                                          <option value="3 Bed Sharing (2 + 1 Bed)">3 Bed Sharing (2 + 1 Bed)</option>
                                                          <option value="3 Bed Sharing (2 + 1 Mattress)">3 Bed Sharing (2 + 1 Mattress)</option>
                                                          <option value="Custom">Custom (Bed / Mattress)</option>
                                                        </select>
                                                      </div>

                                                      {alloc.bed_sharing === "Custom" && (
                                                        <div className="sm:col-span-3">
                                                          <label
                                                            className={labelClass}
                                                            htmlFor={`${dayFieldId}-custom-bed-${idx}-${allocIdx}`}
                                                          >
                                                            Custom Label
                                                          </label>
                                                          <input
                                                            id={`${dayFieldId}-custom-bed-${idx}-${allocIdx}`}
                                                            type="text"
                                                            value={alloc.custom_bed_label ?? ""}
                                                            onChange={(e) => {
                                                              const next = allocations.map((item, i) =>
                                                                i === allocIdx
                                                                  ? { ...item, custom_bed_label: e.target.value }
                                                                  : item,
                                                              );
                                                              syncAllocations(next);
                                                            }}
                                                            placeholder="e.g. 4 Bed / King"
                                                            className={inputClass}
                                                          />
                                                        </div>
                                                      )}

                                                      <div className="sm:col-span-3">
                                                        <label
                                                          className={labelClass}
                                                          htmlFor={`${dayFieldId}-rooms-${idx}-${allocIdx}`}
                                                        >
                                                          Rooms
                                                        </label>
                                                        <input
                                                          id={`${dayFieldId}-rooms-${idx}-${allocIdx}`}
                                                          type="number"
                                                          min={1}
                                                          value={alloc.rooms}
                                                          onChange={(e) => {
                                                            const next = allocations.map((item, i) =>
                                                              i === allocIdx
                                                                ? { ...item, rooms: Math.max(1, Number(e.target.value) || 1) }
                                                                : item,
                                                            );
                                                            syncAllocations(next);
                                                          }}
                                                          className={inputClass}
                                                        />
                                                      </div>

                                                      {allocations.length > 1 && (
                                                        <div className="sm:col-span-1 flex justify-end">
                                                          <button
                                                            type="button"
                                                            aria-label={`Remove bed sharing ${allocIdx + 1}`}
                                                            onClick={() => syncAllocations(allocations.filter((_, i) => i !== allocIdx))}
                                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition"
                                                          >
                                                            <X size={15} />
                                                          </button>
                                                        </div>
                                                      )}
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            );
                                          })()}
                                        </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}

                              {/* 3. Trip Transport & Costing (click to open) */}
                              <div className="md:col-span-3 rounded-xl border border-amber-200/80 border-l-4 border-l-amber-500 bg-amber-50/30 shadow-2xs">
                                <button
                                  type="button"
                                  aria-expanded={expandedDayTransportDays.includes(idx)}
                                  onClick={() =>
                                    setExpandedDayTransportDays((prev) =>
                                      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
                                    )
                                  }
                                  className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left rounded-xl hover:bg-amber-50/70 transition"
                                >
                                  <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-950">
                                    <ChevronDown
                                      size={15}
                                      className={`text-amber-600 transition-transform ${expandedDayTransportDays.includes(idx) ? "rotate-180" : "-rotate-90"
                                        }`}
                                    />
                                    Trip Transport &amp; Costing
                                  </span>
                                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200/80 shadow-2xs">
                                    {day.transport_note && getDayMasterTransportRate(day) !== undefined
                                      ? `${day.transport_note} · ${formatMasterPrice(getDayMasterTransportRate(day)!)}/day`
                                      : day.transport_note ||
                                        (getDayMasterTransportRate(day) !== undefined
                                          ? `${formatMasterPrice(getDayMasterTransportRate(day)!)}/day`
                                          : "Add transport")}
                                  </span>
                                </button>
                                {expandedDayTransportDays.includes(idx) && (() => {
                                  const dayVehicles = (master?.entries ?? []).filter((e) => e.kind === "TRANSPORT");
                                  const matchedDayVehicle =
                                    dayVehicles.find((v) => v.id === day.master_vehicle_id) ??
                                    dayVehicles.find(
                                      (v) =>
                                        day.transport_note &&
                                        v.name.trim().toLowerCase() === day.transport_note.trim().toLowerCase(),
                                    ) ??
                                    null;
                                  return (
                                    <div className="border-t border-amber-200/60 p-3.5 grid grid-cols-1 md:grid-cols-3 gap-3 bg-white/60 rounded-b-xl">
                                      <div>
                                        <label className={labelClass} htmlFor={dayFieldId + "-vehicle-" + idx}>
                                          Vehicle
                                        </label>
                                        <select
                                          id={dayFieldId + "-vehicle-" + idx}
                                          value={matchedDayVehicle?.id ?? ""}
                                          onChange={(event) => {
                                            const vehicleId = event.target.value;
                                            const selectedVehicle = dayVehicles.find((v) => v.id === vehicleId);
                                            if (!selectedVehicle) {
                                              updateDay(idx, { master_vehicle_id: undefined });
                                              return;
                                            }
                                            updateDay(idx, {
                                              master_vehicle_id: selectedVehicle.id,
                                              transport_note: selectedVehicle.name,
                                              master_transport_rate:
                                                form.pricing_details.currency === "INR"
                                                  ? (selectedVehicle.offSeasonPrice ?? selectedVehicle.seasonalPrice ?? day.master_transport_rate)
                                                  : day.master_transport_rate,
                                            });
                                          }}
                                          className={inputClass}
                                        >
                                          <option value="">Select vehicle</option>
                                          {dayVehicles.map((v) => (
                                            <option key={v.id} value={v.id}>
                                              {v.name}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      <div>
                                        <label className={labelClass} htmlFor={dayFieldId + "-transport-rate-" + idx}>
                                          One Day Transport Cost (₹)
                                        </label>
                                        <input
                                          id={dayFieldId + "-transport-rate-" + idx}
                                          type="number"
                                          min={0}
                                          step="0.01"
                                          value={getDayMasterTransportRate(day) ?? ""}
                                          placeholder="Enter 1-day transport cost"
                                          className={inputClass}
                                          onChange={(event) =>
                                            updateDay(idx, {
                                              master_transport_rate:
                                                event.target.value === "" ? undefined : Math.max(0, Number(event.target.value)),
                                            })
                                          }
                                        />
                                      </div>
                                      <div>
                                        <label className={labelClass} htmlFor={dayFieldId + "-transport-note-" + idx}>
                                          Transport Note
                                        </label>
                                        <input
                                          id={dayFieldId + "-transport-note-" + idx}
                                          type="text"
                                          value={day.transport_note ?? ""}
                                          placeholder="e.g. Airport pickup & drop"
                                          className={inputClass}
                                          onChange={(event) => updateDay(idx, { transport_note: event.target.value })}
                                        />
                                      </div>
                                      <details className="md:col-span-3 rounded-lg border border-slate-200 bg-white p-3">
                                        <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#081F3A]">Option 2: Fleet Fare Calculator (Rate Guide)</summary>
                                        <div className="space-y-5 pt-4">
                                          {/* Vehicle & supplier header + Edit rates */}
                                          <div className="flex items-center justify-between gap-3">
                                            <h3 className="text-lg font-bold text-[#081F3A]">Vehicle &amp; supplier</h3>
                                            <button
                                              type="button"
                                              onClick={() => setEditingRates((v) => !v)}
                                              disabled={!selectedFleetVehicle}
                                              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                                            >
                                              {editingRates ? "Done editing" : "Edit rates"}
                                            </button>
                                          </div>

                                          {/* Vehicle & seating + Air conditioning */}
                                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="md:col-span-2">
                                              <label className={labelClass}>Vehicle &amp; seating</label>
                                              <select
                                                value={form.transport_details.vehicle_type}
                                                onChange={(e) => {
                                                  const val = e.target.value;
                                                  const matched = FLEET_RATE_GUIDE.find((v) => v.name === val);
                                                  setEditingRates(false);
                                                  setForm((prev) => ({
                                                    ...prev,
                                                    transport_details: {
                                                      ...prev.transport_details,
                                                      vehicle_type: val,
                                                      ac_type: matched ? matched.defaultAc : prev.transport_details.ac_type,
                                                      custom_rates: null,
                                                    },
                                                  }));
                                                }}
                                                className={inputClass}
                                              >
                                                <option value="">Select a Rate Guide vehicle</option>
                                                {FLEET_RATE_GUIDE.map((v) => (
                                                  <option key={v.id} value={v.name}>
                                                    {v.name} — {v.seatsLabel}
                                                  </option>
                                                ))}
                                              </select>
                                            </div>

                                            <div>
                                              <label className={labelClass}>Air conditioning</label>
                                              <select
                                                value={form.transport_details.ac_type}
                                                onChange={(e) =>
                                                  setForm((prev) => ({
                                                    ...prev,
                                                    transport_details: {
                                                      ...prev.transport_details,
                                                      ac_type: e.target.value === "Non-AC" ? "Non-AC" : "AC",
                                                    },
                                                  }))
                                                }
                                                className={inputClass}
                                              >
                                                <option value="AC">AC</option>
                                                <option value="Non-AC">Non-AC</option>
                                              </select>
                                            </div>
                                          </div>

                                          {/* Selected Vehicle Rate Preview Card (matching Image 3) */}
                                          {selectedFleetVehicle && (
                                            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 space-y-3">
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                  <p className="text-xs text-slate-500">Up to 400 km/day</p>
                                                  <p className="text-sm font-bold text-[#081F3A]">
                                                    ₹{(form.transport_details.custom_rates?.dayRentUpTo400 ?? selectedFleetVehicle.dayRentUpTo400).toLocaleString("en-IN")}/day + ₹
                                                    {form.transport_details.custom_rates?.perKmUpTo400 ?? selectedFleetVehicle.perKmUpTo400}/km
                                                  </p>
                                                </div>
                                                <div>
                                                  <p className="text-xs text-slate-500">Above 400 km/day</p>
                                                  <p className="text-sm font-bold text-[#081F3A]">
                                                    {(form.transport_details.custom_rates
                                                      ? form.transport_details.custom_rates.flatPerKmAbove400
                                                      : selectedFleetVehicle.flatPerKmAbove400) !== null
                                                      ? `₹${form.transport_details.custom_rates
                                                        ? form.transport_details.custom_rates.flatPerKmAbove400
                                                        : selectedFleetVehicle.flatPerKmAbove400
                                                      }/km + ₹${form.transport_details.custom_rates
                                                        ? form.transport_details.custom_rates.driverPayAbove400 ?? 0
                                                        : selectedFleetVehicle.driverPayAbove400 ?? 0
                                                      } driver pay`
                                                      : "Not Applicable"}
                                                  </p>
                                                </div>
                                              </div>

                                              {editingRates && (
                                                <div className="border-t border-slate-200 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                  <div>
                                                    <label className={labelClass}>Day Rent (₹)</label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      value={form.transport_details.custom_rates?.dayRentUpTo400 ?? selectedFleetVehicle.dayRentUpTo400}
                                                      onChange={(e) => {
                                                        const val = Math.max(0, Number(e.target.value) || 0);
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            custom_rates: {
                                                              dayRentUpTo400: val,
                                                              perKmUpTo400: prev.transport_details.custom_rates?.perKmUpTo400 ?? selectedFleetVehicle.perKmUpTo400,
                                                              flatPerKmAbove400: prev.transport_details.custom_rates ? prev.transport_details.custom_rates.flatPerKmAbove400 : selectedFleetVehicle.flatPerKmAbove400,
                                                              driverPayAbove400: prev.transport_details.custom_rates ? prev.transport_details.custom_rates.driverPayAbove400 : selectedFleetVehicle.driverPayAbove400,
                                                            },
                                                          },
                                                        }));
                                                      }}
                                                      className={inputClass}
                                                    />
                                                  </div>
                                                  <div>
                                                    <label className={labelClass}>Per KM ≤400 (₹)</label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      value={form.transport_details.custom_rates?.perKmUpTo400 ?? selectedFleetVehicle.perKmUpTo400}
                                                      onChange={(e) => {
                                                        const val = Math.max(0, Number(e.target.value) || 0);
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            custom_rates: {
                                                              dayRentUpTo400: prev.transport_details.custom_rates?.dayRentUpTo400 ?? selectedFleetVehicle.dayRentUpTo400,
                                                              perKmUpTo400: val,
                                                              flatPerKmAbove400: prev.transport_details.custom_rates ? prev.transport_details.custom_rates.flatPerKmAbove400 : selectedFleetVehicle.flatPerKmAbove400,
                                                              driverPayAbove400: prev.transport_details.custom_rates ? prev.transport_details.custom_rates.driverPayAbove400 : selectedFleetVehicle.driverPayAbove400,
                                                            },
                                                          },
                                                        }));
                                                      }}
                                                      className={inputClass}
                                                    />
                                                  </div>
                                                  <div>
                                                    <label className={labelClass}>Flat /KM &gt;400 (₹)</label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      value={(form.transport_details.custom_rates ? form.transport_details.custom_rates.flatPerKmAbove400 : selectedFleetVehicle.flatPerKmAbove400) ?? ""}
                                                      onChange={(e) => {
                                                        const raw = e.target.value.trim();
                                                        const val = raw === "" ? null : Math.max(0, Number(raw) || 0);
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            custom_rates: {
                                                              dayRentUpTo400: prev.transport_details.custom_rates?.dayRentUpTo400 ?? selectedFleetVehicle.dayRentUpTo400,
                                                              perKmUpTo400: prev.transport_details.custom_rates?.perKmUpTo400 ?? selectedFleetVehicle.perKmUpTo400,
                                                              flatPerKmAbove400: val,
                                                              driverPayAbove400: prev.transport_details.custom_rates ? prev.transport_details.custom_rates.driverPayAbove400 : selectedFleetVehicle.driverPayAbove400,
                                                            },
                                                          },
                                                        }));
                                                      }}
                                                      placeholder="N/A"
                                                      className={inputClass}
                                                    />
                                                  </div>
                                                  <div>
                                                    <label className={labelClass}>Driver Pay &gt;400 (₹)</label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      value={(form.transport_details.custom_rates ? form.transport_details.custom_rates.driverPayAbove400 : selectedFleetVehicle.driverPayAbove400) ?? ""}
                                                      onChange={(e) => {
                                                        const raw = e.target.value.trim();
                                                        const val = raw === "" ? null : Math.max(0, Number(raw) || 0);
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            custom_rates: {
                                                              dayRentUpTo400: prev.transport_details.custom_rates?.dayRentUpTo400 ?? selectedFleetVehicle.dayRentUpTo400,
                                                              perKmUpTo400: prev.transport_details.custom_rates?.perKmUpTo400 ?? selectedFleetVehicle.perKmUpTo400,
                                                              flatPerKmAbove400: prev.transport_details.custom_rates ? prev.transport_details.custom_rates.flatPerKmAbove400 : selectedFleetVehicle.flatPerKmAbove400,
                                                              driverPayAbove400: val,
                                                            },
                                                          },
                                                        }));
                                                      }}
                                                      placeholder="N/A"
                                                      className={inputClass}
                                                    />
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          )}

                                          <hr className="border-slate-200" />

                                          {/* Costing & terms */}
                                          <div className="space-y-4">
                                            <h4 className="text-base font-bold text-[#081F3A]">Costing &amp; terms</h4>

                                            {/* Automatic fare breakdown */}
                                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-sm font-bold text-[#081F3A]">Automatic fare breakdown</p>
                                                {selectedFleetVehicle && (
                                                  <div className="flex items-center gap-3">
                                                    <div className="flex items-center gap-1.5">
                                                      <label className="text-xs font-medium text-slate-600">Days:</label>
                                                      <input
                                                        type="number"
                                                        min={1}
                                                        max={60}
                                                        value={form.transport_details.transport_days}
                                                        onChange={(e) =>
                                                          setForm((prev) => ({
                                                            ...prev,
                                                            transport_details: {
                                                              ...prev.transport_details,
                                                              transport_days: Math.max(1, Number(e.target.value) || 1),
                                                            },
                                                          }))
                                                        }
                                                        className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                                                      />
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                      <label className="text-xs font-medium text-slate-600">Est. KM:</label>
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        value={form.transport_details.estimated_km}
                                                        onChange={(e) =>
                                                          setForm((prev) => ({
                                                            ...prev,
                                                            transport_details: {
                                                              ...prev.transport_details,
                                                              estimated_km: Math.max(0, Number(e.target.value) || 0),
                                                            },
                                                          }))
                                                        }
                                                        placeholder="0"
                                                        className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                                                      />
                                                    </div>
                                                  </div>
                                                )}
                                              </div>

                                              {!selectedFleetVehicle ? (
                                                <p className="text-sm text-slate-500">Select a vehicle to calculate the fare.</p>
                                              ) : !form.travel_date && form.transport_details.estimated_km <= 0 ? (
                                                <p className="text-sm text-slate-500">
                                                  Enter trip dates or estimated KM to calculate the fare.
                                                </p>
                                              ) : (
                                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                                                  <div className="space-y-1 text-xs text-slate-700">
                                                    <p>{transportCalc.breakdownText}</p>
                                                    <div className="flex flex-wrap gap-3 text-slate-600">
                                                      <span>Base Fare: ₹{transportCalc.baseFare.toLocaleString("en-IN")}</span>
                                                      {transportCalc.permitFee > 0 && (
                                                        <span>Permits: ₹{transportCalc.permitFee.toLocaleString("en-IN")}</span>
                                                      )}
                                                      {transportCalc.expensesTotal > 0 && (
                                                        <span>Expenses: ₹{transportCalc.expensesTotal.toLocaleString("en-IN")}</span>
                                                      )}
                                                    </div>
                                                  </div>
                                                  <div className="flex items-center gap-3 shrink-0">
                                                    <div className="text-left sm:text-right">
                                                      <p className="text-[11px] text-slate-500">Total Transport Fare</p>
                                                      <p className="text-lg font-bold text-[#081F3A]">
                                                        ₹{transportCalc.totalFare.toLocaleString("en-IN")}
                                                      </p>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        if (form.pricing_details.currency !== "INR") {
                                                          toastError("Set the quotation currency to INR before applying this fare.");
                                                          return;
                                                        }
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            estimated_transport_cost: transportCalc.totalFare,
                                                          },
                                                          pricing_details: {
                                                            ...prev.pricing_details,
                                                            transport_charge: transportCalc.totalFare,
                                                            extra_bed_cost: getQuotationPricing(prev).legacyTransportInAddOns ? 0 : prev.pricing_details.extra_bed_cost,
                                                          },
                                                        }));
                                                        success(`Applied ₹${transportCalc.totalFare.toLocaleString("en-IN")} to Pricing.`);
                                                      }}
                                                      className="rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-800"
                                                    >
                                                      Apply to Quotation
                                                    </button>
                                                  </div>
                                                </div>
                                              )}
                                            </div>

                                            {/* Interstate permits */}
                                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                                <div className="space-y-2.5">
                                                  <p className="text-sm font-bold text-[#081F3A]">Interstate permits</p>
                                                  <div className="flex flex-wrap items-center gap-5 text-sm text-slate-700">
                                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                                      <input
                                                        type="checkbox"
                                                        checked={form.transport_details.kerala_permit}
                                                        onChange={(e) =>
                                                          setForm((prev) => ({
                                                            ...prev,
                                                            transport_details: {
                                                              ...prev.transport_details,
                                                              kerala_permit: e.target.checked,
                                                            },
                                                          }))
                                                        }
                                                        className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                                                      />
                                                      <span>
                                                        Kerala Permit (+₹{(selectedFleetVehicle?.keralaPermit ?? 0).toLocaleString("en-IN")})
                                                      </span>
                                                    </label>
                                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                                      <input
                                                        type="checkbox"
                                                        checked={form.transport_details.karnataka_permit}
                                                        onChange={(e) =>
                                                          setForm((prev) => ({
                                                            ...prev,
                                                            transport_details: {
                                                              ...prev.transport_details,
                                                              karnataka_permit: e.target.checked,
                                                            },
                                                          }))
                                                        }
                                                        className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                                                      />
                                                      <span>
                                                        Karnataka Permit (+₹{(selectedFleetVehicle?.karnatakaPermit ?? 0).toLocaleString("en-IN")})
                                                      </span>
                                                    </label>
                                                  </div>
                                                </div>

                                                <div>
                                                  <label className={labelClass}>Manual permit amount (₹)</label>
                                                  <input
                                                    type="number"
                                                    min={0}
                                                    value={form.transport_details.manual_permit_amount || ""}
                                                    onChange={(e) =>
                                                      setForm((prev) => ({
                                                        ...prev,
                                                        transport_details: {
                                                          ...prev.transport_details,
                                                          manual_permit_amount: Math.max(0, Number(e.target.value) || 0),
                                                        },
                                                      }))
                                                    }
                                                    placeholder="0"
                                                    className={inputClass}
                                                  />
                                                </div>
                                              </div>
                                            </div>

                                            {/* Expenses */}
                                            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                                              <p className="text-sm font-bold text-[#081F3A]">Expenses</p>
                                              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                                                <input
                                                  type="checkbox"
                                                  checked={form.transport_details.include_expenses_in_total}
                                                  onChange={(e) =>
                                                    setForm((prev) => ({
                                                      ...prev,
                                                      transport_details: {
                                                        ...prev.transport_details,
                                                        include_expenses_in_total: e.target.checked,
                                                      },
                                                    }))
                                                  }
                                                  className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                                                />
                                                <span>Include toll and parking in the quotation total</span>
                                              </label>

                                              <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
                                                {/* Toll */}
                                                <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                                                  <p className="text-xs font-bold text-[#081F3A]">Toll</p>
                                                  <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                      <label className={labelClass}>Number of tolls</label>
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        value={form.transport_details.toll_count || ""}
                                                        onChange={(e) =>
                                                          setForm((prev) => ({
                                                            ...prev,
                                                            transport_details: {
                                                              ...prev.transport_details,
                                                              toll_count: Math.max(0, Number(e.target.value) || 0),
                                                            },
                                                          }))
                                                        }
                                                        placeholder="0"
                                                        className={inputClass}
                                                      />
                                                    </div>
                                                    <div>
                                                      <label className={labelClass}>Price per toll (₹)</label>
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        value={form.transport_details.price_per_toll || ""}
                                                        onChange={(e) =>
                                                          setForm((prev) => ({
                                                            ...prev,
                                                            transport_details: {
                                                              ...prev.transport_details,
                                                              price_per_toll: Math.max(0, Number(e.target.value) || 0),
                                                            },
                                                          }))
                                                        }
                                                        placeholder="0"
                                                        className={inputClass}
                                                      />
                                                    </div>
                                                  </div>
                                                </div>

                                                {/* Parking */}
                                                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                                                  <p className="text-xs font-bold text-[#081F3A]">Parking</p>
                                                  <div>
                                                    <label className={labelClass}>Amount (₹)</label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      value={form.transport_details.parking_amount || ""}
                                                      onChange={(e) =>
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            parking_amount: Math.max(0, Number(e.target.value) || 0),
                                                          },
                                                        }))
                                                      }
                                                      placeholder="0"
                                                      className={inputClass}
                                                    />
                                                  </div>
                                                </div>

                                                {/* Other expenses */}
                                                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                                                  <p className="text-xs font-bold text-[#081F3A]">Other expenses</p>
                                                  <div>
                                                    <label className={labelClass}>Amount (₹)</label>
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      value={form.transport_details.other_expenses || ""}
                                                      onChange={(e) =>
                                                        setForm((prev) => ({
                                                          ...prev,
                                                          transport_details: {
                                                            ...prev.transport_details,
                                                            other_expenses: Math.max(0, Number(e.target.value) || 0),
                                                          },
                                                        }))
                                                      }
                                                      placeholder="0"
                                                      className={inputClass}
                                                    />
                                                  </div>
                                                </div>
                                              </div>
                                            </div>

                                            {/* Pick-up / Drop-off / Flight / Notes */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                                              <div>
                                                <label className={labelClass}>Primary Transport Mode</label>
                                                <select
                                                  value={form.transport_details.mode}
                                                  onChange={(e) =>
                                                    setForm((prev) => ({
                                                      ...prev,
                                                      transport_details: { ...prev.transport_details, mode: e.target.value },
                                                    }))
                                                  }
                                                  className={inputClass}
                                                >
                                                  <option value="Private Cab">Private Cab</option>
                                                  <option value="Flight + Private Cab">Flight + Private Cab</option>
                                                  <option value="Train + Private Cab">Train + Private Cab</option>
                                                  <option value="Tempo Traveller / Coach">Tempo Traveller / Coach</option>
                                                  <option value="Cruise / Ferry">Cruise / Ferry</option>
                                                  <option value="Self / Land Only">Self / Land Only</option>
                                                </select>
                                              </div>
                                              <div>
                                                <label className={labelClass}>Pick-up Location</label>
                                                <input
                                                  type="text"
                                                  value={form.transport_details.pickup_location}
                                                  onChange={(e) =>
                                                    setForm((prev) => ({
                                                      ...prev,
                                                      transport_details: { ...prev.transport_details, pickup_location: e.target.value },
                                                    }))
                                                  }
                                                  placeholder="Airport / Railway Station / City"
                                                  className={inputClass}
                                                />
                                              </div>
                                              <div>
                                                <label className={labelClass}>Drop-off Location</label>
                                                <input
                                                  type="text"
                                                  value={form.transport_details.dropoff_location}
                                                  onChange={(e) =>
                                                    setForm((prev) => ({
                                                      ...prev,
                                                      transport_details: { ...prev.transport_details, dropoff_location: e.target.value },
                                                    }))
                                                  }
                                                  placeholder="Airport / Railway Station / City"
                                                  className={inputClass}
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </details>
                                      {dayTransportRates.length > 0 && form.pricing_details.currency === "INR" && (
                                        <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-sm">
                                          <span className="font-semibold text-amber-950">
                                            Day transport total: <span className="text-amber-700">{formatMasterPrice(dayTransportTotal)}</span>
                                          </span>
                                          <button
                                            type="button"
                                            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-700"
                                            onClick={() => {
                                              setForm((previous) => ({
                                                ...previous,
                                                pricing_details: { ...previous.pricing_details, transport_charge: dayTransportTotal },
                                              }));
                                              success("Day transport total applied to the quote.");
                                            }}
                                          >
                                            Apply transport total to quote
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>
                              <details className="group md:col-span-3 rounded-xl border border-violet-200/80 border-l-4 border-l-violet-500 bg-violet-50/25 p-3.5 shadow-2xs">
                                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 select-none">
                                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-violet-950">
                                    Activities
                                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">
                                      {(day.activities ?? []).length + (day.cruise && day.cruise.type !== "NO_CRUISE" ? 1 : 0)}
                                    </span>
                                    <ChevronDown size={15} className="text-violet-500 transition-transform group-open:rotate-180" />
                                  </span>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        const detailsEl = e.currentTarget.closest("details");
                                        if (detailsEl) detailsEl.open = true;
                                        if (!day.cruise) {
                                          updateDay(idx, {
                                            cruise: {
                                              type: "DINNER_CRUISE",
                                              adult_price: 1000,
                                              adults_count: Math.max(0, form.trip_details.adults || 0),
                                              child_price: 800,
                                              children_count: Math.max(0, form.trip_details.children || 0),
                                            },
                                          });
                                        }
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
                                    >
                                      <Plus size={13} /> Add Cruise
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        const detailsEl = e.currentTarget.closest("details");
                                        if (detailsEl) detailsEl.open = true;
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
                                        });
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#6D28D9] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-800"
                                    >
                                      <Plus size={13} /> Add Activity
                                    </button>
                                  </div>
                                </summary>

                                <div className="mt-3 space-y-2">
                                {day.cruise && (
                                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end rounded-lg border border-sky-200 bg-sky-50/50 p-2.5">
                                    <div className="sm:col-span-5">
                                      <label className={labelClass} htmlFor={`${dayFieldId}-cruise-type-${idx}`}>
                                        Cruise Option
                                      </label>
                                      <select
                                        id={`${dayFieldId}-cruise-type-${idx}`}
                                        value={day.cruise.type === "SUNSET_CRUISE" ? "SUNSET_CRUISE" : "DINNER_CRUISE"}
                                        onChange={(e) => {
                                          const nextType = e.target.value as "DINNER_CRUISE" | "SUNSET_CRUISE";
                                          const defaultAdult = nextType === "SUNSET_CRUISE" ? 500 : 1000;
                                          const defaultChild = nextType === "SUNSET_CRUISE" ? 400 : 800;
                                          updateDay(idx, {
                                            cruise: {
                                              ...day.cruise,
                                              type: nextType,
                                              adult_price: defaultAdult,
                                              child_price: defaultChild,
                                            },
                                          });
                                        }}
                                        className={inputClass}
                                      >
                                        <option value="DINNER_CRUISE">Dinner Cruise</option>
                                        <option value="SUNSET_CRUISE">Sunset Cruise</option>
                                      </select>
                                    </div>
                                    <div className="sm:col-span-3">
                                      <label className={labelClass} htmlFor={`${dayFieldId}-cruise-adult-${idx}`}>
                                        Adult Price ({form.pricing_details.currency})
                                      </label>
                                      <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-[#6D28D9] focus-within:ring-1 focus-within:ring-[#6D28D9]">
                                        <input
                                          id={`${dayFieldId}-cruise-adult-${idx}`}
                                          type="number"
                                          min={0}
                                          step="0.01"
                                          disabled={day.cruise.type === "NO_CRUISE"}
                                          value={day.cruise.type === "NO_CRUISE" ? "" : (day.cruise.adult_price || "")}
                                          onChange={(e) =>
                                            updateDay(idx, {
                                              cruise: {
                                                ...day.cruise!,
                                                adult_price: Math.max(0, Number(e.target.value) || 0),
                                              },
                                            })
                                          }
                                          placeholder="0"
                                          className="w-full min-w-0 bg-transparent px-2 py-2 text-sm text-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                                        />
                                        <span className="shrink-0 text-xs font-bold text-slate-400 px-1">×</span>
                                        <input
                                          type="number"
                                          min={0}
                                          disabled={day.cruise.type === "NO_CRUISE"}
                                          aria-label={`Day ${idx + 1} cruise adults count`}
                                          value={day.cruise.adults_count ?? Math.max(0, form.trip_details.adults || 0)}
                                          onChange={(e) =>
                                            updateDay(idx, {
                                              cruise: {
                                                ...day.cruise!,
                                                adults_count: Math.max(0, Number(e.target.value) || 0),
                                              },
                                            })
                                          }
                                          className="w-11 shrink-0 border-l border-slate-200 bg-slate-50 px-1.5 py-2 text-center text-xs font-bold text-slate-800 focus:bg-white focus:outline-none disabled:text-slate-400"
                                        />
                                        <span className="shrink-0 border-l border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-[#081F3A] tabular-nums">
                                          ={" "}
                                          {day.cruise.type === "NO_CRUISE"
                                            ? 0
                                            : (
                                                Math.max(0, Number(day.cruise.adult_price) || 0) *
                                                Math.max(0, day.cruise.adults_count ?? (form.trip_details.adults || 0))
                                              ).toLocaleString("en-IN")}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="sm:col-span-3">
                                      <label className={labelClass} htmlFor={`${dayFieldId}-cruise-child-${idx}`}>
                                        Children Price ({form.pricing_details.currency})
                                      </label>
                                      <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-[#6D28D9] focus-within:ring-1 focus-within:ring-[#6D28D9]">
                                        <input
                                          id={`${dayFieldId}-cruise-child-${idx}`}
                                          type="number"
                                          min={0}
                                          step="0.01"
                                          disabled={day.cruise.type === "NO_CRUISE"}
                                          value={day.cruise.type === "NO_CRUISE" ? "" : (day.cruise.child_price || "")}
                                          onChange={(e) =>
                                            updateDay(idx, {
                                              cruise: {
                                                ...day.cruise!,
                                                child_price: Math.max(0, Number(e.target.value) || 0),
                                              },
                                            })
                                          }
                                          placeholder="0"
                                          className="w-full min-w-0 bg-transparent px-2 py-2 text-sm text-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                                        />
                                        <span className="shrink-0 text-xs font-bold text-slate-400 px-1">×</span>
                                        <input
                                          type="number"
                                          min={0}
                                          disabled={day.cruise.type === "NO_CRUISE"}
                                          aria-label={`Day ${idx + 1} cruise children count`}
                                          value={day.cruise.children_count ?? Math.max(0, form.trip_details.children || 0)}
                                          onChange={(e) =>
                                            updateDay(idx, {
                                              cruise: {
                                                ...day.cruise!,
                                                children_count: Math.max(0, Number(e.target.value) || 0),
                                              },
                                            })
                                          }
                                          className="w-11 shrink-0 border-l border-slate-200 bg-slate-50 px-1.5 py-2 text-center text-xs font-bold text-slate-800 focus:bg-white focus:outline-none disabled:text-slate-400"
                                        />
                                        <span className="shrink-0 border-l border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-[#081F3A] tabular-nums">
                                          ={" "}
                                          {day.cruise.type === "NO_CRUISE"
                                            ? 0
                                            : (
                                                Math.max(0, Number(day.cruise.child_price) || 0) *
                                                Math.max(0, day.cruise.children_count ?? (form.trip_details.children || 0))
                                              ).toLocaleString("en-IN")}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="sm:col-span-1 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => updateDay(idx, { cruise: null })}
                                        aria-label={`Remove Day ${idx + 1} cruise`}
                                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                                      >
                                        <X size={14} />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {(day.activities ?? []).length === 0 && !day.cruise ? (
                                  <p className="rounded-lg border border-dashed border-violet-200 bg-white px-3 py-2.5 text-xs text-slate-500">
                                    No activities added for Day {idx + 1}. Click &ldquo;Add Activity&rdquo; to enter activity name, adult price, and children price.
                                  </p>
                                ) : (
                                  <div className="space-y-2">
                                    {(day.activities ?? []).map((act, actIdx) => (
                                      <div
                                        key={actIdx}
                                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-white p-2.5"
                                      >
                                        <div className="sm:col-span-5">
                                          <label className={labelClass} htmlFor={`${dayFieldId}-act-name-${idx}-${actIdx}`}>
                                            Activity Name
                                          </label>
                                          <input
                                            id={`${dayFieldId}-act-name-${idx}-${actIdx}`}
                                            type="text"
                                            value={act.name}
                                            onChange={(e) => {
                                              const next = (day.activities ?? []).map((item, i) =>
                                                i === actIdx ? { ...item, name: e.target.value } : item,
                                              );
                                              updateDay(idx, { activities: next });
                                            }}
                                            placeholder="e.g. Scuba Diving / Water Sports"
                                            className={inputClass}
                                          />
                                        </div>
                                        <div className="sm:col-span-3">
                                          <label className={labelClass} htmlFor={`${dayFieldId}-act-adult-${idx}-${actIdx}`}>
                                            Adult Price ({form.pricing_details.currency})
                                          </label>
                                          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-[#6D28D9] focus-within:ring-1 focus-within:ring-[#6D28D9]">
                                            <input
                                              id={`${dayFieldId}-act-adult-${idx}-${actIdx}`}
                                              type="number"
                                              min={0}
                                              step="0.01"
                                              value={act.adult_price || ""}
                                              onChange={(e) => {
                                                const next = (day.activities ?? []).map((item, i) =>
                                                  i === actIdx
                                                    ? { ...item, adult_price: Math.max(0, Number(e.target.value) || 0) }
                                                    : item,
                                                );
                                                updateDay(idx, { activities: next });
                                              }}
                                              placeholder="0"
                                              className="w-full min-w-0 bg-transparent px-2 py-2 text-sm text-slate-900 focus:outline-none"
                                            />
                                            <span className="shrink-0 text-xs font-bold text-slate-400 px-1">×</span>
                                            <input
                                              type="number"
                                              min={0}
                                              aria-label={`Activity ${actIdx + 1} adults count`}
                                              value={act.adults_count ?? Math.max(0, form.trip_details.adults || 0)}
                                              onChange={(e) => {
                                                const next = (day.activities ?? []).map((item, i) =>
                                                  i === actIdx
                                                    ? { ...item, adults_count: Math.max(0, Number(e.target.value) || 0) }
                                                    : item,
                                                );
                                                updateDay(idx, { activities: next });
                                              }}
                                              className="w-11 shrink-0 border-l border-slate-200 bg-slate-50 px-1.5 py-2 text-center text-xs font-bold text-slate-800 focus:bg-white focus:outline-none"
                                            />
                                            <span className="shrink-0 border-l border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-[#081F3A] tabular-nums">
                                              ={" "}
                                              {(
                                                Math.max(0, Number(act.adult_price) || 0) *
                                                Math.max(0, act.adults_count ?? (form.trip_details.adults || 0))
                                              ).toLocaleString("en-IN")}
                                            </span>
                                          </div>
                                        </div>
                                        <div className="sm:col-span-3">
                                          <label className={labelClass} htmlFor={`${dayFieldId}-act-child-${idx}-${actIdx}`}>
                                            Children Price ({form.pricing_details.currency})
                                          </label>
                                          <div className="flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-[#6D28D9] focus-within:ring-1 focus-within:ring-[#6D28D9]">
                                            <input
                                              id={`${dayFieldId}-act-child-${idx}-${actIdx}`}
                                              type="number"
                                              min={0}
                                              step="0.01"
                                              value={act.child_price || ""}
                                              onChange={(e) => {
                                                const next = (day.activities ?? []).map((item, i) =>
                                                  i === actIdx
                                                    ? { ...item, child_price: Math.max(0, Number(e.target.value) || 0) }
                                                    : item,
                                                );
                                                updateDay(idx, { activities: next });
                                              }}
                                              placeholder="0"
                                              className="w-full min-w-0 bg-transparent px-2 py-2 text-sm text-slate-900 focus:outline-none"
                                            />
                                            <span className="shrink-0 text-xs font-bold text-slate-400 px-1">×</span>
                                            <input
                                              type="number"
                                              min={0}
                                              aria-label={`Activity ${actIdx + 1} children count`}
                                              value={act.children_count ?? Math.max(0, form.trip_details.children || 0)}
                                              onChange={(e) => {
                                                const next = (day.activities ?? []).map((item, i) =>
                                                  i === actIdx
                                                    ? { ...item, children_count: Math.max(0, Number(e.target.value) || 0) }
                                                    : item,
                                                );
                                                updateDay(idx, { activities: next });
                                              }}
                                              className="w-11 shrink-0 border-l border-slate-200 bg-slate-50 px-1.5 py-2 text-center text-xs font-bold text-slate-800 focus:bg-white focus:outline-none"
                                            />
                                            <span className="shrink-0 border-l border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-[#081F3A] tabular-nums">
                                              ={" "}
                                              {(
                                                Math.max(0, Number(act.child_price) || 0) *
                                                Math.max(0, act.children_count ?? (form.trip_details.children || 0))
                                              ).toLocaleString("en-IN")}
                                            </span>
                                          </div>
                                        </div>
                                        <div className="sm:col-span-1 flex justify-end">
                                          <button
                                            type="button"
                                            aria-label={`Remove activity ${actIdx + 1}`}
                                            onClick={() =>
                                              updateDay(idx, {
                                                activities: (day.activities ?? []).filter((_, i) => i !== actIdx),
                                              })
                                            }
                                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition"
                                          >
                                            <X size={15} />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-200 bg-violet-50/70 px-3 py-2 text-xs font-semibold text-violet-950">
                                      <span>
                                        Calculated for {form.trip_details.adults} Adult(s) &amp; {form.trip_details.children} Child(ren)
                                      </span>
                                      <span className="text-violet-700">
                                        Day Activities Total: {form.pricing_details.currency}{" "}
                                        {(
                                          getDayCruiseTotal(
                                            day.cruise,
                                            form.trip_details.adults || 0,
                                            form.trip_details.children || 0,
                                          ) +
                                          (day.activities ?? []).reduce(
                                            (sum, act) =>
                                              sum +
                                              Math.max(0, Number(act.adult_price) || 0) *
                                                Math.max(0, act.adults_count ?? (form.trip_details.adults || 0)) +
                                              Math.max(0, Number(act.child_price) || 0) *
                                                Math.max(0, act.children_count ?? (form.trip_details.children || 0)),
                                            0,
                                          )
                                        ).toFixed(2)}
                                      </span>
                                    </div>
                                  </div>
                                )}
                                </div>
                              </details>
                              <div className="md:col-span-3">
                                {/* 4. Day Images (4 max, 2x2 / 1x2 / 1x4) */}
                                <DayImagesEditor
                                  dayNumber={idx + 1}
                                  images={day.images ?? []}
                                  layout={day.image_layout === "1x4" ? "1x4" : day.image_layout === "1x2" ? "1x2" : "2x2"}
                                  onChange={(patch) => updateDay(idx, patch)}
                                  onError={toastError}
                                  onSuccess={success}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                </div>
                );
              })}
            </div>
          </div>
          </section>
        )}

{/* TARIFF & PRICING */ }
{
  currentStep === 4 && (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 border-l-4 border-l-[#6D28D9] bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-5 py-4 text-[#081F3A] shadow-xs">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/steps/pricing-icon.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg text-[#081F3A]">
              Step 4: Tariff &amp; Pricing
            </h3>
            <p className="text-xs text-slate-600">
              Review auto-calculated day charges, add activities, apply profit &amp; GST, and set payment terms.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-violet-200 bg-white px-4 py-2 text-right shadow-2xs">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-violet-700">
            Final Total (After GST)
          </span>
          <span className="text-lg font-extrabold text-[#081F3A] tabular-nums">
            {form.pricing_details.currency} {quotation.total.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Core Charges */}
      <div className="rounded-xl border border-sky-200/80 border-l-4 border-l-sky-500 bg-sky-50/25 p-4 sm:p-5 shadow-2xs space-y-4">
        <h4 className="border-b border-sky-200/60 pb-2 text-xs font-bold uppercase tracking-wider text-sky-950">
          Core Package Charges
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>
              Transport Price ({form.pricing_details.currency}){quotation.dayTransportTotal > 0 ? " · Auto" : ""}
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={quotation.transport}
              onChange={(event) => {
                const charge = Math.max(0, Number(event.target.value) || 0);
                setForm((prev) => ({
                  ...prev,
                  pricing_details: {
                    ...prev.pricing_details,
                    transport_charge: charge,
                    extra_bed_cost: getQuotationPricing(prev).legacyTransportInAddOns ? 0 : prev.pricing_details.extra_bed_cost,
                  },
                }));
              }}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Total Hotel Charges ({form.pricing_details.currency}) · Auto</label>
            <input
              type="text"
              readOnly
              value={quotation.hotels.toFixed(2)}
              className={`${inputClass} bg-slate-100 text-slate-800 font-bold tabular-nums`}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Calculated from Day-wise Hotel &amp; Stay (One Day Rate × Rooms × Nights)
            </p>
          </div>

          <div>
            <label className={labelClass}>Discount ({form.pricing_details.currency})</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.pricing_details.discount}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  pricing_details: {
                    ...prev.pricing_details,
                    discount: Math.max(0, Number(e.target.value) || 0),
                  },
                }))
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Activities Section */}
      <div className="rounded-xl border border-violet-200/80 border-l-4 border-l-violet-500 bg-violet-50/25 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200/60 pb-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-violet-950">Activities</h4>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                pricing_details: {
                  ...prev.pricing_details,
                  activities: [...(prev.pricing_details.activities ?? []), { name: "", price: 0 }],
                },
              }))
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#6D28D9] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
          >
            <Plus size={14} /> Add Activity
          </button>
        </div>

        {(form.pricing_details.activities ?? []).length === 0 ? (
          <p className="rounded-lg border border-dashed border-violet-200 bg-white/70 px-3.5 py-3 text-xs text-slate-500">
            No activities added yet. Click &ldquo;Add Activity&rdquo; to enter activity name and price.
          </p>
        ) : (
          <div className="space-y-2">
            {(form.pricing_details.activities ?? []).map((activity, actIdx) => (
              <div key={actIdx} className="grid grid-cols-1 sm:grid-cols-[1fr_180px_auto] gap-2 items-center rounded-lg border border-violet-100 bg-white p-2 shadow-2xs">
                <input
                  type="text"
                  value={activity.name}
                  onChange={(e) =>
                    setForm((prev) => {
                      const next = [...(prev.pricing_details.activities ?? [])];
                      next[actIdx] = { ...next[actIdx], name: e.target.value };
                      return { ...prev, pricing_details: { ...prev.pricing_details, activities: next } };
                    })
                  }
                  placeholder="Activity name (e.g. Scuba Diving, Dhow Cruise)"
                  className={inputClass}
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={activity.price || ""}
                  onChange={(e) =>
                    setForm((prev) => {
                      const next = [...(prev.pricing_details.activities ?? [])];
                      next[actIdx] = { ...next[actIdx], price: Math.max(0, Number(e.target.value) || 0) };
                      return { ...prev, pricing_details: { ...prev.pricing_details, activities: next } };
                    })
                  }
                  placeholder={`Price (${form.pricing_details.currency})`}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      title: "Delete Activity?",
                      message: `Are you sure you want to delete ${activity.name ? `"${activity.name}"` : "this activity"}?`,
                      onConfirm: () =>
                        setForm((prev) => ({
                          ...prev,
                          pricing_details: {
                            ...prev.pricing_details,
                            activities: (prev.pricing_details.activities ?? []).filter((_, i) => i !== actIdx),
                          },
                        })),
                    })
                  }
                  title="Remove activity"
                  className="inline-flex items-center justify-center transition hover:opacity-85"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/actions/delete-icon.png" alt="" className="h-7 w-7 object-contain" />
                </button>
              </div>
            ))}
            <div className="flex justify-end pt-1">
              <span className="rounded-full bg-violet-600 px-3 py-1 text-xs font-bold text-white shadow-2xs tabular-nums">
                Activities Total: {form.pricing_details.currency} {quotation.activitiesTotal.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Profit, GST & KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <label className={labelClass}>Profit ({form.pricing_details.currency})</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={form.pricing_details.profit ?? ""}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                pricing_details: {
                  ...prev.pricing_details,
                  profit: Math.max(0, Number(e.target.value) || 0),
                },
              }))
            }
            placeholder="0"
            className={inputClass}
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <label className={labelClass}>GST / Tax (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={form.pricing_details.tax_percent}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                pricing_details: {
                  ...prev.pricing_details,
                  tax_percent: Math.max(0, Number(e.target.value) || 0),
                },
              }))
            }
            className={inputClass}
          />
        </div>

        <div className="flex flex-col justify-center rounded-xl bg-gradient-to-br from-[#081F3A] to-[#134272] px-4 py-3 text-white shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">Before GST</span>
          <span className="mt-0.5 text-xl font-extrabold tabular-nums">
            {form.pricing_details.currency} {quotation.subtotal.toFixed(2)}
          </span>
        </div>

        <div className="flex flex-col justify-center rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] px-4 py-3 text-white shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-100">After GST</span>
          <span className="mt-0.5 text-xl font-extrabold tabular-nums">
            {form.pricing_details.currency} {quotation.total.toFixed(2)}
          </span>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#081F3A]">Quotation Summary</h4>
        </div>
        <div className="p-4">
          <ItineraryQuotationSummary form={form} />
        </div>
      </section>

      {/* Company Bank Account Details */}
      <div className="rounded-xl border border-emerald-200/80 border-l-4 border-l-emerald-500 bg-emerald-50/25 p-4 sm:p-5 shadow-2xs space-y-3">
        <h4 className="border-b border-emerald-200/60 pb-2 text-xs font-bold uppercase tracking-wider text-emerald-950">
          Company Bank Account Details
        </h4>
        {(() => {
          const bank = getItineraryBankDetails(form);
          const updateBank = (patch: Partial<typeof bank>) =>
            setForm((prev) => ({
              ...prev,
              pricing_details: {
                ...prev.pricing_details,
                bank_details: {
                  ...getItineraryBankDetails(prev),
                  ...patch,
                },
              },
            }));
          const bankRows: { key: keyof typeof bank; label: string; bold?: boolean }[] = [
            { key: "beneficiary_name", label: "Beneficiary Name" },
            { key: "bank_name", label: "Bank Name" },
            { key: "account_no", label: "Account No", bold: true },
            { key: "ifsc_code", label: "IFSC Code" },
            { key: "currency", label: "Currency" },
            { key: "branch_address", label: "Branch Address" },
          ];
          return (
            <div className="overflow-x-auto bg-white">
              <table className="w-full border-collapse border border-slate-800 text-xs sm:text-sm">
                <tbody>
                  {bankRows.map((row) => (
                    <tr key={row.key}>
                      <th
                        scope="row"
                        className="w-2/5 border border-slate-800 px-3 py-2 text-left font-bold text-[#1e4e79]"
                      >
                        {row.label}
                      </th>
                      <td className="border border-slate-800 p-1">
                        <input
                          type="text"
                          aria-label={row.label}
                          value={bank[row.key]}
                          onChange={(e) => updateBank({ [row.key]: e.target.value })}
                          className={`w-full rounded px-2 py-1.5 text-xs sm:text-sm focus:bg-emerald-50/40 focus:outline-none ${
                            row.bold ? "font-bold text-[#1e4e79]" : "text-slate-800"
                          }`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  )
}

{/* PACKAGE INFO */ }
{
  currentStep === 5 && (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 border-l-4 border-l-[#6D28D9] bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-5 py-4 text-[#081F3A] shadow-xs">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/steps/package-icon.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg text-[#081F3A]">
              Step 5: Package Info &amp; Terms
            </h3>
            <p className="text-xs text-slate-600">
              Manage highlights, inclusions, exclusions, special advisories, and company policies.
            </p>
          </div>
        </div>
      </div>

      {/* Highlights & Special Notes */}
      <div className="rounded-xl border border-sky-200/80 border-l-4 border-l-sky-500 bg-sky-50/25 p-4 sm:p-5 shadow-2xs grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Package Highlights</label>
          <textarea
            rows={3}
            value={form.package_info.highlights}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                package_info: { ...prev.package_info, highlights: e.target.value },
              }))
            }
            placeholder="Key highlights of the trip..."
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Special Notes</label>
          <textarea
            rows={3}
            value={form.package_info.special_notes}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                package_info: { ...prev.package_info, special_notes: e.target.value },
              }))
            }
            placeholder="Visa requirements, dress code, weather advisory..."
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Inclusions */}
        <div className="rounded-xl border border-emerald-200/80 border-l-4 border-l-emerald-500 bg-emerald-50/25 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-950">Inclusions</span>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  package_info: {
                    ...prev.package_info,
                    inclusions: [...prev.package_info.inclusions, ""],
                  },
                }))
              }
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:bg-emerald-700"
            >
              <Plus size={12} /> Add Inclusion
            </button>
          </div>
          <div className="space-y-2">
            {form.package_info.inclusions.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-white p-1.5 shadow-2xs">
                <input
                  type="text"
                  value={item}
                  onChange={(e) =>
                    setForm((prev) => ({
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
                    setConfirmAction({
                      title: "Delete Inclusion?",
                      message: "Are you sure you want to delete this inclusion item?",
                      onConfirm: () =>
                        setForm((prev) => ({
                          ...prev,
                          package_info: {
                            ...prev.package_info,
                            inclusions: prev.package_info.inclusions.filter((_, i) => i !== idx),
                          },
                        })),
                    })
                  }
                  className="inline-flex shrink-0 items-center justify-center pr-1 transition hover:opacity-85"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/actions/delete-icon.png" alt="" className="h-7 w-7 object-contain" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Exclusions */}
        <div className="rounded-xl border border-rose-200/80 border-l-4 border-l-rose-500 bg-rose-50/25 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-rose-200/60 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-950">Exclusions</span>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  package_info: {
                    ...prev.package_info,
                    exclusions: [...prev.package_info.exclusions, ""],
                  },
                }))
              }
              className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:bg-rose-700"
            >
              <Plus size={12} /> Add Exclusion
            </button>
          </div>
          <div className="space-y-2">
            {form.package_info.exclusions.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 rounded-lg border border-rose-100 bg-white p-1.5 shadow-2xs">
                <input
                  type="text"
                  value={item}
                  onChange={(e) =>
                    setForm((prev) => ({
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
                    setConfirmAction({
                      title: "Delete Exclusion?",
                      message: "Are you sure you want to delete this exclusion item?",
                      onConfirm: () =>
                        setForm((prev) => ({
                          ...prev,
                          package_info: {
                            ...prev.package_info,
                            exclusions: prev.package_info.exclusions.filter((_, i) => i !== idx),
                          },
                        })),
                    })
                  }
                  className="inline-flex shrink-0 items-center justify-center pr-1 transition hover:opacity-85"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/actions/delete-icon.png" alt="" className="h-7 w-7 object-contain" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Terms & Cancellation */}
      <div className="rounded-xl border border-slate-300/80 border-l-4 border-l-[#081F3A] bg-slate-50/50 p-4 sm:p-5 shadow-2xs space-y-4">
        <h4 className="border-b border-slate-200 pb-2 text-xs font-bold uppercase tracking-wider text-[#081F3A]">
          Terms &amp; Cancellation Policies
        </h4>
        <div>
          <label className={labelClass}>Terms &amp; Conditions</label>
          <textarea
            rows={4}
            value={form.terms_info.terms_conditions}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                terms_info: { ...prev.terms_info, terms_conditions: e.target.value },
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Cancellation Policy</label>
            <textarea
              rows={4}
              value={form.terms_info.cancellation_policy}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  terms_info: { ...prev.terms_info, cancellation_policy: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Booking &amp; Payment Policy</label>
            <textarea
              rows={4}
              value={form.terms_info.booking_policy}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  terms_info: { ...prev.terms_info, booking_policy: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

{/* PREVIEW */ }
{
  currentStep === 6 && (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 border-l-4 border-l-[#6D28D9] bg-gradient-to-r from-violet-50/70 via-white to-sky-50/70 px-5 py-4 text-[#081F3A] shadow-xs print:hidden">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/steps/preview-icon.png" alt="" className="h-9 w-9 shrink-0 object-contain" />
          <div>
            <h3 className="text-base font-bold tracking-tight sm:text-lg text-[#081F3A]">
              Step 6: Itinerary Preview &amp; Finalize
            </h3>
            <p className="text-xs text-slate-600">
              Customize the cover background, review details, save, or export the client-ready PDF.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => goToStep(1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            <Pencil size={14} /> Edit
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveItinerary("FINAL")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 size={15} />
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={openPdfPreview}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-violet-800"
          >
            <Printer size={15} /> Download PDF
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {selectedLead && <ItineraryLeadDetails lead={selectedLead} />}
        <StepSixPagePreview
          form={form}
          advisorName={selectedAdvisor?.name ?? null}
          onChangeForm={(updater) => setForm(updater)}
          onJumpToStep={goToStep}
          onUploadCover={handleCoverImageUpload}
        />
      </div>
    </div>
  )
}

{/* Step Navigation Footer */ }
<div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 print:hidden">
  <button
    type="button"
    disabled={currentStep === 1}
    onClick={() => goToStep(Math.max(1, currentStep - 1))}
    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
  >
    <ChevronLeft size={16} /> Previous
  </button>

  <div className="flex items-center gap-2.5">
    {currentStep < ITINERARY_STEPS.length ? (
      <button
        type="button"
        onClick={() => goToStep(Math.min(ITINERARY_STEPS.length, currentStep + 1))}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-violet-800"
      >
        Next <ChevronRight size={16} />
      </button>
    ) : (
      <button
        type="button"
        disabled={saving}
        onClick={() => saveItinerary("FINAL")}
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        <CheckCircle2 size={16} />
        {saving ? "Saving..." : "Save Itinerary"}
      </button>
    )}
  </div>
</div>
      </div >

  { showPdfModal && (
    <div hidden ref={printContent}>
      <ItineraryPrintDocument form={form} advisorName={selectedAdvisor?.name ?? null} />
    </div>
  )}
{
  showPdfModal && createPortal(
    <div className="fixed inset-0 z-[100] grid grid-rows-[minmax(0,1fr)] place-items-center bg-slate-950/65 p-3 sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="itinerary-preview-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") setShowPdfModal(false);
        }}
        className="flex max-h-full min-h-0 w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-[#303134] shadow-2xl"
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <h3 id="itinerary-preview-title" className="min-w-0 break-words text-base font-bold text-[#081F3A]">
              PDF Preview
            </h3>
            <select
              aria-label="Cover background image"
              value={
                ["/images/cover-goa-hd.jpg", "/images/cover-skyline-hd.jpg", "/ooty.jpg.jpg", ""].includes(form.package_info.cover_image ?? "")
                  ? (form.package_info.cover_image ?? "")
                  : "CUSTOM"
              }
              onChange={(e) => {
                if (e.target.value === "CUSTOM") return;
                const theme = e.target.value === "/ooty.jpg.jpg" ? "dark" : "light";
                setForm((prev) => ({
                  ...prev,
                  package_info: {
                    ...prev.package_info,
                    cover_image: e.target.value,
                    cover_text_theme: theme,
                  },
                }));
              }}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="/images/cover-goa-hd.jpg">Bg: Goa Beach (HD)</option>
              <option value="/images/cover-skyline-hd.jpg">Bg: City Skyline (HD)</option>
              <option value="/ooty.jpg.jpg">Bg: Hills / Ooty</option>
              <option value="">Bg: Dark Navy</option>
              {!["/images/cover-goa-hd.jpg", "/images/cover-skyline-hd.jpg", "/ooty.jpg.jpg", ""].includes(form.package_info.cover_image ?? "") && (
                <option value="CUSTOM">Bg: Custom Uploaded</option>
              )}
            </select>
            <select
              aria-label="Cover text color"
              value={form.package_info.cover_text_theme ?? "light"}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  package_info: {
                    ...prev.package_info,
                    cover_text_theme: e.target.value as CoverTextColor,
                  },
                }))
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {COVER_TEXT_COLORS.map((c) => (
                <option key={c.id} value={c.id}>
                  Text: {c.label}
                </option>
              ))}
            </select>
            <label className="cursor-pointer rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100">
              Change Bg
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverImageUpload}
                className="hidden"
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={Boolean(form.package_info.show_feedback_page)}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    package_info: {
                      ...prev.package_info,
                      show_feedback_page: e.target.checked,
                    },
                  }))
                }
                className="h-3.5 w-3.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
              />
              Feedback Page
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowPdfModal(false);
                goToStep(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => saveItinerary("FINAL")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 size={15} /> {saving ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              disabled={!pdfReady}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
            >
              <Printer size={15} /> Download PDF
            </button>
            <button
              type="button"
              autoFocus
              aria-label="Close preview"
              onClick={() => setShowPdfModal(false)}
              className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="min-h-0 overflow-auto overscroll-contain p-3 sm:p-6">
          <style>{itineraryPaperStyles}</style>
          {!pdfReady && <p role="status" className="p-3 text-white">{pdfError || "Preparing preview…"}</p>}
          <div ref={previewPages} className="itinerary-preview-pages" />
        </div>
      </section>
    </div>,
    document.body,
  )
}
<ConfirmDialog
  open={Boolean(confirmAction)}
  title={confirmAction?.title}
  message={confirmAction?.message}
  onCancel={() => setConfirmAction(null)}
  onConfirm={() => {
    confirmAction?.onConfirm();
    setConfirmAction(null);
  }}
/>
    </div >
  );
}

function formatTourDateDisplay(value: string): string {
  if (!value) return "TBD";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return value;
}

function ItineraryPreviewDocument({
  form,
  advisorName,
}: {
  form: ItineraryFormState;
  advisorName: string | null;
}) {
  const packageTitle =
    form.title || (form.destination ? `${form.destination} Tour Package` : "Travel Itinerary");
  const welcomeText = (form.welcome_message || "").replace(
    /Neo Aspire Journeys/gi,
    "Aspire Holidays"
  );
  const startDateDisplay = formatTourDateDisplay(form.travel_date);
  const endDateDisplay = form.trip_details.end_date
    ? formatTourDateDisplay(form.trip_details.end_date)
    : "";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 text-[#1e3a6e] print:rounded-none print:border-0 print:p-0">
      {/* Top Corporate Header (Image 1 & 2) */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#1e3a6e] pb-3">
        <div className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/aspire-holidays-logo.png"
            alt="Aspire Holidays"
            className="h-14 w-auto object-contain"
          />
        </div>
        <div className="text-left sm:text-right text-[11px] leading-[1.45] text-[#4a6b1d]">
          <p>Domestic &amp; International Tours</p>
          <p>Corporate, Family &amp; Honeymoon Tours</p>
          <p>Group &amp; Adventure Trips</p>
          <p>Ticketing, Passport &amp; Visa Services</p>
          <p>
            <strong className="font-bold">Follow-up contact:</strong>{" "}
            {advisorName || "Travel Advisor"}
          </p>
        </div>
      </div>

      {/* Welcome Message & Tour Metadata (Image 1 & 2) */}
      <div className="space-y-3 pt-4 text-xs sm:text-[13px]">
        {welcomeText && (
          <p className="leading-relaxed text-[#1e3a6e]">{welcomeText}</p>
        )}

        <div className="space-y-1 text-[#1e3a6e]">
          <p>
            <strong className="font-bold">Plan:</strong> {packageTitle}
          </p>
          <p>
            <strong className="font-bold">Prepared for:</strong>{" "}
            {form.customer_name || "Guest"}
          </p>
          <p>
            <strong className="font-bold">Tour dates:</strong> {startDateDisplay}
            {endDateDisplay ? ` to ${endDateDisplay}` : ""}
          </p>
          <p>
            <strong className="font-bold">Duration:</strong> {form.trip_details.nights} Nights and{" "}
            {form.trip_details.days_count} Days
          </p>
        </div>
      </div>

      {/* Destination & Day-wise Table (Image 1 & 2) */}
      <div className="mt-4 overflow-hidden border border-[#3b5278]">
        <div className="border-b border-[#3b5278] py-1.5 text-center text-sm font-bold uppercase tracking-wide text-[#1e3a6e]">
          {(form.destination || "TOUR ITINERARY").toUpperCase()}
        </div>
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#3b5278] text-[#1e3a6e]">
              <th className="w-16 border-r border-[#3b5278] px-3 py-1.5 text-center font-bold">
                Day
              </th>
              <th className="px-3 py-1.5 text-center font-bold">Place &amp; stay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#3b5278]">
            {form.days.map((day, idx) => {
              const transportSentence = getDayTransportSentence(day);
              const hotelSentence = getDayHotelSentence(day);
              const cleanTitle = (day.title || "Sightseeing & Leisure").replace(
                new RegExp(`^Day\\s*${idx + 1}\\s*:?\\s*`, "i"),
                ""
              );
              const mealText = [day.meal_plan, day.meals].filter(Boolean).join(" · ");

              return (
                <tr key={idx} className="break-inside-avoid align-top">
                  <td className="border-r border-[#3b5278] px-3 py-2.5 text-center font-bold text-[#1e3a6e]">
                    {String(idx + 1).padStart(2, "0")}
                  </td>
                  <td className="space-y-1 px-3 py-2.5 text-[#1e3a6e]">
                    <p className="font-bold">
                      Day {idx + 1}: {cleanTitle || "Sightseeing & Leisure"}
                    </p>
                    {mealText && (
                      <p>
                        <strong className="font-bold">Meals:</strong> {mealText}
                      </p>
                    )}
                    {day.intro && <p>{day.intro}</p>}
                    {day.notes && (
                      <ul className="list-disc space-y-0.5 pl-4 leading-relaxed">
                        {day.notes
                          .split(/\r?\n/)
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .map((line, index) => (
                            <li key={index}>{line.replace(/^[•*-]\s+/, "")}</li>
                          ))}
                      </ul>
                    )}
                    {day.closing && <p>{day.closing}</p>}
                    {transportSentence && (
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {transportSentence}
                      </p>
                    )}
                    {hotelSentence && (
                      <p className="whitespace-pre-wrap leading-relaxed">
                        <strong className="font-bold">Stay:</strong> {hotelSentence}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quotation Summary (Image 2) */}
      <section className="break-inside-avoid mt-5">
        <h5 className="mb-2 text-sm font-bold text-slate-900">Quotation Summary</h5>
        <ItineraryQuotationSummary form={form} />
      </section>

      {/* Inclusions, Exclusions, Terms & Cancellation (Image 2) */}
      <div className="mt-5 space-y-4 text-xs text-slate-900">
        {form.package_info.inclusions.filter(Boolean).length > 0 && (
          <div className="break-inside-avoid">
            <p className="font-bold mb-1">Package inclusions</p>
            <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
              {form.package_info.inclusions.filter(Boolean).map((inc, i) => (
                <li key={i}>{inc}</li>
              ))}
            </ul>
          </div>
        )}

        {form.package_info.exclusions.filter(Boolean).length > 0 && (
          <div className="break-inside-avoid">
            <p className="font-bold mb-1">Package exclusions</p>
            <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
              {form.package_info.exclusions.filter(Boolean).map((exc, i) => (
                <li key={i}>{exc}</li>
              ))}
            </ul>
          </div>
        )}

        {form.terms_info.terms_conditions && (
          <div className="break-inside-avoid">
            <p className="font-bold mb-1">Terms &amp; conditions</p>
            <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">
              {form.terms_info.terms_conditions}
            </p>
          </div>
        )}

        {form.terms_info.cancellation_policy && (
          <div className="break-inside-avoid">
            <p className="font-bold mb-1">Cancellation policy</p>
            <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">
              {form.terms_info.cancellation_policy}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Address & Contact Footer (Image 3) */}
      <footer className="break-inside-avoid mt-6 border-t border-slate-700 pt-3 text-center text-xs leading-relaxed text-slate-900">
        <p>No.397, Nagammai Building, Dr. Nanjappa Road, Coimbatore – 641018</p>
        <p>
          <strong className="font-bold">Phone:</strong> 0422 420 6066{" "}
          <strong className="font-bold">Mob:</strong> 93622 - 66666
        </p>
        <p>
          <strong className="font-bold">E - Mail:</strong> info@aspireholidays.in{" "}
          <strong className="font-bold">Web:</strong> www.aspireholidays.in
        </p>
      </footer>
    </div>
  );
}
