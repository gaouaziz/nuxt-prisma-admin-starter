-- Allow clients created in the back office to exist before they are linked to Notion.
ALTER TABLE "clients" ALTER COLUMN "notion_page_id" DROP NOT NULL;
