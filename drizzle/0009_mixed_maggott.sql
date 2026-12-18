ALTER TABLE "store_settings" ALTER COLUMN "store_name" SET DEFAULT 'BROS MAKHANA';
UPDATE "store_settings" SET "store_name" = 'BROS MAKHANA', "updated_at" = now() WHERE "store_name" = 'PhoolPop';
UPDATE "products" SET "name" = 'Pudina Makhana', "updated_at" = now() WHERE "slug" = 'pudina-punch' AND "name" = 'Pudina Punch';
