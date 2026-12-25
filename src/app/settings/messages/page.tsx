import { Container, Stack } from "@chakra-ui/react"
import type { Metadata } from "next"
import { PageHeader } from "@/components/content/PageHeader"
import { AppShell } from "@/components/layout/AppShell"
import { MessagesTable } from "@/components/settings/MessagesTable"
import { can, requirePermission } from "@/lib/guards"
import { CONTACT_DELETE, CONTACT_READ } from "@/lib/iam"
import { prisma } from "@/lib/prisma"
import type { ContactMessageRow } from "@/types/contact"

export const metadata: Metadata = {
  title: "Messages",
}

const PAGE_SIZE = 20

// Fixed time zone so the date doesn't depend on the server's (UTC on Vercel).
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
})

interface MessagesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

// Missing, invalid and out-of-range pages (e.g. after deleting the last message on one) fall back to a real page.
function resolvePage(value: string | string[] | undefined, count: number): number {
  const page = Number(value)
  if (!Number.isInteger(page) || page < 1) return 1
  return Math.min(page, Math.max(1, Math.ceil(count / PAGE_SIZE)))
}

async function getMessageRows(page: number): Promise<ContactMessageRow[]> {
  const messages = await prisma.contactMessage.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: { id: true, name: true, email: true, subject: true, message: true, readAt: true, createdAt: true },
  })
  return messages.map(({ readAt, createdAt, ...message }) => ({
    ...message,
    isRead: readAt !== null,
    receivedAt: DATE_TIME_FORMAT.format(createdAt),
  }))
}

export default async function MessagesPage({ searchParams }: MessagesPageProps) {
  const user = await requirePermission(CONTACT_READ)
  const [params, count] = await Promise.all([searchParams, prisma.contactMessage.count()])
  const page = resolvePage(params.page, count)
  const messages = await getMessageRows(page)

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <PageHeader title="Messages" subtitle="Inquiries sent from the Contact Us page." />
          <MessagesTable
            messages={messages}
            count={count}
            page={page}
            pageSize={PAGE_SIZE}
            canDelete={can(user, CONTACT_DELETE)}
          />
        </Stack>
      </Container>
    </AppShell>
  )
}
