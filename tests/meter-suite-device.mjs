// Muted, renderer-free check of the component and its actual serialized worklet.
// Run with node tests/meter-suite-device.mjs. Optional --pictures saves compact evidence.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

await mkdir('.cache',{ recursive:true })
const { outputFiles } = await build({
  entryPoints:['src/ui/spectra-scope.ts'], bundle:true, write:false, minify:true, target:'es2022',
  plugins:[litStyles], loader:{ '.webp':'dataurl', '.wgsl':'text', '.bin':'empty', '.svg':'text' },
})
const local = resolve('.cache/meter-suite-test.html')
await writeFile(local,'<!doctype html><meta charset=utf-8><title>Meter check</title><body style="background:#19252b"><spectra-scope style="width:900px"></spectra-scope>')
const browser = await launchChrome({ channel:'chrome', args:['--mute-audio','--disable-gpu','--disable-background-networking'] })
try {
  const page = await browser.newPage({ viewport:{ width:980,height:820 } })
  const errors = []
  page.on('pageerror',error => { errors.push(error.message); console.error(error) })
  page.setDefaultTimeout(7000)
  await page.goto(pathToFileURL(local).href)
  await page.addScriptTag({ content:outputFiles[0].text })
  const host = page.locator('spectra-scope')
  const suite = host.locator('meter-suite')
  const button = (label, root = suite) => root.getByRole('button',{ name:label, exact:true })
  const shot = async name => {
    if (process.argv.includes('--pictures')) await host.screenshot({ path:'.cache/meter-'+name+'.jpg', quality:86 })
  }
  await shot('before')
  await button('Meter suite',host).click()
  await suite.getByText('Audio off',{ exact:false }).waitFor()
  await shot('off')
  const highlighted = el => {
    const style = getComputedStyle(el)
    return [style.backgroundColor,style.color]
  }
  await button('Reset').press('Tab')
  const setup = button('Setup')
  assert.ok(await setup.evaluate(el => el.matches(':focus-visible')))
  const active = await setup.evaluate(highlighted)
  assert.notDeepEqual(active,await button('Reset').evaluate(highlighted))
  await page.emulateMedia({ forcedColors:'active' })
  assert.equal(await setup.evaluate(el => getComputedStyle(el).outlineStyle),'solid')
  await page.emulateMedia({ forcedColors:'none' })
  await host.evaluate(el => {
    const context = new OfflineAudioContext(2,48000*6,48000)
    const tap = context.createGain()
    const merger = context.createChannelMerger(2)
    for (const i of [0,1]) {
      const tone = context.createOscillator(), level = context.createGain()
      tone.frequency.value = i ? 602 : 450
      level.gain.value = i ? .11 : .17
      level.gain.linearRampToValueAtTime(.48,3)
      level.gain.linearRampToValueAtTime(.22,6)
      tone.connect(level).connect(merger,0,i)
      tone.start()
    }
    merger.connect(tap).connect(context.destination)
    window.offline = context
    window.reads = []
    el.audio = { state:'running',scopeTap(id) { window.reads.push(id); return tap } }
    el.playing = el.audible = true
    window.el = el.shadowRoot.querySelector('meter-suite')
    window.inputTap = tap
    const connect = tap.connect.bind(tap)
    tap.connect = (...args) => {
      if (args[0] instanceof AudioWorkletNode) window.observer = args[0]
      return connect(...args)
    }
  })
  await page.waitForFunction(() => window.observer)
  assert.equal(await page.evaluate(() => window.observer.numberOfOutputs),0)
  await page.evaluate(async () => {
    const stop = window.offline.suspend(3.2)
    window.rendered = window.offline.startRendering()
    await stop
  })
  await page.waitForFunction(() => window.el.monitor.session.latest?.time >= 3.15)
  await button('Freeze').click()
  const heldAt = await suite.evaluate(el => el.frozen.loud.at(-1).time)
  const peak = await page.evaluate(async () => {
    await window.offline.resume()
    const result = await window.rendered
    return result.getChannelData(0)[48040]
  })
  assert.ok(Math.abs(peak - (.17+.31*48040/144000)*Math.sin(2*Math.PI*450*48040/48000)) < .0001)
  await page.waitForFunction(() => window.el.monitor.session.latest?.time >= 6)
  assert.equal(await suite.evaluate(el => el.frozen.loud.at(-1).time),heldAt)
  await button('Freeze').click()
  const checks = await suite.evaluate(el => {
    const { latest,current } = el.monitor.session
    return { tp:latest.maxTP, integrated:latest.integrated, corr:current.correlation, time:current.time }
  })
  assert.ok(Math.abs(checks.tp+6.375)<.1 && Math.abs(checks.corr)<.1 && Number.isFinite(checks.integrated), JSON.stringify(checks))
  await button('Freeze').click()
  await shot('studio')
  await suite.getByRole('combobox',{ name:'Workspace' }).selectOption('All panels')
  assert.equal(await suite.locator('section').count(),7)
  await shot('all')
  const widths = [900,640,490,390,320,270,245]
  for (const w of widths) {
    await host.evaluate((el,w) => { el.style.width = w+'px' },w)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const overflow = await suite.evaluate(el => [...el.shadowRoot.querySelectorAll('main,section,header,footer,.toolbar,table,.value')]
      .filter(n => n.scrollWidth>n.clientWidth+1).map(n => [n.outerHTML.slice(0,90),n.scrollWidth,n.clientWidth]))
    assert.deepEqual(overflow,[],w+': '+JSON.stringify(overflow))
    if (w === 320) await shot('phone')
  }
  await host.evaluate(el => { el.style.width='900px' })
  await suite.locator('[data-panel="History"] input').fill('6')
  await suite.locator('[data-panel="History"] input').press('Tab')
  await shot('detail')
  const chart = suite.locator('[data-panel="Loudness"] canvas')
  const reading = suite.locator('[data-panel="Loudness"] output')
  const idle = await reading.evaluate(highlighted)
  await chart.press('ArrowLeft')
  assert.notDeepEqual(idle,active)
  assert.deepEqual(await reading.evaluate(highlighted),active)
  assert.match(await chart.getAttribute('aria-valuetext'),/LUFS/)
  const bounds = await chart.boundingBox()
  await page.mouse.move(bounds.x+bounds.width-23,bounds.y+26+(bounds.height-50)*26/54)
  await page.mouse.down()
  await page.mouse.move(bounds.x+bounds.width-23,bounds.y+26+(bounds.height-50)*30/54,{ steps:3 })
  await page.mouse.up()
  assert.ok(Math.abs(await suite.evaluate(el => el.config.target)+27)<.3)
  const popup = page.waitForEvent('popup')
  await button('Float Goniometer').click()
  const win = await popup
  await win.locator('canvas').waitFor()
  const serialized = await win.locator('head style').allTextContents()
  const shared = serialized.join('')
  assert.equal(shared.split('--cursor-grabbing:initial!important').length - 1, 1, 'one pointer reset in the detached window')
  assert.equal(shared.split(':focus-visible{outline:none!important}').length - 1, 1, 'one ordinary focus reset')
  assert.match(shared, /forced-colors:\s*active/)
  assert.equal(await win.locator('canvas').evaluate(el => el.width > 300),true)
  await button('Dock',win).click()
  await suite.locator('[data-panel="Goniometer"]').waitFor()
  await button('Focus History').click()
  assert.equal(await suite.locator('section').count(),1)
  await button('Focus History').click()
  await button('Setup').click()
  for (const name of ['Levels','Loudness','Scope','Colors','Presets']) {
    await button(name,suite.locator('.editor')).click()
    await host.evaluate(el => { el.style.width='245px' })
    assert.ok(await suite.evaluate(el => el.scrollWidth <= el.clientWidth+1),name)
  }
  await suite.getByLabel('Workspace name').fill('Saved test')
  await button('Save as').click()
  await button('Set default').click()
  assert.equal(await suite.evaluate(el => el.library.start),'Saved test')
  await button('‹ Spectrum').click()
  assert.equal(await suite.count(),0)
  await host.evaluate(el => { el.audible=false })
  await button('Meter suite',host).click()
  assert.equal(await suite.getByRole('combobox',{ name:'Workspace' }).inputValue(),'Saved test')
  await button('Setup').click()
  await button('Presets',suite.locator('.editor')).click()
  await button('Measure after closing').click()
  await host.evaluate(el => { el.audible = true })
  await suite.evaluate(el => { window.measurement = el.monitor })
  await button('‹ Spectrum').click()
  await button('Meter suite',host).click()
  assert.ok(await suite.evaluate(el => el.monitor === window.measurement))
  await button('Setup').click()
  await button('Presets',suite.locator('.editor')).click()
  await button('Measure after closing').click()
  await host.evaluate(el => { el.audible = false })
  await button('‹ Spectrum').click()
  assert.ok(await page.evaluate(() => !window.measurement.tap))
  assert.ok(await button('Meter suite',host).isEnabled())
  assert.ok(await button('Hold',host).isDisabled())
  assert.deepEqual(errors,[])
  console.log('Offline master, seven panels, freeze, widths, timeline, window, presets passed',checks,widths)
} finally {
  await browser.close()
}
