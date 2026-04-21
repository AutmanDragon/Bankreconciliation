-- CreateTable ExpenseCheque
CREATE TABLE "ExpenseCheque" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "payDate" TIMESTAMP(3) NOT NULL,
    "payee" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "cutChannelId" TEXT NOT NULL,
    "chequeNumber" TEXT NOT NULL,
    "branchNumber" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "paymentDate" TIMESTAMP(3),
    "paymentVoucherNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExpenseCheque_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExpenseCheque_businessId_idx" ON "ExpenseCheque"("businessId");
CREATE INDEX "ExpenseCheque_status_idx" ON "ExpenseCheque"("status");

-- AddForeignKey
ALTER TABLE "ExpenseCheque" ADD CONSTRAINT "ExpenseCheque_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
