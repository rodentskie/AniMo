import { Box, Flex } from "@chakra-ui/react"
import { FloatingActions } from "@/components/layout/FloatingActions"
import { Footer } from "@/components/layout/Footer"
import { Navbar } from "@/components/layout/Navbar"
import { getAppSettings } from "@/lib/app-settings"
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

  return (
    <Flex direction="column" minH="100dvh" bg="bg" _print={{ bg: "white", minH: "auto" }}>
      <Navbar user={navUser} />
      <Box as="main" flex="1">
        {children}
      </Box>
      <Footer organizationName={organizationName} />
      <FloatingActions />
    </Flex>
  )
}
