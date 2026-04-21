-- CreateTable
CREATE TABLE "AuditLog" (
    "id"         TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "userId"     TEXT,
    "userEmail"  TEXT,
    "action"     TEXT NOT NULL,
    "entity"     TEXT NOT NULL,
    "entityId"   TEXT,
    "detail"     TEXT,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_businessId_fkey"
    FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
