import "server-only"
import { prisma } from "@/lib/prisma"
import { locationImageUrl } from "@/lib/location-image"
import type { LocationSummary } from "@/types/location-summary"

type SummaryRow = Omit<LocationSummary, "imageUrl"> & { imageKey: string | null }

// Every active location with its production summary, in one query. Sums and coordinates are cast to float8 and
// counts to int so the driver returns plain numbers instead of Decimal / bigint.
export async function getLocationSummaries(): Promise<LocationSummary[]> {
  const rows = await prisma.$queryRaw<SummaryRow[]>`
    WITH yearly AS (
      SELECT
        "locationId",
        year,
        SUM(production) AS total,
        SUM(production) FILTER (WHERE irrigation = 'IRRIGATED') AS irrigated,
        SUM(production) FILTER (WHERE irrigation = 'NON_IRRIGATED') AS non_irrigated,
        COUNT(*) AS records
      FROM production_records
      GROUP BY "locationId", year
    ),
    summary AS (
      SELECT DISTINCT ON ("locationId")
        "locationId",
        year AS latest_year,
        total AS latest_total,
        irrigated AS latest_irrigated,
        non_irrigated AS latest_non_irrigated,
        AVG(total) OVER (PARTITION BY "locationId") AS average_annual,
        SUM(records) OVER (PARTITION BY "locationId") AS record_count
      FROM yearly
      ORDER BY "locationId", year DESC
    )
    SELECT
      l.id,
      l.province,
      l.municipality,
      l.barangay,
      l.region,
      l.description,
      l.latitude::float8 AS latitude,
      l.longitude::float8 AS longitude,
      l."imageKey",
      s.latest_year::int AS "latestYear",
      s.latest_total::float8 AS "latestTotal",
      s.latest_irrigated::float8 AS "latestIrrigated",
      s.latest_non_irrigated::float8 AS "latestNonIrrigated",
      s.average_annual::float8 AS "averageAnnual",
      COALESCE(s.record_count, 0)::int AS "recordCount"
    FROM locations l
    LEFT JOIN summary s ON s."locationId" = l.id
    WHERE l."isActive"
    ORDER BY l.province, l.municipality NULLS FIRST, l.barangay NULLS FIRST
  `
  return rows.map(({ imageKey, ...row }) => ({ ...row, imageUrl: locationImageUrl(row.id, imageKey) }))
}
