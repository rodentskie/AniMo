"use client"

import { IconButton } from "@chakra-ui/react"
import { useTransition } from "react"
import { LuDownload } from "react-icons/lu"
import { getDatasetUploadUrl } from "@/actions/production"
import { toaster } from "@/components/ui/toaster"

interface DownloadUploadButtonProps {
  uploadId: string
  fileName: string
}

export function DownloadUploadButton({ uploadId, fileName }: DownloadUploadButtonProps) {
  const [isPending, startTransition] = useTransition()

  function handleDownload() {
    startTransition(async () => {
      const result = await getDatasetUploadUrl(uploadId)
      if (!result.success || !result.data) {
        toaster.create({ type: "error", title: "Couldn't download file", description: result.error, closable: true })
        return
      }
      // The presigned URL responds with `Content-Disposition: attachment`, so this downloads without leaving the page.
      window.location.assign(result.data.url)
    })
  }

  return (
    <IconButton
      aria-label={`Download ${fileName}`}
      title="Download"
      size="xs"
      variant="ghost"
      loading={isPending}
      onClick={handleDownload}
    >
      <LuDownload />
    </IconButton>
  )
}
