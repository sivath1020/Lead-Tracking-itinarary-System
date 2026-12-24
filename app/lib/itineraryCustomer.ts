import type { Lead, Prisma } from "@prisma/client";

type CustomerLead = Pick<Lead, "customer_name" | "phone" | "whatsapp" | "email" | "customer_location" | "lead_number">;

export function itineraryCustomerFromLead(lead: CustomerLead) {
  return {
    customer_name: lead.customer_name,
    customer_details: {
      phone: lead.phone,
      whatsapp: lead.whatsapp ?? "",
      email: lead.email ?? "",
      customer_location: lead.customer_location ?? "",
      lead_number: lead.lead_number,
    },
  };
}

export async function readItineraryCustomerForSave(
  tx: Prisma.TransactionClient,
  leadId: string,
  leadScope: Prisma.LeadWhereInput,
) {
  // Lead edits lock this row before updating itineraries. Use the same lock order here.
  if (process.env.DATABASE_URL?.startsWith("mysql")) {
    await tx.$queryRaw`SELECT id FROM \`Lead\` WHERE id = ${leadId} FOR UPDATE`;
  } else {
    await tx.$queryRaw`SELECT id FROM "Lead" WHERE id = ${leadId} FOR UPDATE`;
  }
  const lead = await tx.lead.findFirst({
    where: { id: leadId, ...leadScope },
    select: {
      customer_name: true, phone: true, whatsapp: true, email: true,
      customer_location: true, lead_number: true,
    },
  });
  return lead ? itineraryCustomerFromLead(lead) : null;
}
