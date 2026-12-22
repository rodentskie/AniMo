import type { Metadata } from "next"
import { LegalPage } from "@/components/content/LegalPage"
import { TERMS_OF_USE } from "@/lib/legal-content"

export const metadata: Metadata = {
  title: TERMS_OF_USE.title,
}

// Public: excluded from the proxy so it can be read from the login page.
export default function TermsOfUsePage() {
  return <LegalPage document={TERMS_OF_USE} />
}
