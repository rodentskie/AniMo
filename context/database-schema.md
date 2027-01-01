# Database Schema

PostgreSQL 16 + Prisma ORM. Single-tenant: one deployment per client, so there is no tenant/organization table.

## Overview

Table names are lowercase, plural and snake_case. Prisma models keep PascalCase names and map to their table with `@@map`.

| Area   | Model → Table                                                                                                                                                                                       |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth   | `User` → `users`, `LoginAttempt` → `login_attempts`                                                                                                                                                 |
| IAM    | `Role` → `roles`, `UserRole` → `user_roles`, `Policy` → `policies`, `RolePolicy` → `role_policies`, `PolicyStatement` → `policy_statements`                                                         |
| Domain | `Location` → `locations`, `ProductionRecord` → `production_records`, `ArimaModel` → `arima_models`, `ModelEvaluation` → `model_evaluations`, `EvaluationPoint` → `evaluation_points`, `Prediction` → `predictions`, `PredictionPoint` → `prediction_points` |
| Feedback | `Feedback` → `feedback`                                                                                                                                                                           |
| Contact | `ContactMessage` → `contact_messages` (messages from the Contact Us page, read in Settings → Messages) |
| Chat | `ChatUsage` → `chat_usage` (messages sent to the AniMo Assistant per user per day; the messages themselves are never stored) |
| Files  | `DatasetUpload` → `dataset_uploads` (raw CSV / XLSX files live in Cloudflare R2)                                                                                                                           |
| Settings | `AppSetting` → `app_settings` (singleton row: theme preset, default color mode, organization details)                                                                                           |
| Audit  | `AuditLog` → `audit_logs` (populated by Postgres triggers)                                                                                                                                          |

```
users ──< user_roles >── roles ──< role_policies >── policies ──< policy_statements

locations ──< production_records
locations ──< predictions >── arima_models (optional: ACTIVE_MODEL runs only)
predictions ──< prediction_points
locations ──< model_evaluations >── arima_models
model_evaluations ──< evaluation_points
users  ──< predictions
users  ──< feedback
users  ──< contact_messages
users  ──< chat_usage
users  ──< dataset_uploads
```

## Authentication

- **next-auth** with the **Credentials** provider only (email + password). No OAuth, no email verification.
- The Credentials provider only supports the **JWT session strategy**, so there are no `Account`, `Session` or `VerificationToken` tables and no Prisma adapter. `authorize()` looks up the user directly.
- Passwords are hashed with **`bcryptjs`** (cost 12). bcrypt only uses the first 72 bytes, so Zod caps passwords at 72 characters.
- The JWT carries only `userId` and `tokenVersion`, never roles or permissions.
- A server-side `getCurrentUser()` helper loads the user and their permissions from the database (cached per request). A session is rejected when `isActive = false` or `tokenVersion` does not match. Incrementing `tokenVersion` forces logout.
- Every route requires login; there is no anonymous access.

### Login rate limiting

- Stored in Postgres (`login_attempts`), not in memory, because Vercel serverless instances don't share memory. No Redis.
- In `authorize()`, before checking the password: reject the login if the **email** or the **IP** has **5 or more failed attempts in the last 15 minutes**. Show a generic "Too many attempts, try again later" message.
- Every attempt is recorded, successful or not. On success, `User.lastLoginAt` is updated.
- Unknown emails are recorded too, so attackers can't use the limit to check which emails exist.
- Old rows (older than 30 days) are deleted by a scheduled cleanup (Vercel Cron).
- Upgrade path: switch to Upstash Redis + `@upstash/ratelimit` if more endpoints need rate limiting or traffic grows.

## IAM (AWS-IAM-style RBAC)

- **Policy**: a named, reusable set of statements, like an AWS managed policy.
- **PolicyStatement**: `effect` (`ALLOW` / `DENY`) + `actions[]` + `resources[]`.
- **Role**: a bundle of policies, assigned to users (many-to-many).
- **Evaluation**: an explicit `DENY` wins, then any `ALLOW`, otherwise denied (implicit deny).
- `*` is a wildcard in actions (`dataset:*`, `*`) and resources (`animo:location/*`, `*`).
- Resource format: `animo:<resource>/<id>`, e.g. `animo:location/clx123`, `animo:prediction/*`.

### Resources and actions

