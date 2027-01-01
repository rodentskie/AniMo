import type { Metadata } from "next"
import { JetBrains_Mono, Montserrat, Noto_Sans } from "next/font/google"
import { ChatPanel } from "@/components/chat/ChatPanel"
import { TourModal } from "@/components/tour/TourModal"
import { EmotionRegistry } from "@/components/ui/emotion-registry"
import { Provider } from "@/components/ui/provider"
import { Toaster } from "@/components/ui/toaster"
import type { ColorModeDefault } from "@/generated/prisma/enums"
import { getAppSettings } from "@/lib/app-settings"

const headingFont = Montserrat({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-heading",
  display: "swap",
})

const bodyFont = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
})

const monoFont = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-mono",
  display: "swap",
})

const DEFAULT_THEMES: Record<ColorModeDefault, string> = {
  LIGHT: "light",
  DARK: "dark",
  SYSTEM: "system",
}

export const metadata: Metadata = {
  title: {
    default: "AniMo",
    template: "%s | AniMo",
  },
  description:
    "AniMo estimates rice production using an ARIMA (Autoregressive Integrated Moving Average) time-series model.",
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { themePreset, defaultColorMode } = await getAppSettings()
  const fontVariables = [headingFont.variable, bodyFont.variable, monoFont.variable].join(" ")

  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        <EmotionRegistry>
          <Provider
            themePreset={themePreset}
            defaultTheme={DEFAULT_THEMES[defaultColorMode]}
            enableSystem={defaultColorMode === "SYSTEM"}
          >
            {props.children}
            <ChatPanel />
            <TourModal />
            <Toaster />
          </Provider>
        </EmotionRegistry>
      </body>
    </html>
  )
}
