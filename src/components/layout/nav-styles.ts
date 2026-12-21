import type { SystemStyleObject } from "@chakra-ui/react"

// Forest text in light mode; a light green in dark mode so it stays readable.
const ACTIVE_COLOR = { _light: "brand.900", _dark: "brand.200" }

// Kept on hover too, so the active link doesn't turn grey under the pointer.
export const NAV_LINK_ACTIVE_STYLES: SystemStyleObject = {
  color: ACTIVE_COLOR,
  borderColor: ACTIVE_COLOR,
  _hover: { color: ACTIVE_COLOR },
}

export const NAV_LINK_STYLES: SystemStyleObject = {
  fontSize: "sm",
  fontWeight: "medium",
  color: "fg.muted",
  pb: "1",
  borderBottomWidth: "2px",
  borderColor: "transparent",
  _hover: { color: "fg", textDecoration: "none" },
  _currentPage: NAV_LINK_ACTIVE_STYLES,
}
