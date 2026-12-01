import { Container, Heading, HStack, Stack, Text } from "@chakra-ui/react"
import type { Metadata } from "next"
import { AppShell } from "@/components/layout/AppShell"
import { ModelFormDialog } from "@/components/models/ModelFormDialog"
import { ModelsTable } from "@/components/models/ModelsTable"
import { can, requirePermission } from "@/lib/guards"
import { prisma } from "@/lib/prisma"
import type { ModelRow } from "@/types/model"

export const metadata: Metadata = {
  title: "ARIMA Models",
}

async function getModelRows(): Promise<ModelRow[]> {
  const models = await prisma.arimaModel.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      p: true,
      d: true,
      q: true,
      isActive: true,
      createdAt: true,
      _count: { select: { predictions: true } },
    },
  })

  return models.map(({ _count, ...model }) => ({ ...model, hasPredictions: _count.predictions > 0 }))
}

export default async function ModelsPage() {
  const user = await requirePermission("model:Read")
  const models = await getModelRows()
  const permissions = {
    canUpdate: can(user, "model:Update"),
    canActivate: can(user, "model:Activate"),
    canDelete: can(user, "model:Delete"),
  }

  return (
    <AppShell user={user}>
      <Container maxW="7xl" px={{ base: "4", md: "8" }} py={{ base: "8", md: "12" }}>
        <Stack gap="6">
          <HStack justify="space-between" align="flex-start" gap="4" wrap="wrap">
            <Stack gap="1">
              <Heading as="h1" size="2xl">
                ARIMA Models
              </Heading>
              <Text color="fg.muted">
                Model configurations used for forecasting. The active model is used for new predictions.
              </Text>
            </Stack>
            {can(user, "model:Create") && <ModelFormDialog />}
          </HStack>
          <ModelsTable models={models} {...permissions} />
        </Stack>
      </Container>
    </AppShell>
  )
}
