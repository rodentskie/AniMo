"use server";

import { revalidatePath } from "next/cache";
import { APP_SETTINGS_ID } from "@/lib/app-settings";
import { withAuditUser } from "@/lib/audit";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { APP_MANAGE_SETTINGS } from "@/lib/iam";
import { appSettingsSchema, type AppSettings, type AppSettingsInput } from "@/types/app-settings";
import type { ActionResult } from "@/types/location";

const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function updateAppSettings(input: AppSettingsInput): Promise<ActionResult<AppSettings>> {
  const user = await authorize(APP_MANAGE_SETTINGS);
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = appSettingsSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

  try {
    const data = await withAuditUser(user.id, (tx) =>
      tx.appSetting.upsert({
        where: { id: APP_SETTINGS_ID },
        update: parsed.data,
        create: { id: APP_SETTINGS_ID, ...parsed.data },
        select: { themePreset: true, defaultColorMode: true, organizationName: true, privacyContactEmail: true },
      }),
    );
    revalidatePath("/", "layout");
    return { success: true, data };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}
