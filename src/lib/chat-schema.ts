import "server-only";

interface ChatTable {
  name: string;
  description: string;
  // Column name → type and meaning.
  columns: Record<string, string>;
}

const SERIES = "IRRIGATED, NON_IRRIGATED or COMBINED (the yearly sum of both)";

// Exactly what the animo_assistant role can read. `npm run check:chat-db` compares this with the grants.
export const CHAT_TABLES: ChatTable[] = [
  {
    name: "locations",
    description: "Places whose rice production is tracked.",
    columns: {
      id: "text, primary key",
      province: "text",
      municipality: "text, null for a whole province",
      barangay: "text, null for a whole municipality or province",
      isActive: "boolean, false when no longer used",
      region: "text or null, such as 'Central Luzon · Region III'",
      description: "text or null",
      latitude: "numeric or null",
      longitude: "numeric or null",
    },
  },
  {
    name: "production_records",
    description: "ACTUAL yearly rice production. One row per location, irrigation status and year.",
    columns: {
      id: "text, primary key",
      locationId: "text → locations.id",
      year: "integer",
      irrigation: "enum: IRRIGATED or NON_IRRIGATED, never COMBINED",
      production: "numeric, metric tons (MT)",
    },
  },
  {
    name: "arima_models",
    description: "Saved ARIMA configurations.",
    columns: {
      id: "text, primary key",
      name: "text",
      p: "integer",
      d: "integer",
      q: "integer",
      isActive: "boolean, true for the one model used by default",
    },
  },
  {
    name: "model_evaluations",
    description: "Accuracy of a saved model on the last years of one series, which were held out from fitting.",
    columns: {
      id: "text, primary key",
      modelId: "text → arima_models.id",
      locationId: "text → locations.id",
      irrigation: `enum: ${SERIES}`,
      trainFrom: "integer, first year used for fitting",
      trainTo: "integer, last year used for fitting",
      testSize: "integer, number of years held out",
      mae: "double precision, MT",
      rmse: "double precision, MT",
      mape: "double precision, percent",
      evaluatedAt: "timestamp, UTC",
    },
  },
  {
    name: "evaluation_points",
    description: "The held-out years of an evaluation. Residual = actual - predicted.",
    columns: {
      id: "text, primary key",
      evaluationId: "text → model_evaluations.id",
      year: "integer",
      actual: "numeric, MT",
      predicted: "numeric, MT",
    },
  },
  {
    name: "predictions",
    description: "Estimation runs. One location can have many; the yearly values are in prediction_points.",
    columns: {
      id: "text, primary key",
      modelId: "text → arima_models.id, null for MANUAL and AUTO_AICC runs",
      locationId: "text → locations.id",
      irrigation: `enum: ${SERIES}`,
      firstActualYear: "integer or null, first year of data used",
      lastActualYear: "integer, last year of data used",
      horizon: "integer, number of years estimated",
      historicalAvg: "numeric, MT, average of the years used",
      outlook: "enum: HIGH (shown to users as Favorable), MODERATE or LOW",
      p: "integer",
      d: "integer",
      q: "integer",
      selection: "enum, how p, d and q were chosen: ACTIVE_MODEL, MANUAL or AUTO_AICC",
      coefficients: "jsonb or null: { ar, ma, mean }",
      sigma2: "double precision or null, innovation variance",
      logLik: "double precision or null",
      aic: "double precision or null",
      aicc: "double precision or null",
      candidatesTried: "integer or null, AUTO_AICC only",
      testSize: "integer or null, years held out for the metrics",
      mae: "double precision or null, MT",
      rmse: "double precision or null, MT",
      mape: "double precision or null, percent",
      createdAt: "timestamp, UTC",
    },
  },
  {
    name: "prediction_points",
    description: "ESTIMATED (forecast) production for each future year of a prediction.",
    columns: {
      id: "text, primary key",
      predictionId: "text → predictions.id",
      year: "integer",
      production: "numeric, MT",
      lowerBound: "numeric or null, MT, lower end of the 95% interval",
      upperBound: "numeric or null, MT, upper end of the 95% interval",
    },
  },
  {
    name: "feedback",
    description: "User ratings of AniMo, from 1 to 5. Comments and authors aren't available.",
    columns: {
      id: "text, primary key",
      usability: "integer",
      clarity: "integer",
      functionality: "integer",
      practicalUsefulness: "integer",
      createdAt: "timestamp, UTC",
    },
  },
];

const QUERY_RULES = `- Write one PostgreSQL 16 SELECT without a trailing semicolon. At most 50 rows come back, so aggregate, sort and limit in SQL.
- Column names are camelCase and need double quotes: "locationId". List the columns you need; SELECT * fails on some tables.
- Match places with ILIKE and check province, municipality and barangay. Several locations can share a province. If more than one matches, say which one you used, or ask.
- production_records holds actual figures and prediction_points holds estimates. Never mix them up.
- Unless asked otherwise, use the latest prediction by "createdAt" for a location and irrigation series, and mention its date.
- For the combined production of a year, add IRRIGATED and NON_IRRIGATED. Count the year only if every irrigation status the location has records for is present in it; otherwise say the year is incomplete.
- Convert timestamps to Philippine time: "createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Manila'.`;

const EXAMPLES = `Irrigated production of Nueva Ecija in 2020:
SELECT l."province", l."municipality", l."barangay", r."year", r."production" FROM production_records r JOIN locations l ON l."id" = r."locationId" WHERE l."province" ILIKE 'nueva ecija' AND r."irrigation" = 'IRRIGATED' AND r."year" = 2020

Latest estimate for Pangasinan, for each irrigation series:
SELECT l."province", l."municipality", l."barangay", p."irrigation", p."outlook", p."createdAt", pt."year", pt."production", pt."lowerBound", pt."upperBound" FROM (SELECT DISTINCT ON ("locationId", "irrigation") "id", "locationId", "irrigation", "outlook", "createdAt" FROM predictions ORDER BY "locationId", "irrigation", "createdAt" DESC) p JOIN locations l ON l."id" = p."locationId" JOIN prediction_points pt ON pt."predictionId" = p."id" WHERE l."province" ILIKE 'pangasinan' ORDER BY p."irrigation", pt."year"

Evaluations with the lowest MAPE:
SELECT m."name", l."province", l."municipality", e."irrigation", e."mape", e."evaluatedAt" FROM model_evaluations e JOIN arima_models m ON m."id" = e."modelId" JOIN locations l ON l."id" = e."locationId" ORDER BY e."mape" LIMIT 5`;

const describeTable = ({ name, description, columns }: ChatTable) =>
  [`${name}: ${description}`, ...Object.entries(columns).map(([column, meaning]) => `- "${column}": ${meaning}`)].join("\n");

// "→" marks a foreign key.
export const CHAT_SCHEMA_REFERENCE = [
  "An arrow (→) marks a foreign key.",
  ...CHAT_TABLES.map(describeTable),
  `Query rules:\n${QUERY_RULES}`,
  `Examples:\n${EXAMPLES}`,
].join("\n\n");
