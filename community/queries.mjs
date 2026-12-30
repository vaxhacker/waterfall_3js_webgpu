// Bind values in placeholder order. These statements expect checked inputs.
// For each post, run both inserts together in one env.DB.batch().
export const post = `INSERT INTO presets
  (id, removal_digest, title, app_version, created_ms, base, tags)
  VALUES (?, ?, ?, ?, ?, ?, ?)`

export const edit = `UPDATE presets SET title = ?, tags = ?
  WHERE id = ? AND removal_digest = ? AND visible = 1`

export const storeBody = 'INSERT INTO bodies (preset, body) VALUES (?, ?)'

// Look only at recent visible posts. A retry of the original upload keeps its ID.
export const recentDuplicate = `SELECT 1 FROM presets JOIN bodies ON bodies.preset = presets.id
  WHERE visible = 1 AND created_ms >= ? AND title = ? COLLATE NOCASE AND body = ? AND id <> ? LIMIT 1`

const fields = 'id, title, app_version, created_ms, base, tags, votes, total, score, uses, downloads'
export function browse(order, more = false) {
  if (order !== 'new' && order !== 'top') throw RangeError('Unknown order')
  const key = order === 'new' ? 'created_ms' : 'score'
  return `SELECT ${fields} FROM presets WHERE visible = 1
    ${more ? 'AND (' + key + ', id) < (?, ?)' : ''}
    ORDER BY ${key} DESC, id DESC LIMIT 20`
}

export const detail = `SELECT ${fields}, body FROM presets
  JOIN bodies ON bodies.preset = presets.id WHERE id = ? AND visible = 1`

// Validate scene criteria in the Worker. The receipt is
// fresh per item and criterion. Only a digest scoped to that pair reaches D1.
export const rate = `INSERT INTO ratings (preset, criterion, receipt_digest, stars)
  SELECT id, ?, ?, ? FROM presets WHERE id = ? AND visible = 1
  ON CONFLICT (preset, criterion, receipt_digest) DO UPDATE SET stars = excluded.stars
  WHERE stars <> excluded.stars`
export const clear = 'DELETE FROM ratings WHERE preset = ? AND criterion = ? AND receipt_digest = ?'
export const summary = 'SELECT total, votes, uses, downloads FROM presets WHERE id = ? AND visible = 1'
// Fetch only currently visible catalog items in a single GET.
export function summaries(size) {
  if (!Number.isInteger(size) || size < 1 || size > 20) throw RangeError('Expected 1 to 20 items')
  return `SELECT id, total, votes, uses, downloads FROM presets WHERE visible = 1
    AND id IN (${Array(size).fill('?').join(', ')})`
}
// At most six adjacent totals, independent of the number of receipts.
export const breakdown = `SELECT criterion, criterion_totals.total, criterion_totals.votes
  FROM criterion_totals JOIN presets ON presets.id = criterion_totals.preset
  WHERE preset = ? AND visible = 1 ORDER BY criterion`
export const unpublish = 'UPDATE presets SET visible = 0, withdrawn = 1 WHERE id = ? AND removal_digest = ? AND withdrawn = 0'

// Bind event type, one-time action UUID, server timestamp, item ID.
export const count = `INSERT INTO action_receipts (preset, event, action_id, received_ms)
  SELECT id, ?, ?, ? FROM presets WHERE id = ? AND visible = 1
  ON CONFLICT (preset, event, action_id) DO NOTHING`
export const expireReceipts = `DELETE FROM action_receipts WHERE (preset, event, action_id) IN (
  SELECT preset, event, action_id FROM action_receipts WHERE received_ms < ?
  ORDER BY received_ms LIMIT 500
)`
