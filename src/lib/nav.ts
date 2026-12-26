import type { IconType } from "react-icons"
import { LuSettings } from "react-icons/lu"
import { FEATURES } from "@/lib/features"

export interface NavLink {
  label: string
  href: string
  // False until the page exists (its spec has shipped), so no link is dead.
  available: boolean
  // IAM action needed to open the page; the link is hidden without it (see AppShell).
  permission?: string
}

export interface NavDropdownItem extends NavLink {
  subtitle: string
}

export interface UserMenuItem {
  label: string
  href: string
  icon: IconType
}

export const onlyAvailable = <T extends NavLink>(links: T[]): T[] => links.filter((link) => link.available)

const availableOrNull = (link: NavLink): NavLink | null => (link.available ? link : null)

export const MAIN_LINKS: NavLink[] = onlyAvailable([
  { label: "Home", href: "/", available: true },
  { label: "Dashboard", href: "/dashboard", available: true },
  { label: "Data", href: "/data", available: true },
  { label: "Estimation", href: "/prediction", available: true },
  { label: "Visualizations", href: "/visualizations", available: true },
])

export const ANALYSIS_GUIDE_LABEL = "Analysis & Guide"

export const ANALYSIS_GUIDE_ITEMS: NavDropdownItem[] = onlyAvailable([
  { label: "Model Evaluation", subtitle: "MAE, RMSE, MAPE & residual checks", href: "/evaluation", available: true },
  { label: "Results & Interpretation", subtitle: "Plain-language ARIMA insights", href: "/interpretation", available: true },
  { label: "Report Generator", subtitle: "PDF, CSV, and printable reports", href: "/reports", available: true },
  { label: "About AniMo", subtitle: "Objectives, methodology & scope", href: "/about", available: true },
  { label: "User Guide", subtitle: "Tutorials, terms & FAQ search", href: "/guide", available: true },
  { label: "Definition of Terms", subtitle: "Glossary of key terms", href: "/terms", available: true },
  {
    label: "Contact Us",
    subtitle: "Send project inquiries",
    href: "/contact",
    available: FEATURES.contact,
    permission: "contact:Submit",
  },
])

// Opens the guided tour once spec 20 ships; until then it links to the User Guide.
export const GET_STARTED_LINK = availableOrNull({ label: "Get Started", href: "/guide", available: true })

export const DASHBOARD_LINK = availableOrNull({ label: "Dashboard", href: "/dashboard", available: true })
export const USER_GUIDE_LINK = availableOrNull({ label: "User Guide", href: "/guide", available: true })

// The guided tour ships with spec 20; until then its buttons are hidden.
export const GUIDED_TOUR_AVAILABLE = FEATURES.tour

// In-page anchor for the home page's "How AniMo Works" section.
export const PIPELINE_SECTION_ID = "how-it-works"

export interface FooterColumn {
  title: string
  links: NavLink[]
}

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Platform Navigation",
    links: onlyAvailable([
      { label: "Dashboard", href: "/dashboard", available: true },
      { label: "Production Data", href: "/data", available: true },
      { label: "Estimation", href: "/prediction", available: true },
      { label: "Visualizations", href: "/visualizations", available: true },
    ]),
  },
  {
    title: "Research & Support",
    links: onlyAvailable([
      { label: "About AniMo & Methodology", href: "/about", available: true },
      { label: "Model Evaluation", href: "/evaluation", available: true },
      { label: "User Guide & FAQ", href: "/guide", available: true },
      { label: "Contact Us", href: "/contact", available: FEATURES.contact, permission: "contact:Submit" },
    ]),
  },
]

export const LEGAL_LINKS: NavLink[] = onlyAvailable([
  { label: "Privacy Policy", href: "/privacy", available: true },
  { label: "Terms of Use", href: "/terms-of-use", available: true },
])

export const USER_MENU_ITEMS: UserMenuItem[] = [{ label: "Settings", href: "/settings", icon: LuSettings }]

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function isAnyActive(pathname: string, links: NavLink[]): boolean {
  return links.some((link) => isActivePath(pathname, link.href))
}
