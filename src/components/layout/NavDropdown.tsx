"use client"

import { Box, Button, HStack, Menu, Portal, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { usePathname } from "next/navigation"
import { LuChevronDown, LuChevronRight } from "react-icons/lu"
import { NAV_LINK_ACTIVE_STYLES, NAV_LINK_STYLES } from "@/components/layout/nav-styles"
import { ANALYSIS_GUIDE_LABEL, isActivePath, isAnyActive, type NavDropdownItem } from "@/lib/nav"

interface NavDropdownProps {
  items: NavDropdownItem[]
}

export function NavDropdown({ items }: NavDropdownProps) {
  const pathname = usePathname()
  if (items.length === 0) return null

  const isActive = isAnyActive(pathname, items)

  return (
    <Menu.Root positioning={{ placement: "bottom-end" }}>
      <Menu.Trigger asChild>
        <Button
          variant="plain"
          h="auto"
          px="0"
          gap="1"
          rounded="none"
          css={isActive ? { ...NAV_LINK_STYLES, ...NAV_LINK_ACTIVE_STYLES } : NAV_LINK_STYLES}
        >
          {ANALYSIS_GUIDE_LABEL}
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content minW="72" p="2">
            {items.map((item) => (
              <Menu.Item
                key={item.href}
                value={item.href}
                asChild
                py="2.5"
                px="3"
                rounded="md"
                _currentPage={{ bg: "brand.subtle" }}
              >
                <NextLink href={item.href} aria-current={isActivePath(pathname, item.href) ? "page" : undefined}>
                  <HStack w="full" justify="space-between" gap="4">
                    <Stack gap="0.5">
                      <Text fontWeight="semibold" color="fg">
                        {item.label}
                      </Text>
                      <Text fontSize="xs" color="fg.muted">
                        {item.subtitle}
                      </Text>
                    </Stack>
                    <Box color="fg.muted" aria-hidden>
                      <LuChevronRight />
                    </Box>
                  </HStack>
                </NextLink>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  )
}
