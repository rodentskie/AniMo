# Fix UI 17 - Contact Us

## Overview

The prototype has a **Contact Us** page (screen 23). It has a "Project Information" card and a "Send a Message" form (Name, Email Address, Subject, Message), and it's linked from the "Analysis & Guide" menu and the footer. This spec adds the page, a table for the messages, an IAM resource, and an admin inbox in Settings. No email is sent (there's no mail provider); admins read the messages in the app.

Tag: **API + schema + IAM**. Ref: 6, 22, 23.

Depends on: 02 (nav, footer), 01 (theme).

## Requirements

### 1. Schema

```prisma
model ContactMessage {
  id        String    @id @default(cuid())
  userId    String
  name      String    // max 100
  email     String    // max 254, as entered
  subject   String    // max 150
  message   String    // max 5000
  readAt    DateTime?
  createdAt DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([createdAt])
  @@map("contact_messages")
}
```

- Add `contactMessages ContactMessage[]` to `User`. Migration `add_contact_messages`.
- **Not audited** (same reasoning as `feedback`: it has `userId` and only `readAt` changes).
- Update [database-schema.md](../database-schema.md): overview table, ERD (`users ──< contact_messages`), Not audited list, and the resources table.

### 2. IAM

- New resource **`contact`** with actions **`Submit`**, **`Read`** and **`Delete`**. Add them to the action list in [iam.ts](../../src/lib/iam.ts).
- `prisma/seed.ts`: `AnalystAccess` and `ViewerAccess` get `contact:Submit`. `AdministratorAccess` already has `*`.
- Existing deployments: a SQL step in the same migration appends `'contact:Submit'` to the statements of the `AnalystAccess` and `ViewerAccess` system policies (only when it's not already there).

### 3. Actions (`src/actions/contact.ts`)

| Action                      | Permission       | Notes                                                                              |
| --------------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| `submitContactMessage`      | `contact:Submit` | Zod: trimmed, length limits above, valid email. Max **5 messages per user per hour** (count query) → "You've sent several messages recently. Please try again later." |
| `markContactMessageRead`    | `contact:Read`   | Sets or clears `readAt`.                                                           |
| `deleteContactMessage`      | `contact:Delete` |                                                                                    |

Each returns `{ success, data, error }` and uses try/catch.

### 4. Contact page `/contact` (screen 23)

- Breadcrumb "Home / Contact Us", title, subtitle "Have questions about AniMo's ARIMA methodology, dataset formatting, or locations? Send an inquiry below."
- Two columns (stacked on mobile):
  - **Project Information** card: bold "AniMo" + the full project title, a divider, then **Locations:** (active location names from the DB) and **Core Variables:** Time (Year), Historical Rice Production (Metric Tons), Irrigation Status (Irrigated / Non-irrigated).
  - **Send a Message** card: Name (prefilled with the user's name), Email Address (prefilled), Subject ("Dataset inquiry, ARIMA question, or feedback"), Message textarea ("Write your question or feedback here…"), then the **Send Message** button (solid forest). Success → toast + reset Subject/Message.
- Hidden for users without `contact:Submit`.

### 5. Admin inbox `/settings/messages`

- `requirePermission("contact:Read")`. Linked from the Settings navigation with an unread-count badge.
- A table: Received · From (name + email) · Subject · Status (Unread badge). Newest first, paginated (20).
- Clicking a row opens a dialog with the full message, a "Reply by email" `mailto:` link, Mark as read/unread, and Delete (confirm; needs `contact:Delete`).

### 6. Navigation

- Add **Contact Us** ("Send project inquiries") to the "Analysis & Guide" dropdown (spec 02) and to the footer's Research & Support column.

### Feature flag

- Set `contact` to shipped in `src/lib/features.ts` (spec 10), so the About, Guide and FAQ text that mentions this feature appears.

## Acceptance

- [ ] Viewer and Analyst can send; only Admin sees the inbox.
- [ ] Rate limit works; validation errors show next to the fields.
- [ ] The migration grants `contact:Submit` to existing system policies, and running it twice is safe.
- [ ] `npm run db:status` is clean.

## Files

- **New:** migration, `src/actions/contact.ts`, `src/types/contact.ts`, `src/app/contact/page.tsx`, `src/app/settings/messages/page.tsx`, `src/components/contact/{ProjectInfoCard,ContactForm}.tsx`, `src/components/settings/{MessagesTable,MessageDialog}.tsx`
- **Changed:** `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/iam.ts`, `src/lib/nav.ts`, `src/components/layout/{NavDropdown,Footer}.tsx`, `context/database-schema.md`
