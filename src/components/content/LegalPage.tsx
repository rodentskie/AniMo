import { Container, Stack } from "@chakra-ui/react"
import { ContentSection } from "@/components/content/ContentSection"
import { PageHeader } from "@/components/content/PageHeader"
import { AppShell } from "@/components/layout/AppShell"
import { PublicShell } from "@/components/layout/PublicShell"
import { getAppSettings } from "@/lib/app-settings"
import { legalPlaceholders, resolveSections } from "@/lib/content"
import { LEGAL_COPY, LEGAL_LAST_UPDATED, type LegalDocument } from "@/lib/legal-content"
import { getCurrentUser } from "@/lib/session"

interface LegalPageProps {
  document: LegalDocument
}

// Public page: besides the session check it reads only app_settings, never locations or other data.
export async function LegalPage({ document }: LegalPageProps) {
  const [user, { organizationName, privacyContactEmail }] = await Promise.all([getCurrentUser(), getAppSettings()])
  const sections = resolveSections(document.sections, legalPlaceholders(organizationName, privacyContactEmail))

  const content = (
    <Container maxW="5xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
      <Stack gap="8">
        <PageHeader
          title={document.title}
          // Signed-out visitors get no "Home" breadcrumb, since Home needs a sign-in.
          breadcrumb={user ? document.title : undefined}
          subtitle={`${LEGAL_COPY.lastUpdated} ${LEGAL_LAST_UPDATED}`}
        />
        <Stack gap="4">
          {sections.map((section, index) => (
            <ContentSection key={section.title} section={section} number={index + 1} />
          ))}
        </Stack>
      </Stack>
    </Container>
  )

  return user ? <AppShell user={user}>{content}</AppShell> : <PublicShell>{content}</PublicShell>
}
