import { Badge, Card, Container, Heading, HStack, Icon, LinkOverlay, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import NextLink from "next/link"
import { redirect } from "next/navigation"
import type { IconType } from "react-icons"
import { LuChartLine, LuMail, LuMapPin, LuPalette, LuUsers } from "react-icons/lu"
import { AppShell } from "@/components/layout/AppShell"
import { ChangePasswordForm } from "@/components/settings/ChangePasswordForm"
import { ProfileForm } from "@/components/settings/ProfileForm"
import { can } from "@/lib/guards"
import { APP_MANAGE_SETTINGS, CONTACT_READ } from "@/lib/iam"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/session"

export const metadata: Metadata = {
  title: "Settings",
}

interface AdminLink {
  href: string
  label: string
  description: string
  icon: IconType
  permission: string
}

const MESSAGES_PATH = "/settings/messages"

const ADMIN_LINKS: AdminLink[] = [
  {
    href: "/settings/locations",
    label: "Locations",
    description: "Manage the provinces, municipalities and barangays used for production data.",
    icon: LuMapPin,
    permission: "location:Read",
  },
  {
    href: "/settings/models",
    label: "ARIMA Models",
    description: "Manage ARIMA model configurations and choose the active model for predictions.",
    icon: LuChartLine,
    permission: "model:Read",
  },
  {
    href: "/settings/users",
    label: "Users",
    description: "Manage user accounts and the roles assigned to them.",
    icon: LuUsers,
    permission: "iam:ReadUsers",
  },
  {
    href: "/settings/appearance",
    label: "Appearance",
    description: "Choose the theme, the default color mode and the organization details shown on legal pages.",
    icon: LuPalette,
    permission: APP_MANAGE_SETTINGS,
  },
  {
    href: MESSAGES_PATH,
    label: "Messages",
    description: "Read and manage the inquiries sent from the Contact Us page.",
    icon: LuMail,
    permission: CONTACT_READ,
  },
]

export default async function SettingsPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const adminLinks = ADMIN_LINKS.filter((link) => can(user, link.permission))
  const unreadCount = can(user, CONTACT_READ) ? await prisma.contactMessage.count({ where: { readAt: null } }) : 0

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="8">
          <Heading as="h1" size="2xl">
            Settings
          </Heading>

          <Stack gap="4">
            <Heading as="h2" size="lg">
              Account
            </Heading>
            <Card.Root variant="outline">
              <Card.Header>
                <Card.Title>Profile</Card.Title>
              </Card.Header>
              <Card.Body>
                <ProfileForm firstName={user.firstName} lastName={user.lastName} email={user.email} />
              </Card.Body>
            </Card.Root>
            <Card.Root variant="outline">
              <Card.Header>
                <Card.Title>Change password</Card.Title>
                <Card.Description>You will be logged out of every device after changing it.</Card.Description>
              </Card.Header>
              <Card.Body>
                <ChangePasswordForm />
              </Card.Body>
            </Card.Root>
          </Stack>

          {adminLinks.length > 0 && (
            <Stack gap="4">
              <Heading as="h2" size="lg">
                Administration
              </Heading>
              <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="4">
                {adminLinks.map((link) => (
                  <Card.Root
                    key={link.href}
                    position="relative"
                    variant="outline"
                    _hover={{ borderColor: "brand.solid" }}
                  >
                    <Card.Body gap="2">
                      <Icon boxSize="6" color="brand.fg">
                        <link.icon />
                      </Icon>
                      <HStack justify="space-between">
                        <Card.Title>
                          <LinkOverlay asChild>
                            <NextLink href={link.href}>{link.label}</NextLink>
                          </LinkOverlay>
                        </Card.Title>
                        {link.href === MESSAGES_PATH && unreadCount > 0 && (
                          <Badge colorPalette="accent">{unreadCount} unread</Badge>
                        )}
                      </HStack>
                      <Text color="fg.muted" fontSize="sm">
                        {link.description}
                      </Text>
                    </Card.Body>
                  </Card.Root>
                ))}
              </SimpleGrid>
            </Stack>
          )}
        </Stack>
      </Container>
    </AppShell>
  )
}
