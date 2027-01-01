import type { ContentSectionData } from "@/types/content"

// Template text: the client's legal counsel or Data Protection Officer must review it before going live.
export const LEGAL_LAST_UPDATED = "January 1, 2027"

export interface LegalDocument {
  title: string
  sections: ContentSectionData[]
}

const em = (text: string) => ({ text, style: "em" as const })

export const PRIVACY_POLICY: LegalDocument = {
  title: "Privacy Policy",
  sections: [
    {
      title: "Who we are",
      blocks: [
        {
          type: "paragraph",
          text: [
            "AniMo is operated by {organization} (“we”). This policy explains what personal information AniMo collects and how it is used, in line with the Data Privacy Act of 2012 (Republic Act No. 10173).",
          ],
        },
      ],
    },
    {
      title: "Information we collect",
      blocks: [
        {
          type: "list",
          items: [
            {
              text: [
                em("Account details:"),
                " first and last name, email address and assigned role. Your password is stored only as a one-way hash and is never kept in readable form.",
              ],
            },
            {
              text: [
                em("Sign-in records:"),
                " the email entered, IP address, time and whether the sign-in succeeded. They are used to block repeated failed sign-ins.",
              ],
            },
            {
              text: [
                em("Activity records:"),
                " production records, imports, estimations and evaluations you create are linked to your account. Changes to data, users, roles and settings are kept in an audit log (passwords are never included).",
              ],
            },
            {
              text: [
                em("Content you submit:"),
                " feedback ratings and comments",
                { text: ", and contact messages including the name and email you enter", requires: "contact" },
                ".",
              ],
            },
            {
              text: [
                em("Uploaded files:"),
                " dataset files you import are kept in private storage as a record of what was imported.",
              ],
            },
            {
              requires: "chat",
              text: [
                em("Assistant messages:"),
                " questions you send to the AniMo Assistant are used to generate an answer. AniMo doesn't save the conversation, only how many messages you sent each day. Please don't include personal information in your questions.",
              ],
            },
          ],
        },
      ],
    },
    {
      title: "How we use it",
      blocks: [
        {
          type: "paragraph",
          text: [
            "To let you sign in and use the features your role allows, to keep the system secure, to keep an accountable record of changes,",
            { text: " to answer your messages,", requires: "contact" },
            " and to improve AniMo based on feedback.",
          ],
        },
      ],
    },
    {
      title: "Cookies and browser storage",
      blocks: [
        {
          type: "paragraph",
          text: [
            "AniMo uses one essential cookie that keeps you signed in. Your browser also stores your color-mode preference",
            { text: " and whether you've seen the guided tour", requires: "tour" },
            ". There are no advertising or analytics cookies.",
          ],
        },
      ],
    },
    {
      title: "Sharing",
      blocks: [
        {
          type: "paragraph",
          text: [
            "We don't sell personal information. It's processed only by the service providers that host the application, database and file storage (Cloudflare R2), under their data-protection terms, or when the law requires disclosure.",
          ],
        },
        {
          type: "paragraph",
          requires: "chat",
          text: [
            "Messages to the AniMo Assistant are processed by an AI model on Amazon Bedrock (Amazon Web Services), which may process them outside the Philippines and may keep them for a limited time to detect abuse. To answer questions about saved data, the production records, estimations, accuracy results and feedback ratings it needs are sent too. Your name and email address, and feedback comments, aren't.",
          ],
        },
      ],
    },
    {
      title: "Retention",
      blocks: [
        {
          type: "paragraph",
          text: [
            "Account details are kept while the account exists; deactivated accounts are kept so the history stays accurate. Sign-in records are deleted after 30 days.",
            { text: " Daily assistant message counts are deleted after about 30 days.", requires: "chat" },
            " The audit log, estimations",
            { text: " and feedback", unless: "contact" },
            { text: ", feedback and messages", requires: "contact" },
            " are kept as system records unless an administrator deletes them.",
          ],
        },
      ],
    },
    {
      title: "Security",
      blocks: [
        {
          type: "paragraph",
          text: [
            "Connections use HTTPS, passwords are hashed, access is limited by role, uploaded files are stored privately, and repeated failed sign-ins are blocked.",
          ],
        },
      ],
    },
    {
      title: "Your rights",
      blocks: [
        {
          type: "paragraph",
          text: [
            "You may ask to access or correct your personal information, or object to its processing, and ask for its deletion where it isn't needed for audit or legal purposes. Contact {contactEmail}. You may also file a complaint with the National Privacy Commission.",
          ],
        },
      ],
    },
    {
      title: "Changes",
      blocks: [
        {
          type: "paragraph",
          text: ["We may update this policy. The date above shows the latest version."],
        },
      ],
    },
  ],
}

const paragraph = (title: string, text: string): ContentSectionData => ({
  title,
  blocks: [{ type: "paragraph", text: [text] }],
})

export const TERMS_OF_USE: LegalDocument = {
  title: "Terms of Use",
  sections: [
    paragraph(
      "Acceptance",
      "By signing in to AniMo you agree to these terms. If you don't agree, don't use the system.",
    ),
    paragraph(
      "Accounts",
      "Accounts are issued by administrators of {organization}. Keep your password confidential; you're responsible for activity under your account. Administrators may deactivate accounts that break these terms.",
    ),
    paragraph(
      "Acceptable use",
      "Don't try to access data or functions outside your role, enter records you know are false, upload harmful files, or disrupt or overload the system.",
    ),
    paragraph(
      "Data you submit",
      "Only import or enter data you're allowed to use, and make sure it's as accurate as you can. Submitted records, changes and files are kept as part of the system's history.",
    ),
    paragraph(
      "Estimates are not guarantees",
      "Estimates, outlooks and recommendations are statistical projections from historical data. They can be wrong, and they don't account for events such as typhoons, drought or pests. Use them to support, not replace, professional judgment.",
    ),
    paragraph(
      "Availability",
      "AniMo is provided “as is”. Features may change, and the system may be unavailable for maintenance.",
    ),
    paragraph(
      "Limitation of liability",
      "To the extent permitted by law, {organization} isn't liable for losses from decisions made using AniMo's estimates or from interruptions of the service.",
    ),
    paragraph("Governing law", "These terms are governed by the laws of the Republic of the Philippines."),
    paragraph(
      "Changes and contact",
      "We may update these terms; the date above shows the latest version. Questions: {contactEmail}.",
    ),
  ],
}

export const LEGAL_COPY = {
  lastUpdated: "Last updated:",
  backToSignIn: "Back to sign in",
  loginNotice: {
    before: "By signing in, you agree to the ",
    terms: "Terms of Use",
    middle: " and acknowledge the ",
    privacy: "Privacy Policy",
    after: ".",
  },
}
