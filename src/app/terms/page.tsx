import { Container, Heading, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AppShell } from "@/components/layout/AppShell"
import { TermsSearch } from "@/components/terms/TermsSearch"
import { getCurrentUser } from "@/lib/session"

export const metadata: Metadata = {
  title: "Definition of Terms",
}

export default async function TermsPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="8">
          <Stack gap="1">
            <Heading as="h1" size="2xl">
              Definition of Terms
            </Heading>
            <Text color="fg.muted">Understand the key terms used in AniMo!</Text>
          </Stack>
          <TermsSearch />
        </Stack>
      </Container>
    </AppShell>
  )
}