| Resource     | Description                                        | Actions                                                     |
| ------------ | -------------------------------------------------- | ----------------------------------------------------------- |
| `location`   | Provinces / areas the client tracks                | `Read`, `Create`, `Update`, `Delete`                        |
| `dataset`    | Historical production records (`ProductionRecord`) | `Read`, `Create`, `Update`, `Delete`, `Import`              |
| `model`      | ARIMA model configurations                         | `Read`, `Create`, `Update`, `Delete`, `Activate`            |
| `evaluation` | MAE / RMSE / MAPE results (`ModelEvaluation`)      | `Read`, `Run`                                               |
| `prediction` | Forecast runs                                      | `Read`, `Run`, `Delete`                                     |
| `feedback`   | User ratings shown on the Evaluation screen        | `Read`, `Submit`, `Delete`                                  |
| `contact`    | Contact Us messages (`ContactMessage`)             | `Submit`, `Read`, `Delete`                                  |
| `chat`       | AniMo Assistant (`ChatUsage`)                      | `Use`                                                       |
| `dashboard`  | Charts and trends                                  | `Read`                                                      |
| `iam`        | Users, roles, policies                             | `ReadUsers`, `ManageUsers`, `ManageRoles`, `ManagePolicies` |
| `audit`      | Audit log                                          | `Read`                                                      |
| `app`        | Application settings (Settings → Appearance)       | `ManageSettings`                                            |

### Seeded roles and policies (`isSystem = true`)

| Role        | Policies                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Admin**   | `AdministratorAccess`: `ALLOW *` on `*`                                                                                               |
| **Analyst** | `ALLOW location:*, dataset:*, model:*, evaluation:*, prediction:Read, prediction:Run, feedback:Read, feedback:Submit, contact:Submit, chat:Use, dashboard:Read` on `*` |
| **Viewer**  | `ALLOW location:Read, dataset:Read, model:Read, evaluation:Read, prediction:Read, prediction:Run, feedback:Read, feedback:Submit, contact:Submit, chat:Use, dashboard:Read` on `*` |

- Predictions and feedback are visible to every logged-in user. Only Admin can delete them.
- Because resources are named per location (`animo:location/<id>`), a policy could later restrict a user to specific locations. For now every policy uses `*`.
- `contact:Read` and `contact:Delete` are held only by Admin (through `*`). A user can send at most 5 contact messages per hour (counted from `contact_messages`).
- `chat:Use` lets a user send up to `CHAT_DAILY_LIMIT` messages per day (default 5, every role, reset at midnight Asia/Manila). The message is counted in `chat_usage` with a conditional update before the model is called, and given back only if the first Bedrock request for it fails. Rows older than 30 days are deleted by the daily cleanup cron.
- System roles and policies cannot be deleted.
- `app:ManageSettings` is held only by Admin (through `*`). **Reading** the app settings needs no permission: every signed-in page uses them to render.

## ARIMA (`arima` npm package)

