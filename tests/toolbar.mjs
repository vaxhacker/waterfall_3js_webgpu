import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'

// Render the production toolbar with a real player, without initializing
// WebGPU on each change of viewport. Check both a scene and a long tour.
const result = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   import {CascadeLab} from './src/main'
   import {TourPlayer,tours} from './src/sim/tours'
   import {defaults} from './src/sim/settings'
   class HeaderFixture extends CascadeLab {
     firstUpdated(){}
     render(){return this.top(defaults)}
     async setTour(mode){
       this.presenting=mode==='manual'
       this.welcoming=mode==='welcome'
       this.tour=mode==='idle'?undefined:new TourPlayer(tours[0],this.presenting)
       this.requestUpdate()
       await this.updateComplete
     }
   }
   customElements.define('toolbar-fixture',HeaderFixture)
  `,
  },
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
  bundle: true,
  write: false,
  target: 'es2022',
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  await mkdir('.cache', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 820, height: 556 } })
  page.setDefaultTimeout(4000)
  const issues = []
  page.on('pageerror', (e) => {
    issues.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 182))
  })
  const origin = 'https://cascade.test/'
  await page.route(origin, (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0;background:#11242c"><toolbar-fixture></toolbar-fixture></body>',
    }),
  )
  await page.goto(origin)
  await page.addScriptTag({ content: result.outputFiles[0].text })
  const fixture = page.locator('toolbar-fixture')
  const failures = []
  let shortest = Infinity
  const widths = [
    320, 325, 345, 355, 356, 360, 363, 364, 375, 376, 390, 410, 411, 420, 421, 460, 475, 476, 480, 511, 512,
    532, 533, 550, 570, 571, 630, 660, 661, 675, 676, 695, 696, 710, 711, 740, 810, 811, 820, 850, 851, 900,
    957, 958, 965, 966, 976, 977, 1010, 1011, 1024, 1090, 1091, 1160, 1161, 1190, 1191, 1250, 1251, 1280,
    1290, 1291, 1350, 1351, 1360, 1361, 1440, 1441, 1920,
  ]
  for (const mode of ['tour', 'idle', 'manual', 'welcome']) {
    await fixture.evaluate((element, m) => element.setTour(m), mode)
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 800 ? 730 : 556 })
      const layout = await fixture.evaluate((el) => {
        const rect = (name) => el.shadowRoot.querySelector(name).getBoundingClientRect()
        const name = rect('.scene span')
        const left = rect('.chooser'),
          right = rect('.utilities')
        const gap = Math.floor(right.left - Math.max(left.right, rect('.tour-actions').right))
        return [Math.floor(name.width), gap, Math.floor(left.left), Math.round(right.right)]
      })
      const [label, gap, left, right] = layout
      shortest = Math.min(shortest, label)
      if (label < 42 || gap < 0 || left < 0 || right > width) failures.push([mode, width, ...layout])
      if ([320, 390, 820, 1361].includes(width) && mode === 'tour')
        await page.screenshot({
          path: '.cache/active-toolbar-' + width + '.png',
          clip: { x: 0, y: 0, width, height: 94 },
        })
    }
  }
  console.log(JSON.stringify(failures))
  assert.deepEqual(issues, [])
  assert.equal(failures.length, 0)
  console.log(widths.length * 4, 'toolbar layouts passed, shortest title', shortest)
} finally {
  await browser.close()
}
