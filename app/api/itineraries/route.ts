import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import type { Prisma } from "@prisma/client";
import { decrypt } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { readItineraryCustomerForSave } from "@/app/lib/itineraryCustomer";

function getLeadScopeForRole(role: string, userId: string): Prisma.LeadWhereInput {
  switch (role) {
    case "ADMIN":
    case "SUB_ADMIN":
    case "MANAGER":
      return {};
    case "TEAM_LEADER":
    case "LEADS_ALLOCATOR":
      return { team_leader_id: userId };
    default:
      return { employee_id: userId };
  }
}

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const session = await decrypt(sessionCookie);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get("lead_id") || undefined;
    const includeMeta = searchParams.get("meta") === "1";

    const leadScope = getLeadScopeForRole(session.role, session.id);
    const itineraryScope: Prisma.ItineraryWhereInput = {
      OR: [
        { lead_id: null, owner_id: session.id },
        { lead: { is: leadScope } },
      ],
    };

    const itineraries = await prisma.itinerary.findMany({
      where: {
        ...itineraryScope,
        ...(leadId ? { lead_id: leadId } : {}),
      },
      orderBy: { updated_at: "desc" },
      include: {
        lead: {
          select: {
            id: true,
            lead_number: true,
            customer_name: true,
            destination: true,
            travel_date: true,
          },
        },
        advisor: {
          select: {
            id: true,
            name: true,
            employee_id: true,
          },
        },
      },
    });

    if (!includeMeta) {
      return NextResponse.json({ itineraries });
    }

    const [leads, advisors] = await Promise.all([
      prisma.lead.findMany({
        where: leadScope,
        orderBy: { updated_at: "desc" },
        take: 250,
        select: {
          id: true,
          lead_number: true,
          customer_name: true,
          phone: true,
          whatsapp: true,
          email: true,
          customer_location: true,
          destination: true,
          destination_type: true,
          departure_city: true,
          travel_date: true,
          adults: true,
          children: true,
          child_ages: true,
          group_type: true,
          employee_id: true,
        },
      }),
      prisma.user.findMany({
        where: { active: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          employee_id: true,
          role: true,
        },
      }),
    ]);

    return NextResponse.json({ itineraries, leads, advisors });
  } catch (error) {
    console.error("Error fetching itineraries:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const session = await decrypt(sessionCookie);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const leadId = typeof body.lead_id === "string" && body.lead_id.trim() ? body.lead_id.trim() : null;
    const advisorId = typeof body.advisor_id === "string" && body.advisor_id.trim() ? body.advisor_id.trim() : null;
    const customerName = String(body.customer_name ?? "").trim();
    const destination = String(body.destination ?? "").trim();
    const rawTitle = String(body.title ?? "").trim();
    const title = rawTitle || (destination ? `${destination} Tour Package` : `${customerName} Itinerary`);
    const travelDate = String(body.travel_date ?? "").trim() || null;
    const status = body.status === "FINAL" ? "FINAL" : "DRAFT";
    const pageMode =
      body.page_mode === "COMPACT" || body.page_mode === "DETAILED"
        ? body.page_mode
        : "AUTO";
    const welcomeMessage = typeof body.welcome_message === "string" ? body.welcome_message : null;

    if (!leadId && !customerName) {
      return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
    }
    if (!destination && status === "FINAL") {
      return NextResponse.json({ error: "Destination is required to finalize an itinerary." }, { status: 400 });
    }

    const leadScope = getLeadScopeForRole(session.role, session.id);
    const days = Array.isArray(body.days) && body.days.length > 0
      ? body.days.slice(0, 60)
      : [{ title: "", notes: "" }];

    const created = await prisma.$transaction(async (tx) => {
      const customer = leadId ? await readItineraryCustomerForSave(tx, leadId, leadScope) : null;
      if (leadId && !customer) return null;

      return tx.itinerary.create({
        data: {
          title: title.slice(0, 191),
          customer_name: customer?.customer_name ?? customerName.slice(0, 191),
          destination: (destination || "TBD").slice(0, 191),
          travel_date: travelDate ? travelDate.slice(0, 191) : null,
          status,
          page_mode: pageMode,
          welcome_message: welcomeMessage,
          customer_details: customer?.customer_details ?? body.customer_details ?? undefined,
          trip_details: body.trip_details ?? undefined,
          transport_details: body.transport_details ?? undefined,
          days,
          pricing_details: body.pricing_details ?? undefined,
          package_info: body.package_info ?? undefined,
          terms_info: body.terms_info ?? undefined,
          lead_id: leadId,
          owner_id: session.id,
          advisor_id: advisorId,
        },
        include: {
          lead: {
            select: {
              id: true,
              lead_number: true,
              customer_name: true,
              destination: true,
              travel_date: true,
            },
          },
          advisor: {
            select: {
              id: true,
              name: true,
              employee_id: true,
            },
          },
        },
      });
    });
    if (!created) {
      return NextResponse.json({ error: "Lead not found or not accessible." }, { status: 404 });
    }

    if (leadId) {
      await prisma.leadActivity.create({
        data: {
          lead_id: leadId,
          user_id: session.id,
          action: status === "FINAL" ? "ITINERARY_CREATED" : "ITINERARY_DRAFT_SAVED",
          new_value: created.title,
        },
      }).catch((err) => console.error("Failed to log itinerary activity:", err));
    }

    return NextResponse.json({ itinerary: created }, { status: 201 });
  } catch (error) {
    console.error("Error creating itinerary:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
