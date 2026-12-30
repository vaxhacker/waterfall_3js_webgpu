-- Run this file on an empty D1 database. Keep foreign keys enabled.
-- Append migrations below in order. The local adapter uses the numbered boundaries.
-- Only content and independent submission receipts. No account directory.
CREATE TABLE presets (
  id TEXT PRIMARY KEY NOT NULL,
  removal_digest TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 80),
  app_version TEXT NOT NULL,
  created_ms INTEGER NOT NULL,
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  uses INTEGER NOT NULL DEFAULT 0 CHECK (uses >= 0),
  downloads INTEGER NOT NULL DEFAULT 0 CHECK (downloads >= 0),
  votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0),
  total INTEGER NOT NULL DEFAULT 0 CHECK (total BETWEEN votes AND 5 * votes),
  -- Order only. Display total / votes, or Unrated.
  score INTEGER GENERATED ALWAYS AS (
    CASE WHEN votes = 0 THEN 0 ELSE (total + 15) * 1000000 / (votes + 5) END
  ) VIRTUAL
) STRICT;

CREATE INDEX recent ON presets (visible, created_ms DESC, id DESC);
CREATE INDEX popular ON presets (visible, score DESC, id DESC);

-- One immutable body per release of a preset. Format checks also belong in the Worker.
CREATE TABLE bodies (
  preset TEXT PRIMARY KEY NOT NULL REFERENCES presets(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (length(CAST(body AS BLOB)) BETWEEN 1 AND 32768)
) STRICT;

CREATE TABLE ratings (
  preset TEXT NOT NULL REFERENCES presets(id) ON DELETE CASCADE,
  criterion TEXT NOT NULL CHECK (criterion IN (
    'overall','picture','water','camera','sound','originality'
  )),
  receipt_digest TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  PRIMARY KEY (preset, criterion, receipt_digest)
) STRICT, WITHOUT ROWID;

CREATE TRIGGER first_vote AFTER INSERT ON ratings WHEN NEW.criterion = 'overall' BEGIN
  UPDATE presets SET votes = votes + 1, total = total + NEW.stars WHERE id = NEW.preset;
END;
CREATE TRIGGER edit_vote AFTER UPDATE OF stars ON ratings WHEN NEW.criterion = 'overall' BEGIN
  UPDATE presets SET total = total - OLD.stars + NEW.stars WHERE id = NEW.preset;
END;
CREATE TRIGGER drop_vote AFTER DELETE ON ratings WHEN OLD.criterion = 'overall' BEGIN
  UPDATE presets SET votes = votes - 1, total = total - OLD.stars WHERE id = OLD.preset;
END;

-- Hold only short-lived retry IDs. Cleanup preserves the lifetime counter.
CREATE TABLE action_receipts (
  preset TEXT NOT NULL REFERENCES presets(id) ON DELETE CASCADE,
  event TEXT NOT NULL CHECK (event IN ('use','download')),
  action_id TEXT NOT NULL,
  received_ms INTEGER NOT NULL,
  PRIMARY KEY (preset, event, action_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX receipt_age ON action_receipts (received_ms);
CREATE TRIGGER count_use AFTER INSERT ON action_receipts WHEN NEW.event = 'use' BEGIN
  UPDATE presets SET uses = uses + 1 WHERE id = NEW.preset;
END;
CREATE TRIGGER count_download AFTER INSERT ON action_receipts WHEN NEW.event = 'download' BEGIN
  UPDATE presets SET downloads = downloads + 1 WHERE id = NEW.preset;
END;

-- Migration 2
-- One row per rated category. Only the upgrade reads historical votes.
CREATE TABLE criterion_totals (
  preset TEXT NOT NULL REFERENCES presets(id) ON DELETE CASCADE,
  criterion TEXT NOT NULL CHECK (criterion IN (
    'overall','picture','water','camera','sound','originality'
  )),
  votes INTEGER NOT NULL CHECK (votes > 0),
  total INTEGER NOT NULL CHECK (total BETWEEN votes AND 5 * votes),
  PRIMARY KEY (preset, criterion)
) STRICT, WITHOUT ROWID;

INSERT INTO criterion_totals (preset, criterion, votes, total)
  SELECT preset, criterion, COUNT(*), SUM(stars) FROM ratings GROUP BY preset, criterion;

-- Each receipt stays scoped to its original scene and criterion.
CREATE TRIGGER rating_scope BEFORE UPDATE OF preset, criterion ON ratings
WHEN OLD.preset <> NEW.preset OR OLD.criterion <> NEW.criterion BEGIN
  SELECT RAISE(ABORT, 'Cannot move a rating');
END;
CREATE TRIGGER add_criterion AFTER INSERT ON ratings BEGIN
  INSERT INTO criterion_totals (preset, criterion, votes, total)
    VALUES (NEW.preset, NEW.criterion, 1, NEW.stars)
    ON CONFLICT (preset, criterion) DO UPDATE SET votes = votes + 1, total = total + excluded.total;
END;
CREATE TRIGGER edit_criterion AFTER UPDATE OF stars ON ratings BEGIN
  UPDATE criterion_totals SET total = total - OLD.stars + NEW.stars
    WHERE preset = NEW.preset AND criterion = NEW.criterion;
END;
CREATE TRIGGER drop_criterion AFTER DELETE ON ratings BEGIN
  DELETE FROM criterion_totals WHERE preset = OLD.preset AND criterion = OLD.criterion AND votes = 1;
  UPDATE criterion_totals SET votes = votes - 1, total = total - OLD.stars
    WHERE preset = OLD.preset AND criterion = OLD.criterion;
END;

-- Migration 3
-- A moderator can undo a hide, but a publisher's withdrawal is final.
-- For pre-migration hidden posts we cannot tell the difference. Keep them private.
ALTER TABLE presets ADD COLUMN withdrawn INTEGER NOT NULL DEFAULT 0
  CHECK (withdrawn IN (0, 1) AND (withdrawn = 0 OR visible = 0));
UPDATE presets SET withdrawn = 1 WHERE visible = 0;

-- Migration 4
-- Browse without fetching, inflating or trusting entire player uploads.
ALTER TABLE presets ADD COLUMN base TEXT;
ALTER TABLE presets ADD COLUMN tags TEXT NOT NULL DEFAULT '' CHECK (length(tags) <= 128);
