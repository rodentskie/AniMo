import { Card, Container, Heading, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import { AppShell } from "@/components/layout/AppShell"
import { AppearanceForm } from "@/components/settings/AppearanceForm"
import { getAppSettings } from "@/lib/app-settings"
import { requirePermission } from "@/lib/guards"
import { APP_MANAGE_SETTINGS } from "@/lib/iam"

export const metadata: Metadata = {
  title: "Appearance",
}

export default async function AppearancePage() {
  const user = await requirePermission(APP_MANAGE_SETTINGS)
  const settings = await getAppSettings()

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <Stack gap="1">
            <Heading as="h1" size="2xl">
              Appearance
            </Heading>
            <Text color="fg.muted">
              Choose the theme and default color mode for everyone, and the organization details used on the legal
              pages.
            </Text>
          </Stack>
          <Card.Root>
            <Card.Body>
              <AppearanceForm settings={settings} />
            </Card.Body>
          </Card.Root>
        </Stack>
      </Container>
    </AppShell>
  )
}
