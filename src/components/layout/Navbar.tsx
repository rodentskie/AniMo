"use client"

import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Link as ChakraLink,
  Menu,
  Portal,
} from "@chakra-ui/react"
import NextLink from "next/link"
import { usePathname } from "next/navigation"
import { LuMenu } from "react-icons/lu"
import { ColorModeButton } from "@/components/ui/color-mode"
import { Logo } from "@/components/layout/Logo"
import { NavDropdown } from "@/components/layout/NavDropdown"
import { NAV_LINK_STYLES } from "@/components/layout/nav-styles"
import { UserMenu, type NavUser } from "@/components/layout/UserMenu"
import {
  ANALYSIS_GUIDE_LABEL,
  GET_STARTED_LINK,
  isActivePath,
  MAIN_LINKS,
  type NavDropdownItem,
  type NavLink,
} from "@/lib/nav"

interface NavbarProps {
  user: NavUser
  guideItems: NavDropdownItem[]
}

export function Navbar({ user, guideItems }: NavbarProps) {
  const pathname = usePathname()
  const currentPage = (href: string) => (isActivePath(pathname, href) ? "page" : undefined)

  return (
    <Box
      as="header"
      position="sticky"
      top="0"
      zIndex="sticky"
      bg="bg/90"
      backdropFilter="blur(8px)"
      borderBottomWidth="1px"
      _print={{ display: "none" }}
    >
      <Flex maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} h="16" align="center" justify="space-between" gap="4">
        <NextLink href="/" aria-label="AniMo home">
          <Logo />
        </NextLink>

        <HStack as="nav" aria-label="Main" gap={{ md: "5", lg: "8" }} hideBelow="md">
          {MAIN_LINKS.map((item) => (
            <ChakraLink key={item.href} asChild css={NAV_LINK_STYLES}>
              <NextLink href={item.href} aria-current={currentPage(item.href)}>
                {item.label}
              </NextLink>
            </ChakraLink>
          ))}
          <NavDropdown items={guideItems} />
        </HStack>

        <HStack gap="1">
          {GET_STARTED_LINK && (
            <Button asChild variant="solid" colorPalette="brand" size="sm" mr="2" hideBelow="sm">
              <NextLink href={GET_STARTED_LINK.href}>{GET_STARTED_LINK.label}</NextLink>
            </Button>
          )}
          <ColorModeButton />
          <UserMenu user={user} />
          <MobileMenu guideItems={guideItems} currentPage={currentPage} />
        </HStack>
      </Flex>
    </Box>
  )
}

interface MobileMenuProps {
  guideItems: NavDropdownItem[]
  currentPage: (href: string) => "page" | undefined
}

function MobileMenu({ guideItems, currentPage }: MobileMenuProps) {
  const renderItem = (item: NavLink) => (
    <Menu.Item
      key={item.href}
      value={item.href}
      asChild
      _currentPage={{ color: "brand.fg", fontWeight: "semibold" }}
    >
      <NextLink href={item.href} aria-current={currentPage(item.href)}>
        {item.label}
      </NextLink>
    </Menu.Item>
  )

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton aria-label="Open menu" variant="ghost" size="sm" hideFrom="md">
          <LuMenu />
        </IconButton>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content minW="56">
            {MAIN_LINKS.map(renderItem)}
            {guideItems.length > 0 && (
              <>
                <Menu.Separator />
                <Menu.ItemGroup>
                  <Menu.ItemGroupLabel>{ANALYSIS_GUIDE_LABEL}</Menu.ItemGroupLabel>
                  {guideItems.map(renderItem)}
                </Menu.ItemGroup>
              </>
            )}
            {GET_STARTED_LINK && (
              <>
                <Menu.Separator />
                {renderItem(GET_STARTED_LINK)}
              </>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}
