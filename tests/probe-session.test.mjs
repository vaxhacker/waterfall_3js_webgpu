import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const entry = 'packages/waterfall-core/src/ui/probe-session.ts'
const { outputFiles, metafile } = await build({
  entryPoints: [entry], bundle: true, format: 'esm', write: false, metafile: true,
})
const { ProbeSession } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const point = { x: 0.25, y: 0.5 }
const click = { ...point, commit: true }
const reading = { ...click, world: [1, 2, 3] }
function fixture() {
  const host = { index: 0, frames: 0, updates: 0, invalidate() { this.frames++ } }
  return { host, session: new ProbeSession(host, () => host.updates++) }
}

test('the Probe session has no runtime dependencies on the renderer or DOM', () => {
  assert.deepEqual(Object.keys(metafile.inputs), [entry])
})

test('only the current tool request can receive an answer or cancel the read', async () => {
  const { session, host } = fixture()
  const before = new AbortController()
  const old = session.look(0, 0, false, before.signal)
  const pending = session.look(point.x, point.y, false)
  assert.equal(await old, undefined)
  before.abort()
  assert.deepEqual(host.probe, click)
  assert.equal(host.frames, 2)
  assert.equal(session.accept(reading, false), 'ignore')
  assert.equal(await pending, reading)
  assert.equal(host.probe, undefined)
  assert.equal(session.reading, undefined)
})

test('timeout, cancellation, a scene cut and a user taking over release the requested point', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { session, host } = fixture()
  for (const stop of ['timeout', 'abort', 'scene', 'user']) {
    const request = new AbortController()
    const pending = session.look(point.x, point.y, false, request.signal)
    t.mock.timers.tick(7999)
    assert.deepEqual(host.probe, click)
    if (stop === 'timeout') t.mock.timers.tick(1)
    if (stop === 'abort') request.abort()
    if (stop === 'scene') session.reset('scene', false, () => assert.fail('Probe is closed'))
    if (stop === 'user') session.clear()
    assert.equal(await pending, undefined)
    assert.equal(host.probe, undefined)
    assert.equal(await session.look(0, 0, false, AbortSignal.abort()), undefined)
  }
  await assert.rejects(session.look(0, 0, true), /using Probe/)
  assert.equal(host.frames, 4)
})

test('pinning waits for a committed sample and preserves the mark over a scene cut', () => {
  const { session, host } = fixture()
  session.inspect(point)
  assert.equal(session.accept(point, false), 'display')
  session.inspect(click)
  assert.equal(session.accept(point, false), 'ignore')
  assert.equal(session.pinning, true)
  assert.equal(session.accept(reading, false), 'display')
  assert.equal(session.pinnedHere, true)
  assert.equal(host.probe, undefined)
  assert.equal(session.accept(point, false), 'ignore')
  assert.equal(session.reading, reading)
  host.index++
  assert.equal(session.pinnedHere, false)
  session.reset('scene', true, () => point)
  assert.equal(host.probe, point)
  assert.equal(session.pinned, false)
  assert.equal(session.reading, undefined)
  assert.equal(session.lastMark, reading.world)
  assert.equal(host.updates, 2)
})

test('an editor takes the committed sample without pinning or replacing the mark', () => {
  const { session, host } = fixture()
  session.inspect(click)
  session.accept(reading, false)
  session.inspect(click)
  assert.equal(session.pinned, false)
  assert.equal(session.accept({ ...reading, world: [9, 9, 9] }, true), 'sample')
  assert.equal(session.lastMark, reading.world)
  host.probe = undefined
  session.reset('unavailable', true, () => point)
  assert.equal(host.probe, undefined)
  assert.equal(session.pinning, false)
  assert.equal(session.reading, undefined)
})
