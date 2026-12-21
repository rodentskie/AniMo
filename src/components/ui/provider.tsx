"use client"

import { ChakraProvider } from "@chakra-ui/react"
import type { ThemePreset } from "@/generated/prisma/enums"
import { THEME_SYSTEMS } from "@/lib/theme"
import {
  ColorModeProvider,
  type ColorModeProviderProps,
} from "./color-mode"

// The preset is passed by name: a SystemContext can't cross the server/client boundary.
export interface ProviderProps extends ColorModeProviderProps {
  themePreset: ThemePreset
}

export function Provider({ themePreset, ...props }: ProviderProps) {
  return (
    <ChakraProvider value={THEME_SYSTEMS[themePreset]}>
      <ColorModeProvider {...props} />
    </ChakraProvider>
  )
}
