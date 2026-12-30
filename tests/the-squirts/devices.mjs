import { deviceCards } from '../../build/device-cards.mjs'
// One isolated browser page per job. Record each result immediately so an
// individual device can be inspected or replayed with --only.
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { launchChrome } from '../launch-chrome.mjs'
import { prepare } from './rack.mjs'
import { renderSignal } from './lab.mjs'
import { columns } from './response.mjs'
import { litStyles } from '../../build/styles.mjs'

const {
  values: { only, out, seed = '1973', panel = false, jam = false },
} = parseArgs({
  options: {
    out: { type: 'string' },
    only: { type: 'string' },
    seed: { type: 'string' },
    panel: { type: 'boolean' },
    jam: { type: 'boolean' },
  },
})
if (panel && jam) throw Error('Select one of --jam or --panel')
if (!out || !Number.isSafeInteger(Number(seed)))
  throw Error('Specify a new --out directory and an integer seed')
const paths = JSON.parse(readFileSync('tsconfig.json')).compilerOptions.paths
for (const dir of ['src', 'examples/mixer']) {
  const { name, exports } = JSON.parse(readFileSync(dir + '/package.json'))
  for (const [key, path] of Object.entries(exports))
    if (typeof path === 'string') paths[name + key.slice(1)] = [resolve(dir, path)]
}
const { outputFiles } = await build({
  entryPoints: [
    'tests/the-squirts/' + (panel ? 'device-panels' : jam ? 'device-jam' : 'device-cases') + '.mjs',
  ],
  tsconfigRaw: { compilerOptions: { paths, baseUrl: process.cwd(), target: 'es2022' } },
  bundle: true,
  write: false,
  plugins: [deviceCards, litStyles],
  target: 'es2022',
  loader: { '.webp': 'dataurl', '.bin': 'binary', '.wgsl': 'text', '.svg': 'text' },
})
const bench = panel || jam ? null : await prepare()
const all = bench
  ? Object.entries(bench.banks)
      .filter(([family]) => ['converter', 'room', 'echo'].includes(family))
      .flatMap(([family, list]) => list.map((_, i) => [family, i + 1]))
  : []
function plane(value) {
  const bytes = Buffer.from(value, 'base64')
  // WF-33 terminates on a 32-frame boundary. Zero-pad only the downstream
  // compatibility copy to a full insert block, after measuring raw output.
  const channel = new Float32Array(Math.ceil(bytes.byteLength / 512) * 128)
  channel.set(new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)))
  return channel
}
mkdirSync(out)
const save = (file, data) =>
  writeFileSync(join(out, file + '.json'), JSON.stringify(data) + '\n', { flag: 'wx' })
const browser = await launchChrome({
  executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
  args: [
    '--mute-audio',
    '--disable-gpu',
    '--disable-background-networking',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--disable-extensions',
  ],
})
const script = resolve(out, 'consumer.js')
const pagePath = resolve(out, 'consumer.html')
writeFileSync(script, outputFiles[0].contents, { flag: 'wx' })
writeFileSync(pagePath, '<!doctype html><meta charset="utf-8"><body><script src="consumer.js"></script>', {
  flag: 'wx',
})
const summary = []
try {
  const start = async errors => {
    const page = await browser.newPage({
      viewport: { width: 684, height: 800 },
      hasTouch: true,
      offline: true,
    })
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', request => {
      const url = new URL(request.url())
      if (
        ['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol) ||
        (url.protocol === 'file:' &&
          ![pathToFileURL(pagePath).href, pathToFileURL(script).href].includes(url.href))
      )
        errors.push('External resource requested by device')
    })
    page.on('dialog', dialog => dialog.dismiss())
    await page.goto(pathToFileURL(pagePath).href, { timeout: 60000 })
    if (errors.length) throw Error(errors.join(', '))
    return page
  }
  const first = await start([])
  const { names, cohort } = await first.evaluate(() => ({
    names: deviceCases.names,
    cohort: deviceCases.cohort,
  }))
  await first.close()
  const list = only ? only.split(',') : (cohort ?? names)
  if (!list.length || list.some(id => !names.includes(id))) throw Error('Unknown or empty device selection')
  save('plan', { names, list, seed, panel, jam, columns, banks: bench?.banks })
  for (const id of list) {
    const errors = []
    let page,
      record = { id, errors: [] }
    try {
      page = await start(errors)
      record = await page.evaluate(([id, seed]) => deviceCases.run(id, seed), [id, Number(seed)])
      if (!panel && record.pcm) {
        const { l, r, stop } = record.pcm
        delete record.pcm
        const input = { l: plane(l), r: plane(r), stop }
        const index = names.indexOf(id)
        record.models = []
        // Spread the bank across the devices, then reverse the same pair.
        const a = all[index % all.length],
          b = all[(index + 17) % all.length]
        for (const chain of [
          [a, b],
          [b, a],
        ]) {
          const trial = { id, chain, probe: 'blips', seed: Number(seed), rate: 48000, motion: 'sweep' }
          const { rows } = renderSignal(bench, trial, { l: input.l.slice(), r: input.r.slice(), stop })
          record.models.push({ chain, rows })
        }
      }
    } catch (e) {
      errors.push(e.stack?.slice(0, 750) ?? String(e))
    } finally {
      await page?.close()
    }
    record.errors.push(...errors)
    save(id, record)
    const row = {
      id,
      errors: record.errors.length,
      trials: record.trials?.length,
      controls: record.controls?.length,
      keys: record.keys,
      pairs: record.pairs,
      settings: record.settings,
    }
    summary.push(row)
    console.log(JSON.stringify(row), record.errors.slice(0, 2))
  }
} finally {
  await browser.close()
  unlinkSync(pagePath)
  unlinkSync(script)
}
save('summary', summary)
if (summary.some(row => row.errors)) process.exitCode = 1
