import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from './src/sim/device-budget'
    export {resolution, sizes, preset, presets} from './src/sim/settings'
    export {ResolutionGovernor} from './src/sim/performance'
    export {Crossfader} from './src/sim/crossfader'
  `,
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
})
const {
  DeviceBudget,
  frameCaps,
  deviceProfiles,
  maxEdges,
  unrestricted,
  validateLimits,
  frameSize,
  laptopStart,
  sizes,
  resolution,
  preset,
  presets,
  ResolutionGovernor,
  Crossfader,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('device ceiling constrains every preset and both A/B endpoints without editing or sharing the original scene', () => {
  const d = new DeviceBudget()
  for (let i = 0; i < presets.length; i++) {
    const s = { ...preset(i), size: '16K', quality: 'Ultra', hdr: true, trace: true, ao: true, shadows: true }
    const pair = new Crossfader({ index: i, settings: s })
    pair.seek(((i % 4) + 0.5) / 4)
    const { settings, target } = pair.frame()
    d.limits = deviceProfiles.Battery
    for (const source of [s, settings, target]) {
      const current = d.render(source)
      assert.equal(current.quality, 'Low')
      assert.equal(current.hdr || current.ao || current.shadows || current.trace, false)
      assert.equal(d.render(source), current)
      assert.equal(source.quality, 'Ultra')
      assert.equal(source.hdr, true)
      assert.equal(source.size, '16K')
      assert.equal(current.flow, source.flow)
    }
    d.limits = unrestricted
    assert.equal(d.render(s), s)
  }
})

test('every fixed size, Retina, rotated, ultrawide and Auto respect device and adapter limits', () => {
  for (const [width, height] of [
    [1512, 982],
    [1920, 1080],
    [3440, 1440],
    [420, 900],
    [4096, 4096],
    [7680, 1440],
  ]) {
    for (const size of sizes)
      for (const edge of maxEdges)
        for (const quality of ['Low', 'High', 'Ultra']) {
          for (const dpr of [1, 1.25, 2, 3]) {
            const frame = frameSize({ size, quality }, width, height, dpr, 8192, 0.75, edge)
            assert.ok(Math.max(frame.width, frame.height) <= Math.min(edge || Infinity, 8192))
            assert.ok(Math.abs(frame.width * height - frame.height * width) <= (width + height) * 0.5)
            if (size !== 'Auto')
              assert.deepEqual(frame, resolution(size, width, height, Math.min(edge || Infinity, 8192)))
          }
        }
  }
  assert.equal(frameSize({ size: 'Auto', quality: 'High' }, 2000, 1200, 3, 8192, 0.75, 1280).width, 960)
  assert.equal(frameSize({ size: 'Auto', quality: 'Ultra' }, 500, 250, 1, 8192, 1, 1920).width, 500)
  assert.equal(frameSize({ size: 'Auto', quality: 'Low' }, 2500, 1250, 2, 8192, 1, 0).width, 1100)
})

test('frame ceilings track uneven refresh, never accumulate sleep debt and stop the governor chasing 60 at 24', () => {
  const d = new DeviceBudget()
  for (const hz of [60, 75, 90, 120, 144, 165, 240]) {
    for (const fps of frameCaps) {
      d.limits = { ...unrestricted, fps }
      let count = 0
      for (let t = 0; t < hz * 12; t++) if (d.allow((1000 * t) / hz)) count++
      assert.ok(Math.abs(count - 12 * Math.min(hz, fps || Infinity)) <= 1, JSON.stringify({ count, hz, fps }))
      assert.equal(d.allow(90000), true)
      assert.equal(d.allow(90000.1), !fps)
      assert.equal(d.allow(12), true)
    }
  }
  const g = new ResolutionGovernor()
  g.target = 60
  g.cap = 24
  for (let i = 0; i < 30; i++) assert.equal(g.sample(24), 1)
  for (let i = 0; i < 30; i++) g.sample(13)
  assert.equal(g.scale, 0.6)
})

test('light startup only tightens limits, invalid device data and storage denial fall back safely', () => {
  assert.deepEqual(laptopStart(unrestricted), deviceProfiles.Laptop)
  const lean = { ...deviceProfiles.Battery, edge: 640 }
  assert.deepEqual(laptopStart(lean), lean)
  assert.equal(validateLimits({ fps: 30, target: 120 }).target, 30)
  assert.equal(validateLimits(null), unrestricted)
  assert.deepEqual(
    validateLimits({ edge: -1, fps: 1, quality: 'Minimum', target: Infinity, trace: 0, hdr: 'true' }),
    unrestricted,
  )
  const d = new DeviceBudget()
  d.limits = deviceProfiles.Balanced
  const lower = { ...preset(0), quality: 'Low', trace: false, ao: false, shadows: false, hdr: false }
  assert.equal(d.render(lower), lower)
})
