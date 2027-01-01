-- CreateTable
CREATE TABLE "chat_usage" (
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "chat_usage_pkey" PRIMARY KEY ("userId","day")
);

-- CreateIndex
CREATE INDEX "chat_usage_day_idx" ON "chat_usage"("day");

-- AddForeignKey
ALTER TABLE "chat_usage" ADD CONSTRAINT "chat_usage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing deployments: let the Analyst and Viewer system policies use the chat. Safe to run again.
UPDATE "policy_statements" AS s
SET "actions" = array_append(s."actions", 'chat:Use')
FROM "policies" AS p
WHERE s."policyId" = p."id"
  AND p."isSystem"
  AND p."name" IN ('AnalystAccess', 'ViewerAccess')
  AND s."effect" = 'ALLOW'
  AND NOT ('chat:Use' = ANY (s."actions"));
