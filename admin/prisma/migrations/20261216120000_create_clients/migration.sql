-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "clients" (
    "id" TEXT NOT NULL,
    "notion_page_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "client_type" TEXT,
    "nationality_language" TEXT,
    "drivers_license_number" TEXT,
    "id_card_passport_number" TEXT,
    "license_expiry_date" DATE,
    "documents" JSONB,
    "source" TEXT,
    "client_status" TEXT,
    "notes" TEXT,
    "notion_last_edited_time" TIMESTAMP(3),
    "sync_state" TEXT NOT NULL DEFAULT 'SYNCED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clients_notion_page_id_key" ON "clients"("notion_page_id");

-- CreateIndex
CREATE INDEX "clients_name_idx" ON "clients"("name");

-- CreateIndex
CREATE INDEX "clients_phone_idx" ON "clients"("phone");

-- CreateIndex
CREATE INDEX "clients_email_idx" ON "clients"("email");
