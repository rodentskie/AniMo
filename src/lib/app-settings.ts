import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { DEFAULT_APP_SETTINGS, type AppSettings } from "@/types/app-settings";

export const APP_SETTINGS_ID = 1;

// Read on every request so a saved change reaches every page, including ones that would otherwise be prerendered.
export const getAppSettings = cache(async (): Promise<AppSettings> => {
  await connection();
  const row = await prisma.appSetting.findUnique({
    where: { id: APP_SETTINGS_ID },
    select: { themePreset: true, defaultColorMode: true, organizationName: true, privacyContactEmail: true },
  });
  return row ?? DEFAULT_APP_SETTINGS;
});
