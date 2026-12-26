import { Badge, Center, Image, Table, Text } from "@chakra-ui/react"
import { LuImage } from "react-icons/lu"
import { LocationRowActions } from "@/components/locations/LocationRowActions"
import type { LocationRow } from "@/types/location"

interface LocationsTableProps {
  locations: LocationRow[]
  canUpdate: boolean
  canDelete: boolean
}

function EmptyCell() {
  return <Text color="fg.subtle">—</Text>
}

function Thumbnail({ url }: { url: string | null }) {
  if (url) return <Image src={url} alt="" loading="lazy" w="12" h="8" rounded="sm" objectFit="cover" />
  return (
    <Center w="12" h="8" rounded="sm" bg="bg.muted" color="fg.muted" aria-hidden>
      <LuImage />
    </Center>
  )
}

export function LocationsTable({ locations, canUpdate, canDelete }: LocationsTableProps) {
  const showActions = canUpdate || canDelete

  if (locations.length === 0) {
    return <Text color="fg.muted">No locations yet.</Text>
  }

  return (
    <Table.ScrollArea borderWidth="1px" rounded="md">
      <Table.Root size="sm" interactive>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader w="16">Photo</Table.ColumnHeader>
            <Table.ColumnHeader>Province</Table.ColumnHeader>
            <Table.ColumnHeader>Municipality</Table.ColumnHeader>
            <Table.ColumnHeader>Barangay</Table.ColumnHeader>
            <Table.ColumnHeader>Status</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Records</Table.ColumnHeader>
            {showActions && <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {locations.map((location) => (
            <Table.Row key={location.id}>
              <Table.Cell>
                <Thumbnail url={location.imageUrl} />
              </Table.Cell>
              <Table.Cell>
                {location.province}
                {location.latitude === null && (
                  <Text textStyle="xs" color="fg.muted">
                    No coordinates
                  </Text>
                )}
              </Table.Cell>
              <Table.Cell>{location.municipality ?? <EmptyCell />}</Table.Cell>
              <Table.Cell>{location.barangay ?? <EmptyCell />}</Table.Cell>
              <Table.Cell>
                <Badge colorPalette={location.isActive ? "green" : "gray"}>
                  {location.isActive ? "Active" : "Inactive"}
                </Badge>
              </Table.Cell>
              <Table.Cell textAlign="end">{location.recordCount}</Table.Cell>
              {showActions && (
                <Table.Cell textAlign="end">
                  <LocationRowActions location={location} canUpdate={canUpdate} canDelete={canDelete} />
                </Table.Cell>
              )}
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  )
}
