import { Accordion, Card, Span, Text } from "@chakra-ui/react"
import { RichTextView } from "@/components/content/RichTextView"
import type { FaqData } from "@/types/guide"

interface FaqAccordionProps {
  faqs: FaqData[]
}

// Triggers are buttons, so the accordion works with Tab, Enter/Space and the arrow keys.
export function FaqAccordion({ faqs }: FaqAccordionProps) {
  return (
    <Card.Root variant="elevated">
      <Card.Body py="2">
        <Accordion.Root
          // Remounted when the search changes the list, so the first match opens again.
          key={faqs.map((faq) => faq.id).join()}
          collapsible
          multiple
          defaultValue={faqs.length > 0 ? [faqs[0].id] : []}
        >
          {faqs.map((faq) => (
            <Accordion.Item key={faq.id} value={faq.id}>
              <Accordion.ItemTrigger py="4" cursor="pointer">
                <Span flex="1" fontFamily="heading" fontWeight="bold" color="fg.heading" textAlign="start">
                  {faq.question}
                </Span>
                <Accordion.ItemIndicator />
              </Accordion.ItemTrigger>
              <Accordion.ItemContent>
                <Accordion.ItemBody pt="0">
                  <Text color="fg.muted" lineHeight="tall">
                    <RichTextView spans={faq.answer} />
                  </Text>
                </Accordion.ItemBody>
              </Accordion.ItemContent>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </Card.Body>
    </Card.Root>
  )
}
