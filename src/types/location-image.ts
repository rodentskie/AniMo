export const MAX_LOCATION_IMAGE_BYTES = 2 * 1024 * 1024;

export const LOCATION_IMAGE_TYPES = {
  jpeg: { extension: ".jpg", contentType: "image/jpeg" },
  png: { extension: ".png", contentType: "image/png" },
  webp: { extension: ".webp", contentType: "image/webp" },
} as const;

export type LocationImageType = keyof typeof LOCATION_IMAGE_TYPES;
