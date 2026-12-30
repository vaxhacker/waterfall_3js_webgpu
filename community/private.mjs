// Explicit opt-in only. Wrangler authenticates the development session.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { start, d1Origin } from './server.mjs'

const folder = '.cache/community-private/'
const { name, sitekey } = JSON.parse(await readFile(folder + 'settings.json', 'utf8'))
if (!/^waterfall-community-private-[a-z0-9-]+$/.test(name) || !/^[\w-]{10,32}$/.test(sitekey))
  throw Error('Set the private Worker name and public Turnstile site key first.')

const config = folder + 'gateway.json'
await writeFile(config, JSON.stringify({
  name: 'waterfall-loopback', main: '../../community/gateway.mjs', compatibility_date: '2026-10-01',
  send_metrics: false, workers_dev: false, preview_urls: false,
  dev: { ip: '127.0.0.1', port: 8787 }, services: [{ binding: 'COMMUNITY', service: name, remote: true }],
}))
for (const port of [5197, 8787]) {
  const probe = createServer()
  probe.listen(port, '127.0.0.1')
  await once(probe, 'listening')
  probe.close()
}
const bridge = spawn(process.env.WRANGLER_BIN || 'wrangler', ['dev', '--config', config,
  '--inspector-port', '0', '--show-interactive-dev-session=false', '--log-level', 'error'], { stdio: 'inherit' })
let server, stopping = false
function stop() {
  stopping = true
  server?.close()
  if (bridge.exitCode === null && bridge.signalCode === null) bridge.kill('SIGTERM')
}
process.once('SIGINT', stop)
process.once('SIGTERM', stop)
try {
  const deadline = Date.now() + 60000
  const headers = { Origin: 'http://127.0.0.1:5197' }
  const api = d1Origin + '/v1/presets'
  while (!stopping) {
    if (bridge.exitCode !== null || bridge.signalCode !== null || Date.now() > deadline)
      throw Error('The authenticated Worker connection did not start.')
    const r = await fetch(api, { headers, signal: AbortSignal.timeout(5000) }).catch(() => null)
    if (r?.ok && r.headers.get('Access-Control-Allow-Origin') === headers.Origin && Array.isArray(await r.json())) break
    if (r) throw Error('Could not reach private library. HTTP ' + r.status)
    await delay(400)
  }
  if (!stopping) {
    const site = await start({ d1: true, sitekey })
    server = site.server
    if (process.argv.includes('--check')) {
      const page = await (await fetch(site.origin)).text()
      if (!page.includes('name="waterfall-turnstile" content="' + sitekey + '"') ||
          !page.includes(d1Origin + '/v1') || page.includes('TURNSTILE_SECRET')) throw Error('Private page settings failed')
      if ((await fetch(api)).status !== 403) throw Error('Unexpected gateway access')
      if ((await fetch(api, { headers, method: 'OPTIONS' })).status !== 204) throw Error('Preflight failed')
      // The payload cannot be stored even if a configuration mistake bypasses
      // the bot check. A correct, configured Worker rejects the missing token first.
      const blocked = await fetch(api, {
        headers: { ...headers, 'Content-Type': 'application/json' },
        method: 'POST',
        body: JSON.stringify({ title: 'Private check', id: 'pub-' + crypto.randomUUID(),
          body: 'invalid', app_version: '1.26.0', secret: '0'.repeat(64) }),
      })
      if (blocked.status !== 403) throw Error('Missing publishing check. HTTP ' + blocked.status)
      console.log('PASS private Worker and D1, local origin only, preflight, configured simulator and blocked unverified publishing')
    } else {
      console.log('Private Waterfall preview at ' + site.origin + '. Publications go to the private Cloudflare test database.')
      await once(bridge, 'exit')
      if (!stopping) throw Error('Private Worker connection stopped')
    }
  }
} finally {
  stop()
}
