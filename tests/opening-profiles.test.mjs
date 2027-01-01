import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'
import { motionTime } from './firefox-metrics.mjs'
import { launchChrome, launchOpera } from './opera-driver.mjs'

// Exercise the real hosted entry, leaving the GPU and its queues outside the test.
const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/first-pipelines.ts'],
  format: 'cjs',
  write: false,
})
const commonEffects = ['shadow']
const openingEffects = ['realCurtain', 'shadow']

function plan(path) {
  let result
  const api = {
    commonEffects,
    openingEffects,
    loadingChoice: () => 'Off',
    quickOpening: m.quickOpening,
    startLandscapeDownload() {},
    startPipelines: start => start({}),
    startPlan(_device, _format, effects, _plain, _sheet, quick) {
      result = quick ? 'quick' : effects
    },
  }
  runInNewContext(outputFiles[0].text, {
    require: () => api,
    location: new URL(path, 'https://test.invalid/'),
    navigator: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } },
  })
  return result
}

test('the hosted launcher keeps Detail 30 full and selects Quick for Laptop and Ultra light', () => {
  for (const url of ['/', '?lite=detail']) assert.equal(plan(url), openingEffects, url)
  for (const url of ['?lite=1', '?lite=ultra', '?lite=quick']) assert.equal(plan(url), 'quick', url)
})

test('a scene, additional option or unknown profile leaves effects to the app', () => {
  for (const url of ['#p=a', '?lite=1#p=a', '?lite=1&other=1', '?other=1', '?lite=ultra#s=a', '?lite=other'])
    assert.equal(plan(url), commonEffects, url)
})

test('Opera and Chrome require their own executables', async () => {
  await assert.rejects(launchOpera({}), /OPERA_BIN/)
  await assert.rejects(launchChrome({}), /CHROME_BIN/)
})

test('motion needs four completed main frames and an advancing frame submitted after reveal', () => {
  const frames = [1, 2, 3, 4].map(clock => ({ clock, done: 700 * clock }))
  const sample = { frames, reveal: 1900, visibleFrame: { submit: 1910, clock: 3, done: 2100 } }
  assert.equal(motionTime(sample), 2800)
  assert.equal(motionTime({ ...sample, reveal: 2000 }), null)
  assert.equal(motionTime({ ...sample, frames: frames.slice(1) }), null)
  assert.equal(motionTime({ ...sample, visibleFrame: undefined }), null)
  assert.equal(motionTime({ ...sample, visibleFrame: { submit: 2010, clock: 1, done: 3100 } }), null)
  assert.equal(motionTime({ ...sample, visibleFrame: { submit: 3010, clock: 5, done: 3100 } }), 3100)
})
