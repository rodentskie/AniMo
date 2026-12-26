import type { LocationImageType } from "@/types/location-image";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const RIFF = [0x52, 0x49, 0x46, 0x46];
const WEBP = [0x57, 0x45, 0x42, 0x50];

const hasBytes = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte);

// Decides the type from the file's first bytes; the name and reported MIME type aren't trusted.
export function detectImageType(bytes: Uint8Array): LocationImageType | null {
  if (hasBytes(bytes, JPEG_SIGNATURE)) return "jpeg";
  if (hasBytes(bytes, PNG_SIGNATURE)) return "png";
  if (hasBytes(bytes, RIFF) && hasBytes(bytes, WEBP, 8)) return "webp";
  return null;
}

// The image route's redirect is cached for a few minutes, so the URL carries the object's
// file name: a replaced photo gets a new URL and shows immediately.
export function locationImageUrl(locationId: string, imageKey: string | null): string | null {
  if (!imageKey) return null;
  const version = imageKey.slice(imageKey.lastIndexOf("/") + 1);
  return `/api/locations/${encodeURIComponent(locationId)}/image?v=${encodeURIComponent(version)}`;
}
