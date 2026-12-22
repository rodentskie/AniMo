import { Container, Stack } from "@chakra-ui/react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ContentSection } from "@/components/content/ContentSection"
import { PageHeader } from "@/components/content/PageHeader"
import { AppShell } from "@/components/layout/AppShell"
import { ABOUT_PAGE, ABOUT_SECTIONS } from "@/lib/about-content"
import { getActiveLocationNames } from "@/lib/active-locations"
import { LOCATIONS_FALLBACK, resolveSections } from "@/lib/content"
import { getCurrentUser } from "@/lib/session"

export const metadata: Metadata = {
  title: ABOUT_PAGE.title,
}

export default async function AboutPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const locations = (await getActiveLocationNames()) ?? LOCATIONS_FALLBACK
  const sections = resolveSections(ABOUT_SECTIONS, { locations })

  return (
    <AppShell user={user}>
      <Container maxW="6xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="8">
          <PageHeader
            breadcrumb={ABOUT_PAGE.breadcrumb}
            eyebrow={ABOUT_PAGE.eyebrow}
            title={ABOUT_PAGE.title}
            subtitle={ABOUT_PAGE.subtitle}
          />
          <Stack gap="4">
            {sections.map((section, index) => (
              <ContentSection key={section.title} section={section} number={index + 1} />
            ))}
          </Stack>
        </Stack>
      </Container>
    </AppShell>
  )
}
