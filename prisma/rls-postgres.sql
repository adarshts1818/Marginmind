-- PostgreSQL Row-Level Security (RLS) reference policies for Supabase / Postgres deployments.
-- Note: When using Prisma with a direct connection, set `app.current_user_id` per transaction
-- or map `auth.uid()` in Supabase to User.id for defense-in-depth alongside server-side checks.

ALTER TABLE "Business" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Transaction" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VoiceConversation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FinancialAlert" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FinancialScenario" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Briefing" ENABLE ROW LEVEL SECURITY;

CREATE POLICY business_owner_isolation ON "Business"
  USING ("ownerId" = current_setting('app.current_user_id', true));

CREATE POLICY transaction_business_isolation ON "Transaction"
  USING ("businessId" IN (
    SELECT "id" FROM "Business" WHERE "ownerId" = current_setting('app.current_user_id', true)
  ));

CREATE POLICY conversation_business_isolation ON "VoiceConversation"
  USING ("userId" = current_setting('app.current_user_id', true));

CREATE POLICY alert_business_isolation ON "FinancialAlert"
  USING ("businessId" IN (
    SELECT "id" FROM "Business" WHERE "ownerId" = current_setting('app.current_user_id', true)
  ));

CREATE POLICY scenario_business_isolation ON "FinancialScenario"
  USING ("businessId" IN (
    SELECT "id" FROM "Business" WHERE "ownerId" = current_setting('app.current_user_id', true)
  ));

CREATE POLICY briefing_business_isolation ON "Briefing"
  USING ("businessId" IN (
    SELECT "id" FROM "Business" WHERE "ownerId" = current_setting('app.current_user_id', true)
  ));
