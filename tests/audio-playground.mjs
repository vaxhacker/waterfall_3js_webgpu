// Standalone live check. No GPU, simulator build, microphone or device output.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { playground } from '../build/audio-playground.mjs'

const host = await playground()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
  const page = await browser.newPage({ viewport: { width: 1040, height: 960 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(host.url)
  const power = page.locator('#power')
  const source = page.locator('#source')
  const mixer = page.locator('sound-mixer')
  const levels = page.locator('signal-check tbody tr')
  const inspect = async () => {
    await mixer.getByRole('button', { name: 'Signal check', exact: true }).click()
    await page.locator('signal-check').scrollIntoViewIfNeeded()
    await levels.first().waitFor()
    assert.equal(await levels.count(), 7)
  }
  await page.locator('sound-mixer').waitFor()
  assert.equal(await source.inputValue(), 'audioField')
  assert.equal(await mixer.evaluate(el => el.audioState), 'off')
  await power.click()
  await inspect()
  await page.waitForFunction(() => {
    const el = document.querySelector('sound-mixer')
    return el.reader?.('Field', 'Source').some(value => value > .00001)
      && el.reader('Master').some(value => value > .00001)
  })
  const change = patch => mixer.evaluate((el, detail) =>
    el.dispatchEvent(new CustomEvent('tune', { bubbles: true, detail })), patch)
  await change({ audioMixFieldMute: 1 })
  await page.getByText('Recording muted', { exact: true }).waitFor()
  await page.waitForFunction(() => document.querySelector('sound-mixer').reader('Field').every(v => v < .00001))
  await change({ audioMixFieldMute: 0, audioFieldRigEnable: 1, audioFieldRigMix: 100, audioFieldMic1Model: 6 })
  await page.locator('signal-check').getByText(/Mic room active/).waitFor()
  await change({ audioFieldMic1Across: 82 })
  await page.waitForFunction(() => document.querySelector('sound-mixer').reader('Field').some(v => v > .00001))
  await page.selectOption('#sound', { label: 'Midnight spillway' })
  await inspect()
  // The status line contains a template newline. Verify the actual player
  // as well, so a previous take or a fallback cannot satisfy the UI check.
  const diagnostics = page.locator('signal-check')
  const take = Number(await page.locator('#sound').inputValue())
  assert.ok(take > 0)
  await page.waitForFunction(([el, expected]) => {
    const field = el.audio?.readField()
    return field?.state === 'loop' && field.take === expected && !field.unavailable
  }, [await diagnostics.elementHandle(), take])
  await diagnostics.getByText(/^loop\s*·\s*Mic room/).waitFor()
  await source.selectOption('audioSteel')
  assert.equal(await mixer.evaluate(el => el.base.audioField), 0)
  await inspect()
  await page.setViewportSize({ width: 390, height: 850 })
  await page.locator('signal-check').scrollIntoViewIfNeeded()
  assert.ok(await page.locator('signal-check').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await power.click()
  await page.waitForFunction(() => document.querySelector('sound-mixer').audioState === 'off')
  await levels.first().waitFor({ state: 'detached' })
  assert.equal(await levels.count(), 0)
  assert.deepEqual(errors, [])
  console.log('Start, signal path, mute, mic movement, take swap, voice swap, narrow diagnostics and stop passed')
} finally {
  await browser?.close()
  host.close()
}
