// Exercise the reusable faces on their own, with no scene, audio graph or limiter.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

export async function checkDeviceElements(browser) {
  const { outputFiles, metafile } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import './packages/waterfall-core/src/ui/device-badge'
      import './packages/waterfall-core/src/ui/device-snapshots'
      import './packages/waterfall-core/src/ui/peak-bank'
      import './packages/waterfall-core/src/ui/response-plot'
      import './packages/waterfall-core/src/ui/audio-format-picker'
    ` },
    bundle: true, write: false, metafile: true, minify: true, target: 'es2022', plugins: [litStyles],
  })
  for (const file of Object.keys(metafile.inputs)) {
    assert.doesNotMatch(file, /^packages\/waterfall-core\/src\/(sim|gpu)\/|limiter-device|lamejs|media-export/)
  }
  const page = await browser.newPage({ viewport: { width: 340, height: 760 } })
  try {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(6000)
    await page.setContent(`
      <device-badge maker="Studio" label="Delay"></device-badge>
      <device-snapshots label="Delay"></device-snapshots>
      <device-snapshots label="Filter"></device-snapshots>
      <response-plot label="High pass" curve="M0 72Q54 6 80 6"></response-plot>
      <peak-bank unit="dBFS" marker="-9"></peak-bank>
      <audio-format-picker></audio-format-picker>
    `)
    await page.addScriptTag({ content: outputFiles[0].text })
    await page.evaluate(() => {
      const [delay, filter] = document.querySelectorAll('device-snapshots')
      delay.keys = ['time', 'mix']
      filter.keys = ['cutoff']
      delay.values = filter.values = { time: 480, mix: 15, cutoff: 2 }
      delay.addEventListener('recall', event => {
        window.recalled = { ...event.detail }
        event.detail.mix = 999
      })
      document.querySelector('peak-bank').channels = [
        { name: 'A', label: 'Send A', level: .25 }, { name: 'B', label: 'Send B', level: 0 },
      ]
      document.querySelector('audio-format-picker').addEventListener('format-change', event => {
        window.format = event.detail
      })
    })
    assert.equal(await page.locator('device-badge b').last().textContent(), 'Delay')
    const button = name => page.getByRole('button', { name, exact: true }).first()
    await button('Store A').click()
    await page.locator('device-snapshots').first().evaluate(el => { el.keys = ['time', 'mix']; el.values = { time: 360, mix: 30 } })
    assert.equal(await button('Recall A').getAttribute('aria-pressed'), 'false')
    assert.ok(await page.getByRole('button', { name: 'Recall A' }).last().isDisabled())
    for (let i = 0; i < 2; i++) {
      await button('Recall A').click()
      assert.deepEqual(await page.evaluate(() => window.recalled), { time: 480, mix: 15 })
    }
    await page.locator('device-snapshots').first().evaluate(el => { el.scope = 'other' })
    assert.ok(await button('Recall A').isDisabled())
    assert.equal(await page.getByRole('img', { name: 'High pass' }).count(), 1)
    const reading = name => page.getByRole('meter', { name }).getAttribute('aria-valuetext')
    assert.equal(await reading('Send A'), '-12.0 dBFS')
    assert.equal(await reading('Send B'), '−∞ dBFS')
    await button('MP3').click()
    await page.getByRole('combobox', { name: 'Bitrate' }).selectOption('320')
    await button('PCM WAV').click()
    await button('MP3').click()
    assert.deepEqual(await page.evaluate(() => window.format), { format: 'mp3', kbps: 320 })
    assert.deepEqual(errors, [])
    console.log('Independent snapshots, plot, send meters and format picker passed')
  } finally {
    await page.close()
  }
}
