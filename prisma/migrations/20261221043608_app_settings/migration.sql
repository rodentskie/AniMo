-- CreateEnum
CREATE TYPE "ThemePreset" AS ENUM ('FOREST_GOLD', 'CLASSIC');

-- CreateEnum
CREATE TYPE "ColorModeDefault" AS ENUM ('LIGHT', 'DARK', 'SYSTEM');

-- CreateTable
CREATE TABLE "app_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "themePreset" "ThemePreset" NOT NULL DEFAULT 'FOREST_GOLD',
    "defaultColorMode" "ColorModeDefault" NOT NULL DEFAULT 'LIGHT',
    "organizationName" TEXT,
    "privacyContactEmail" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_settings_pkey" PRIMARY KEY ("id")
);

-- Audit configuration changes ("recordId" = "id").
CREATE TRIGGER audit_app_setting
AFTER INSERT OR UPDATE OR DELETE ON "app_settings"
FOR EACH ROW EXECUTE FUNCTION audit_log_trigger();

-- Singleton row with the defaults (Forest & Gold, light mode).
INSERT INTO "app_settings" ("id", "updatedAt") VALUES (1, now()) ON CONFLICT DO NOTHING;
