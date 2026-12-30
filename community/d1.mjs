// Local workerd + D1 only. The browser talks directly to the second loopback
// origin so this also exercises the real CORS preflights.
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { d1Origin, start } from './server.mjs'

const execute = promisify(execFile)
const test = process.argv.includes('--test')
const state = test ? await mkdtemp(resolve(tmpdir(), 'community-d1-')) : resolve('.cache/community-d1')
const wrangler = process.env.WRANGLER_BIN || 'wrangler'
const args = ['--config', 'community/wrangler.jsonc', '--local', '--persist-to', state]
process.env.WRANGLER_SEND_METRICS = 'false'
const sql = async (...input) => {
  const { stdout } = await execute(wrangler, ['d1', 'execute', 'DB', ...args, '--json', ...input])
  return JSON.parse(stdout)[0].results
}
const probe = createServer()
probe.listen(Number(new URL(d1Origin).port), '127.0.0.1')
await once(probe, 'listening')
probe.close()
const schema = await sql('--command', "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('presets','criterion_totals')")
if (!schema.length) await sql('--file', 'community/schema.sql')
else {
  const columns = await sql('--command', 'PRAGMA table_info(presets)')
  assert.ok(schema.length === 2 && columns.some(column => column.name === 'withdrawn'),
    'Existing simulator database needs a schema migration')
  if (!columns.some(column => column.name === 'base')) {
    const migration = (await readFile('community/schema.sql', 'utf8')).split('-- Migration 4')[1]
    await sql('--command', migration)
  }
}
if (test) {
  await sql('--command', `INSERT INTO presets(id,removal_digest,title,app_version,created_ms,visible)
      VALUES('maintenance','test','Cleanup','1.26.0',0,0);
    INSERT INTO action_receipts VALUES ('maintenance','use','old',1),('maintenance','use','recent',${Date.now()})`)
}

const worker = spawn(wrangler, ['dev', ...args, '--test-scheduled', '--inspector-port', '0',
  '--show-interactive-dev-session=false', '--log-level', 'warn'], { stdio: 'inherit' })
let server
let stopping = false
function stop() {
  stopping = true
  server?.close()
  if (worker.exitCode === null && worker.signalCode === null) worker.kill('SIGTERM')
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
try {
  const deadline = Date.now() + 45000
  while (!stopping) {
    if (worker.exitCode !== null || worker.signalCode !== null || Date.now() > deadline)
      throw Error('Local Worker did not start at ' + d1Origin)
    const response = await fetch(d1Origin + '/v1/presets', { signal: AbortSignal.timeout(1500) }).catch(() => null)
    if (response?.ok && Array.isArray(await response.json())) break
    if (response) console.error('Waiting for local D1', response.status)
    await delay(250)
  }
  if (!stopping && test) {
    const cleanup = await fetch(d1Origin + '/cdn-cgi/local/scheduled?cron=0+*+*+*+*')
    assert.ok(cleanup.ok, 'Local scheduled cleanup returned ' + cleanup.status)
    console.log('PASS local Worker, D1 schema and scheduled cleanup')
    const browser = spawn(process.execPath, ['community/browser.mjs', '--d1'], { stdio: 'inherit' })
    const [code] = await once(browser, 'exit')
    assert.equal(code, 0, 'Browser walkthrough against D1')
  } else if (!stopping) {
    const site = await start({ d1: true })
    server = site.server
    console.log('Waterfall community with local D1 at ' + site.origin)
    await once(worker, 'exit')
    if (!stopping) throw Error('Local Worker stopped')
  }
} finally {
  stop()
}
if (test && !process.exitCode) {
  if (worker.exitCode === null && worker.signalCode === null) await once(worker, 'exit')
  const state = await sql('--command', `SELECT action_id, uses FROM action_receipts
    JOIN presets ON presets.id = preset WHERE preset = 'maintenance'`)
  assert.deepEqual(state, [{ action_id: 'recent', uses: 2 }])
  const posts = await sql('--command', "SELECT visible, withdrawn, uses, downloads, votes, total FROM presets WHERE id LIKE 'pub-%'")
  assert.deepEqual(posts, [{ visible: 0, withdrawn: 1, uses: 1, downloads: 1, votes: 1, total: 4 }])
  console.log('PASS persisted D1 aggregates, withdrawal and expiry of only the old receipt')
}
