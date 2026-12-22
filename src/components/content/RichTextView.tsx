import { Code, Text } from "@chakra-ui/react"
import type { ResolvedSpan } from "@/types/content"

interface RichTextViewProps {
  spans: ResolvedSpan[]
}

function SpanView({ span }: { span: ResolvedSpan }) {
  switch (span.style) {
    case "strong":
      return (
        <Text as="strong" fontWeight="semibold" color="fg">
          {span.text}
        </Text>
      )
    case "em":
      return <Text as="em">{span.text}</Text>
    case "code":
      return (
        <Code size="sm" variant="subtle">
          {span.text}
        </Code>
      )
    default:
      return span.text
  }
}

// Inline only: the caller decides the surrounding element (paragraph, list item, accordion body).
export function RichTextView({ spans }: RichTextViewProps) {
  return spans.map((span, index) => <SpanView key={index} span={span} />)
}
