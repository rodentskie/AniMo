// Features from later specs. Each spec flips its flag when it ships, so the About, Guide and legal copy
// never describes something that isn't live yet.
export const FEATURES = {
  seriesOptions: true, // spec 12: Combined series, historical years and horizon
  adf: true, // spec 13: ADF stationarity test
  paramModes: true, // spec 14: Automatic (AICc) / Manual / Active model
  excel: true, // spec 15: Excel import and export
  pdf: true, // spec 16: PDF report download
  contact: true, // spec 17: Contact Us
  map: true, // spec 18: location map
  residuals: true, // spec 19: residual diagnostics
  tour: true, // spec 20: guided tour
  chat: true, // feature spec 21: AniMo Assistant
} as const satisfies Record<string, boolean>

export type Feature = keyof typeof FEATURES

export interface FeatureGated {
  // Shown only once this feature has shipped.
  requires?: Feature
  // Shown only until this feature has shipped (the wording it replaces).
  unless?: Feature
}

export function isShipped(feature: Feature): boolean {
  return FEATURES[feature]
}

export function isVisible({ requires, unless }: FeatureGated): boolean {
  if (requires && !isShipped(requires)) return false
  if (unless && isShipped(unless)) return false
  return true
}

export const onlyVisible = <T extends FeatureGated>(items: T[]): T[] => items.filter(isVisible)
