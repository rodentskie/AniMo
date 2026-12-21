import { Card, Table, Text } from "@chakra-ui/react"
import { DownloadUploadButton } from "@/components/data/DownloadUploadButton"
import type { DatasetUploadRow } from "@/types/dataset-import"

interface RecentImportsTableProps {
  uploads: DatasetUploadRow[]
}

// Fixed time zone so the date doesn't depend on the server's (UTC on Vercel).
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
})

export function RecentImportsTable({ uploads }: RecentImportsTableProps) {
  return (
    <Card.Root>
      <Card.Header>
        <Card.Title>Recent imports</Card.Title>
        <Card.Description>The last 10 CSV files imported for all locations</Card.Description>
      </Card.Header>
      <Card.Body>
        {uploads.length === 0 ? (
          <Text color="fg.muted">No files imported yet.</Text>
        ) : (
          <Table.ScrollArea borderWidth="1px" borderColor="border.subtle" rounded="lg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row bg="bg.subtle">
                  <Table.ColumnHeader>File</Table.ColumnHeader>
                  <Table.ColumnHeader>Uploaded by</Table.ColumnHeader>
                  <Table.ColumnHeader>Date</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Rows</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">New</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Updated</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Download</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {uploads.map((upload) => (
                  <Table.Row key={upload.id}>
                    <Table.Cell maxW="48" truncate title={upload.fileName}>
                      {upload.fileName}
                    </Table.Cell>
                    <Table.Cell whiteSpace="nowrap">{upload.uploadedBy}</Table.Cell>
                    <Table.Cell whiteSpace="nowrap">{DATE_TIME_FORMAT.format(upload.createdAt)}</Table.Cell>
                    <Table.Cell textAlign="end">{upload.rowCount}</Table.Cell>
                    <Table.Cell textAlign="end">{upload.insertedCount}</Table.Cell>
                    <Table.Cell textAlign="end">{upload.updatedCount}</Table.Cell>
                    <Table.Cell textAlign="end">
                      <DownloadUploadButton uploadId={upload.id} fileName={upload.fileName} />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </Card.Body>
    </Card.Root>
  )
}
