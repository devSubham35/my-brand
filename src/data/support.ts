import "server-only";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";

export async function getSupportDetails() {
  await connection();
  const [settings] = await db
    .select({
      email: storeSettings.supportEmail,
      phone: storeSettings.supportPhone,
      hours: storeSettings.supportHours,
      correspondence: storeSettings.contactInformation,
      instructions: storeSettings.supportInstructions,
    })
    .from(storeSettings)
    .where(eq(storeSettings.id, "default"));

  const email = z.email().safeParse(settings?.email.trim()).data;
  const phone = settings?.phone.trim().replace(/^([6-9]\d{4})(\d{5})$/, "+91 $1 $2");
  const dialNumber = phone?.replace(/[\s().-]/g, "");
  const hours = settings?.hours.trim();
  const correspondence = settings?.correspondence.trim();
  const instructions = settings?.instructions.trim();
  return { email, phone, dialNumber, hours, correspondence, instructions };
}
