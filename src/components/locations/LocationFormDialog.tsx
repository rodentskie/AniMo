"use client"

import { Button, CloseButton, Dialog, Field, Input, Portal, SimpleGrid, Stack, Text, Textarea } from "@chakra-ui/react"
import { useState, useTransition, type ClipboardEvent, type FormEvent, type ReactNode } from "react"
import { z } from "zod"
import { LuPlus } from "react-icons/lu"
import { createLocation, removeLocationImage, updateLocation, uploadLocationImage } from "@/actions/locations"
import { LocationPhotoField, type PhotoChange } from "@/components/locations/LocationPhotoField"
import { toaster } from "@/components/ui/toaster"
import {
  LATITUDE_RANGE,
  LOCATION_DESCRIPTION_MAX_LENGTH,
  LOCATION_FIELD_MAX_LENGTH,
  locationSchema,
  LONGITUDE_RANGE,
  type ActionResult,
  type LocationData,
  type LocationParts,
  type LocationProfile,
} from "@/types/location"

type TextFieldName = keyof LocationParts | "region"
type FieldErrors = Partial<Record<keyof LocationData, string[]>>

interface LocationFormDialogProps {
  location?: LocationParts & LocationProfile & { id: string }
  // Photos need location:Update, which a user who can only create locations may not have.
  canUploadPhoto: boolean
  trigger?: ReactNode
}

const TEXT_FIELDS: { name: TextFieldName; label: string; required?: boolean; placeholder?: string }[] = [
  { name: "province", label: "Province", required: true },
  { name: "municipality", label: "Municipality" },
  { name: "barangay", label: "Barangay" },
  { name: "region", label: "Region", placeholder: "e.g. Central Luzon · Region III" },
]

const KEEP_PHOTO: PhotoChange = { type: "keep" }

function savePhoto(locationId: string, change: PhotoChange): Promise<ActionResult<unknown>> | null {
  if (change.type === "keep") return null
  if (change.type === "remove") return removeLocationImage(locationId)
  const formData = new FormData()
  formData.append("id", locationId)
  formData.append("file", change.file)
  return uploadLocationImage(formData)
}

function DescriptionField({ defaultValue, error }: { defaultValue: string; error?: string }) {
  const [length, setLength] = useState(defaultValue.length)
  return (
    <Field.Root invalid={!!error}>
      <Field.Label>Description</Field.Label>
      <Textarea
        name="description"
        rows={3}
        defaultValue={defaultValue}
        maxLength={LOCATION_DESCRIPTION_MAX_LENGTH}
        onChange={(event) => setLength(event.target.value.length)}
      />
      <Field.HelperText>
        {length}/{LOCATION_DESCRIPTION_MAX_LENGTH} characters
      </Field.HelperText>
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  )
}

interface CoordinateFieldsProps {
  latitude: number | null
  longitude: number | null
  errors: FieldErrors
}

function CoordinateFields({ latitude, longitude, errors }: CoordinateFieldsProps) {
  const [values, setValues] = useState({ latitude: latitude?.toString() ?? "", longitude: longitude?.toString() ?? "" })

  // Google Maps copies "15.5784, 120.9726", which a number input can't hold: split it over both fields.
  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pair = event.clipboardData.getData("text").match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (!pair) return
    event.preventDefault()
    setValues({ latitude: pair[1], longitude: pair[2] })
  }

  const fields = [
    { name: "latitude", label: "Latitude", range: LATITUDE_RANGE },
    { name: "longitude", label: "Longitude", range: LONGITUDE_RANGE },
  ] as const

  return (
    <Stack gap="1.5">
      <SimpleGrid columns={2} gap="4">
        {fields.map(({ name, label, range }) => (
          <Field.Root key={name} invalid={!!errors[name]}>
            <Field.Label>{label}</Field.Label>
            <Input
              name={name}
              type="number"
              step="any"
              min={range.min}
              max={range.max}
              value={values[name]}
              onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
              onPaste={handlePaste}
            />
            <Field.ErrorText>{errors[name]?.[0]}</Field.ErrorText>
          </Field.Root>
        ))}
      </SimpleGrid>
      <Text textStyle="xs" color="fg.muted">
        Right-click the place in Google Maps to copy coordinates, then paste them here.
      </Text>
    </Stack>
  )
}

export function LocationFormDialog({ location, canUploadPhoto, trigger }: LocationFormDialogProps) {
  const [open, setOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [photo, setPhoto] = useState<PhotoChange>(KEEP_PHOTO)
  const [isPending, startTransition] = useTransition()
  const isEdit = location !== undefined

  function changePhoto(next: PhotoChange) {
    if (photo.type === "upload") URL.revokeObjectURL(photo.previewUrl)
    setPhoto(next)
  }

  function close() {
    setOpen(false)
    setFieldErrors({})
    changePhoto(KEEP_PHOTO)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = locationSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors)
      return
    }

    setFieldErrors({})
    startTransition(async () => {
      const result = isEdit ? await updateLocation(location.id, parsed.data) : await createLocation(parsed.data)
      if (!result.success || !result.data) {
        toaster.create({ type: "error", title: "Couldn't save location", description: result.error, closable: true })
        return
      }
      const photoResult = await savePhoto(result.data.id, photo)
      if (photoResult && !photoResult.success) {
        const title = "Location saved, but the photo wasn't updated"
        toaster.create({ type: "error", title, description: photoResult.error, closable: true })
      } else {
        toaster.create({ type: "success", title: isEdit ? "Location updated" : "Location added" })
      }
      close()
    })
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (isPending) return
        if (details.open) setOpen(true)
        else close()
      }}
    >
      <Dialog.Trigger asChild>
        {trigger ?? (
          <Button colorPalette="brand">
            <LuPlus />
            Add location
          </Button>
        )}
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content asChild>
            <form onSubmit={handleSubmit} noValidate>
              <Dialog.Header>
                <Dialog.Title>{isEdit ? "Edit location" : "Add location"}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="4">
                  {TEXT_FIELDS.map(({ name, label, required, placeholder }) => (
                    <Field.Root key={name} invalid={!!fieldErrors[name]} required={required}>
                      <Field.Label>
                        {label}
                        <Field.RequiredIndicator />
                      </Field.Label>
                      <Input
                        name={name}
                        defaultValue={location?.[name] ?? ""}
                        placeholder={placeholder}
                        maxLength={LOCATION_FIELD_MAX_LENGTH}
                      />
                      <Field.ErrorText>{fieldErrors[name]?.[0]}</Field.ErrorText>
                    </Field.Root>
                  ))}
                  <DescriptionField defaultValue={location?.description ?? ""} error={fieldErrors.description?.[0]} />
                  <CoordinateFields
                    latitude={location?.latitude ?? null}
                    longitude={location?.longitude ?? null}
                    errors={fieldErrors}
                  />
                  {canUploadPhoto && (
                    <LocationPhotoField
                      savedUrl={location?.imageUrl ?? null}
                      change={photo}
                      disabled={isPending}
                      onChange={changePhoto}
                    />
                  )}
                </Stack>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.ActionTrigger asChild>
                  <Button variant="outline" disabled={isPending}>
                    Cancel
                  </Button>
                </Dialog.ActionTrigger>
                <Button type="submit" colorPalette="brand" loading={isPending} loadingText="Saving">
                  Save
                </Button>
              </Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Dialog.CloseTrigger>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
