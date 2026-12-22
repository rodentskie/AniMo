import { redirect } from "next/navigation"
import { Hero } from "@/components/home/Hero"
import { ModuleGrid } from "@/components/home/ModuleGrid"
import { PipelineStages } from "@/components/home/PipelineStages"
import { StudyLocations } from "@/components/home/StudyLocations"
import { TourBanner } from "@/components/home/TourBanner"
import { AppShell } from "@/components/layout/AppShell"
import { getActiveLocationNames } from "@/lib/active-locations"
import { can } from "@/lib/guards"
import { getLocationSummaries } from "@/lib/location-summary"
import { getCurrentUser } from "@/lib/session"

export default async function Home() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const canReadDataset = can(user, "dataset:Read")
  const canEstimate = can(user, "prediction:Read")
  const [locations, summaries] = await Promise.all([
    getActiveLocationNames(),
    canReadDataset ? getLocationSummaries() : null,
  ])

  return (
    <AppShell user={user}>
      <Hero locations={locations} />
      <TourBanner />
      <ModuleGrid user={user} />
      {summaries && <StudyLocations locations={summaries} canEstimate={canEstimate} />}
      <PipelineStages canEstimate={canEstimate} />
    </AppShell>
  )
}
