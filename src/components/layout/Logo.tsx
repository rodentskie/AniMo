import { Center, HStack, Text } from "@chakra-ui/react"
import { LuSprout } from "react-icons/lu"

interface LogoProps {
  size?: "sm" | "lg"
  // White wordmark for dark backgrounds such as the footer.
  inverse?: boolean
}

export function Logo({ size = "sm", inverse = false }: LogoProps) {
  const isLarge = size === "lg"

  return (
    <HStack gap={isLarge ? "3" : "2"}>
      <Center
        boxSize={isLarge ? "16" : "9"}
        rounded={isLarge ? "2xl" : "lg"}
        bg={inverse ? "brand.800" : "brand.900"}
        color="accent.400"
        fontSize={isLarge ? "4xl" : "xl"}
        flexShrink="0"
      >
        <LuSprout aria-hidden />
      </Center>
      <Text
        as="span"
        fontFamily="heading"
        fontWeight="bold"
        letterSpacing="tight"
        fontSize={isLarge ? { base: "5xl", md: "6xl" } : "xl"}
        color={inverse ? "white" : "fg.heading"}
      >
        AniMo
      </Text>
    </HStack>
  )
}
