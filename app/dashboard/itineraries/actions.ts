"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { getItineraryAccess, itineraryListUrl } from "./data";

export async function saveItinerary(
  id: string | null,
  leadId: string | null,
  _previousError: string,
  form: FormData,
) {
  const { ownerId, leadScope, itineraryScope } = await getItineraryAccess();
  const title = String(form.get("title") ?? "").trim();
  const customer_name = String(form.get("customer_name") ?? "").trim();
  const destination = String(form.get("destination") ?? "").trim();
  const travel_date = String(form.get("travel_date") ?? "").trim() || null;
  const headings = form.getAll("day_title");
  const notes = form.getAll("day_notes");
  const days = headings.map((heading, index) => ({
    title: String(heading).trim(),
    notes: String(notes[index] ?? "").trim(),
  }));

  if (!title || !customer_name || !destination) {
    return "Enter an itinerary title, customer name, and destination.";
  }
  if ([title, customer_name, destination, travel_date].some((value) => value && value.length > 191)) {
    return "Trip details must be 191 characters or fewer per field.";
  }
  if (!days.length || days.length > 60 || notes.length !== days.length ||
    days.some((day) => day.title.length > 191 || day.notes.length > 4000)) {
    return "Include 1–60 days, with up to 191 characters per day title and 4,000 per day plan.";
  }

  let savedId = id;
  try {
    const data = { title, customer_name, destination, travel_date, days };
    if (id) {
      const updated = await prisma.itinerary.updateMany({
        where: { id, ...itineraryScope },
        data,
      });
      if (!updated.count) return "This itinerary is no longer available.";
    } else {
      if (leadId && !await prisma.lead.findFirst({
        where: { id: leadId, ...leadScope },
        select: { id: true },
      })) {
        return "This lead is no longer available.";
      }
      const created = await prisma.itinerary.create({
        data: { ...data, lead_id: leadId, owner_id: ownerId },
        select: { id: true },
      });
      savedId = created.id;
    }
  } catch (error) {
    console.error("Could not save itinerary", error);
    return "Could not save the itinerary. Try again.";
  }

  revalidatePath("/dashboard/itineraries");
  const listUrl = itineraryListUrl(leadId);
  redirect(`${listUrl}${leadId ? "&" : "?"}id=${savedId}&saved=1`);
}
