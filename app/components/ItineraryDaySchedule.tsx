"use client";

import type { ItineraryDay } from "@/app/lib/itinerary";
import { appendDayActivities, applyDayTemplate, DAY_TEMPLATES, SIGHTSEEING } from "@/app/lib/itinerarySuggestions";

export default function ItineraryDaySchedule({
  day, update, inputClass, labelClass,
}: {
  day: ItineraryDay;
  update: (patch: Partial<ItineraryDay>) => void;
  inputClass: string;
  labelClass: string;
}) {
  return (
    <fieldset className="space-y-3 rounded-lg border border-slate-200 bg-white p-3 md:col-span-3">
      <legend className="px-1 text-sm font-semibold text-slate-800">Day Schedule &amp; Sightseeing</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={labelClass}>Apply Day Template</span>
          <select className={inputClass} value="" onChange={(event) => {
            const template = DAY_TEMPLATES.find((option) => option.id === event.target.value);
            if (template) update(applyDayTemplate(day, template));
          }}>
            <option value="">Choose arrival, transfer, or sightseeing</option>
            {DAY_TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.title}</option>)}
          </select>
        </label>
        <label>
          <span className={labelClass}>Add Sightseeing Stop</span>
          <select className={inputClass} value="" onChange={(event) => {
            if (event.target.value) update({ notes: appendDayActivities(day.notes, [event.target.value]) });
          }}>
            <option value="">Choose a place to add to this day</option>
            {Object.entries(SIGHTSEEING).map(([city, places]) => (
              <optgroup key={city} label={city}>
                {places.map((place) => {
                  const activity = place === "Jal Mahal photo stop" ? "Stop at Jal Mahal for photos." : "Visit " + place + ".";
                  return <option key={place} value={activity} disabled={appendDayActivities(day.notes, [activity]) === day.notes}>{place}</option>;
                })}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className={labelClass}>Opening Line</span>
        <input className={inputClass} value={day.intro ?? ""} onChange={(event) => update({ intro: event.target.value })}
          placeholder="e.g. After breakfast, head out for local sightseeing." />
      </label>
      <label className="block">
        <span className={labelClass}>Activities in Travel Order</span>
        <p className="mb-1 text-xs text-slate-500">Each line becomes a bullet in the itinerary. Edit or reorder the text here.</p>
        <textarea rows={4} className={inputClass} value={day.notes} onChange={(event) => update({ notes: event.target.value })}
          placeholder="Select sightseeing above or enter one activity per line." />
      </label>
      <label className="block">
        <span className={labelClass}>Closing Line</span>
        <input className={inputClass} value={day.closing ?? ""} onChange={(event) => update({ closing: event.target.value })}
          placeholder="e.g. Return to the hotel in the evening." />
      </label>
    </fieldset>
  );
}
