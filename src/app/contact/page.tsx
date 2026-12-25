import { Container, Grid, Stack } from "@chakra-ui/react"
import type { Metadata } from "next"
import { ContactForm } from "@/components/contact/ContactForm"
import { ProjectInfoCard } from "@/components/contact/ProjectInfoCard"
import { PageHeader } from "@/components/content/PageHeader"
import { AppShell } from "@/components/layout/AppShell"
import { getActiveLocationNames } from "@/lib/active-locations"
import { requirePermission } from "@/lib/guards"
import { CONTACT_SUBMIT } from "@/lib/iam"
import { CONTACT_NAME_MAX } from "@/types/contact"

export const metadata: Metadata = {
  title: "Contact Us",
}

export default async function ContactPage() {
  const user = await requirePermission(CONTACT_SUBMIT)
  const locations = await getActiveLocationNames()
  const fullName = `${user.firstName} ${user.lastName}`.slice(0, CONTACT_NAME_MAX)

  return (
    <AppShell user={user}>
      <Container maxW="6xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="8">
          <PageHeader
            breadcrumb="Contact Us"
            title="Contact Us"
            subtitle="Have questions about AniMo's ARIMA methodology, dataset formatting, or locations? Send an inquiry below."
          />
          <Grid templateColumns={{ base: "1fr", lg: "2fr 3fr" }} gap="6">
            <ProjectInfoCard locations={locations} />
            <ContactForm defaultName={fullName} defaultEmail={user.email} />
          </Grid>
        </Stack>
      </Container>
    </AppShell>
  )
}
