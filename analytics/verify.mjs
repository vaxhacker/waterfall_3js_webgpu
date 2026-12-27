// Compare this browser run with the rows Cloudflare actually stored.
// Keep credentials in Wrangler. Never pass them into the simulator.
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'

const run = process.argv[2]
if (!/^loop-\d{10,16}$/.test(run ?? '')) throw Error('Expected a fresh loop-<timestamp> run label')
const expected = JSON.parse(await readFile('.cache/analytics-events.json', 'utf8'))
const sort = rows => rows.map(row => JSON.stringify(row)).sort()
if (!expected.length) throw Error('Missing browser events')
const cli = (...args) => execFileSync('wrangler', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
const {accounts} = JSON.parse(cli('whoami', '--json'))
const id = process.env.CLOUDFLARE_ACCOUNT_ID ?? (accounts.length === 1 ? accounts[0].id : '')
if (!id || !accounts.some(account => account.id === id)) throw Error('Select the test account using CLOUDFLARE_ACCOUNT_ID')
const url = 'https://api.cloudflare.com/client/v4/accounts/' + id + '/analytics_engine/sql'
const body = `SELECT blob1, blob2, blob3, double1, double2, double3 FROM waterfall_analytics_test
  WHERE blob4 = '${run}' LIMIT 100 FORMAT JSON`
for (let attempt = 0; attempt < 25; attempt++) {
  if (attempt) await wait(15000)
  const response = await fetch(url, {
    method: 'POST', body, redirect: 'error',
    headers: { Authorization: 'Bearer ' + cli('auth', 'token') },
  })
  if (!response.ok) throw Error('Cloudflare SQL returned ' + response.status)
  const {data} = await response.json()
  const received = data.map(row => [row.blob1, row.blob2, row.blob3, row.double1, row.double2, row.double3])
  console.log(run, received.length, 'of', expected.length, 'test rows visible')
  if (JSON.stringify(sort(received)) === JSON.stringify(sort(expected))) {
    console.table(received.map(([event, version, device, ms]) => ({ event, version, device, ms })))
    console.log('PASS — all Cloudflare rows match the browser payloads')
    process.exit(0)
  }
}
throw Error('Missing, duplicate or mismatched rows in Cloudflare Analytics Engine')
