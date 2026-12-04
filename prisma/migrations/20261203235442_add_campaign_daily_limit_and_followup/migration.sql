-- AlterTable
ALTER TABLE "Campaign" ADD COLUMN     "dailySendLimit" INTEGER,
ADD COLUMN     "followUpOfId" TEXT;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_followUpOfId_fkey" FOREIGN KEY ("followUpOfId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
