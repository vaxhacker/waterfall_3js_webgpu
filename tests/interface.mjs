// Component tests run separately from shader compilation so every inspector
// branch can be exercised quickly, including devices with no WebGPU support.
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   import './src/ui/inspector'
   import './src/ui/math'
   import './src/ui/browser'
   import {controls,defaults} from './src/sim/settings'
   import {assignable} from './src/sim/modulation'
   const inspector=document.querySelector('flow-inspector')
   inspector.settings={...defaults}
   inspector.time=1
   inspector.addEventListener('tune',({detail})=>{
     inspector.settings={...inspector.settings,...detail}
   })
   window.schema=Object.keys(controls)
   window.mappable=window.schema.filter(assignable)
 `,
  },
  bundle: true,
  write: false,
  target: 'es2022',
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<flow-inspector style="width:298px;max-height:640px"></flow-inspector>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const result = await page.evaluate(async () => {
    const seen = new Set(),
      mapped = new Set(),
      labels = new Set()
    const inspector = document.querySelector('flow-inspector')
    const root = inspector.shadowRoot
    const issues = []
    async function collect() {
      await inspector.updateComplete
      for (const slider of root.querySelectorAll('flow-slider')) {
        await slider.updateComplete
        const shadow = slider.shadowRoot
        const input = shadow.querySelector('input')
        if (!input?.labels.length || !Number.isFinite(input.valueAsNumber)) issues.push(slider.param)
        if (shadow.querySelectorAll('button').length === 2) mapped.add(slider.param)
        seen.add(slider.param)
      }
      for (const field of root.querySelectorAll('flow-select')) {
        await field.updateComplete
        const select = field.shadowRoot.querySelector('select')
        if (!select?.labels.length || select.value !== inspector.settings[field.field])
          issues.push(field.field)
        labels.add(field.label)
      }
    }
    await inspector.updateComplete
    for (const nav of root.querySelectorAll('nav button')) {
      nav.click()
      await collect()
      for (const button of root.querySelectorAll('.advanced')) {
        button.click()
        await collect()
      }
    }
    for (const patch of [
      { tab: 'LFO', syncA: true, syncB: true },
      { tab: 'Fluid', liquid: 'Magma' },
      { tab: 'Fluid', liquid: 'Kool-Aid' },
      { tab: 'World', space: 'Vortex' },
      { tab: 'Render', filter: 'BBS ANSI', hdr: true },
    ]) {
      const { tab, ...settings } = patch
      inspector.tab = tab
      inspector.settings = { ...inspector.settings, ...settings }
      await collect()
    }
    return {
      issues,
      missing: window.schema.filter((key) => !seen.has(key)),
      missingRoutes: window.mappable.filter((key) => !mapped.has(key)),
      seen: seen.size,
      mapped: mapped.size,
      labels: labels.size,
    }
  })
  assert.deepEqual(result.issues, [])
  assert.deepEqual(result.missing, [])
  assert.deepEqual(result.missingRoutes, [])
  const chooser = (label) => page.getByLabel(label, { exact: true })
  await chooser('Filter').selectOption('JPEG')
  await page.getByText(/shared block color/).waitFor()
  await page.getByRole('button', { name: 'Interface glass' }).click()
  await chooser('Window theme').selectOption('Aero glass')
  await page.getByRole('button', { name: 'Camera & motion' }).click()
  await chooser('Camera path').selectOption('Drift')
  await page.getByRole('button', { name: 'Glitch & bash' }).click()
  await page.getByRole('button', { name: 'Bash image' }).click()
  assert.ok(await page.evaluate(() => document.querySelector('flow-inspector').settings.glitch > 0))
  assert.deepEqual(errors, [])
  console.log('Lit controls passed', result)
} finally {
  await browser.close()
}
