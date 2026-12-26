import { Box, Button, Container, Flex, HStack, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { LuPlay } from "react-icons/lu"
import { TourButton } from "@/components/tour/TourButton"
import { USER_GUIDE_LINK } from "@/lib/nav"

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
          <HStack gap="3" wrap="wrap" flexShrink="0">
            <TourButton triggerId="banner" variant="solid" rounded="full">
              <LuPlay /> Launch Guided Tour
            </TourButton>
            {USER_GUIDE_LINK && (
              <Button asChild variant="outline" rounded="full">
                <NextLink href={USER_GUIDE_LINK.href}>Read User Guide</NextLink>
              </Button>
            )}
          </HStack>
        </Flex>
      </Container>
    </Box>
  )
}
