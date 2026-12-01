-- CreateIndex
CREATE INDEX "Activity_contactId_idx" ON "Activity"("contactId");

-- CreateIndex
CREATE INDEX "AiDecisionLog_leadId_idx" ON "AiDecisionLog"("leadId");

-- CreateIndex
CREATE INDEX "ClipbaseMailTask_createdAt_idx" ON "ClipbaseMailTask"("createdAt");

-- CreateIndex
CREATE INDEX "Company_updatedAt_idx" ON "Company"("updatedAt");

-- CreateIndex
CREATE INDEX "CompanyTag_tagId_idx" ON "CompanyTag"("tagId");

-- CreateIndex
CREATE INDEX "Contract_customerId_idx" ON "Contract"("customerId");

-- CreateIndex
CREATE INDEX "Contract_renewalDate_idx" ON "Contract"("renewalDate");

-- CreateIndex
CREATE INDEX "OutreachMessage_direction_sentAt_idx" ON "OutreachMessage"("direction", "sentAt");

-- CreateIndex
CREATE INDEX "OutreachMessage_openedAt_idx" ON "OutreachMessage"("openedAt");

-- CreateIndex
CREATE INDEX "OutreachMessage_clickedAt_idx" ON "OutreachMessage"("clickedAt");

-- CreateIndex
CREATE INDEX "Proposal_meetingId_idx" ON "Proposal"("meetingId");

-- CreateIndex
CREATE INDEX "UpsellProposal_customerId_idx" ON "UpsellProposal"("customerId");
