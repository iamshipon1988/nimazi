-- Nimazi push server schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS subscriptions (
    id              TEXT PRIMARY KEY,       -- SHA-256 of the push endpoint
    endpoint        TEXT NOT NULL,
    p256dh          TEXT NOT NULL,
    auth            TEXT NOT NULL,
    location        TEXT,                   -- city/address (when no coordinates)
    lat             REAL,                   -- rounded to 2 decimals (~1 km)
    lng             REAL,
    calc            TEXT NOT NULL,          -- JSON: method, school, adjustments
    prayers         TEXT NOT NULL DEFAULT 'Fajr,Dhuhr,Asr,Maghrib,Isha',  -- prayers with the bell on
    lang            TEXT NOT NULL DEFAULT 'en',  -- alert text language (en, bn, ur, ar, id)
    hour24          INTEGER NOT NULL DEFAULT 0,  -- 1 = 24-hour times in alerts
    timezone        TEXT,                   -- IANA zone reported by Aladhan
    scheduled_until INTEGER NOT NULL DEFAULT 0,  -- epoch seconds of the last queued alert
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS subscriptions_scheduled ON subscriptions (scheduled_until);

CREATE TABLE IF NOT EXISTS alerts (
    sub_id   TEXT NOT NULL,
    prayer   TEXT NOT NULL,                 -- Fajr | Dhuhr | Asr | Maghrib | Isha
    due_at   INTEGER NOT NULL,              -- epoch seconds
    label    TEXT NOT NULL,                 -- local time, e.g. "11:47 AM"
    date_key TEXT NOT NULL,                 -- local date, e.g. "2026-11-29"
    PRIMARY KEY (sub_id, due_at)
);

CREATE INDEX IF NOT EXISTS alerts_due ON alerts (due_at);
