import { Card, Center, HStack, Icon, Stack } from "@chakra-ui/react"
import type { Term } from "@/lib/terms"

interface TermCardProps {
  term: Term
  // h2 on the glossary page, h3 when nested under a section heading (User Guide search).
  headingAs?: "h2" | "h3"
}

export function TermCard({ term, headingAs = "h2" }: TermCardProps) {
  return (
    <Card.Root variant="elevated" size="md" minW="0" h="full">
      <Card.Body>
        <HStack gap="4" align="start">
          <Center boxSize="11" rounded="lg" bg="brand.subtle" color="brand.fg" flexShrink="0">
            <Icon as={term.icon} boxSize="5" aria-hidden />
          </Center>
          <Stack gap="1" minW="0">
            <Card.Title as={headingAs} fontFamily="heading" fontSize="lg" color="fg.heading">
              {term.term}
            </Card.Title>
            <Card.Description color="fg.muted">{term.definition}</Card.Description>
          </Stack>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}
