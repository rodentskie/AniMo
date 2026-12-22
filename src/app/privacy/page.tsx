import type { Metadata } from "next"
import { LegalPage } from "@/components/content/LegalPage"
import { PRIVACY_POLICY } from "@/lib/legal-content"

export const metadata: Metadata = {
  title: PRIVACY_POLICY.title,
}

// Public: excluded from the proxy so it can be read from the login page.
export default function PrivacyPage() {
  return <LegalPage document={PRIVACY_POLICY} />
}
