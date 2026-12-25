-- CreateTable
CREATE TABLE "contact_messages" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contact_messages_createdAt_idx" ON "contact_messages"("createdAt");

-- AddForeignKey
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Existing deployments: let the Analyst and Viewer system policies send messages. Safe to run again.
UPDATE "policy_statements" AS s
SET "actions" = array_append(s."actions", 'contact:Submit')
FROM "policies" AS p
WHERE s."policyId" = p."id"
  AND p."isSystem"
  AND p."name" IN ('AnalystAccess', 'ViewerAccess')
  AND s."effect" = 'ALLOW'
  AND NOT ('contact:Submit' = ANY (s."actions"));
