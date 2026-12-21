import type { IconType } from "react-icons"
import { LuSettings } from "react-icons/lu"

export interface NavLink {
  label: string
  href: string
  // False until the page exists (its spec has shipped), so no link is dead.
  available: boolean
}

export interface NavDropdownItem extends NavLink {
  subtitle: string
}

export interface UserMenuItem {
  label: string
  href: string
  icon: IconType
}

const onlyAvailable = <T extends NavLink>(links: T[]): T[] => links.filter((link) => link.available)

export const MAIN_LINKS: NavLink[] = onlyAvailable([
  { label: "Home", href: "/", available: true },
  { label: "Dashboard", href: "/dashboard", available: false },
  { label: "Data", href: "/data", available: true },
  { label: "Estimation", href: "/prediction", available: true },
  { label: "Visualizations", href: "/visualizations", available: false },
])

export const ANALYSIS_GUIDE_LABEL = "Analysis & Guide"

export const ANALYSIS_GUIDE_ITEMS: NavDropdownItem[] = onlyAvailable([
  { label: "Model Evaluation", subtitle: "MAE, RMSE, MAPE & user feedback", href: "/evaluation", available: true },
  { label: "Results & Interpretation", subtitle: "Plain-language ARIMA insights", href: "/interpretation", available: false },
  { label: "Report Generator", subtitle: "Printable report & CSV", href: "/reports", available: false },
  { label: "About AniMo", subtitle: "Objectives, methodology & scope", href: "/about", available: false },
  { label: "User Guide", subtitle: "Tutorials, terms & FAQ search", href: "/guide", available: false },
  { label: "Definition of Terms", subtitle: "Glossary of key terms", href: "/terms", available: true },
])

// Opens the guided tour once spec 20 ships; until then it links to the User Guide.
const GET_STARTED: NavLink = { label: "Get Started", href: "/guide", available: false }
export const GET_STARTED_LINK: NavLink | null = GET_STARTED.available ? GET_STARTED : null

export interface FooterColumn {
  title: string
  links: NavLink[]
}

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Platform Navigation",
    links: onlyAvailable([
      { label: "Dashboard", href: "/dashboard", available: false },
      { label: "Production Data", href: "/data", available: true },
      { label: "Estimation", href: "/prediction", available: true },
      { label: "Visualizations", href: "/visualizations", available: false },
    ]),
  },
  {
    title: "Research & Support",
    links: onlyAvailable([
      { label: "About AniMo & Methodology", href: "/about", available: false },
      { label: "Model Evaluation", href: "/evaluation", available: true },
      { label: "User Guide & FAQ", href: "/guide", available: false },
    ]),
  },
]

export const LEGAL_LINKS: NavLink[] = onlyAvailable([
  { label: "Privacy Policy", href: "/privacy", available: false },
  { label: "Terms of Use", href: "/terms-of-use", available: false },
])

export const USER_MENU_ITEMS: UserMenuItem[] = [{ label: "Settings", href: "/settings", icon: LuSettings }]

// Pages the home search can jump to; the href also matches, so "prediction" finds Estimation.
export const SEARCHABLE_LINKS: Pick<NavLink, "label" | "href">[] = [
  ...MAIN_LINKS,
  ...ANALYSIS_GUIDE_ITEMS,
  ...USER_MENU_ITEMS,
]

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function isAnyActive(pathname: string, links: NavLink[]): boolean {
  return links.some((link) => isActivePath(pathname, link.href))
}
