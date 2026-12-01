"use client"

import { HStack, IconButton } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuKeyRound, LuPencil, LuPower, LuPowerOff } from "react-icons/lu"
import { resetUserPassword, setUserActive } from "@/actions/users"
import { toaster } from "@/components/ui/toaster"
import { ResetPasswordDialog } from "@/components/users/ResetPasswordDialog"
import { UserFormDialog } from "@/components/users/UserFormDialog"
import type { ActionResult } from "@/types/location"
import type { RoleOption, UserRow } from "@/types/user"

interface UserRowActionsProps {
  user: UserRow
  roles: RoleOption[]
  isSelf: boolean
}

export function UserRowActions({ user, roles, isSelf }: UserRowActionsProps) {
  const [isPending, startTransition] = useTransition()
  const name = `${user.firstName} ${user.lastName}`

  function run(action: () => Promise<ActionResult<unknown>>, successTitle: string): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        const result = await action()
        if (!result.success) {
          toaster.create({ type: "error", title: "Action failed", description: result.error, closable: true })
          resolve(false)
          return
        }
        toaster.create({ type: "success", title: successTitle, description: name })
        resolve(true)
      })
    })
  }

  return (
    <HStack gap="1" justify="flex-end">
      <UserFormDialog
        user={user}
        roles={roles}
        trigger={
          <IconButton aria-label={`Edit ${name}`} title="Edit" size="xs" variant="ghost" disabled={isPending}>
            <LuPencil />
          </IconButton>
        }
      />
      <ResetPasswordDialog
        name={name}
        isPending={isPending}
        onConfirm={(password) => run(() => resetUserPassword(user.id, password), "Password reset")}
        trigger={
          <IconButton
            aria-label={`Reset password for ${name}`}
            title="Reset password"
            size="xs"
            variant="ghost"
            disabled={isPending}
          >
            <LuKeyRound />
          </IconButton>
        }
      />
      {!isSelf && (
        <IconButton
          aria-label={user.isActive ? `Deactivate ${name}` : `Activate ${name}`}
          title={user.isActive ? "Deactivate" : "Activate"}
          size="xs"
          variant="ghost"
          disabled={isPending}
          onClick={() =>
            run(() => setUserActive(user.id, !user.isActive), user.isActive ? "User deactivated" : "User activated")
          }
        >
          {user.isActive ? <LuPowerOff /> : <LuPower />}
        </IconButton>
      )}
    </HStack>
  )
}
