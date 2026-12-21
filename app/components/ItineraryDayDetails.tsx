"use client";

import {
  getDayHotelSentence,
  getDayHotelStay,
  getDayTransportSentence,
  type DayHotelStay,
  type DayTransport,
  type ItineraryDay,
} from "@/app/lib/itinerary";
import { HOTEL_SUGGESTIONS } from "@/app/lib/itinerarySuggestions";

export default function ItineraryDayDetails({
  day, id, update, inputClass, labelClass, hotelOptionsId, placeOptionsId, canIncludeHotel,
}: {
  day: ItineraryDay;
  id: string;
  update: (patch: Partial<ItineraryDay>) => void;
  inputClass: string;
  labelClass: string;
  hotelOptionsId: string;
  placeOptionsId: string;
  canIncludeHotel: boolean;
}) {
  const transport: DayTransport = day.transport ?? {
    start: "", stops: [], end: "", distance_km: null, sentence: day.transport_note || undefined,
  };
  const stay = getDayHotelStay(day);
  const setTransport = (patch: Partial<DayTransport>) => update({ transport: { ...transport, ...patch } });
  const setStay = (patch: Partial<DayHotelStay>) => update({ hotel_stay: { ...stay, ...patch } });

  return (
    <>
      <fieldset className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 md:col-span-3">
        <legend className="px-1 text-sm font-semibold text-slate-800">Day Transport &amp; Transfers</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label>
            <span className={labelClass}>Starting Place</span>
            <input className={inputClass} list={placeOptionsId} value={transport.start}
              onChange={(event) => setTransport({ start: event.target.value })} placeholder="e.g. Chennai" />
          </label>
          <label>
            <span className={labelClass}>Ending Place</span>
            <input className={inputClass} list={placeOptionsId} value={transport.end}
              onChange={(event) => setTransport({ end: event.target.value })} placeholder="e.g. Pondicherry" />
          </label>
          <label>
            <span className={labelClass}>Approximate Distance (km)</span>
            <input className={inputClass} type="number" min={0} step="any" value={transport.distance_km ?? ""}
              onChange={(event) => setTransport({ distance_km: event.target.value === "" ? null : Math.max(0, Number(event.target.value)) })} />
          </label>
        </div>
        <div className="space-y-2">
          {transport.stops.map((stop, index) => (
            <div className="flex items-end gap-2" key={index}>
              <label className="min-w-0 flex-1">
                <span className={labelClass}>Stop {index + 1}</span>
                <input className={inputClass} list={placeOptionsId} value={stop}
                  onChange={(event) => setTransport({ stops: transport.stops.map((value, i) => i === index ? event.target.value : value) })} />
              </label>
              <button type="button" className="mb-2 text-sm text-red-700" aria-label={`Remove stop ${index + 1}`}
                onClick={() => setTransport({ stops: transport.stops.filter((_, i) => i !== index) })}>Remove</button>
            </div>
          ))}
          <button type="button" className="text-sm font-semibold text-violet-800 hover:underline"
            onClick={() => setTransport({ stops: [...transport.stops, ""] })}>Add Stop</button>
        </div>
        <label htmlFor={`${id}-transport-sentence`} className={labelClass}>Transport Sentence</label>
        <textarea id={`${id}-transport-sentence`} className={inputClass} rows={2}
          value={getDayTransportSentence(day)}
          onChange={(event) => setTransport({ sentence: event.target.value })} />
        {transport.sentence !== undefined && (
          <button type="button" className="text-sm font-semibold text-violet-800 hover:underline"
            onClick={() => setTransport({ sentence: undefined })}>Use Generated Transport Sentence</button>
        )}
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 md:col-span-3">
        <legend className="px-1 text-sm font-semibold text-slate-800">Hotel Stay</legend>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={stay.enabled} disabled={!stay.enabled && !canIncludeHotel}
            onChange={(event) => setStay({ enabled: event.target.checked })} />
          Include hotel stay
        </label>
        {!canIncludeHotel && <p className="text-xs text-slate-600">Set the quotation currency to INR to add a hotel stay.</p>}
        {stay.enabled && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                <span className={labelClass}>Hotel Name / Overnight Stay</span>
                <input className={inputClass} list={hotelOptionsId} value={day.hotel ?? ""}
                  onChange={(event) => {
                    const name = event.target.value;
                    const city = HOTEL_SUGGESTIONS.find((hotel) => hotel.name === name)?.city;
                    update({ hotel: name, hotel_stay: { ...stay, location: city ?? stay.location } });
                  }} />
              </label>
              <label>
                <span className={labelClass}>Hotel Location</span>
                <input className={inputClass} list={placeOptionsId} value={stay.location}
                  onChange={(event) => setStay({ location: event.target.value })} />
              </label>
              <label>
                <span className={labelClass}>Room Type</span>
                <input className={inputClass} value={stay.room_type}
                  onChange={(event) => setStay({ room_type: event.target.value })} placeholder="e.g. deluxe" />
              </label>
              {([["rooms", "Rooms"], ["nights", "Nights"], ["nightly_rate", "Rate per Room per Night (₹)"]] as const).map(([field, label]) => (
                <label key={field}>
                  <span className={labelClass}>{label}</span>
                  <input className={inputClass} type="number" min={0} step={field === "nightly_rate" ? "0.01" : 1}
                    value={stay[field] || ""}
                    onChange={(event) => {
                      const number = Math.max(0, Number(event.target.value) || 0);
                      setStay({ [field]: field === "nightly_rate" ? number : Math.floor(number) });
                    }} />
                </label>
              ))}
            </div>
            <label htmlFor={`${id}-hotel-sentence`} className={labelClass}>Hotel Sentence</label>
            <textarea id={`${id}-hotel-sentence`} className={inputClass} rows={2}
              value={getDayHotelSentence(day)}
              onChange={(event) => setStay({ sentence: event.target.value })} />
            {stay.sentence !== undefined && (
              <button type="button" className="text-sm font-semibold text-violet-800 hover:underline"
                onClick={() => setStay({ sentence: undefined })}>Use Generated Hotel Sentence</button>
            )}
          </>
        )}
      </fieldset>
    </>
  );
}
