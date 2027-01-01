import { Box, Flex } from "@chakra-ui/react"
import { FloatingActions } from "@/components/layout/FloatingActions"
import { Footer } from "@/components/layout/Footer"
import { Navbar } from "@/components/layout/Navbar"
import { TourProvider } from "@/components/tour/TourProvider"
import { getAppSettings } from "@/lib/app-settings"
import { can } from "@/lib/guards"
import { CHAT_USE } from "@/lib/iam"
import { ANALYSIS_GUIDE_ITEMS, FOOTER_COLUMNS, type NavLink } from "@/lib/nav"
import { TOUR_PERMISSIONS } from "@/lib/tour-steps"
import type { CurrentUser } from "@/types/iam"

interface AppShellProps {
  user: CurrentUser
  children: React.ReactNode
}

export async function AppShell({ user, children }: AppShellProps) {
  const { organizationName } = await getAppSettings()
  const navUser = {
    fullName: `${user.firstName} ${user.lastName}`,
    roleNames: user.roleNames,
  }

  const canOpen = (link: NavLink) => !link.permission || can(user, link.permission)
  const guideItems = ANALYSIS_GUIDE_ITEMS.filter(canOpen)
  const footerColumns = FOOTER_COLUMNS.map((column) => ({ ...column, links: column.links.filter(canOpen) }))

  return (
    <Flex direction="column" minH="100dvh" bg="bg" _print={{ bg: "white", minH: "auto" }}>
      <Navbar user={navUser} guideItems={guideItems} />
      <Box as="main" flex="1">
        {children}
      </Box>
      <Footer organizationName={organizationName} columns={footerColumns} />
      <FloatingActions userId={user.id} canChat={can(user, CHAT_USE)} />
      <TourProvider permissions={TOUR_PERMISSIONS.filter((permission) => can(user, permission))} />
    </Flex>
  )
}
