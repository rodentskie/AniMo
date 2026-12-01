"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { withAuditUser } from "@/lib/audit";
import { authorize, can, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import type { ActionResult } from "@/types/location";
import {
  productionRecordIdSchema,
  productionRecordSchema,
  type ProductionRecordInput,
  type SaveProductionResult,
} from "@/types/production";

const DATA_PATH = "/data";
const INACTIVE_LOCATION_ERROR = "Select an active province";
const NOT_FOUND_ERROR = "Record not found";
const GENERIC_ERROR = "Something went wrong. Please try again.";

class ProductionActionError extends Error {}

function toErrorMessage(error: unknown): string {
  if (error instanceof ProductionActionError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return NOT_FOUND_ERROR;
  console.error(error);
  return GENERIC_ERROR;
}

export async function saveProductionRecord(
  input: ProductionRecordInput,
): Promise<ActionResult<SaveProductionResult>> {
  const user = await authorize("dataset:Create");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = productionRecordSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { locationId, year, irrigation, production } = parsed.data;
  const key = { locationId, irrigation, year };

  try {
    const data = await withAuditUser(user.id, async (tx) => {
      const location = await tx.location.findFirst({ where: { id: locationId, isActive: true }, select: { id: true } });
      if (!location) throw new ProductionActionError(INACTIVE_LOCATION_ERROR);

      const existing = await tx.productionRecord.findUnique({
        where: { locationId_irrigation_year: key },
        select: { id: true },
      });
      if (existing && !can(user, "dataset:Update")) throw new ProductionActionError(PERMISSION_DENIED_ERROR);

      // Validated to 2 decimals, so toFixed(2) is exact and avoids float noise in the Decimal column.
      const value = production.toFixed(2);
      const record = await tx.productionRecord.upsert({
        where: { locationId_irrigation_year: key },
        create: { ...key, production: value },
        update: { production: value },
        select: { id: true },
      });
      return { id: record.id, status: existing ? "updated" : "created" } satisfies SaveProductionResult;
    });

    revalidatePath(DATA_PATH);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}

export async function deleteProductionRecord(id: string): Promise<ActionResult<{ id: string }>> {
  const user = await authorize("dataset:Delete");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = productionRecordIdSchema.safeParse(id);
  if (!parsed.success) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const data = await withAuditUser(user.id, (tx) =>
      tx.productionRecord.delete({ where: { id: parsed.data }, select: { id: true } }),
    );
    revalidatePath(DATA_PATH);
    return { success: true, data };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
}
