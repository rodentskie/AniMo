import { Box, Button, Container, Flex, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { USER_GUIDE_LINK } from "@/lib/nav"

// The "Launch Guided Tour" button joins once the guided tour (spec 20) ships.
export function TourBanner() {
  return (
    <Box as="section" bg="brand.subtle" borderBottomWidth="1px" borderColor="border.subtle">
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py="6">
        <Flex direction={{ base: "column", md: "row" }} align={{ base: "start", md: "center" }} justify="space-between" gap="4">
          <Stack gap="1">
            <Text fontFamily="heading" fontWeight="bold" fontSize="lg" color="fg.heading">
              New to AniMo? Take the Interactive 10-Step Guided Tour
            </Text>
            <Text fontSize="sm" color="fg.muted">
              Walk through recording production data, running an ARIMA estimation, reading the outlook and checking
              model accuracy.
            </Text>
          </Stack>
          {USER_GUIDE_LINK && (
            <Button asChild variant="outline" rounded="full" flexShrink="0">
              <NextLink href={USER_GUIDE_LINK.href}>Read User Guide</NextLink>
            </Button>
          )}
        </Flex>
      </Container>
    </Box>
  )
}
