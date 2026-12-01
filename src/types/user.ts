import { z } from "zod";
import { PASSWORD_MIN_LENGTH, profileSchema } from "@/types/account";
import { PASSWORD_MAX_LENGTH } from "@/types/auth";

export const ADMIN_ROLE_NAME = "Admin";

const roleIdsSchema = z
  .array(z.string().min(1))
  .min(1, "Select at least one role")
  .transform((ids) => [...new Set(ids)]);

export const temporaryPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters`);

export const updateUserSchema = profileSchema.extend({
  roleIds: roleIdsSchema,
});

export const createUserSchema = updateUserSchema.extend({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .pipe(z.email("Enter a valid email")),
  password: temporaryPasswordSchema,
});

export const userIdSchema = z.string().min(1, "User is required");

export type CreateUserInput = z.input<typeof createUserSchema>;
export type UpdateUserInput = z.input<typeof updateUserSchema>;

export interface RoleOption {
  id: string;
  name: string;
  description: string | null;
}

export interface UserRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  roles: { id: string; name: string }[];
}
