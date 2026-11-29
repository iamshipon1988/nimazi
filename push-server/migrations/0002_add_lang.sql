-- Alert language and time format.
--   npx wrangler d1 execute nimazi-push --remote --file migrations/0002_add_lang.sql
ALTER TABLE subscriptions ADD COLUMN lang TEXT NOT NULL DEFAULT 'en';
ALTER TABLE subscriptions ADD COLUMN hour24 INTEGER NOT NULL DEFAULT 0;
