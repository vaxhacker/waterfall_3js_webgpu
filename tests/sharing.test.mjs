import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { pasteSize } from './src/ui/snapshot'
      export { beginCopy } from './src/ui/clipboard'
      export { looks, preset } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
      export { readShare, readTour } from './src/sim/share'
      export { Crossfader } from './src/sim/crossfader'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const { pasteSize, beginCopy, looks, preset, validateSettings, readShare, readTour, Crossfader } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('chat copies keep small images pixel exact and bound widescreen, square and portrait images', () => {
  for (const [w, h] of [
    [1, 1],
    [640, 480],
    [1920, 1080],
    [1080, 1920],
    [924, 453],
  ])
    assert.deepEqual(pasteSize(w, h), { width: w, height: h })
  for (const [w, h] of [
    [3840, 2160],
    [2160, 3840],
    [16384, 16384],
    [15360, 8640],
    [15360, 10],
    [150, 14300],
    [3440, 1440],
  ]) {
    const { width, height } = pasteSize(w, h)
    assert.ok(width > 0 && height > 0 && width <= 4096 && height <= 4096)
    assert.ok(width * height <= 1920 * 1080)
    assert.ok(Math.abs(width * h - height * w) <= Math.max(w, h))
  }
})
test('the most recent copy gesture cancels a link still being compressed', () => {
  const link = beginCopy()
  assert.equal(link(), true)
  const png = beginCopy()
  assert.equal(link(), false)
  assert.equal(png(), true)
})
test('retired paint modes migrate in files, routed controls, compact links and A/B snapshots', async () => {
  assert.equal(looks.filter((look) => look === 'Anime').length, 1)
  assert.ok(looks.includes('80s cartoon'))
  const previous = ['Anime cel', 'Modern anime']
  for (const look of previous) {
    assert.ok(!looks.includes(look))
    const next = validateSettings({
      ...preset(0),
      look,
      celHue: 87,
      routes: { celHue: 1, flow: 2 },
      routeAmounts: { celHue: { 1: 0.4 } },
      routeRanges: { celHue: { 1: { min: 0, max: 80, scale: 80, curve: 1 } } },
    })
    assert.ok(looks.includes(next.look))
    assert.equal(next.look, 'Anime')
    assert.equal(next.celEra, look === previous[0] ? 0 : 100)
    assert.equal(next.celHue, 87)
    assert.deepEqual(next.routes, { celHue: 1, flow: 2 })
    assert.equal(next.routeAmounts.celHue[1], 0.4)
    assert.equal(next.routeRanges.celHue[1].max, 80)
  }
  assert.throws(() => validateSettings({ ...preset(0), look: 'Missing' }))
  assert.throws(() => validateSettings({ ...preset(0), routes: { celBogus: 1 } }))
  const { deflateSync } = await import('node:zlib')
  const sample = JSON.parse(await readShare('#p=lgc8c5'))
  const patch = { look: previous[0], celHue: 142, grain: 4 }
  const make = (p) =>
    '#scene=1.' +
    deflateSync(JSON.stringify([sample.preset, p, sample.camera, 0, 0, 0, false])).toString('base64url')
  const migrated = JSON.parse(await readShare(make(patch)))
  assert.equal(migrated.settings.look, 'Anime')
  assert.equal(migrated.settings.grain, 4)
  await assert.rejects(readShare(make({ celBogus: 1 })))
  assert.equal((await readTour('#t=3yus5b')).name, 'Light in Transit')
  const slot = { preset: sample.preset, patch }
  const mix = Crossfader.restore({
    a: slot,
    b: slot,
    position: 0.5,
    swapped: false,
    mode: 'Soft morph',
    shape: {},
    seconds: 4,
    loop: false,
  })
  assert.equal(mix.slot('B').settings.look, 'Anime')
})
