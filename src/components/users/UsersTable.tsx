import { Badge, HStack, Table, Text } from "@chakra-ui/react"
import { UserRowActions } from "@/components/users/UserRowActions"
import type { RoleOption, UserRow } from "@/types/user"

interface UsersTableProps {
  users: UserRow[]
  roles: RoleOption[]
  currentUserId: string
  canManage: boolean
}

// Fixed time zone so the date doesn't depend on the server's (UTC on Vercel).
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
})

export function UsersTable({ users, roles, currentUserId, canManage }: UsersTableProps) {
  if (users.length === 0) {
    return <Text color="fg.muted">No users yet.</Text>
  }

  return (
    <Table.ScrollArea borderWidth="1px" rounded="md">
      <Table.Root size="sm" interactive>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Name</Table.ColumnHeader>
            <Table.ColumnHeader>Email</Table.ColumnHeader>
            <Table.ColumnHeader>Roles</Table.ColumnHeader>
            <Table.ColumnHeader>Status</Table.ColumnHeader>
            <Table.ColumnHeader>Last login</Table.ColumnHeader>
            {canManage && <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {users.map((user) => (
            <Table.Row key={user.id}>
              <Table.Cell>
                {user.firstName} {user.lastName}
                {user.id === currentUserId && (
                  <Text as="span" color="fg.muted">
                    {" "}
                    (you)
                  </Text>
                )}
              </Table.Cell>
              <Table.Cell>{user.email}</Table.Cell>
              <Table.Cell>
                <HStack gap="1" wrap="wrap">
                  {user.roles.map((role) => (
                    <Badge key={role.id} variant="outline">
                      {role.name}
                    </Badge>
                  ))}
                </HStack>
              </Table.Cell>
              <Table.Cell>
                <Badge colorPalette={user.isActive ? "green" : "gray"}>{user.isActive ? "Active" : "Inactive"}</Badge>
              </Table.Cell>
              <Table.Cell>
                {user.lastLoginAt ? DATE_TIME_FORMAT.format(user.lastLoginAt) : <Text color="fg.subtle">Never</Text>}
              </Table.Cell>
              {canManage && (
                <Table.Cell textAlign="end">
                  <UserRowActions user={user} roles={roles} isSelf={user.id === currentUserId} />
                </Table.Cell>
              )}
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
