-- CreateEnum
CREATE TYPE "ClipbaseMailStatus" AS ENUM ('UNSENT', 'SENT', 'DECLINED', 'WON');

-- CreateTable
CREATE TABLE "ClipbaseMailTask" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" "ClipbaseMailStatus" NOT NULL DEFAULT 'UNSENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClipbaseMailTask_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClipbaseMailTask_email_key" ON "ClipbaseMailTask"("email");
