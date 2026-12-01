import { Container, Heading, HStack, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import { AppShell } from "@/components/layout/AppShell"
import { UserFormDialog } from "@/components/users/UserFormDialog"
import { UsersTable } from "@/components/users/UsersTable"
import { can, requirePermission } from "@/lib/guards"
import { prisma } from "@/lib/prisma"
import type { RoleOption, UserRow } from "@/types/user"

export const metadata: Metadata = {
  title: "Users",
}

async function getUserRows(): Promise<UserRow[]> {
  const users = await prisma.user.findMany({
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      isActive: true,
      lastLoginAt: true,
      roles: { select: { role: { select: { id: true, name: true } } }, orderBy: { role: { name: "asc" } } },
    },
  })

  return users.map(({ roles, ...user }) => ({ ...user, roles: roles.map(({ role }) => role) }))
}

function getRoleOptions(): Promise<RoleOption[]> {
  return prisma.role.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, description: true },
  })
}

export default async function UsersPage() {
  const user = await requirePermission("iam:ReadUsers")
  const [users, roles] = await Promise.all([getUserRows(), getRoleOptions()])
  const canManage = can(user, "iam:ManageUsers")

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <HStack justify="space-between" align="flex-start" gap="4" wrap="wrap">
            <Stack gap="1">
              <Heading as="h1" size="2xl">
                Users
              </Heading>
              <Text color="fg.muted">User accounts and the roles that control what each person can do.</Text>
            </Stack>
            {canManage && <UserFormDialog roles={roles} />}
          </HStack>
          <UsersTable users={users} roles={roles} currentUserId={user.id} canManage={canManage} />
        </Stack>
      </Container>
    </AppShell>
  )
}
