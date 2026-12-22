CREATE TYPE "ManagerRole" AS ENUM ('ADMIN', 'MANAGER', 'EMPLOYEE');
CREATE TYPE "ManagerTokenPurpose" AS ENUM ('INVITATION', 'PASSWORD_RESET');

CREATE TABLE "managers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "role" "ManagerRole" NOT NULL DEFAULT 'EMPLOYEE',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "session_version" INTEGER NOT NULL DEFAULT 0,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "managers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "manager_tokens" (
    "id" TEXT NOT NULL,
    "manager_id" TEXT NOT NULL,
    "purpose" "ManagerTokenPurpose" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "manager_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "managers_email_key" ON "managers"("email");
CREATE INDEX "managers_role_active_idx" ON "managers"("role", "active");
CREATE UNIQUE INDEX "manager_tokens_token_hash_key" ON "manager_tokens"("token_hash");
CREATE INDEX "manager_tokens_manager_id_purpose_expires_at_idx" ON "manager_tokens"("manager_id", "purpose", "expires_at");
ALTER TABLE "manager_tokens" ADD CONSTRAINT "manager_tokens_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "managers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
