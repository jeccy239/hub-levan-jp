-- AlterTable
ALTER TABLE "ClipbaseMailTask" ADD COLUMN     "channelName" TEXT,
ADD COLUMN     "contactFormUrl" TEXT,
ALTER COLUMN "email" DROP NOT NULL;
