import { Card, Text } from "@chakra-ui/react"
import { RichTextView } from "@/components/content/RichTextView"
import { GUIDE_PAGE } from "@/lib/guide-content"
import type { GuideCardData } from "@/types/guide"

interface GuideCardProps {
  card: GuideCardData
}

export function GuideCard({ card }: GuideCardProps) {
  return (
    <Card.Root variant="elevated" size="md" h="full">
      <Card.Body gap="3">
        <Text fontSize="sm" fontWeight="semibold" color="brand.fg">
          {card.number}. {GUIDE_PAGE.stepLabel}
        </Text>
        <Card.Title as="h3" fontSize="lg" color="fg.heading">
          {card.title}
        </Card.Title>
        <Text color="fg.muted" lineHeight="tall">
          <RichTextView spans={card.text} />
        </Text>
      </Card.Body>
    </Card.Root>
  )
}
