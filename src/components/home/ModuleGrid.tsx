import { Box, Card, Center, Container, Flex, Heading, Icon, Link as ChakraLink, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import type { IconType } from "react-icons"
import {
  LuArrowRight,
  LuChartColumn,
  LuDatabase,
  LuFileText,
  LuLayoutGrid,
  LuSquareCheck,
  LuTrendingUp,
} from "react-icons/lu"
import { can } from "@/lib/guards"
import { onlyAvailable, type NavLink } from "@/lib/nav"
import type { CurrentUser } from "@/types/iam"

interface Module extends NavLink {
  description: string
  linkLabel: string
  icon: IconType
  // The IAM action a user needs to open the module's page.
  permission: string
}

// `available` stays false until the module's page exists, so no card links to a missing page.
const MODULES: Module[] = [
  {
    label: "Interactive Dashboard",
    description: "Filter by location, years and irrigation status to see summary figures and production charts.",
    linkLabel: "Open Dashboard",
    href: "/dashboard",
    icon: LuLayoutGrid,
    permission: "dashboard:Read",
    available: true,
  },
  {
    label: "Historical Rice Production Data",
    description:
      "Record yearly irrigated and non-irrigated production per location, import CSV or Excel files and review the history.",
    linkLabel: "Open Production Data",
    href: "/data",
    icon: LuDatabase,
    permission: "dataset:Read",
    available: true,
  },
  {
    label: "ARIMA-Based Estimation",
    description:
      "Forecast production for the coming years with 95% confidence intervals, a production outlook and a planting recommendation.",
    linkLabel: "Open Estimation",
    href: "/prediction",
    icon: LuTrendingUp,
    permission: "prediction:Read",
    available: true,
  },
  {
    label: "Data Visualization",
    description: "Compare production across years, locations and irrigation status with interactive charts.",
    linkLabel: "Open Visualizations",
    href: "/visualizations",
    icon: LuChartColumn,
    permission: "dashboard:Read",
    available: true,
  },
  {
    label: "Statistical Model Evaluation",
    description: "Check forecast accuracy using MAE, RMSE, MAPE, and residual diagnostic plots.",
    linkLabel: "Open Evaluation",
    href: "/evaluation",
    icon: LuSquareCheck,
    permission: "evaluation:Read",
    available: true,
  },
  {
    label: "Downloadable Reports",
    description: "Summarize production history, estimates and model accuracy in one report, and download it as PDF or CSV.",
    linkLabel: "Open Reports",
    href: "/reports",
    icon: LuFileText,
    permission: "prediction:Read",
    available: true,
  },
]

const padNumber = (value: number) => String(value).padStart(2, "0")

function ModuleCard({ module, position }: { module: Module; position: number }) {
  return (
    <Card.Root variant="elevated" size="md" h="full">
      <Card.Body gap="3">
        <Flex justify="space-between" align="start" gap="4">
          <Text fontSize="sm" fontWeight="semibold" color="brand.fg">
            {padNumber(position)}. Module
          </Text>
          <Center boxSize="11" rounded="lg" bg="brand.subtle" color="brand.fg" flexShrink="0">
            <Icon boxSize="5">
              <module.icon />
            </Icon>
          </Center>
        </Flex>
        <Card.Title as="h3" fontSize="lg" color="fg.heading">
          {module.label}
        </Card.Title>
        <Card.Description color="fg.muted">{module.description}</Card.Description>
      </Card.Body>
      <Card.Footer borderTopWidth="1px" borderColor="border.subtle" pt="4">
        <ChakraLink asChild fontWeight="semibold" color="brand.fg">
          <NextLink href={module.href}>
            {module.linkLabel} <LuArrowRight />
          </NextLink>
        </ChakraLink>
      </Card.Footer>
    </Card.Root>
  )
}

interface ModuleGridProps {
  user: CurrentUser
}

export function ModuleGrid({ user }: ModuleGridProps) {
  const modules = onlyAvailable(MODULES).filter((module) => can(user, module.permission))
  if (modules.length === 0) return null

  return (
    <Box as="section" py={{ base: "14", md: "20" }} aria-labelledby="modules-title">
      <Container maxW="7xl" px={{ base: "4", md: "8" }}>
        <Flex direction={{ base: "column", md: "row" }} justify="space-between" align={{ base: "start", md: "end" }} gap="4" mb="10">
          <Stack gap="2">
            <Text textStyle="eyebrow">Platform Capabilities</Text>
            <Heading as="h2" id="modules-title" textStyle="sectionTitle">
              Core Analytical Modules
            </Heading>
          </Stack>
          <Text color="fg.muted" maxW="md" textAlign={{ base: "start", md: "end" }}>
            Each module covers one step of turning historical production records into estimates you can act on.
          </Text>
        </Flex>

        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="6">
          {modules.map((module, index) => (
            <ModuleCard key={module.href} module={module} position={index + 1} />
          ))}
        </SimpleGrid>
      </Container>
    </Box>
  )
}
