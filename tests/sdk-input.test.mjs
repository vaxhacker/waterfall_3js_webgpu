import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { metafile, outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/sdk/input.ts'], bundle: true, write: false, metafile: true,
  format: 'esm', target: 'es2022', platform: 'neutral',
})
const { GamepadSampler, padLevels, padChannels, keySource, focusedKey, claimed, padSource, validSource, sourceLabel } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const pad = (index, value = 0, axes = [0, 0], mapping = 'standard') => ({
  id: `Pad ${index}`, index, connected: true, mapping, axes, buttons: [{ value, pressed: value > .5 }],
})

test('input imports only sampling, names, focused keys, drags and slider keys, with no app or device required', () => {
  assert.deepEqual(Object.keys(metafile.inputs).sort(), [
    'packages/waterfall-core/sdk/input.ts', 'packages/waterfall-core/src/controls/focused-key.ts', 'packages/waterfall-core/src/controls/gamepads.ts', 'packages/waterfall-core/src/controls/input-names.ts',
    'packages/waterfall-core/src/controls/pointer-hold.ts', 'packages/waterfall-core/src/controls/slide-key.ts',
  ])
  assert.ok(padChannels(false, 2, 2).every(id => validSource(id) && padSource(id)))
  assert.equal(sourceLabel('raw:b1'), 'Button 1')
  assert.equal(keySource({ key: 'Z' }), 'key:z')
  assert.equal(keySource({ key: 'Z', ctrlKey: true }), undefined)
  const calls = []
  const onKey = focusedKey(e => calls.push(e.type))
  const taken = { type: 'keydown', defaultPrevented: true }
  assert.ok(claimed(taken))
  onKey(taken)
  onKey({ type: 'keydown', isComposing: true })
  onKey({ type: 'keydown' })
  onKey({ ...taken, type: 'keyup' })
  assert.deepEqual(calls, ['keydown', 'keyup'])
})

test('radial dead zones preserve the angle and limit diagonal travel', () => {
  const zone = .2
  assert.equal(padLevels(pad(0, 0, [.1, .1]), zone).size, 0)
  const levels = padLevels(pad(0, 0, [.3, -.4]), zone)
  assert.ok(Math.abs(levels.get('pad:a0+') - .225) < 1e-8)
  assert.ok(Math.abs(levels.get('pad:a1-') - .3) < 1e-8)
  assert.ok(Math.abs(Math.hypot(...padLevels(pad(0, 0, [1, 1]), zone).values()) - 1) < 1e-8)
})

test('held controls stay visible but a connected stick must center before it can dispatch', () => {
  const sampler = new GamepadSampler()
  const first = sampler.sample([null, pad(1, 1, [1, 0])])
  assert.deepEqual(first.names, ['Pad 1'])
  assert.deepEqual(sampler.channels, padChannels(true, 1, 2))
  assert.equal(sampler.physical.get('pad:b0'), 1)
  assert.equal(first.levels.size, 0)
  assert.equal(sampler.sample([pad(1, 1, [0, -1])]).levels.size, 0)
  sampler.sample([pad(1, 0, [.1, .1])], { deadZone: .16 })
  const next = sampler.sample([pad(1, .7, [0, -1])])
  assert.deepEqual([...next.levels], [['pad:b0', .7], ['pad:a1-', 1]])
  sampler.rearm(id => id === 'pad:b0')
  const focus = sampler.sample([pad(1, .7, [0, -1])])
  assert.deepEqual([...focus.released], [['pad:b0', 'release']])
  assert.deepEqual([...focus.levels], [['pad:a1-', 1]])
  sampler.rearm()
  assert.equal(sampler.sample([pad(1, .7, [1, 0])]).levels.size, 0)
})

test('preview stops dispatch and requires neutral on exit, including raw axes changing sign', () => {
  const sampler = new GamepadSampler()
  const raw = (x, y) => [pad(0, 0, [x, y], '')]
  sampler.sample(raw(0, 0))
  sampler.sample(raw(.5, 0))
  const preview = sampler.sample(raw(.7, 0), { preview: true })
  assert.equal(preview.levels.size, 0)
  assert.equal(preview.released.get('raw:a0+'), 'release')
  assert.equal(sampler.physical.get('raw:a0+'), .7)
  assert.deepEqual([...sampler.sample(raw(-1, .8)).levels], [['raw:a1+', .8]])
  sampler.sample(raw(0, 0))
  assert.equal(sampler.sample(raw(-1, 0)).levels.get('raw:a0-'), 1)
})

test('two controllers share levels until the last source leaves, including a replaced pad', () => {
  const sampler = new GamepadSampler()
  sampler.sample([pad(0), null, pad(2)])
  assert.equal(sampler.connected, 2)
  const together = sampler.sample([pad(0, .9), null, pad(2, .4)])
  assert.equal(together.levels.get('pad:b0'), .9)
  const one = sampler.sample([null, null, pad(2, .4)])
  assert.equal(one.levels.get('pad:b0'), .4)
  assert.equal(one.released.size, 0)
  const replacement = sampler.sample([{ ...pad(2, 1), id: 'Replacement' }])
  assert.equal(replacement.released.get('pad:b0'), 'disconnect')
  assert.equal(replacement.levels.size, 0)
  assert.equal(sampler.sample([]).released.size, 0)
  assert.equal(sampler.physical.size, 0)
  assert.equal(sampler.connected, 0)
})

test('reset reconnects safely and disposal releases only this sampler', () => {
  const a = new GamepadSampler(), b = new GamepadSampler()
  for (const sampler of [a, b]) {
    sampler.sample([pad(0)])
    sampler.sample([pad(0, 1)])
  }
  assert.deepEqual(a.reset(), ['pad:b0'])
  assert.equal(a.sample([pad(0, 1)]).levels.size, 0)
  assert.equal(b.levels.get('pad:b0'), 1)
  assert.deepEqual(b.dispose(), ['pad:b0'])
  assert.equal(b.physical.size, 0)
  assert.equal(b.connected, 0)
  assert.deepEqual(b.dispose(), [])
  assert.throws(() => b.sample([pad(0)]), /disposed/)
})
