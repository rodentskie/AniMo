import { Card, Heading, HStack, Icon, Stack, Text } from "@chakra-ui/react"
import type { Term } from "@/lib/terms"

interface TermCardProps {
  term: Term
}

export function TermCard({ term }: TermCardProps) {
  return (
    <Card.Root minW="0" bg="green.subtle" borderColor="green.muted">
      <Card.Body>
        <HStack gap="5" align="center">
          <Icon as={term.icon} boxSize={{ base: "12", md: "16" }} color="green.fg" flexShrink="0" aria-hidden />
          <Stack gap="1" minW="0">
            <Heading as="h2" size="lg" color="green.fg">
              {term.term}
            </Heading>
            <Text color="fg.muted">{term.definition}</Text>
          </Stack>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}
