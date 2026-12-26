import { z } from "zod";

export const LOCATION_FIELD_MAX_LENGTH = 100;
export const LOCATION_DESCRIPTION_MAX_LENGTH = 500;

// Philippine bounds, in degrees.
export const LATITUDE_RANGE = { min: 4.5, max: 21.5 } as const;
export const LONGITUDE_RANGE = { min: 116, max: 127 } as const;

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .nullish()
    .transform((value) => (value ? value : null));

const optionalPart = (label: string) => optionalText(label, LOCATION_FIELD_MAX_LENGTH);

// Accepts form strings as well as numbers; an empty value means "not set".
function optionalCoordinate(label: string, { min, max }: { min: number; max: number }) {
  const message = `${label} must be between ${min} and ${max}`;
  return z
    .union([z.string().trim(), z.number()])
    .nullish()
    .transform((value) => (value === null || value === undefined || value === "" ? null : Number(value)))
    .pipe(z.number({ error: message }).min(min, message).max(max, message).nullable());
}

const locationFields = z.object({
  province: z
    .string()
    .trim()
    .min(1, "Province is required")
    .max(LOCATION_FIELD_MAX_LENGTH, `Province must be at most ${LOCATION_FIELD_MAX_LENGTH} characters`),
  municipality: optionalPart("Municipality"),
  barangay: optionalPart("Barangay"),
  region: optionalPart("Region"),
  description: optionalText("Description", LOCATION_DESCRIPTION_MAX_LENGTH),
  latitude: optionalCoordinate("Latitude", LATITUDE_RANGE),
  longitude: optionalCoordinate("Longitude", LONGITUDE_RANGE),
});

export const locationSchema = locationFields.superRefine(({ latitude, longitude }, ctx) => {
  if ((latitude === null) === (longitude === null)) return;
  const [missing, label] = latitude === null ? ["latitude", "Latitude"] : ["longitude", "Longitude"];
  ctx.addIssue({ code: "custom", path: [missing], message: `${label} is required when the other coordinate is set` });
});

export const locationIdSchema = z.string().min(1, "Location is required");

export type LocationInput = z.input<typeof locationSchema>;
export type LocationData = z.output<typeof locationSchema>;

export interface LocationParts {
  province: string;
  municipality: string | null;
  barangay: string | null;
}

export interface LocationProfile {
  region: string | null;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
}

export interface LocationRow extends LocationParts, LocationProfile {
  id: string;
  isActive: boolean;
  recordCount: number;
  hasHistory: boolean;
}

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
