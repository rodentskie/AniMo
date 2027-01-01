-- Read-only role for the AniMo Assistant (src/lib/chat-db.ts). The grants are what keeps the other data private.
-- It is created without login or password, because migrations are committed. See "AniMo Assistant" in the README.

-- Roles belong to the whole server, not one database, so it may already exist (shadow database, reset).
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'animo_assistant') THEN
    CREATE ROLE "animo_assistant" NOLOGIN;
  END IF;
END
$$;

ALTER ROLE "animo_assistant" SET default_transaction_read_only = on;
ALTER ROLE "animo_assistant" SET statement_timeout = '5s';

GRANT USAGE ON SCHEMA "public" TO "animo_assistant";

-- Listed by column, so a new table or column stays hidden until a migration grants it.
-- Keep in sync with src/lib/chat-schema.ts; `npm run check:chat-db` compares them.
GRANT SELECT ("id", "province", "municipality", "barangay", "isActive", "region", "description", "latitude", "longitude")
  ON "locations" TO "animo_assistant";

GRANT SELECT ("id", "locationId", "year", "irrigation", "production")
  ON "production_records" TO "animo_assistant";

GRANT SELECT ("id", "name", "p", "d", "q", "isActive")
  ON "arima_models" TO "animo_assistant";

GRANT SELECT ("id", "modelId", "locationId", "irrigation", "trainFrom", "trainTo", "testSize", "mae", "rmse", "mape", "evaluatedAt")
  ON "model_evaluations" TO "animo_assistant";

GRANT SELECT ("id", "evaluationId", "year", "actual", "predicted")
  ON "evaluation_points" TO "animo_assistant";

GRANT SELECT ("id", "modelId", "locationId", "irrigation", "firstActualYear", "lastActualYear", "horizon", "historicalAvg", "outlook", "p", "d", "q", "selection", "coefficients", "sigma2", "logLik", "aic", "aicc", "candidatesTried", "testSize", "mae", "rmse", "mape", "createdAt")
  ON "predictions" TO "animo_assistant";

GRANT SELECT ("id", "predictionId", "year", "production", "lowerBound", "upperBound")
  ON "prediction_points" TO "animo_assistant";

GRANT SELECT ("id", "usability", "clarity", "functionality", "practicalUsefulness", "createdAt")
  ON "feedback" TO "animo_assistant";
