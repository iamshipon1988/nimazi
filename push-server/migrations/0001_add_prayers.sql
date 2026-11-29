-- Per-prayer alerts (bell on each prayer in the app).
-- For databases created before this column existed:
--   npx wrangler d1 execute nimazi-push --remote --file migrations/0001_add_prayers.sql
ALTER TABLE subscriptions ADD COLUMN prayers TEXT NOT NULL DEFAULT 'Fajr,Dhuhr,Asr,Maghrib,Isha';