- Uses [`arima`](https://www.npmjs.com/package/arima) (ARIMA via WebAssembly) and runs server-side in Next.js. It may need to be listed in `serverExternalPackages`.
- Univariate ARIMA: no exogenous variables. The target is yearly `production` (MT).
- One time series per **location + series** (`SeriesIrrigation`: `IRRIGATED`, `NON_IRRIGATED` or `COMBINED`), ordered by `year`. Data is yearly, so there is no seasonal component.
- **Combined series**: the per-year sum of `IRRIGATED` + `NON_IRRIGATED`. A year counts only if every irrigation status the location has data for is present that year; otherwise it is a **missing year**, so a partial total never looks like a drop. Production records themselves are never `COMBINED` (they keep `IrrigationStatus`).
- **Year range**: a prediction or evaluation can use a historical start and end year inside the series' data range. The range is applied before validation, and the historical average for the outlook is computed over it. `Prediction.firstActualYear` / `lastActualYear` record the fitted years (`firstActualYear` is null for rows created before year ranges; those used the whole series); `ModelEvaluation.trainFrom` is the range start.
- Fitted models cannot be saved or reloaded, so `ArimaModel` stores **configuration only** (`p`, `d`, `q`) and the model is refitted on each prediction or evaluation.
- **Parameter modes**: `ArimaModel` is the default configuration; a run may use automatic or manual orders. Each `Prediction` stores its own `p`, `d`, `q` and its `selection` (`ParamSelection`): `ACTIVE_MODEL` (the active model; `modelId` is set), `MANUAL` (entered by the user) or `AUTO_AICC`. `modelId` is null for `MANUAL` and `AUTO_AICC` runs. Rows created before parameter modes were backfilled from their model.
- **Automatic (AICc)** (`src/lib/arima/select.ts`): `d` from `suggestDifferencing`, then `p, q ∈ 0..3` (16 fits), keeping the lowest AICc (ties go to the smaller `p + q`). With `n = N − d` and `k = p + q + 1` (`+ 1` for the mean when `d = 0`): `AICc = −2·logL + 2k + 2k(k+1)/(n − k − 1)`. `candidatesTried` stores how many candidates fitted.
- **Fit summary** (`src/lib/arima/fit.ts`): the `arima` library only prints its fit summary (with `verbose: true`), so it is captured during `train()` and parsed into `coefficients` (`{ ar, ma, mean }`), `sigma2`, `logLik` and `aic`. If it can't be parsed these stay null, the run still succeeds, and automatic mode approximates `logL` from the one-step error variance. Standard errors are printed as `-nan`, so they are not stored. `arima` is pinned to an exact version, and `npm run check:arima-summary` checks the format.
- **Run metrics**: every prediction also runs the holdout evaluation (`TEST_SIZE` = 3) for its order and stores `testSize`, `mae`, `rmse`, `mape` (null when the series is too short). `ModelEvaluation` remains the evaluation of saved models.
- A prediction forecasts `horizon` years (1–15, default 5) after the last year of the selected range. `predict()` returns error variances; the 95% CI is `pred ± 1.96·√variance`.
- **Production outlook**: compare the average forecast with the historical average of the series. `HIGH` if more than 5% above, `LOW` if more than 5% below, otherwise `MODERATE` (threshold is a constant in code). The UI shows `HIGH` as "Favorable" and derives the planting recommendation text from the outlook.
- Evaluation: fit on the first `n − testSize` years, predict the last `testSize`, and compute MAE / RMSE / MAPE in our own code. Each held-out year is saved in `evaluation_points` for the residual diagnostics (residual = actual − predicted); evaluations created before that table have no points.
- **ADF stationarity test** (`src/lib/arima/adf.ts`): Augmented Dickey-Fuller with a constant only, lags chosen by AIC, MacKinnon critical values and p-values (ported from statsmodels), matching `adfuller(x, regression="c", autolag="AIC")`. It is computed on demand (Estimation page, report) from the series and year range and **never stored**: no table or column. `suggestDifferencing` tests d = 0, 1, 2 and stops at the first stationary result (p < 0.05). `npm run check:adf` compares it with statsmodels reference values.
- Series (or selected ranges) with missing years, or with fewer than about 10 years of data, cannot be modelled; the UI flags this (checked in code, not in the schema).

## AniMo Assistant Role

- The assistant reads saved data as the Postgres role `animo_assistant`, through `ASSISTANT_DATABASE_URL` and `src/lib/chat-db.ts` (never the Prisma client). The `add_assistant_role` migration creates it without login or password; both are set by hand, once per environment (see README).
- It has column-level `SELECT` on `locations` (not `imageKey` or the timestamps), `production_records` and `arima_models` (not the timestamps), `model_evaluations`, `evaluation_points`, `predictions` (not `createdById`), `prediction_points` and `feedback` (ratings and `createdAt` only). Nothing else.
- **A migration that adds a table or column must decide whether the assistant may read it.** New ones are hidden by default. To share one, grant it in the migration and describe it in `src/lib/chat-schema.ts`; `npm run check:chat-db` compares the two.
- The role is the same for every user, so the app offers data access only to users with `location`, `dataset`, `model`, `evaluation`, `prediction` and `feedback` `Read`, and no `DENY` on any of them (`src/lib/chat-access.ts`).
- Each query is a single `SELECT` in a read-only transaction: 5 seconds, 50 rows, at most 3 per chat message. Queries and results aren't stored.

## Prisma Schema

```prisma
// ───────── Auth ─────────
model User {
  id           String    @id @default(cuid())
  firstName    String
  lastName     String
  email        String    @unique
  passwordHash String    // bcryptjs
  isActive     Boolean   @default(true)
  tokenVersion Int       @default(0)
  lastLoginAt  DateTime?
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  roles          UserRole[]
  predictions    Prediction[]
  feedback       Feedback[]
  datasetUploads DatasetUpload[]
  contactMessages ContactMessage[]
  chatUsage       ChatUsage[]

  @@map("users")
}

model LoginAttempt {
  id        BigInt   @id @default(autoincrement())
  email     String   // as typed (lowercased), may not match a User
  ip        String?
  success   Boolean
  createdAt DateTime @default(now())

  @@index([email, createdAt])
  @@index([ip, createdAt])
  @@map("login_attempts")
}

// ───────── IAM ─────────
model Role {
  id          String   @id @default(cuid())
  name        String   @unique
  description String?
  isSystem    Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  users    UserRole[]
  policies RolePolicy[]

  @@map("roles")
}

model UserRole {
  userId     String
  roleId     String
  assignedAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  role Role @relation(fields: [roleId], references: [id], onDelete: Cascade)

  @@id([userId, roleId])
  @@map("user_roles")
}

model Policy {
  id          String   @id @default(cuid())
  name        String   @unique
  description String?
  isSystem    Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  statements PolicyStatement[]
  roles      RolePolicy[]

  @@map("policies")
}

model RolePolicy {
  roleId   String
  policyId String

  role   Role   @relation(fields: [roleId], references: [id], onDelete: Cascade)
  policy Policy @relation(fields: [policyId], references: [id], onDelete: Cascade)

  @@id([roleId, policyId])
  @@map("role_policies")
}

enum Effect {
  ALLOW
  DENY
}

model PolicyStatement {
  id        String   @id @default(cuid())
  policyId  String
  effect    Effect   @default(ALLOW)
  actions   String[] // ["dataset:Read", "prediction:*"]
  resources String[] // ["animo:location/*"]

  policy Policy @relation(fields: [policyId], references: [id], onDelete: Cascade)

  @@index([policyId])
  @@map("policy_statements")
}

// ───────── Domain ─────────
enum IrrigationStatus {
  IRRIGATED
  NON_IRRIGATED
}

// A modelled series: one irrigation status, or the per-year sum of both. Records are never COMBINED.
enum SeriesIrrigation {
  IRRIGATED
  NON_IRRIGATED
  COMBINED
}

enum ProductionOutlook {
  HIGH
  MODERATE
  LOW
}

model Location {
  id           String   @id @default(cuid())
  province     String
  municipality String?
  barangay     String?
  isActive     Boolean  @default(true)
  region       String?  // e.g. "Central Luzon · Region III", max 100
  description  String?  // max 500
  latitude     Decimal? @db.Decimal(9, 6)
  longitude    Decimal? @db.Decimal(9, 6)
  imageKey     String?  @unique // R2 key, e.g. "locations/<locationId>/<uuid>.jpg"
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  productionRecords ProductionRecord[]
  predictions       Prediction[]
  evaluations       ModelEvaluation[]

  @@unique([province, municipality, barangay])
  @@map("locations")
}

model ProductionRecord {
  id         String           @id @default(cuid())
  locationId String
  year       Int
  irrigation IrrigationStatus
  production Decimal          @db.Decimal(14, 2) // metric tons
  createdAt  DateTime         @default(now())
  updatedAt  DateTime         @updatedAt

  location Location @relation(fields: [locationId], references: [id], onDelete: Restrict)

  @@unique([locationId, irrigation, year])
  @@map("production_records")
}

model ArimaModel {
  id        String   @id @default(cuid())
  name      String   @unique
  p         Int
  d         Int
  q         Int
  isActive  Boolean  @default(false) // one active model used for predictions
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  evaluations ModelEvaluation[]
  predictions Prediction[] // ACTIVE_MODEL runs only

  @@map("arima_models")
}

model ModelEvaluation {
  id          String           @id @default(cuid())
  modelId     String
  locationId  String
  irrigation  SeriesIrrigation
  trainFrom   Int              // year (start of the selected range)
  trainTo     Int              // year
  testSize    Int              // years held out
  mae         Float
  rmse        Float
  mape        Float
  evaluatedAt DateTime         @default(now())

  model    ArimaModel @relation(fields: [modelId], references: [id], onDelete: Cascade)
  location Location   @relation(fields: [locationId], references: [id], onDelete: Cascade)
  points   EvaluationPoint[]

  @@index([modelId, locationId, irrigation])
  @@map("model_evaluations")
}

// One held-out year of an evaluation. Residual = actual − predicted.
model EvaluationPoint {
  id           String  @id @default(cuid())
  evaluationId String
  year         Int
  actual       Decimal @db.Decimal(14, 2)
  predicted    Decimal @db.Decimal(14, 2)

  evaluation ModelEvaluation @relation(fields: [evaluationId], references: [id], onDelete: Cascade)

  @@unique([evaluationId, year])
  @@map("evaluation_points")
}

// How a prediction's (p, d, q) was chosen.
enum ParamSelection {
  ACTIVE_MODEL
  MANUAL
  AUTO_AICC
}

model Prediction {
  id             String            @id @default(cuid())
  modelId        String?           // the active model used; null for MANUAL / AUTO_AICC runs
  locationId     String
  irrigation      SeriesIrrigation
  firstActualYear Int?             // first year of data the model was fitted on; null for rows created before year ranges
  lastActualYear Int               // last year of data the model was fitted on
  horizon        Int               // number of years forecast
  historicalAvg  Decimal           @db.Decimal(14, 2) // MT, for the outlook
  outlook        ProductionOutlook
  p              Int
  d              Int
  q              Int
  selection      ParamSelection    @default(ACTIVE_MODEL)
  coefficients   Json?             // { ar: number[], ma: number[], mean: number }; null when the fit summary can't be read
  sigma2         Float?            // innovation variance of the fit
  logLik         Float?
  aic            Float?
  aicc           Float?
  candidatesTried Int?             // AUTO_AICC only: candidate orders fitted
  testSize       Int?              // holdout years used for the run metrics
  mae            Float?
  rmse           Float?
  mape           Float?
  createdById    String
  createdAt      DateTime          @default(now())

  model     ArimaModel?       @relation(fields: [modelId], references: [id], onDelete: Restrict)
  location  Location          @relation(fields: [locationId], references: [id], onDelete: Restrict)
  createdBy User              @relation(fields: [createdById], references: [id], onDelete: Restrict)
  points    PredictionPoint[]

  @@index([locationId, irrigation, createdAt])
  @@map("predictions")
}

model PredictionPoint {
  id           String  @id @default(cuid())
  predictionId String
  year         Int
  production   Decimal  @db.Decimal(14, 2) // forecast MT
  lowerBound   Decimal? @db.Decimal(14, 2) // 95% CI
  upperBound   Decimal? @db.Decimal(14, 2)

  prediction Prediction @relation(fields: [predictionId], references: [id], onDelete: Cascade)

  @@unique([predictionId, year])
  @@map("prediction_points")
}

// ───────── Feedback ─────────
model Feedback {
  id                  String   @id @default(cuid())
  userId              String
  usability           Int      // 1–5
  clarity             Int      // 1–5
  functionality       Int      // 1–5
  practicalUsefulness Int      // 1–5
  comment             String?
  createdAt           DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([createdAt])
  @@map("feedback")
}

// ───────── Contact ─────────
model ContactMessage {
  id        String    @id @default(cuid())
  userId    String
  name      String // max 100
  email     String // max 254, as entered
  subject   String // max 150
  message   String // max 5000
  readAt    DateTime?
  createdAt DateTime  @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([createdAt])
  @@map("contact_messages")
}

// ───────── Chat ─────────
model ChatUsage {
  userId String
  day    DateTime @db.Date // calendar day in Asia/Manila
  count  Int      @default(0)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, day])
  @@index([day])
  @@map("chat_usage")
}

// ───────── File Storage ─────────
model DatasetUpload {
  id            String   @id @default(cuid())
  objectKey     String   @unique // R2 key, e.g. "datasets/2026/<uuid>.csv" or ".xlsx"
  fileName      String   // original name, max 255
  sizeBytes     Int
  rowCount      Int
  insertedCount Int
  updatedCount  Int
  uploadedById  String
  createdAt     DateTime @default(now())

  uploadedBy User @relation(fields: [uploadedById], references: [id], onDelete: Restrict)

  @@index([createdAt])
  @@map("dataset_uploads")
}

// ───────── Settings ─────────
enum ThemePreset {
  FOREST_GOLD
  CLASSIC
}

enum ColorModeDefault {
  LIGHT
  DARK
  SYSTEM
}

model AppSetting {
  id                  Int              @id @default(1) // singleton row
  themePreset         ThemePreset      @default(FOREST_GOLD)
  defaultColorMode    ColorModeDefault @default(LIGHT)
  organizationName    String?          // shown in Privacy Policy / Terms of Use, max 150
  privacyContactEmail String?          // shown in Privacy Policy / Terms of Use
  updatedAt           DateTime         @updatedAt

  @@map("app_settings")
}

// ───────── Audit ─────────
enum AuditAction {
  INSERT
  UPDATE
  DELETE
}

model AuditLog {
  id          BigInt      @id @default(autoincrement())
  tableName   String
  recordId    String
  action      AuditAction
  oldData     Json?
  newData     Json?
  changedById String?     // from app.user_id; null = system/seed
  changedAt   DateTime    @default(now())

  @@index([tableName, recordId])
  @@index([changedAt])
  @@map("audit_logs")
}
```

### Conventions

- Tables: lowercase, plural, snake_case via `@@map` (columns keep their camelCase field names). `feedback` is uncountable, so it stays singular.
- IDs: `cuid()` strings (except `AuditLog` and `LoginAttempt`, which use an auto-increment `BigInt`, and the `AppSetting` singleton, whose `id` is always `1`).
- `app_settings` has exactly one row, inserted by its migration and upserted by the seed (which never overwrites saved values). `getAppSettings()` falls back to the defaults (Forest & Gold, light mode) if it is missing.
- Measurements use `Decimal`; model metrics use `Float`; ratings use `Int` (1–5, validated with Zod).
- `Location`, `ArimaModel` and `User` are deactivated with `isActive`, not deleted, when they have history (`onDelete: Restrict`).
- Feedback averages on the Evaluation screen are computed with `prisma.feedback.aggregate({ _avg })`, not stored.

## Audit Log

- Implemented with Postgres triggers that write to `audit_logs` on `INSERT` / `UPDATE` / `DELETE`. `tableName` stores the database table name (e.g. `users`), not the Prisma model name.
- **Audited tables:** `users`, `user_roles`, `roles`, `role_policies`, `policies`, `policy_statements`, `locations`, `production_records`, `arima_models`, `app_settings`.
- **Not audited:** `predictions` and `prediction_points` (never edited; already have `createdById`), `model_evaluations` and `evaluation_points` (derived data), `feedback` (never edited; already has `userId`), `contact_messages` (already has `userId`; only `readAt` changes), `chat_usage` (a counter), `dataset_uploads` (never edited; already has `uploadedById`; the `production_records` rows an import writes are still audited), `login_attempts` (already a log), `audit_logs`.
- The trigger removes `passwordHash` from `users` rows before storing `oldData` / `newData`.
- **Who made the change:** application writes run inside `prisma.$transaction` that first runs `SELECT set_config('app.user_id', <userId>, true)`. The trigger reads `current_setting('app.user_id', true)` into `changedById`. Writes without it (seed, manual SQL) store `null`.
- Join tables (`user_roles`, `role_policies`) have no `id`, so `recordId` is the composite key joined with `:` (e.g. `<userId>:<roleId>`).
- The trigger function and triggers are added as raw SQL in a migration created with `prisma migrate dev --create-only` and then edited, so we never use `db push`.

## File Storage (R2)

- Imported CSV and Excel (`.xlsx`) files are kept in a **private Cloudflare R2 bucket** (`R2_BUCKET`) as a record of what was imported. The parsed rows live in `production_records`; ARIMA and the charts never read from R2.
- Object keys are `datasets/<yyyy>/<uuid>.csv` (`text/csv`) or `datasets/<yyyy>/<uuid>.xlsx` (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`); `dataset_uploads.objectKey` links each import to its object and `fileName` keeps the original name.
- The type comes from the extension and must match the file's first bytes (`.xlsx` starts with the zip header `PK\x03\x04`, CSV must not). `.xls`, `.xlsm` and other types are rejected. Only the first worksheet of an `.xlsx` is read; formula cells use their cached values.
- Access goes through `src/lib/r2.ts` (`server-only`) using the S3 API (`@aws-sdk/client-s3`, `region: "auto"`, `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`). The API token is scoped to the bucket with Object Read & Write.
- No public access, `r2.dev` URL or custom domain. Downloads use a presigned `GetObject` URL that expires after 5 minutes, issued only after a `dataset:Read` check.
- The file is uploaded before the database transaction; if the transaction fails, the object is deleted (best effort).
- **Location photos** use the `locations/` prefix: `locations/<locationId>/<uuid>.<jpg|png|webp>`, stored in `locations.imageKey`. JPEG, PNG or WebP (checked by magic bytes), up to 2 MB. Replacing or removing a photo, or deleting the location, deletes the old object (best effort).
- Photos are served by `GET /api/locations/[id]/image`: after a `location:Read` check it redirects (302) to a presigned URL that expires after 5 minutes, and the redirect is cached privately for 4 minutes.
