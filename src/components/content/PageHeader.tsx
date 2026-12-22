import { Breadcrumb, Flex, Heading, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import type { ReactNode } from "react"

interface PageHeaderProps {
  title: string
  // Current page in "Home / …"; leave out to hide the breadcrumb (e.g. on public pages).
  breadcrumb?: string
  eyebrow?: string
  subtitle?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, breadcrumb, eyebrow, subtitle, actions }: PageHeaderProps) {
  return (
    <Flex gap="4" justify="space-between" align={{ base: "stretch", md: "flex-end" }} direction={{ base: "column", md: "row" }}>
      <Stack gap="3">
        {breadcrumb && (
          <Breadcrumb.Root size="sm">
            <Breadcrumb.List>
              <Breadcrumb.Item>
                <Breadcrumb.Link asChild>
                  <NextLink href="/">Home</NextLink>
                </Breadcrumb.Link>
              </Breadcrumb.Item>
              <Breadcrumb.Separator>/</Breadcrumb.Separator>
              <Breadcrumb.Item>
                <Breadcrumb.CurrentLink>{breadcrumb}</Breadcrumb.CurrentLink>
              </Breadcrumb.Item>
            </Breadcrumb.List>
          </Breadcrumb.Root>
        )}
        <Stack gap="1">
          {eyebrow && <Text textStyle="eyebrow">{eyebrow}</Text>}
          <Heading as="h1" size={{ base: "2xl", md: "3xl" }} color="fg.heading">
            {title}
          </Heading>
          {subtitle && <Text color="fg.muted">{subtitle}</Text>}
        </Stack>
      </Stack>
      {actions}
    </Flex>
  )
}
