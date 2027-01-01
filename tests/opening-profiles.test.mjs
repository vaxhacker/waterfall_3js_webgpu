import assert from 'node:assert/strict'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'
import { motionTime } from './firefox-metrics.mjs'
import { launchChrome, launchOpera } from './opera-driver.mjs'

// Exercise the real hosted entry, leaving the GPU and its queues outside the test.
const { outputFiles } = await build({
  entryPoints: ['src/first-pipelines.ts'],
  format: 'cjs',
  write: false,
})
const commonEffects = ['shadow']
const openingEffects = ['realCurtain', 'shadow']

function plan(path, choice = 'Auto') {
  let result, previews = 0
  const api = {
    commonEffects,
    openingEffects,
    loadingChoice: () => choice,
    loadingPipeline() { previews++ },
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
  return { effects: result, previews }
}

test('the hosted launcher keeps Detail 30 full and selects Quick for Laptop and Ultra light', () => {
  for (const url of ['/', '?lite=detail']) assert.equal(plan(url).effects, openingEffects, url)
  for (const url of ['?lite=1', '?lite=ultra', '?lite=quick']) assert.equal(plan(url).effects, 'quick', url)
})

test('a scene, additional option or unknown profile leaves effects to the app', () => {
  for (const url of ['#p=a', '?lite=1#p=a', '?lite=1&other=1', '?other=1', '?lite=ultra#s=a', '?lite=other'])
    assert.equal(plan(url).effects, commonEffects, url)
})

test('the launch cover skips speculative preview work without overriding Light or scene links', () => {
  for (const url of ['/', '?lite=1', '?lite=ultra', '?lite=quick', '?lite=detail', '#p=a', '?lite=1#p=a']) {
    assert.equal(plan(url, 'Light').previews, 1, url)
    assert.equal(plan(url, 'Full only').previews, 0, url)
    assert.equal(plan(url).previews, Number(url === '?lite=detail' || url.includes('#')), url)
  }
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

test('only a fresh Laptop or Ultra light visit can use the baked opening', async () => {
  const { outputFiles } = await build({ entryPoints: ['src/opening.ts'], format: 'cjs', write: false })
  function eligible(path, saved, choice = 'Auto', reduced = false) {
    let priority = false
    const api = {
      startOpening() {},
      openingGraphics: () => ({}),
      loadingChoice: () => choice,
      // Stop before allocating a canvas or starting a download.
      prioritizeOpening() { priority = true; throw Error('End of eligibility check') },
    }
    runInNewContext(outputFiles[0].text, {
      require: () => api,
      location: new URL(path, 'https://test.invalid/'),
      sessionStorage: { getItem: key => key === saved ? '{}' : null },
      DecompressionStream,
      document: { currentScript: { dataset: { ravine: 'test.bin' } }, querySelector: () => ({ matches: () => false }) },
      matchMedia: () => ({ matches: reduced }),
    })
    return priority
  }
  for (const path of ['?lite=1', '?lite=ultra']) {
    assert.ok(eligible(path))
    for (const key of ['cascade:retry', 'cascade:resume', 'waterfallsim.recovery'])
      assert.ok(!eligible(path, key))
    for (const choice of ['Light', 'Full only']) assert.ok(!eligible(path, undefined, choice))
    assert.ok(!eligible(path, undefined, 'Auto', true))
    assert.ok(!eligible(path + '#p=abc'))
    assert.ok(!eligible(path + '&debug=1'))
  }
})

test('Auto keeps the last picture for a divided slide before allocating a preview', () => {
  const settings = { ...m.preset(0), waterfallShape: 'Natural', riverEnabled: false, slideRun: 3, slideSplit: .5 }
  assert.ok(m.customCourse(settings))
  const device = { get createRenderPipelineAsync() { return assert.fail('A straight preview cannot follow this path') } }
  for (const opening of [true, false])
    assert.equal(new m.LoadingView().start({ settings, device, opening, edge: 1280 }), undefined)
})
