// Features from later specs. Each spec flips its flag when it ships, so the About, Guide and legal copy
// never describes something that isn't live yet.
export const FEATURES = {
  seriesOptions: false, // spec 12: Combined series, historical years and horizon
  adf: false, // spec 13: ADF stationarity test
  paramModes: false, // spec 14: Automatic (AICc) / Manual / Active model
  excel: false, // spec 15: Excel import and export
  pdf: false, // spec 16: PDF report download
  contact: false, // spec 17: Contact Us
  map: false, // spec 18: location map
  residuals: false, // spec 19: residual diagnostics
  tour: false, // spec 20: guided tour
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
