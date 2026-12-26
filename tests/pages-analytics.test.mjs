import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const token = 'a'.repeat(32)
const html = '<head><meta name="cascade-version" content="1234"></head><body>Waterfall</body>'

async function stage(t) {
  const dir = await mkdtemp(join(tmpdir(), 'waterfall-pages-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const write = (file, value) => writeFile(join(dir, file), value)
  const read = (file) => readFile(join(dir, file), 'utf8')
  const run = (value) => spawnSync(process.execPath, ['build/pages-analytics.mjs', dir], {
    env: { ...process.env, CLOUDFLARE_ANALYTICS_TOKEN: value }, encoding: 'utf8',
  })
  await write('CNAME', 'thewaterfall.co\n')
  await write('index.html', html)
  return { read, write, run }
}

test('Pages analytics only loads on the production origins and leaves the offline copy alone', async t => {
  const { read, write, run } = await stage(t)
  await write('offline.html', html)
  const result = run(token)
  assert.equal(result.status, 0, result.stderr)
  const page = await read('index.html')
  assert.equal(await read('offline.html'), html)
  assert.equal(page.replace(/<!-- Cloudflare Web Analytics -->.*<!-- End Cloudflare Web Analytics -->\n/s, ''), html)
  const loader = page.match(/<script>(.*?)<\/script>/s)[1]
  const liveSites = ['https://thewaterfall.co', 'https://www.thewaterfall.co']
  const copies = ['https://fork.github.io', 'https://otherthewaterfall.co', 'http://localhost:5173', 'null']
  for (const origin of [...liveSites, ...copies]) {
    const scripts = []
    const document = {
      createElement(tag) { return { tag, setAttribute(key, value) { this[key] = value } } },
      head: { append(script) { scripts.push(script) } },
    }
    runInNewContext(loader, { location: { origin }, document })
    const live = liveSites.includes(origin)
    assert.equal(scripts.length, live ? 1 : 0, origin)
    if (live) {
      assert.equal(scripts[0].tag, 'script')
      assert.equal(scripts[0].type, 'module')
      assert.equal(scripts[0].src, 'https://static.cloudflareinsights.com/beacon.min.js')
      assert.deepEqual(JSON.parse(scripts[0]['data-cf-beacon']), { token })
    }
  }
  assert.match(run(token).stderr, /already installed/)
  assert.equal(await read('index.html'), page)
})

test('Pages analytics rejects missing or unsafe IDs, other sites and unbuilt HTML before writing', async t => {
  const { read, write, run } = await stage(t)
  for (const value of ['', '</script>']) assert.match(run(value).stderr, /CLOUDFLARE_ANALYTICS_TOKEN/)
  await write('CNAME', 'other.example')
  assert.match(run(token).stderr, /CNAME/)
  assert.equal(await read('index.html'), html)
  await write('CNAME', 'thewaterfall.co')
  await write('index.html', '<body>Template</body>')
  assert.match(run(token).stderr, /built WaterfallSim/)
  assert.equal(await read('index.html'), '<body>Template</body>')
})
