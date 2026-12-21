import { redirect } from "next/navigation"
import { Hero } from "@/components/home/Hero"
import { ModuleGrid } from "@/components/home/ModuleGrid"
import { PipelineStages } from "@/components/home/PipelineStages"
import { TourBanner } from "@/components/home/TourBanner"
import { AppShell } from "@/components/layout/AppShell"
import { can } from "@/lib/guards"
import { formatLocation } from "@/lib/location"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/session"

async function getActiveLocationNames(): Promise<string | null> {
  const locations = await prisma.location.findMany({
    where: { isActive: true },
    orderBy: [{ province: "asc" }, { municipality: "asc" }, { barangay: "asc" }],
    select: { province: true, municipality: true, barangay: true },
  })
  if (locations.length === 0) return null
  return new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(locations.map(formatLocation))
}

export default async function Home() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const locations = await getActiveLocationNames()

  return (
    <AppShell user={user}>
      <Hero locations={locations} />
      <TourBanner />
      <ModuleGrid user={user} />
      <PipelineStages canEstimate={can(user, "prediction:Read")} />
    </AppShell>
  )
}
