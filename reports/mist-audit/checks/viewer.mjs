import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome } from '../../../tests/launch-chrome.mjs'

// Both studies are local files. Reduced motion keeps the model paused across captures.
const capture = process.argv.includes('--pictures')
const dir = resolve('.cache/mist-study')
if (capture) mkdirSync(dir, { recursive: true })
const browser = await launchChrome({
  channel: 'chrome',
  headless: true,
  args: [
    '--disable-gpu',
    '--disable-webgl',
    '--mute-audio',
    '--disable-background-networking',
    '--disable-extensions',
    '--disable-component-update',
  ],
})
const failed = []
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', offline: true })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (err) => failed.push(err.message))
  const text = (id) => page.locator('#' + id).textContent()
  const click = (id) => page.locator('#' + id).click()
  const open = (path) => page.goto(pathToFileURL(resolve('reports', path)).href)
  async function fits() {
    const { scroll, viewport } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }))
    assert.ok(scroll <= viewport, 'Page width ' + scroll + ' at ' + viewport)
  }
  for (const [width, height] of [
    [1280, 960],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    async function shot(name) {
      if (capture) await page.screenshot({ path: resolve(dir, name + '-' + width + '.jpg'), quality: 87 })
    }
    await open('mist-audit/sources.html')
    await fits()
    assert.equal(await page.locator('#scene option').count(), 519)
    assert.equal(await text('name'), 'Niagara · Horseshoe Falls')
    assert.match(await text('note'), /116 aloft/)
    assert.equal(await page.locator('#rows tr').count(), 2)
    await shot('sources')
    await click('flip')
    assert.equal(await text('w'), '−0.10 m/s')
    await click('reset')
    assert.equal(await text('w'), '+0.10 m/s')
    await page.getByRole('button', { name: 'Angel Falls' }).click()
    assert.equal(await text('dresult'), '+1.47 m')
    assert.equal(await text('vresult'), '+1.18 m')
    await page.getByRole('button', { name: 'Outlets' }).click()
    assert.match(await text('note'), /Outlets/)
    await page.getByRole('button', { name: 'Plume only' }).click()
    assert.match(await text('note'), /zero DRYFT/)
    await page.getByRole('button', { name: 'Mist drift' }).click()
    assert.match(await text('rows'), /bowTravel/)
    await page.locator('#query').fill('crest mist')
    assert.match(await text('empty'), /No dedicated/)
    await page.getByRole('button', { name: 'All', exact: true }).click()
    assert.equal(await page.locator('#rows tr').count(), 197)
    await fits()
    if (width === 1280) {
      const errors = await page.evaluate(() => {
        const errors = []
        const el = (id) => document.getElementById(id)
        for (const opt of el('scene').options) {
          el('scene').value = opt.value
          el('scene').dispatchEvent(new Event('change'))
          if (!opt.textContent.startsWith(el('name').textContent) || el('sources').children.length !== 6)
            errors.push(opt.textContent)
          for (const wind of [-4, 0, 4]) {
            el('age').value = '4'
            el('wind').value = String(wind)
            el('wind').dispatchEvent(new Event('input'))
            for (const id of ['billow', 'volume']) {
              const style = el(id).style
              const x = parseFloat(style.left),
                span = parseFloat(style.width)
              if (!(x >= 0 && span >= 0 && x + span <= 100.001)) errors.push([opt.value, id, wind])
            }
            if (/undefined|NaN/.test(document.querySelector('.panels').textContent)) errors.push(opt.value)
          }
        }
        return errors
      })
      assert.deepEqual(errors.slice(0, 4), [])
    }
    await open('fog-and-mist.html')
    await fits()
    assert.equal(await text('pause'), 'Play')
    const preset = (name) => page.getByRole('button', { name, exact: true }).click()
    await preset('Blowback')
    assert.equal(await text('origin'), 'Pool')
    await shot('pool')
    await preset('Pool')
    assert.notEqual(await text('origin'), 'Pool')
    await shot('hidden')
    await preset('Pool')
    assert.equal(await text('origin'), 'Pool')
    await click('split')
    await fits()
    assert.ok(await page.locator('#fogPanel').isVisible())
    await click('joined')
    await click('fogTab')
    assert.ok(await page.locator('#mistPanel').isHidden())
    await click('mistTab')
    await preset('Smooth lip')
    assert.notEqual(await text('origin'), 'Lip')
    await preset('Rough lip')
    assert.equal(await text('origin'), 'Lip')
    await click('reverse')
    await click('cut')
    await click('step')
    assert.notEqual(await text('arrival'), '0.0 m³/s')
    await preset('Dry air')
    await preset('Fog only')
    assert.equal(await text('origin'), 'Clear')
    console.log('Passed both offline studies at', width)
  }
  assert.deepEqual(failed, [])
} finally {
  await browser.close()
}
