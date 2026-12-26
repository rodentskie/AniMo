"use client"

import { Button, Center, Field, HStack, Image, Stack, type FileUploadFileRejectDetails } from "@chakra-ui/react"
import { useState } from "react"
import { LuImage, LuTrash2, LuUpload } from "react-icons/lu"
import { FileUploadRoot, FileUploadTrigger } from "@/components/ui/file-upload"
import { LOCATION_IMAGE_TYPES, MAX_LOCATION_IMAGE_BYTES } from "@/types/location-image"

const ACCEPT = Object.values(LOCATION_IMAGE_TYPES).map(({ contentType }) => contentType)

const REJECTION_MESSAGES: Record<string, string> = {
  FILE_TOO_LARGE: "The photo must be 2 MB or smaller",
  FILE_INVALID_TYPE: "Choose a JPEG, PNG or WebP image",
  TOO_MANY_FILES: "Choose one photo",
}

// What saving the form should do with the photo.
export type PhotoChange = { type: "keep" } | { type: "remove" } | { type: "upload"; file: File; previewUrl: string }

interface LocationPhotoFieldProps {
  savedUrl: string | null
  change: PhotoChange
  disabled: boolean
  onChange: (change: PhotoChange) => void
}

export function LocationPhotoField({ savedUrl, change, disabled, onChange }: LocationPhotoFieldProps) {
  const [error, setError] = useState<string>()
  const url = change.type === "upload" ? change.previewUrl : change.type === "keep" ? savedUrl : null

  function handleReject(details: FileUploadFileRejectDetails) {
    const code = details.files[0]?.errors[0]
    if (code) setError(REJECTION_MESSAGES[code] ?? "This photo can't be used")
  }

  function handleAccept(file: File | undefined) {
    if (!file) return
    setError(undefined)
    onChange({ type: "upload", file, previewUrl: URL.createObjectURL(file) })
  }

  function handleRemove() {
    setError(undefined)
    onChange({ type: savedUrl ? "remove" : "keep" })
  }

  return (
    <Field.Root invalid={!!error}>
      <Field.Label>Photo</Field.Label>
      <HStack gap="4" align="center">
        {url ? (
          <Image src={url} alt="Location photo preview" w="32" aspectRatio={3 / 2} rounded="md" objectFit="cover" />
        ) : (
          <Center w="32" aspectRatio={3 / 2} rounded="md" bg="bg.muted" color="fg.muted" fontSize="2xl" aria-hidden>
            <LuImage />
          </Center>
        )}
        <Stack gap="2" align="flex-start">
          <FileUploadRoot
            accept={ACCEPT}
            maxFiles={1}
            maxFileSize={MAX_LOCATION_IMAGE_BYTES}
            disabled={disabled}
            onFileAccept={(details) => handleAccept(details.files[0])}
            onFileReject={handleReject}
          >
            <FileUploadTrigger asChild>
              <Button size="xs" variant="outline">
                <LuUpload />
                {url ? "Replace" : "Upload"}
              </Button>
            </FileUploadTrigger>
          </FileUploadRoot>
          {url && (
            <Button size="xs" variant="ghost" colorPalette="danger" disabled={disabled} onClick={handleRemove}>
              <LuTrash2 />
              Remove
            </Button>
          )}
        </Stack>
      </HStack>
      <Field.HelperText>JPEG, PNG or WebP, up to 2 MB. Applied when you save.</Field.HelperText>
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  )
}
