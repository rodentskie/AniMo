import { Box, Container, Flex, Link as ChakraLink, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { LuArrowLeft } from "react-icons/lu"
import { Logo } from "@/components/layout/Logo"
import { LEGAL_COPY } from "@/lib/legal-content"

interface PublicShellProps {
  children: React.ReactNode
}

// Minimal frame for the public legal pages: no navigation into the signed-in app.
export function PublicShell({ children }: PublicShellProps) {
  return (
    <Flex direction="column" minH="100dvh" bg="bg">
      <Box as="header" borderBottomWidth="1px" borderColor="border.subtle" bg="bg.surface">
        <Container maxW="5xl" px={{ base: "4", md: "8" }} py="4">
          <Flex justify="space-between" align="center" gap="4">
            <Logo />
            <ChakraLink asChild fontWeight="semibold" color="brand.fg">
              <NextLink href="/login">
                <LuArrowLeft aria-hidden /> {LEGAL_COPY.backToSignIn}
              </NextLink>
            </ChakraLink>
          </Flex>
        </Container>
      </Box>
      <Box as="main" flex="1">
        {children}
      </Box>
      <Box as="footer" borderTopWidth="1px" borderColor="border.subtle">
        <Container maxW="5xl" px={{ base: "4", md: "8" }} py="6">
          <Text fontSize="sm" color="fg.muted">
            © {new Date().getFullYear()} AniMo
          </Text>
        </Container>
      </Box>
    </Flex>
  )
}
