import { z } from "zod";
import { ColorModeDefault, ThemePreset } from "@/generated/prisma/enums";

export { ColorModeDefault, ThemePreset };

export const APP_SETTINGS_TEXT_MAX_LENGTH = 150;

export interface AppSettings {
  themePreset: ThemePreset;
  defaultColorMode: ColorModeDefault;
  organizationName: string | null;
  privacyContactEmail: string | null;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  themePreset: ThemePreset.FOREST_GOLD,
  defaultColorMode: ColorModeDefault.LIGHT,
  organizationName: null,
  privacyContactEmail: null,
};

const optionalText = (label: string) =>
  z
    .string()
    .trim()
    .max(APP_SETTINGS_TEXT_MAX_LENGTH, `${label} must be at most ${APP_SETTINGS_TEXT_MAX_LENGTH} characters`)
    .nullish()
    .transform((value) => (value ? value : null));

export const appSettingsSchema = z.object({
  themePreset: z.enum(ThemePreset, { error: "Choose a theme preset" }),
  defaultColorMode: z.enum(ColorModeDefault, { error: "Choose a default color mode" }),
  organizationName: optionalText("Organization name"),
  privacyContactEmail: optionalText("Privacy contact email").pipe(
    z.email("Enter a valid email address").nullable(),
  ),
});

export type AppSettingsInput = z.input<typeof appSettingsSchema>;
export type AppSettingsData = z.output<typeof appSettingsSchema>;
