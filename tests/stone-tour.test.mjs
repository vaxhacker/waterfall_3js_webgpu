import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { test } from 'node:test'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { readRocks } from './src/simulation/land/rocks/placed-rocks'
      export { tours } from './src/simulation/tours/tours'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, write: false, loader: { '.bin': 'binary' },
})
const { readRocks, tours } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { cues, loop } = tours.find(({ name }) => name === 'Eight Ways to Say No')

test('the camera swings around the stone and back without a jump, also where the tour starts again', () => {
  assert.ok(loop)
  for (const [i, { settings, shot }] of cues.entries()) {
    const next = cues[(i + 1) % cues.length].settings
    assert.equal(settings.frameYaw + shot.yaw, next.frameYaw, `stop ${i + 1}`)
    for (const key of ['frameRadius', 'framePitch', 'frameX', 'frameY', 'frameZ', 'fov']) assert.equal(settings[key], next[key], key)
  }
})

test('only the stone and its instrument change from stop to stop', () => {
  const stones = cues.map(({ settings }) => readRocks(settings.rocks).filter(Boolean))
  for (const list of stones) assert.deepEqual({ ...list[0], material: '', count: list.length }, { ...stones[0][0], material: '', count: 1 })
  assert.equal(new Set(stones.map(([{ material }]) => material)).size, cues.length)
  const same = (settings) => Object.fromEntries(Object.entries(settings).filter(([key]) => !/^(rocks|frameYaw|audioRing1|route|chain)/.test(key)))
  for (const { settings } of cues) assert.deepEqual(same(settings), same(cues[0].settings))
})
