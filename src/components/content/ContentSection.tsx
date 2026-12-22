import { Card, Center, Heading, HStack, List, Stack, Text } from "@chakra-ui/react"
import { RichTextView } from "@/components/content/RichTextView"
import type { ResolvedBlock, ResolvedSection } from "@/types/content"

interface ContentSectionProps {
  section: ResolvedSection
  number: number
}

function BlockView({ block }: { block: ResolvedBlock }) {
  if (block.type === "paragraph") {
    return (
      <Text color="fg.muted" lineHeight="tall">
        <RichTextView spans={block.text} />
      </Text>
    )
  }

  return (
    <List.Root as={block.ordered ? "ol" : "ul"} gap="2" ps="5" color="fg.muted" lineHeight="tall">
      {block.items.map((item, index) => (
        <List.Item key={index}>
          <RichTextView spans={item} />
        </List.Item>
      ))}
    </List.Root>
  )
}

export function ContentSection({ section, number }: ContentSectionProps) {
  const headingId = `section-${number}`

  return (
    <Card.Root as="section" variant="elevated" aria-labelledby={headingId}>
      <Card.Body gap="4">
        <HStack gap="3" align="center">
          <Center boxSize="9" rounded="lg" bg="brand.subtle" color="brand.fg" fontFamily="mono" fontWeight="semibold" flexShrink="0">
            {number}
          </Center>
          <Heading as="h2" id={headingId} size="lg" color="fg.heading">
            {section.title}
          </Heading>
        </HStack>
        <Stack gap="3">
          {section.blocks.map((block, index) => (
            <BlockView key={index} block={block} />
          ))}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
