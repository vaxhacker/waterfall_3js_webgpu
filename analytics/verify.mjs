// Compare this browser run with the rows Cloudflare actually stored.
// Keep credentials in Wrangler. Never pass them into the simulator.
import { analyticsQuery } from './query.mjs'
import { readFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'

const run = process.argv[2]
if (!/^loop-\d{10,16}$/.test(run ?? '')) throw Error('Expected a fresh loop-<timestamp> run label')
const expected = JSON.parse(await readFile('.cache/analytics-events.json', 'utf8'))
const sort = rows => rows.map(row => JSON.stringify(row)).sort()
if (!expected.length) throw Error('Missing browser events')
const query = analyticsQuery()
const body = `SELECT blob1, blob2, blob3, blob5, double1, double2, double3, double4 FROM waterfall_analytics_test
  WHERE blob4 = '${run}' LIMIT 100 FORMAT JSON`
for (let attempt = 0; attempt < 25; attempt++) {
  if (attempt) await wait(15000)
  const data = await query(body)
  const received = data.map(row => {
    const base = [row.blob1, row.blob2, row.blob3, row.double1, row.double2, row.double3]
    if (row.double3 >= 0 || ['sound','picture','minute','play'].includes(row.blob1)) base.push(row.blob5, row.double4)
    return base
  })
  console.log(run, received.length, 'of', expected.length, 'test rows visible')
  if (JSON.stringify(sort(received)) === JSON.stringify(sort(expected))) {
    console.table(received.map(([event, version, device, ms]) => ({ event, version, device, ms })))
    console.log('PASS — all Cloudflare rows match the browser payloads')
    process.exit(0)
  }
}
throw Error('Missing, duplicate or mismatched rows in Cloudflare Analytics Engine')
