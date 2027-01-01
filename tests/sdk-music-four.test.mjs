import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = (dir) => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: ['model', 'engine', 'strip']
      .map((name) => "export * from '@waterfallmusic/sdk/four-" + name + "'")
      .join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
})
const { FourEngine, makeBank, makeConfig, RATE, BLOCK, Mods } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const side = () => new Float32Array(BLOCK)
const data = Array.from({ length: 4 }, (_, i) =>
  Float32Array.from(
    { length: RATE * 4 },
    (_, n) => 0.12 * Math.sin(n * (0.025 + i * 0.0023)) + 0.03 * Math.sin(n * n * 0.0000011),
  ),
)
function setup(messages = []) {
  const engine = new FourEngine((message) => messages.push(message))
  const cfg = { ...makeConfig(), b: 4 }
  const bank = makeBank(false).map((s) => ({ ...s, a: 0, b: 0, comp: 0, level: 0.75 }))
  engine.command({ data, cfg, bank, seek: 1.5, run: true })
  engine.motor = 1
  const l = side(),
    r = side()
  return { engine, cfg, bank, l, r, block: () => engine.process(l, r) }
}
test('Four moves any one playback head without changing a sample of the other three', () => {
  const base = setup(),
    take = setup()
  let compared = 0
  function run(delay, unchanged = []) {
    take.engine.command({ cfg: { ...take.cfg, delay } })
    for (let j = 0; j < (unchanged.length ? 22 : 55); j++) {
      base.block()
      take.block()
      assert.equal(take.engine.t, base.engine.t)
      for (const i of unchanged) {
        for (const side of [0, 1]) assert.deepEqual(take.engine.tr[i].x[side], base.engine.tr[i].x[side])
        compared += BLOCK * 2
      }
    }
    for (let i = 0; i < 4; i++)
      for (const side of [0, 1])
        for (let n = 0; n < BLOCK; n++) {
          const frame = take.engine.t - BLOCK + n - Math.round((RATE * (delay[i] + delay[4])) / 1000)
          const strip = take.engine.tr[i]
          assert.equal(strip.x[side][n], Math.fround(data[i][frame] * strip.g[side]))
        }
  }
  for (let i = 0; i < 4; i++)
    for (const delta of [25, -35, 1200, -800, 0]) {
      const offsets = [0, 0, 0, 0, 0]
      offsets[i] = delta
      run(
        offsets,
        [0, 1, 2, 3].filter((k) => k !== i),
      )
    }
  assert.equal(compared, 337920)
  run([25, 0, -10, 80, 50])
  run([25, 0, -10, 80, -120])
})
test('Four prints the delayed full mix even when auditioning a return and closes after the tail', () => {
  const messages = []
  const a = setup(messages),
    b = setup()
  const cfg = { ...a.cfg, delay: [25, 0, -10, 80, 50] }
  a.engine.command({ cfg: { ...cfg, solo: 1 }, print: true })
  b.engine.command({ cfg })
  for (let n = 0; n < 120; n++) {
    a.block()
    b.block()
    assert.deepEqual(a.l, b.l)
    assert.deepEqual(a.r, b.r)
  }
  const blocks = messages.filter((m) => m.pcm)
  assert.equal(blocks.length, 120)
  assert.ok(blocks[80].pcm[0].some((x) => Math.abs(x) > 0.001))
  assert.deepEqual(blocks.at(-1).pcm, [a.l, a.r])
  a.engine.command({ run: false, tail: true })
  for (let i = 0; i < 800 && !messages.at(-1)?.done; i++) a.block()
  assert.equal(messages.filter((m) => m.done).length, 1)
})
test('Four handles a fractional last frame in reverse, very short loops and a blank tape', () => {
  const a = setup()
  a.engine.command({
    cfg: { ...a.cfg, dir: -1, a: 1.222, b: 1.237, delay: [6000, -6000, 1, 5, -6000] },
    seek: 0,
  })
  for (let i = 0; i < 90; i++) {
    a.block()
    assert.ok(a.l.every(Number.isFinite) && a.r.every(Number.isFinite))
    assert.ok(a.engine.t / RATE > 1.221 && a.engine.t / RATE < 1.238)
  }
  a.engine.command({ data: [] })
  a.block()
  assert.deepEqual(a.l, side())
  assert.deepEqual(a.r, side())
})
test('PHATCAMP rolls off at 50 Hz and the fully closed filter silences both sides', () => {
  function measure(freq, patch) {
    const mods = new Mods(),
      cfg = { ...makeConfig(), ...patch }
    let total = 0,
      count = 0
    for (let j = 0; j < 85; j++) {
      const input = Float32Array.from(
        { length: BLOCK },
        (_, i) => 0.01 * Math.sin((2 * Math.PI * freq * (j * BLOCK + i)) / RATE),
      )
      const pair = [input, input.slice()]
      mods.process(cfg, pair)
      if (j > 48)
        for (const out of pair)
          for (const x of out) {
            total += x * x
            count++
          }
    }
    return 10 * Math.log10((2 * total) / count / 0.0001)
  }
  assert.ok(measure(10, { sub: true }) < -24)
  assert.ok(Math.abs(measure(50, { sub: true }) + 3) < 0.22)
  assert.ok(Math.abs(measure(1000, { sub: true })) < 0.1)
  assert.equal(measure(200, { od: true, ladder: true, freq: 0 }), -Infinity)
})
