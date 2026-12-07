-- DropIndex
DROP INDEX "users_email_key";

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- Enforce case-insensitive uniqueness for user email addresses.
CREATE UNIQUE INDEX "users_email_lower_key"
ON "users"(LOWER("email"));