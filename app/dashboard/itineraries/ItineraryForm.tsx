"use client";

import { useActionState, useRef, useState } from "react";
import { saveItinerary } from "./actions";

export type TripDay = { title: string; notes: string };
export type TripDetails = {
  title: string;
  customer_name: string;
  destination: string;
  travel_date: string | null;
};

const fieldClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal text-slate-900";

export default function ItineraryForm({ id, leadId, trip, days }: {
  id: string | null;
  leadId: string | null;
  trip: TripDetails;
  days: TripDay[];
}) {
  const [error, action, pending] = useActionState(saveItinerary.bind(null, id, leadId), "");
  const [details, setDetails] = useState(trip);
  const [dayRows, setDayRows] = useState(days.map((day, key) => ({ ...day, key })));
  const nextKey = useRef(days.length);

  function addDay() {
    const key = nextKey.current++;
    setDayRows((rows) => [...rows, { key, title: "", notes: "" }]);
  }

  function updateDay(key: number, field: keyof TripDay, value: string) {
    setDayRows((rows) => rows.map((row) => row.key === key ? { ...row, [field]: value } : row));
  }

  return (
    <form action={action} className="space-y-5">
      <fieldset disabled={pending} className="space-y-5">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          {([
            ["title", "Itinerary title"],
            ["customer_name", "Customer name"],
            ["destination", "Destination"],
            ["travel_date", "Travel date"],
          ] as const).map(([name, label]) => (
            <label key={name} className="text-sm font-semibold text-slate-700">
              {label}
              <input name={name} value={details[name] ?? ""} onChange={(event) => setDetails({ ...details, [name]: event.target.value })} maxLength={191} required={name !== "travel_date"} className={fieldClass} />
            </label>
          ))}
        </div>
        <section className="space-y-3" aria-labelledby="daily-plan">
          <div className="flex items-center justify-between">
            <h2 id="daily-plan" className="text-lg font-semibold">Daily plan</h2>
            <button type="button" onClick={addDay} disabled={dayRows.length >= 60} className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-[#23528e] disabled:opacity-50">Add day</button>
          </div>
          {dayRows.map((day, index) => (
            <article key={day.key} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Day {index + 1}</h3>
                <button type="button" onClick={() => setDayRows((rows) => rows.filter((row) => row.key !== day.key))} disabled={dayRows.length === 1} aria-label={`Remove day ${index + 1}`} className="text-sm font-medium text-red-700 disabled:hidden">Remove</button>
              </div>
              <label className="block text-sm font-semibold text-slate-700">
                Day title
                <input name="day_title" value={day.title} onChange={(event) => updateDay(day.key, "title", event.target.value)} maxLength={191} className={fieldClass} />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Activities and arrangements
                <textarea name="day_notes" value={day.notes} onChange={(event) => updateDay(day.key, "notes", event.target.value)} maxLength={4000} rows={3} className={fieldClass} />
              </label>
            </article>
          ))}
        </section>
      </fieldset>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      <button disabled={pending} className="rounded-lg bg-[#23528e] px-4 py-2 font-semibold text-white disabled:opacity-50">
        {pending ? "Saving…" : "Save itinerary"}
      </button>
    </form>
  );
}
