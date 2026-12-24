"use client"

import { Alert, Button, CloseButton, Dialog, Link, List, Portal, Stack, Text, type FileUploadFileRejectDetails } from "@chakra-ui/react"
import { useState, useTransition } from "react"
import { LuDownload, LuUpload } from "react-icons/lu"
import { importProductionDataset } from "@/actions/production"
import { FileUploadDropzone, FileUploadList, FileUploadRoot } from "@/components/ui/file-upload"
import { toaster } from "@/components/ui/toaster"
import { DATASET_FILE_TYPES, IMPORT_TEMPLATE_PATH, MAX_IMPORT_BYTES, type ImportRowError } from "@/types/dataset-import"

const ACCEPT = Object.fromEntries(
  Object.values(DATASET_FILE_TYPES).map(({ contentType, extension }) => [contentType, [extension]]),
)

const REJECTION_MESSAGES: Record<string, string> = {
  FILE_TOO_LARGE: "The file must be 2 MB or smaller",
  FILE_INVALID_TYPE: "Choose a .csv or .xlsx file",
  TOO_MANY_FILES: "Choose one file",
}

interface ImportFailure {
  message: string
  rows: ImportRowError[]
}

function ImportErrors({ failure }: { failure: ImportFailure }) {
  return (
    <Alert.Root status="error" alignItems="flex-start">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{failure.message}</Alert.Title>
        {failure.rows.length > 0 && (
          <Alert.Description>
            <Text textStyle="sm" mb="2">
              Nothing was saved. Fix these rows and import the file again.
            </Text>
            <List.Root maxH="48" overflowY="auto" textStyle="sm" ps="4">
              {failure.rows.map((error) => (
                <List.Item key={`${error.row}-${error.message}`}>
                  Row {error.row}: {error.message}
                </List.Item>
              ))}
            </List.Root>
          </Alert.Description>
        )}
      </Alert.Content>
    </Alert.Root>
  )
}

export function ImportDatasetDialog() {
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [failure, setFailure] = useState<ImportFailure | null>(null)
  const [isPending, startTransition] = useTransition()

  function reset() {
    setFile(null)
    setFailure(null)
  }

  function handleReject(details: FileUploadFileRejectDetails) {
    const code = details.files[0]?.errors[0]
    if (code) setFailure({ message: REJECTION_MESSAGES[code] ?? "This file can't be imported", rows: [] })
  }

  function handleImport() {
    if (!file) return
    const formData = new FormData()
    formData.append("file", file)
    startTransition(async () => {
      const result = await importProductionDataset(formData)
      if (!result.success) {
        setFailure({ message: result.error, rows: result.data?.errors ?? [] })
        return
      }
      const { rowCount, insertedCount, updatedCount, unchangedCount } = result.data
      toaster.create({
        type: "success",
        title: `Imported ${rowCount} rows`,
        description: `${insertedCount} new, ${updatedCount} updated, ${unchangedCount} unchanged`,
      })
      setOpen(false)
      reset()
    })
  }

  return (
    <Dialog.Root
      open={open}
      size="lg"
      onOpenChange={(details) => {
        if (isPending) return
        setOpen(details.open)
        if (!details.open) reset()
      }}
    >
      <Dialog.Trigger asChild>
        <Button size="sm" variant="outline" colorPalette="brand">
          <LuUpload />
          Import Dataset
        </Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Import Dataset (CSV / Excel)</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="4">
                <Text color="fg.muted" textStyle="sm">
                  Rows are matched to active locations. Existing records for the same location, irrigation and year
                  are updated.
                </Text>
                <FileUploadRoot
                  accept={ACCEPT}
                  maxFiles={1}
                  maxFileSize={MAX_IMPORT_BYTES}
                  disabled={isPending}
                  onFileAccept={(details) => {
                    setFile(details.files[0] ?? null)
                    setFailure(null)
                  }}
                  onFileReject={handleReject}
                  onFileChange={(details) => {
                    if (details.acceptedFiles.length === 0) setFile(null)
                  }}
                >
                  <FileUploadDropzone
                    label="Drag and drop a CSV or Excel file here"
                    description=".csv or .xlsx (first sheet), up to 2 MB"
                    width="full"
                  />
                  <FileUploadList showSize clearable />
                </FileUploadRoot>
                <Link href={IMPORT_TEMPLATE_PATH} download colorPalette="brand" textStyle="sm" alignSelf="flex-start">
                  <LuDownload />
                  Download template
                </Link>
                {failure && <ImportErrors failure={failure} />}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.ActionTrigger asChild>
                <Button variant="outline" disabled={isPending}>
                  Cancel
                </Button>
              </Dialog.ActionTrigger>
              <Button colorPalette="brand" disabled={!file} loading={isPending} loadingText="Importing" onClick={handleImport}>
                Import
              </Button>
            </Dialog.Footer>
            <Dialog.CloseTrigger asChild disabled={isPending}>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
