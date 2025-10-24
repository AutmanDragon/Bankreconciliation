-- CreateTable
CREATE TABLE "Business" (
    "id" TEXT NOT NULL,
    "businessType" TEXT NOT NULL,
    "office" TEXT NOT NULL,
    "branchCode" VARCHAR(5) NOT NULL,
    "businessName" TEXT NOT NULL,
    "taxId" VARCHAR(13) NOT NULL,
    "address" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
