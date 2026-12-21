# Fix UI 18 - Location Profile (Region, Description, Photo) & Interactive Map

## Overview

The prototype's home page shows each location with a **photo**, a **region caption** ("Central Luzon · Region III"), a **description** ("Widely known as the Rice Granary of the Philippines…") and an **interactive Philippines map** with clickable markers (screens 5, 9). `Location` has none of these fields today. This spec adds them to the schema and the Settings form, stores photos in R2, and adds the map to the home page's Study Locations section.

Tag: **API + schema**. Ref: 5, 9.

Depends on: 04 (study locations), features/07 (locations management), features/20 (R2 helper).

## Requirements

### 1. Schema (`Location`)

```prisma
model Location {
  // ...
  region      String?                 // e.g. "Central Luzon · Region III", max 100
  description String?                 // max 500
  latitude    Decimal? @db.Decimal(9, 6)
  longitude   Decimal? @db.Decimal(9, 6)
  imageKey    String?  @unique        // R2 key, e.g. "locations/<locationId>/<cuid>.jpg"
}
```

- Migration `location_profile`. `locations` is audited; the existing trigger picks up the new columns automatically.
- Update [database-schema.md](../database-schema.md) (model, and § File Storage: a `locations/` prefix for images).

### 2. Validation & actions

- Location Zod schema: `region`/`description` optional trimmed strings. `latitude` from 4.5 to 21.5 and `longitude` from 116.0 to 127.0 (Philippine bounds), both given or both empty.
- `createLocation` / `updateLocation` accept the new fields (same `location:Create` / `location:Update`).
- New actions in [locations.ts](../../src/actions/locations.ts):
  - `uploadLocationImage(formData)`: `location:Update`. JPEG/PNG/WebP, checked by magic bytes, ≤ 2 MB. Upload to R2 at `locations/<id>/<cuid>.<ext>`, save `imageKey` in an audited write, then delete the old object (best effort). If the DB write fails, delete the new object.
  - `removeLocationImage(id)`: clear `imageKey` and delete the object.

### 3. Image delivery

- Route handler `GET /api/locations/[id]/image`: needs a session + `location:Read`. It answers with a **302** to a presigned `GetObject` URL (5-minute expiry, as for datasets), `Cache-Control: private, max-age=240`. 404 when there's no image.
- The bucket stays private (no public URL).
- Cards use `/api/locations/<id>/image` and fall back to the generic images from spec 04.

### 4. Settings → Locations form

- [LocationFormDialog.tsx](../../src/components/locations/LocationFormDialog.tsx): add Region, Description (textarea with a character count), Latitude and Longitude (number inputs + a hint "Right-click the place in Google Maps to copy coordinates").
- An image field with a preview, Upload/Replace and Remove (the existing `file-upload` snippet).
- [LocationsTable](../../src/components/locations/LocationsTable.tsx): a small thumbnail column + a "No coordinates" muted hint.

### 5. Seed: primary study locations

The client's three study provinces are **not hard-coded** anywhere in the app. They're added as normal location rows by `prisma/seed.ts`, only when missing:

| Province       | Region                       | Latitude | Longitude | Description |
| -------------- | ---------------------------- | -------- | --------- | ----------- |
| Nueva Ecija    | Central Luzon · Region III   | 15.5784  | 120.9726  | Widely known as the Rice Granary of the Philippines, supported by extensive national irrigation systems and alluvial plains. |
| Pangasinan     | Ilocos Region · Region I     | 15.8949  | 120.2863  | One of the country's leading rice producers, with broad lowland plains along the Agno River basin. |
| South Cotabato | SOCCSKSARGEN · Region XII    | 6.2969   | 124.8511  | A major rice-producing province of Mindanao, with irrigated lowlands in the Koronadal and Allah valleys. |

- Province-level rows (`municipality` and `barangay` null). Look them up with `findFirst({ where: { province, municipality: null, barangay: null } })`, **not** `upsert`: Postgres treats NULLs as distinct in the unique index, so an upsert on that key can't match. Create the row only when it's missing, and never overwrite an admin's edits.
- No images are seeded; the cards use the generic fallback until an admin uploads photos.
- The descriptions and coordinates are a starting point; the client confirms them in Settings → Locations.
- No production records are seeded. The data comes in through the Data page or a dataset import.

### 6. Home page (spec 04 updates)

- **Cards:** the real photo, and `region` as the caption (fallback: municipality · barangay).
- **Selected panel:** `region` caption + `description` paragraph under the name.
- **Map** (`src/components/home/LocationMap.tsx`, right column on `lg`; under the cards on smaller screens):
  - Card title "Interactive Location Map · Philippines" + a forest link-style hint "Click marker to inspect".
  - A static, simplified Philippines outline: public-domain Natural Earth admin-0, simplified once and committed as an SVG path in `src/lib/geo/philippines.ts`. No map tiles and no new dependency.
  - An equirectangular projection over lon 116.9–126.6, lat 4.6–21.1 into the SVG viewBox.
  - A marker for each location with coordinates; markers are `<button>` elements. The selected marker is a gold dot with a dashed leader line to a dark label ("‹name› · ‹latest›k MT (‹year›)"). Others get a white label with a forest dot.
  - Selection is shared with the cards (same state). Clicking a marker selects the location and scrolls the panel into view on mobile.
  - Locations without coordinates are listed under the map: "Not on map: …".

### Feature flag

- Set `map` to shipped in `src/lib/features.ts` (spec 10).

## Acceptance

- [ ] An image upload with a wrong type or a file over 2 MB is rejected; replacing removes the old object.
- [ ] The image route denies anonymous users and users without `location:Read`.
- [ ] The marker positions look right for known places (spot-check 3 locations).
- [ ] Audit log rows show the new fields on update.

## Files

- **New:** migration, `src/app/api/locations/[id]/image/route.ts`, `src/lib/geo/philippines.ts`, `src/components/home/LocationMap.tsx`
- **Changed:** `prisma/schema.prisma`, `src/actions/locations.ts`, `src/types/location*.ts`, `src/lib/r2.ts` (generic put/delete helpers if needed), `src/components/locations/*`, `src/lib/location-summary.ts`, `src/components/home/StudyLocations.tsx`, `context/database-schema.md`
