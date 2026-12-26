import { Container, Stack } from "@chakra-ui/react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LuPlay } from "react-icons/lu"
import { PageHeader } from "@/components/content/PageHeader"
import { GuideSearch } from "@/components/guide/GuideSearch"
import { AppShell } from "@/components/layout/AppShell"
import { TourButton } from "@/components/tour/TourButton"
import { resolveText } from "@/lib/content"
import { onlyVisible } from "@/lib/features"
import { FAQS, GUIDE_CARDS, GUIDE_PAGE } from "@/lib/guide-content"
import { getCurrentUser } from "@/lib/session"
import type { FaqData, GuideCardData } from "@/types/guide"

export const metadata: Metadata = {
  title: GUIDE_PAGE.title,
}

// Hidden cards are left out first, so the remaining numbers run in order.
const cards: GuideCardData[] = onlyVisible(GUIDE_CARDS).map((card, index) => ({
  number: String(index + 1).padStart(2, "0"),
  title: card.title,
  text: resolveText(card.text),
}))

const faqs: FaqData[] = onlyVisible(FAQS).map((faq, index) => ({
  id: `faq-${index + 1}`,
  question: faq.question,
  answer: resolveText(faq.answer),
}))

export default async function GuidePage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="8">
          <PageHeader
            breadcrumb={GUIDE_PAGE.breadcrumb}
            title={GUIDE_PAGE.title}
            subtitle={GUIDE_PAGE.subtitle}
            actions={
              <TourButton triggerId="guide" variant="solid" flexShrink="0">
                <LuPlay /> {GUIDE_PAGE.replayTutorial}
              </TourButton>
            }
          />
          <GuideSearch cards={cards} faqs={faqs} />
        </Stack>
      </Container>
    </AppShell>
  )
}
