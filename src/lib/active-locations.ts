import "server-only"
import { formatLocation } from "@/lib/location"
import { prisma } from "@/lib/prisma"

// "Nueva Ecija, Pangasinan and South Cotabato", or null when there are no active locations.
export async function getActiveLocationNames(): Promise<string | null> {
  const locations = await prisma.location.findMany({
    where: { isActive: true },
    orderBy: [{ province: "asc" }, { municipality: "asc" }, { barangay: "asc" }],
    select: { province: true, municipality: true, barangay: true },
  })
  if (locations.length === 0) return null
  return new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(locations.map(formatLocation))
}
