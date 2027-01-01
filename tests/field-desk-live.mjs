// Run after npm run build. Connect the real desk to the production mixer
// in muted Chrome. This checks live readback separately from delivery timing.
import './background.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

const result = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './packages/waterfall-core/src/ui/field-mic-desk'
    import { alone } from './build/ready-sounds.mjs'
    import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
    import { areaResponse } from './packages/waterfall-core/src/sim/environmental-acoustics'
    import { sceneIR } from './packages/waterfall-core/src/sim/field-mic-design'
    window.start = async () => {
      const ctx = new AudioContext({ sampleRate: 48000 })
      await ctx.resume()
      const mixer = new SoundMixer(ctx)
      const el = document.createElement('field-mic-desk')
      el.style.width = '840px'
      el.settings = alone('audioField', {
        audioFieldTake: 5, audioFieldRigMix: 100, audioFieldRigEnable: 1,
        audioFieldRigListen: 1, audioFieldMic1Model: 6, audioFieldMic1Aim: 45,
        audioFieldRigSpace: sceneIR, audioFieldRigWet: 40,
      }, 65)
      const area = areaResponse(el.settings)
      const tick = () => mixer.update(13.6, 10, el.settings, ctx.currentTime, area)
      el.running = el.active = true
      el.scene = {}
      el.readField = () => {
        const reading = mixer.readField()
        el.lastPeak = reading?.source?.levels[0]
        return reading
      }
      el.inspect = mixer.readField
      el.addEventListener('tune', e => {
        el.settings = { ...el.settings, ...e.detail }
        tick()
      })
      document.body.append(el)
      tick()
      const id = setInterval(tick, 40)
      window.finish = () => {
        clearInterval(id)
        el.remove()
        mixer.close()
        return ctx.close()
      }
      await mixer.ready
    }
  ` },
  plugins: [litStyles],
  loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'empty' },
  bundle: true, write: false, minify: true, target: 'es2022',
})
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await browser.newPage()
  const files = new Set(JSON.parse(await readFile('dist/site.json', 'utf8')))
  await page.route('https://cascade.test/**', route => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (!path) return route.fulfill({ contentType: 'text/html', body: '<title>Live microphone test</title>' })
    return files.has(path) ? route.fulfill({ path: `packages/waterfall-core/public/${path}` }) : route.abort()
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: result.outputFiles[0].text })
  await page.evaluate(() => window.start())
  const desk = page.locator('field-mic-desk')
  const pickup = desk.locator('field-pickup')
  const read = async (take, channels) => {
    await page.waitForFunction(t => {
      const r = document.querySelector('field-mic-desk').inspect()
      return r?.take === t && r.source?.room === 'active' && r.source.impulse && r.source.levels[0] > 0
    }, take)
    // Allow the visible reader to catch up at a take change. Check the
    // rendered value against its input at that tick, since the worklet
    // may already be reporting the next block when the DOM is inspected.
    const data = await pickup.evaluate(async el => {
      const readings = [], host = el.getRootNode().host
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      await wait(300)
      for (let i = 0; i < 15; i++) {
        await wait(90)
        const source = host.inspect().source
        const db = Number(el.shadowRoot.querySelector('[role=meter]').getAttribute('aria-valuenow'))
        readings.push({ channels: source.channels, bars: el.weights.length, peak: el.level, captured: host.lastPeak, db, ir: source.impulse })
      }
      return readings
    })
    for (const r of data) {
      assert.equal(r.channels, channels)
      assert.equal(r.bars, channels)
      assert.ok(r.ir && r.peak > 0)
      assert.equal(r.peak, r.captured)
      assert.ok(Math.abs(r.db - Math.max(-60, Math.min(0, 20 * Math.log10(r.peak)))) < .001)
    }
    const changes = new Set(data.map(r => r.db)).size
    assert.ok(changes >= 3, `Frozen level on take ${take}`)
    console.log({ take, channels, distinctReadings: changes })
  }
  await read(5, 4)
  // An unrelated settings render must not restart a hidden meter.
  const reflection = desk.locator('field-stand-map [data-ir]')
  await reflection.waitFor({ state: 'attached' })
  await desk.evaluate(el => { el.style.display = 'none' })
  await reflection.waitFor({ state: 'detached' })
  const hidden = await desk.evaluate(async el => {
    const source = el.inspect().source
    const original = Object.getOwnPropertyDescriptor(source, 'levels')
    let reads = 0
    Object.defineProperty(source, 'levels', { ...original, get() {
      reads++
      return original.get.call(this)
    } })
    try {
      for (let i = 0; i < 4; i++) {
        el.requestUpdate()
        await el.updateComplete
      }
      return { reads, level: el.shadowRoot.querySelector('field-pickup').level }
    } finally {
      Object.defineProperty(source, 'levels', original)
      el.style.display = ''
    }
  })
  assert.deepEqual(hidden, { reads: 0, level: 0 })
  await read(5, 4)
  const across = () => desk.evaluate(el => el.settings.audioFieldMic1Across)
  const before = await across()
  const handle = desk.getByRole('button', { name: /^Mic 1,/ })
  const box = await handle.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 118, box.y + 48, { steps: 20 })
  await page.mouse.up()
  assert.notEqual(await across(), before)
  await read(5, 4)
  await desk.getByRole('button', { name: 'Original', exact: true }).click()
  await pickup.locator('[aria-valuetext="Bypass"]').waitFor()
  await desk.getByRole('button', { name: 'Mics', exact: true }).click()
  await read(5, 4)
  const takes = desk.getByLabel('Nature recording', { exact: true })
  await takes.selectOption({ label: 'Midnight spillway' })
  await read(7, 2)
  await takes.selectOption({ label: 'Glass rain' })
  await read(5, 4)
  await page.evaluate(() => window.finish())
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
