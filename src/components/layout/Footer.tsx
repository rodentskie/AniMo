import { Box, Container, HStack, Link as ChakraLink, Separator, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { Logo } from "@/components/layout/Logo"
import { LEGAL_LINKS, type FooterColumn, type NavLink } from "@/lib/nav"

const ORGANIZATION_FALLBACK = "this deployment"

interface FooterProps {
  organizationName: string | null
  columns: FooterColumn[]
}

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text fontFamily="heading" fontWeight="bold" fontSize="sm" color="white">
      {children}
    </Text>
  )
}

function FooterLink({ link, underline = false }: { link: NavLink; underline?: boolean }) {
  return (
    <ChakraLink
      asChild
      fontSize="sm"
      color="whiteAlpha.800"
      textDecoration={underline ? "underline" : "none"}
      _hover={{ color: "white", textDecoration: "underline" }}
    >
      <NextLink href={link.href}>{link.label}</NextLink>
    </ChakraLink>
  )
}

export function Footer({ organizationName, columns }: FooterProps) {
  const organization = organizationName ?? ORGANIZATION_FALLBACK

  return (
    <Box as="footer" bg="brand.900" color="whiteAlpha.800" pt="12" pb={{ base: "20", md: "8" }} _print={{ display: "none" }}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }}>
        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap="10">
          <Stack gap="4">
            <Logo inverse />
            <Text fontSize="sm">An ARIMA time-series platform for estimating rice production.</Text>
          </Stack>

          {columns.filter((column) => column.links.length > 0).map((column) => (
            <Stack key={column.title} as="nav" aria-label={column.title} gap="3">
              <ColumnTitle>{column.title}</ColumnTitle>
              {column.links.map((link) => (
                <FooterLink key={link.href} link={link} />
              ))}
            </Stack>
          ))}

          <Stack gap="3">
            <ColumnTitle>Data &amp; Governance</ColumnTitle>
            <Text fontSize="sm">
              Production records are entered or imported by authorized users of {organization}. Estimates are
              statistical projections from historical data and should support, not replace, agricultural planning
              decisions.
            </Text>
            {LEGAL_LINKS.length > 0 && (
              <HStack gap="2" wrap="wrap">
                {LEGAL_LINKS.map((link, index) => (
                  <HStack key={link.href} gap="2">
                    {index > 0 && <Text aria-hidden>·</Text>}
                    <FooterLink link={link} underline />
                  </HStack>
                ))}
              </HStack>
            )}
          </Stack>
        </SimpleGrid>

        <Separator my="8" borderColor="whiteAlpha.300" />
        <Text fontSize="sm">© {new Date().getFullYear()} AniMo</Text>
      </Container>
    </Box>
  )
}
