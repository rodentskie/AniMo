import "server-only";
import type { LocationOption } from "@/components/data/LocationSelect";
import { formatLocation } from "@/lib/location";
import { prisma } from "@/lib/prisma";
import { formatModelOrder, type ModelOrder } from "@/types/model";

export async function getLocationOptions(): Promise<LocationOption[]> {
  const locations = await prisma.location.findMany({
    where: { isActive: true },
    orderBy: [{ province: "asc" }, { municipality: "asc" }, { barangay: "asc" }],
    select: { id: true, province: true, municipality: true, barangay: true },
  });
  return locations.map((location) => ({ value: location.id, label: formatLocation(location) }));
}

// Skip the order when the name already is the order, e.g. "ARIMA(2,1,1)".
export function formatModelLabel(model: ModelOrder & { name: string }): string {
  const order = formatModelOrder(model);
  const strip = (value: string) => value.replace(/\s/g, "").toLowerCase();
  return strip(model.name) === strip(order) ? order : `${model.name} · ${order}`;
}

export function getActiveModel() {
  return prisma.arimaModel.findFirst({
    where: { isActive: true },
    select: { id: true, name: true, p: true, d: true, q: true },
  });
}
