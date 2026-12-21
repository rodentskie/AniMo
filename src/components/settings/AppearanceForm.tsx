"use client"

import { Box, Button, Field, Fieldset, HStack, Input, RadioCard, SegmentGroup, SimpleGrid, Stack } from "@chakra-ui/react"
import { useRouter } from "next/navigation"
import { useState, useTransition, type FormEvent } from "react"
import { z } from "zod"
import { updateAppSettings } from "@/actions/app-settings"
import { toaster } from "@/components/ui/toaster"
import { THEME_PRESET_OPTIONS } from "@/lib/theme"
import { APP_SETTINGS_TEXT_MAX_LENGTH, appSettingsSchema, type AppSettings } from "@/types/app-settings"

type FieldErrors = Partial<Record<keyof AppSettings, string>>

const COLOR_MODE_OPTIONS = [
  { value: "LIGHT", label: "Light" },
  { value: "DARK", label: "Dark" },
  { value: "SYSTEM", label: "System" },
]

interface AppearanceFormProps {
  settings: AppSettings
}

function PresetSwatches({ colors }: { colors: string[] }) {
  return (
    <HStack gap="1.5" aria-hidden>
      {colors.map((color, index) => (
        <Box key={index} boxSize="6" borderRadius="full" borderWidth="1px" borderColor="border" bg={color} />
      ))}
    </HStack>
  )
}

export function AppearanceForm({ settings }: AppearanceFormProps) {
  const router = useRouter()
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [isPending, startTransition] = useTransition()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = appSettingsSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error)
      setFieldErrors({
        themePreset: errors.themePreset?.[0],
        defaultColorMode: errors.defaultColorMode?.[0],
        organizationName: errors.organizationName?.[0],
        privacyContactEmail: errors.privacyContactEmail?.[0],
      })
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = await updateAppSettings(parsed.data)
      if (!result.success) {
        toaster.create({ type: "error", title: "Couldn't save settings", description: result.error, closable: true })
        return
      }
      // Chakra's global token styles and next-themes' default are only applied on page load.
      const appearanceChanged =
        parsed.data.themePreset !== settings.themePreset || parsed.data.defaultColorMode !== settings.defaultColorMode
      if (appearanceChanged) {
        window.location.reload()
        return
      }
      toaster.create({ type: "success", title: "Appearance settings saved" })
      router.refresh()
    })
  }

  return (
    <Stack asChild gap="8">
      <form onSubmit={handleSubmit} noValidate>
        <RadioCard.Root name="themePreset" defaultValue={settings.themePreset} colorPalette="brand">
          <RadioCard.Label>Theme preset</RadioCard.Label>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            {THEME_PRESET_OPTIONS.map((preset) => (
              <RadioCard.Item key={preset.value} value={preset.value}>
                <RadioCard.ItemHiddenInput />
                <RadioCard.ItemControl>
                  <RadioCard.ItemContent gap="3">
                    <PresetSwatches colors={preset.swatches} />
                    <RadioCard.ItemText>{preset.label}</RadioCard.ItemText>
                    <RadioCard.ItemDescription>{preset.description}</RadioCard.ItemDescription>
                  </RadioCard.ItemContent>
                  <RadioCard.ItemIndicator />
                </RadioCard.ItemControl>
              </RadioCard.Item>
            ))}
          </SimpleGrid>
        </RadioCard.Root>

        <Fieldset.Root invalid={!!fieldErrors.defaultColorMode}>
          <Fieldset.Legend>Default color mode</Fieldset.Legend>
          <Fieldset.HelperText>
            Used for everyone who hasn&apos;t picked a mode with the light/dark switch on their device.
          </Fieldset.HelperText>
          <Fieldset.Content>
            <SegmentGroup.Root name="defaultColorMode" defaultValue={settings.defaultColorMode} alignSelf="flex-start">
              <SegmentGroup.Indicator />
              {COLOR_MODE_OPTIONS.map((option) => (
                <SegmentGroup.Item key={option.value} value={option.value}>
                  <SegmentGroup.ItemText>{option.label}</SegmentGroup.ItemText>
                  <SegmentGroup.ItemHiddenInput />
                </SegmentGroup.Item>
              ))}
            </SegmentGroup.Root>
          </Fieldset.Content>
          <Fieldset.ErrorText>{fieldErrors.defaultColorMode}</Fieldset.ErrorText>
        </Fieldset.Root>

        <Fieldset.Root>
          <Fieldset.Legend>Organization</Fieldset.Legend>
          <Fieldset.HelperText>Shown in the Privacy Policy and Terms of Use.</Fieldset.HelperText>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Field.Root invalid={!!fieldErrors.organizationName}>
              <Field.Label>Organization name</Field.Label>
              <Input
                name="organizationName"
                autoComplete="organization"
                maxLength={APP_SETTINGS_TEXT_MAX_LENGTH}
                defaultValue={settings.organizationName ?? ""}
              />
              <Field.ErrorText>{fieldErrors.organizationName}</Field.ErrorText>
            </Field.Root>
            <Field.Root invalid={!!fieldErrors.privacyContactEmail}>
              <Field.Label>Privacy contact email</Field.Label>
              <Input
                name="privacyContactEmail"
                type="email"
                autoComplete="email"
                maxLength={APP_SETTINGS_TEXT_MAX_LENGTH}
                defaultValue={settings.privacyContactEmail ?? ""}
              />
              <Field.ErrorText>{fieldErrors.privacyContactEmail}</Field.ErrorText>
            </Field.Root>
          </SimpleGrid>
        </Fieldset.Root>

        <HStack justify="flex-end">
          <Button type="submit" loading={isPending} loadingText="Saving">
            Save settings
          </Button>
        </HStack>
      </form>
    </Stack>
  )
}
