import { isValidPhone } from "@/app/lib/phone";
import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { cookies } from "next/headers";
import { decrypt } from "@/app/lib/auth";
import { sendPushNotification } from "@/app/lib/push";
import { isValidLeadStatus } from "@/app/lib/leadStatus";
import { itineraryCustomerFromLead } from "@/app/lib/itineraryCustomer";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        branch: true,
        team_leader: true,
        employee: true,
        creator: true,
        activities: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
          orderBy: { created_at: "asc" },
        },
        remarks: {
          include: {
            user: true,
          },
          orderBy: { created_at: "desc" },
        }
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // Access control validation
    if ((session.role === "EMPLOYEE" || session.role === "FREELANCE") && lead.employee_id !== session.id) {
      return NextResponse.json({ error: "Forbidden: Not assigned to this lead" }, { status: 403 });
    }
    if (session.role === "TEAM_LEADER" && lead.team_leader_id !== session.id) {
      return NextResponse.json({ error: "Forbidden: Lead not assigned to your team" }, { status: 403 });
    }

    // Record TL_OPENED activity the first time a TEAM_LEADER or LEADS_ALLOCATOR opens the lead
    if (
      (session.role === "TEAM_LEADER" || session.role === "LEADS_ALLOCATOR") &&
      !lead.activities.some((a) => a.action === "TL_OPENED")
    ) {
      try {
        const openedActivity = await prisma.leadActivity.create({
          data: {
            lead_id: id,
            user_id: session.id as string,
            action: "TL_OPENED",
            new_value: (session.name as string) || (session.role as string),
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
        });
        lead.activities.push(openedActivity);
      } catch (e) {
        console.error("Failed to record TL_OPENED activity:", e);
      }
    }

    const { sanitizeLeadForUser } = await import("@/app/lib/leadPrivacy");
    const sanitizedLead = sanitizeLeadForUser(lead, session as any) as any;
    const canViewTracking =
      session.role === "ADMIN" ||
      session.role === "SUB_ADMIN" ||
      session.role === "MANAGER" ||
      session.role === "TEAM_LEADER" ||
      session.role === "LEADS_ALLOCATOR";
    if (!canViewTracking) {
      delete sanitizedLead.activities;
      delete sanitizedLead.creator;
    }
    
    // Mark any unread remark notifications for this lead and user as read
    try {
      await prisma.notification.updateMany({
        where: {
          user_id: session.id,
          lead_id: id,
          event_type: { in: ["LEAD_REMARK", "LEAD_ASSIGNED"] },
          is_read: false
        },
        data: {
          is_read: true
        }
      });
    } catch (e) {
      console.error("Failed to mark notifications as read", e);
    }

    return NextResponse.json({ lead: sanitizedLead });
  } catch (error) {
    console.error("Error fetching lead:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;
    if (!sessionCookie) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    
    const session = await decrypt(sessionCookie);
    if (!session || (session.role !== "ADMIN" && session.role !== "SUB_ADMIN" && session.role !== "TEAM_LEADER" && session.role !== "EMPLOYEE" && session.role !== "FREELANCE")) {
      return NextResponse.json({ error: "Forbidden: Not authorized" }, { status: 403 });
    }

    const { id } = await params;
    
    // Check if lead exists
    const existingLead = await prisma.lead.findUnique({
      where: { id },
      include: { branch: true, team_leader: true, employee: true }
    });

    if (!existingLead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    const body = await request.json();
    const {
      client_name,
      contact_number,
      whatsapp_number,
      email,
      destination,
      destination_type,
      departure_city,
      customer_location,
      expected_travel_date,
      hotel_category,
      hotel_preference,
      season_type,
      vehicle_preference,
      pickup_location,
      drop_location,
      adults,
      children,
      group_type,
      lead_source,
      priority,
      status,
      branch_id,
      team_leader_id,
      employee_id: raw_employee_id,
      admin_remark,
      child_ages,
    } = body;

    if (status !== undefined && status !== null && status !== "" && !isValidLeadStatus(status)) {
      return NextResponse.json({ error: "Invalid lead status" }, { status: 400 });
    }

    let employee_id = raw_employee_id;
    if (employee_id === "ASSIGN_MYSELF") {
      employee_id = session.id;
    }

    const trimmedDestination = destination?.trim() || null;
    const trimmedDepartureCity = departure_city?.trim() || null;

    let final_branch_id = branch_id;
    let final_team_leader_id = team_leader_id || null;

    if (session.role === "TEAM_LEADER") {
      if (existingLead.team_leader_id && existingLead.team_leader_id !== session.id) {
        return NextResponse.json({ error: "Forbidden: You do not own this lead" }, { status: 403 });
      }
      final_branch_id = existingLead.branch_id;
      // final_team_leader_id = existingLead.team_leader_id; // Allow TL to reassign or unassign
    }

    if (session.role === "EMPLOYEE" || session.role === "FREELANCE") {
      if (existingLead.employee_id !== session.id) {
        return NextResponse.json({ error: "Forbidden: You are not assigned to this lead" }, { status: 403 });
      }
      // Employees cannot change assignments
      final_branch_id = existingLead.branch_id;
      final_team_leader_id = existingLead.team_leader_id;
      employee_id = existingLead.employee_id;
    }

    if (!client_name || !contact_number || !final_branch_id) {
      return NextResponse.json(
        { error: "Client name, contact number, and branch are required" },
        { status: 400 }
      );
    }

    if (contact_number !== existingLead.phone && !isValidPhone(contact_number)) {
      return NextResponse.json({ error: "Contact number must contain 10 to 20 digits" }, { status: 400 });
    }
    if (whatsapp_number !== existingLead.whatsapp && whatsapp_number != null && whatsapp_number !== "" && !isValidPhone(whatsapp_number)) {
      return NextResponse.json({ error: "WhatsApp number must contain 10 to 20 digits" }, { status: 400 });
    }

    // Validate relations
    const branch = await prisma.branch.findUnique({ where: { id: final_branch_id } });
    if (!branch || !branch.active) {
      return NextResponse.json({ error: "Invalid or inactive branch" }, { status: 400 });
    }
    let teamLeader = null;
    if (final_team_leader_id) {
      teamLeader = await prisma.user.findUnique({ where: { id: final_team_leader_id, role: "TEAM_LEADER", branch_id: final_branch_id } });
      if (!teamLeader || !teamLeader.active) {
        return NextResponse.json({ error: "Invalid Team Leader for selected branch" }, { status: 400 });
      }
    }
    if (employee_id && employee_id !== session.id) {
      const employee = await prisma.user.findUnique({ where: { id: employee_id, role: { in: ["EMPLOYEE", "FREELANCE"] }, branch_id: final_branch_id } });
      if (!employee || !employee.active) {
        return NextResponse.json({ error: "Invalid Employee for selected branch" }, { status: 400 });
      }
      if (session.role === "TEAM_LEADER" && employee.team_leader_id !== session.id) {
        return NextResponse.json({ error: "Forbidden: Employee does not belong to your team" }, { status: 403 });
      }
    }

    let final_employee_id = employee_id || null;
    if (existingLead.branch_id !== final_branch_id || existingLead.team_leader_id !== final_team_leader_id) {
      final_employee_id = null; // Clear employee if reassigned to new branch/TL
    }

    const updatedLead = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({
        where: { id },
        data: {
          customer_name: client_name,
          phone: contact_number,
          whatsapp: whatsapp_number || null,
          email: email || null,
          destination: trimmedDestination,
          destination_type: destination_type || null,
          departure_city: trimmedDepartureCity,
          customer_location: customer_location || null,
          travel_date: expected_travel_date || null,
          hotel_category: hotel_category?.trim() || null,
          hotel_preference: hotel_preference?.trim() || null,
          season_type: season_type?.trim() || null,
          vehicle_preference: vehicle_preference?.trim() || null,
          pickup_location: pickup_location?.trim() || null,
          drop_location: drop_location?.trim() || null,
          adults: parseInt(adults, 10),
          children: parseInt(children, 10),
          child_ages: Array.isArray(child_ages) ? child_ages : [],
          group_type: group_type || null,
          lead_source: lead_source || null,
          priority: priority || "MEDIUM",
          status: status || existingLead.status,
          branch_id: final_branch_id,
          team_leader_id: final_team_leader_id,
          employee_id: final_employee_id,
        }
      });

      await tx.itinerary.updateMany({
        where: { lead_id: lead.id },
        data: itineraryCustomerFromLead(lead),
      });

      // Log activities if changed
      if (status && status !== existingLead.status) {
        await tx.leadActivity.create({
          data: {
            lead_id: id,
            user_id: session.id as string,
            action: "STATUS_CHANGED",
            old_value: existingLead.status,
            new_value: status,
          }
        });
      }
      if (existingLead.branch_id !== final_branch_id) {
        await tx.leadActivity.create({
          data: {
            lead_id: id,
            user_id: session.id as string,
            action: "BRANCH_CHANGED",
            old_value: existingLead.branch?.branch_name || "Unassigned",
            new_value: branch.branch_name,
          }
        });
      }
      if (existingLead.team_leader_id !== final_team_leader_id) {
        await tx.leadActivity.create({
          data: {
            lead_id: id,
            user_id: session.id as string,
            action: existingLead.team_leader_id === null ? "TEAM_LEADER_ASSIGNED" : "TEAM_LEADER_CHANGED",
            old_value: existingLead.team_leader?.name || "Unassigned",
            new_value: teamLeader?.name || "Unassigned",
          }
        });
        if (final_team_leader_id) {
          await tx.notification.upsert({
            where: {
              external_task_id_event_type: {
                external_task_id: `${id}_TL`,
                event_type: "LEAD_ASSIGNED",
              },
            },
            update: {
              user_id: final_team_leader_id,
              employee_id: final_team_leader_id,
              title: "New Lead Assigned to Team",
              message: `New lead assigned: ${client_name}\nLead No: ${existingLead.lead_number}\nDestination: ${trimmedDestination || "N/A"}\nTravel Date: ${expected_travel_date || "N/A"}`,
              is_read: false,
            },
            create: {
              user_id: final_team_leader_id,
              employee_id: final_team_leader_id,
              event_type: "LEAD_ASSIGNED",
              external_task_id: `${id}_TL`,
              title: "New Lead Assigned to Team",
              message: `New lead assigned: ${client_name}\nLead No: ${existingLead.lead_number}\nDestination: ${trimmedDestination || "N/A"}\nTravel Date: ${expected_travel_date || "N/A"}`,
              lead_id: id,
              is_read: false,
            },
          });

          sendPushNotification(final_team_leader_id, {
            title: "Aspire CRM - Team Lead Assigned",
            body: `${existingLead.lead_number} - ${trimmedDestination || "Unknown Destination"} has been assigned to your team.`,
            url: `/dashboard/leads/${id}`,
          }).catch(console.error);
        }
      }
      if (existingLead.employee_id !== final_employee_id && final_employee_id !== null) {
        // Find new employee name since we only validated it earlier
        const newEmployee = await tx.user.findUnique({ where: { id: final_employee_id } });
        await tx.leadActivity.create({
          data: {
            lead_id: id,
            user_id: session.id as string,
            action: existingLead.employee_id === null ? "EMPLOYEE_ASSIGNED" : "EMPLOYEE_REASSIGNED",
            old_value: existingLead.employee?.name || "Unassigned",
            new_value: newEmployee?.name || "Unassigned",
          }
        });

        // Create notification for assigned employee
        await tx.notification.upsert({
          where: {
            external_task_id_event_type: {
              external_task_id: id,
              event_type: "LEAD_ASSIGNED"
            }
          },
          update: {
            user_id: final_employee_id,
            employee_id: final_employee_id,
            title: "New Lead Assigned",
            message: `New lead assigned: ${client_name}\nLead No: ${existingLead.lead_number}\nDestination: ${trimmedDestination || 'N/A'}\nTravel Date: ${expected_travel_date || 'N/A'}`,
            is_read: false
          },
          create: {
            user_id: final_employee_id,
            employee_id: final_employee_id,
            event_type: "LEAD_ASSIGNED",
            external_task_id: id,
            title: "New Lead Assigned",
            message: `New lead assigned: ${client_name}\nLead No: ${existingLead.lead_number}\nDestination: ${trimmedDestination || 'N/A'}\nTravel Date: ${expected_travel_date || 'N/A'}`,
            lead_id: id,
            is_read: false
          }
        });

        // Trigger best-effort Web Push notification (non-blocking)
        sendPushNotification(final_employee_id, {
          title: "Aspire CRM - New Lead",
          body: `${existingLead.lead_number} - ${trimmedDestination} has been assigned to you.`,
          url: `/dashboard/leads/${id}`,
        }).catch(console.error);
      } else if (existingLead.employee_id !== final_employee_id && final_employee_id === null) {
         await tx.leadActivity.create({
          data: {
            lead_id: id,
            user_id: session.id as string,
            action: "EMPLOYEE_REMOVED",
            old_value: existingLead.employee?.name || "Unassigned",
            new_value: "Unassigned",
          }
        });
      }

      if (admin_remark) {
         await tx.leadRemark.create({
           data: {
             lead_id: id,
             remark: admin_remark,
             created_by: session.id as string,
           }
         });
      }

      return lead;
    });

    const { sanitizeLeadForUser } = await import("@/app/lib/leadPrivacy");
    const sanitizedLead = sanitizeLeadForUser(updatedLead, session as any);

    return NextResponse.json({ success: true, lead: sanitizedLead });
  } catch (error) {
    console.error("Error updating lead:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;
    if (!sessionCookie) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    
    const session = await decrypt(sessionCookie);
    if (!session || (session.role !== "ADMIN" && session.role !== "SUB_ADMIN")) return NextResponse.json({ error: "Forbidden: Admins and Sub Admins only" }, { status: 403 });

    const { id } = await params;

    const existingLead = await prisma.lead.findUnique({ where: { id } });
    if (!existingLead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      await tx.leadRemark.deleteMany({ where: { lead_id: id } });
      await tx.leadActivity.deleteMany({ where: { lead_id: id } });
      await tx.lead.delete({ where: { id } });
    });

    return NextResponse.json({ success: true, message: "Lead deleted successfully" });
  } catch (error) {
    console.error("Error deleting lead:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
