-- DropForeignKey
ALTER TABLE "ticket" DROP CONSTRAINT "ticket_organizationId_creatorId_fkey";

-- DropForeignKey
ALTER TABLE "ticket_activity" DROP CONSTRAINT "ticket_activity_organizationId_actorId_fkey";

-- DropForeignKey
ALTER TABLE "ticket_comment" DROP CONSTRAINT "ticket_comment_organizationId_authorId_fkey";

-- CreateTable
CREATE TABLE "team_activity" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "targetUserId" TEXT,
    "action" VARCHAR(40) NOT NULL,
    "summary" VARCHAR(240) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "team_activity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "team_activity_organizationId_createdAt_id_idx" ON "team_activity"("organizationId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "team_activity_organizationId_targetUserId_createdAt_idx" ON "team_activity"("organizationId", "targetUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "ticket" ADD CONSTRAINT "ticket_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_comment" ADD CONSTRAINT "ticket_comment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_activity" ADD CONSTRAINT "ticket_activity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_activity" ADD CONSTRAINT "team_activity_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_activity" ADD CONSTRAINT "team_activity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "team_activity" ADD CONSTRAINT "team_activity_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
