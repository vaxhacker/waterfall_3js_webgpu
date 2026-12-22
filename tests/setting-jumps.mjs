// Jump to every setting in Explorer's tree and look at what the ring is
// around. It renders the windows of the app without starting a GPU.
//   node tests/setting-jumps.mjs [--only flow,wind | --all] [--scene 'Power station'] [--report file.json]
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const bundle = async () => (await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import {CascadeLab} from './src/main'
      import {loadStudios} from './src/ui/studio-loader'
      import {settingPlace} from './src/ui/setting-place'
      import {isField} from './src/ui/catalog'
      import {legacyColorKey} from './src/sim/material-edits'
      import {defaults, presets} from './src/sim/settings'
      class WindowFixture extends CascadeLab{firstUpdated(){}}
      customElements.define('window-fixture',WindowFixture)
      Object.assign(window,{loadStudios,presets,settingPlace,every:Object.keys(defaults).filter(key=>isField(key)&&!legacyColorKey(key))})
    `,
  },
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
  bundle: true,
  write: false,
  target: 'es2022',
})).outputFiles[0].text

/** Jumps from a button in Explorer, one setting after another. */
const visit = async (keys) => {
  const app = document.querySelector('window-fixture')
  const names = (el) => [el.param, el.key, el.field, el.setting, el.dataset?.setting]
  const results = []
  for (const key of keys) {
    document.querySelector('setting-spotlight')?.remove()
    app.message = ''
    const { base } = explorer
    jump.field = key
    await jump.updateComplete
    if (app.apps.size > 2) app.apps = new Set([...app.apps].slice(-1))
    jump.shadowRoot.querySelector('button').click()
    const at = performance.now()
    const ring = () => document.querySelector('setting-spotlight')
    while (!ring() && !app.message && performance.now() - at < 4000) await new Promise((done) => setTimeout(done, 4))
    // Let the hint and any redraw of the control arrive.
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame)
    const control = ring()?.control
    const inside = control ? [control, ...control.querySelectorAll('*'), ...(control.shadowRoot?.querySelectorAll('*') ?? [])] : []
    const focused = []
    for (let el = document.activeElement; el; el = el.shadowRoot?.activeElement) focused.push(el)
    const edges = (el) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return [left, top, right, bottom] }
    const around = control && ring().style.visibility !== 'hidden' && edges(ring()).every((edge, i) => {
      const own = edges(control)[i]
      return Math.abs(edge - own) <= 8 || (i < 2 ? edge === 4 : true)
    })
    results.push({
      key, place: settingPlace(key, base),
      front: app.panelFront ? 'simulation' : app.foreground,
      found: inside.find((el) => names(el).includes(key)) ? key : inside.map((el) => names(el).find((name) => name in base)).find(Boolean) ?? control?.className,
      around, focused: focused.some((el) => inside.includes(el)), hint: app.message,
      size: control && edges(control).slice(2).map((v, i) => Math.round(v - edges(control)[i])),
      same: explorer.base === base, explorer: app.explorerOpen, tag: control?.localName,
    })
  }
  return results
}

export async function openWindows(browser, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('https://cascade.test/**', (route) => route.request().url() === 'https://cascade.test/'
    ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;background:#24424a"><window-fixture></window-fixture>' }) : route.abort())
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: await bundle() })
  await page.evaluate(async () => {
    const app = document.querySelector('window-fixture')
    const sheet = document.createElement('style')
    sheet.textContent = '.loading{display:none}'
    app.shadowRoot.append(sheet)
    await loadStudios()
    app.toggleExplorer()
    await app.updateComplete
    window.explorer = app.shadowRoot.querySelector('settings-explorer')
    await explorer.updateComplete
    window.jump = document.createElement('setting-jump')
    explorer.shadowRoot.append(jump)
  })
  return { page, errors }
}

/** What went wrong with a jump, if anything. A ring around another control
 * is right only when words on screen say why. */
const fault = ({ key, place, front, found, around, focused, hint, same, explorer }) => {
  // Explorer leaves these out of a scene that has no such macro.
  if (/^macro1[12]$/.test(key) && /does not use/.test(hint)) return
  if (!around) return 'no ring around a control'
  // The A/B button sits in the toolbar, and is off while no scene is drawn.
  if (place.window === 'mix') return hint ? undefined : 'nothing says how to start a mix'
  if (front !== (place.app ?? place.window)) return `${front} is in front`
  if (!focused) return 'the control does not have the keyboard'
  if (found !== key && !hint) return `the ring is around ${found}, unexplained`
  if (!same) return 'the scene changed'
  return explorer ? undefined : 'Explorer closed'
}

// One setting for each way a jump can go: every kind of window and control,
// and settings another choice has taken out of play.
const sample = [
  'flow', 'dropTaper', 'filter', 'skipShape', 'whirlSpeed', 'orreryPhaseLock',
  'floodPeriod', 'roofWorkers', 'celSteps', 'orreryYear', 'dropHertz', 'worksCrest', 'divisionA',
  'chainEqAQ', 'chainEqWidth', 'chainEqSideFQ', 'chainEqAHz', 'audioLevel', 'tintFireHue', 'macro1', 'mixBias', 'revealLevel', 'pourX',
]

export async function checkSettingJumps(browser, only = sample, report, scene) {
  const { page, errors } = await openWindows(browser)
  if (scene) await page.evaluate(async (scene) => {
    const app = document.querySelector('window-fixture')
    const index = presets.findIndex(({ name }) => name === scene)
    if (index < 0) throw Error(`No scene ${scene}`)
    app.load(index)
    await app.updateComplete
  }, scene)
  const every = await page.evaluate(() => every)
  const keys = only === 'all' ? every : only
  assert.deepEqual(keys.filter((key) => !every.includes(key)), [], 'not settings')
  const results = []
  for (let i = 0; i < keys.length; i += 100) {
    results.push(...await page.evaluate(visit, keys.slice(i, i + 100)))
    if (report) await writeFile(report, JSON.stringify(results))
  }
  await page.close()
  assert.deepEqual(errors, [])
  const lost = results.flatMap((result) => { const why = fault(result); return why ? [`${result.key}: ${why}`] : [] })
  assert.deepEqual(lost, [], `${lost.length} of ${results.length} jumps end in the wrong place`)
  return results
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const value = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : process.argv[at + 1] }
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const results = await checkSettingJumps(browser, process.argv.includes('--all') ? 'all' : value('--only')?.split(','), value('--report'), value('--scene'))
    const own = results.filter(({ key, found }) => key === found).length
    console.log(`${results.length} jumps: ${own} on the setting's own control, ${results.length - own} on the choice that brings it back`)
  } finally { await browser.close() }
}
