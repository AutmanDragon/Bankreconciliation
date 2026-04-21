-- CreateTable
CREATE TABLE "Cheque" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "payDate" TIMESTAMP(3) NOT NULL,
    "payee" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "bankName" TEXT NOT NULL,
    "chequeNumber" TEXT NOT NULL,
    "branchNumber" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "receivedDate" TIMESTAMP(3),
    "receiveAccountId" TEXT,
    "receiptNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cheque_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Cheque" ADD CONSTRAINT "Cheque_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
