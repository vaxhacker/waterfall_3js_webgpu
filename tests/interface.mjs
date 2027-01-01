import { checkSidechain } from './sidechain-controls.mjs'
import { designerWorker } from '../build/designer-worker.mjs'
// Component tests run separately from shader compilation so every setting
// branch can be exercised quickly, including devices with no WebGPU support.
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { checkTapePanel } from './tape-panel.mjs'
import { checkEqMovement } from './eq-movement-browser.mjs'
import { checkEqPanel } from './eq-panel.mjs'
import { checkProbeHold } from './probe-listen.mjs'
import { checkColorConsole } from './color-browser.mjs'
import { exerciseMacros } from './scene-macros.mjs'
import { checkMacroLooks } from './macro-looks.mjs'
import { checkParameterHints } from './parameter-hints.mjs'
import { litStyles } from '../build/styles.mjs'
import { inGroups, runParts } from './side-by-side.mjs'
import { runUI, uiShard } from './ui-shard.mjs'
import { explorerRows } from './explorer-rows.mjs'

const shard = uiShard(import.meta.url)
const preflight = process.argv.includes('--release-preflight')
const audioPanels = process.argv.includes('--audio-panels')
if (preflight || audioPanels) {
  assert.equal(process.argv[1], fileURLToPath(import.meta.url), 'Diagnostics require a standalone invocation')
  assert.deepEqual(process.argv.slice(2), [preflight ? '--release-preflight' : '--audio-panels'])
}

const { outputFiles } = await build({
  define: await designerWorker(),
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   import {createHintReview} from './tests/parameter-review.mjs'
   import {controlHint} from './packages/waterfall-core/src/ui/tip'
   import './packages/waterfall-core/src/ui/identity'
   import './packages/waterfall-core/src/ui/settings-explorer'
   import {folderPieces} from './packages/waterfall-core/src/ui/scene-folders'
   import * as explorerFolders from './tests/explorer-folders.mjs'
   import './packages/waterfall-core/src/ui/sidechain'
   import './packages/waterfall-core/src/ui/mixer'
   import {mixerPath,mixerAddress} from './packages/waterfall-core/src/ui/mixer-address'
   import {availableEffects} from './packages/waterfall-core/src/sim/effect-chains'
   import {createInsert} from './packages/waterfall-core/src/sim/insert'
   import {deviceControls} from './packages/waterfall-core/src/sim/processor-routing'
   import {vintageUnits,starting} from './packages/waterfall-core/src/sim/vintage-design'
   import {channelIds,deviceKeys} from './packages/waterfall-core/src/sim/insert-design'
   import {instrumentIds,instruments} from './packages/waterfall-core/src/ui/instrument-catalog'
   import './packages/waterfall-core/src/ui/color-console'
   import './packages/waterfall-core/src/ui/studio-window'
   import './packages/waterfall-core/src/ui/scene-glass'
   import './packages/waterfall-core/src/ui/arc-slider'
   import './packages/waterfall-core/src/ui/balance-pad'
   import './packages/waterfall-core/src/ui/balance-crust'
   import './packages/waterfall-core/src/ui/event-capture'
   import './packages/waterfall-core/src/ui/instrument-view'
   import './packages/waterfall-core/src/ui/manual-indicator'
   import './packages/waterfall-core/src/ui/encascada/encascada-book'
   import { entries as encyclopediaEntries } from './packages/waterfall-core/src/encyclopedia/index'
   import {revealSetting} from './packages/waterfall-core/src/ui/reveal'
   import {ringJump} from './packages/waterfall-core/src/ui/setting-spotlight'
   import './packages/waterfall-core/src/ui/instrument-menu'
   import {createSteelPan} from './packages/waterfall-core/src/sim/steel-pan'
   import './packages/waterfall-core/src/ui/rainmaker'
   import {createRainmaker} from './packages/waterfall-core/src/sim/rainmaker'
   import './packages/waterfall-core/src/ui/tekher'
   import {createTekher} from './packages/waterfall-core/src/sim/tekher'
   import './packages/waterfall-core/src/ui/spirit'
   import {createSpirit} from './packages/waterfall-core/src/sim/spirit'
   import {createDidgeridoo} from './packages/waterfall-core/src/sim/didgeridoo'
   import {createVoiceRack,voiceBuilders} from './packages/waterfall-core/src/sim/voice-rack'
   import {SoundMixer} from './packages/waterfall-core/src/sim/sound-morph'
   import {editRack} from './packages/waterfall-core/src/sim/rack-edit'
   import './packages/waterfall-core/src/ui/studio-launch'
   import {updateWindowStyle} from './packages/waterfall-core/src/ui/window-theme'
   import {colorTargets} from './packages/waterfall-core/src/sim/color'
   import {effects,effectKeys} from './packages/waterfall-core/src/sim/zone-effects'
   import {colorLocation} from './packages/waterfall-core/src/ui/color-console'
   import {legacyControlKey} from './packages/waterfall-core/src/sim/legacy-controls'
   import {bands, zones, stops, gradeKeys} from './packages/waterfall-core/src/sim/zones'
   import './packages/waterfall-core/src/ui/reverb-device'
   import {areaResponse} from './packages/waterfall-core/src/sim/environmental-acoustics'
   import {createStudio} from './packages/waterfall-core/src/sim/sound-studio'
   import {createSequencer,synthPresets} from './packages/waterfall-core/src/sim/sequencer'
    import {createChant} from './packages/waterfall-core/src/sim/chant'
    import {audioNodes} from './packages/waterfall-core/src/sim/audio-nodes'
   import {createMixer,mixerBuses} from './packages/waterfall-core/src/sim/mixer'
   import {tapeRack} from './packages/waterfall-core/src/sim/tape'
   import {createEqualizer,eqCurve} from './packages/waterfall-core/src/sim/equalizer'
   import {Sidechain} from './packages/waterfall-core/src/sim/sidechain'
   import {palette} from './packages/waterfall-core/src/sim/settings'
   import './packages/waterfall-core/src/ui/scene-macros'
   import './packages/waterfall-core/src/ui/probe'
   import probeLayout from './packages/waterfall-core/src/ui/styles/layout.css'
   window.probeLayout = probeLayout.at(-1).cssText
   import './packages/waterfall-core/src/ui/math'
   import './packages/waterfall-core/src/ui/tour-library'
   import './packages/waterfall-core/src/ui/route-list'
   import {equations, topics} from './packages/waterfall-core/src/sim/equations'
   import {applyPatch} from './packages/waterfall-core/src/sim/recipe'
   import {liveSettings,modulate,editMapping} from './packages/waterfall-core/src/sim/modulation'
   import {presets} from './packages/waterfall-core/src/sim/settings'
   import {category} from './packages/waterfall-core/src/sim/gallery'
   import {PictureCache,ScenePictures} from './packages/waterfall-core/src/ui/scene-pictures'
   import {Simulation} from './packages/waterfall-core/src/sim/dynamics'
   import {moteLayers} from './packages/waterfall-core/src/sim/mote-layers'
   window.model={entries:encyclopediaEntries,moteLayers,Simulation,createInsert,deviceControls,vintageUnits,starting,legacyControlKey,channelIds,revealSetting,ringJump,preset,audioNodes,createStudio,createChant,createSequencer,synthPresets,controls,colorTargets,mixerPath,mixerAddress,availableEffects,deviceKeys,instrumentIds,instruments,createVoiceRack,createSteelPan,createDidgeridoo,createSpirit,createTekher,createRainmaker,areaResponse,createMixer,mixerBuses,tapeRack,createEqualizer,eqCurve,Sidechain,palette,createHintReview,controlHint,applyPatch,updateWindowStyle,colorLocation,effects,effectKeys,bands,zones,stops,gradeKeys,equations,topics,editMapping,liveSettings,modulate,presets,defaults,category,PictureCache,ScenePictures}
   import {CameraRig} from './packages/waterfall-core/src/sim/camera'
   import {diveAudio,blendDive} from './packages/waterfall-core/src/sim/dive-audio'
   import {DyeFlow} from './packages/waterfall-core/src/sim/dye-flow'
   import {CascadeTransit} from './packages/waterfall-core/src/sim/cascade'
   import {orreryPrograms} from './packages/waterfall-core/src/sim/orrery-programs'
   import {SettingGlides} from './packages/waterfall-core/src/ui/setting-glides'
   Object.assign(window.model, {SettingGlides,orreryPrograms,CameraRig,DyeFlow,CascadeTransit,diveAudio,blendDive})
   import {instrumentEntry} from './packages/waterfall-core/src/ui/instrument-entry'
   import {arrival} from './packages/waterfall-core/src/sim/arrival'
   window.model.arrival = arrival
   import {oscillator,frequency,retune} from './packages/waterfall-core/src/sim/modulation'
   import './packages/waterfall-core/src/ui/drawer-button'
   import './packages/waterfall-core/src/ui/fact-list'
   import './packages/waterfall-core/src/ui/mapping-row'
   import './packages/waterfall-core/src/ui/setting-bank'
   import './packages/waterfall-core/src/ui/sky-body'
   import './packages/waterfall-core/src/ui/transport-keys'
   import {showPicture} from './packages/waterfall-core/src/ui/live-picture'
   import * as iceLayout from './packages/waterfall-core/src/ui/ice-layout'
   import {skipUnused} from './packages/waterfall-core/src/sim/config'
   Object.assign(window.model,iceLayout,{skipUnused,showPicture,instrumentEntry,oscillator,frequency,retune,voiceBuilders,SoundMixer,editRack})
   import './packages/waterfall-core/src/ui/browser'
   import {controls,preset,defaults} from './packages/waterfall-core/src/sim/settings'
   import {assignable} from './packages/waterfall-core/src/sim/modulation'
   import {schemes} from './packages/waterfall-core/src/sim/macro-schemes'
   import {macros} from './packages/waterfall-core/src/sim/macros'
   import {laterDefaults} from './packages/waterfall-core/src/sim/later-settings'
   Object.assign(window.model,{schemes,macros,laterDefaults})
   Object.assign(window.model,explorerFolders,{folderPieces})
   const explorer=document.querySelector('settings-explorer')
   if(explorer)explorerFolders.follow(explorer,{...defaults})
   window.schema=Object.keys(controls).filter(key=>!legacyControlKey(key))
   window.mappable=window.schema.filter(assignable)
   import {loadStudios} from './packages/waterfall-core/src/ui/studio-loader'
   window.model.loadStudios=loadStudios
 `,
  },
  loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'empty' },
  bundle: true,
  write: false,
  target: 'es2022',
})
// The page styles of the app, for everything after the first part.
const dress =
  'body{--tint:194 44%;--aqua:#62eed8;--blur:21px;--radius:15px;--opacity:.76;--sheen:.14;--rim:.19;background:#123}'

/** Gives a part of the suite its own page with Explorer on it, in one column. Unless it
 * is `bare`, the page is as the first part leaves it, with the page styles, one
 * pin and the instruments loaded. */
const bench = (check, { bare = false, hasTouch = false } = {}) => async (browser) => {
  const page = await browser.newPage({ hasTouch, viewport: { width: 1200, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => console.warn(e.message))
  page.on('pageerror', (e) => errors.push(e.message))
  // A local, intercepted origin gives the panel real storage across reloads.
  const origin = 'https://cascade.test/'
  await page.route(origin, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<settings-explorer style="width:560px;height:min(640px,100vh - 66px)"></settings-explorer><control-tip></control-tip>',
    }),
  )
  await page.goto(origin)
  if (!bare) await page.evaluate(() => localStorage.setItem('cascade.pins.v1', '["attackD"]'))
  await page.addScriptTag({ content: outputFiles[0].text })
  if (!bare) {
    await page.addStyleTag({ content: dress })
    await page.evaluate(() => window.model.loadStudios())
  }
  page.setDefaultTimeout(process.argv.includes('--background') ? 25000 : 5000)
  await check(page, browser)
  assert.deepEqual(errors, [])
  await page.close()
}

// Run this device alone with real touch events and again on plain paper.
// The ordinary interface suite still checks the device with mouse and keys.
if (process.argv.includes('--spheres')) {
  const { checkSpheres } = await import('./spheres-device.mjs')
  await runParts({ alone: {
    touch: bench(checkSpheres, { hasTouch: true }),
    paper: bench(async page => {
      await page.evaluate(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (name, options) {
          return name === 'webgl2' ? null : get.call(this, name, options)
        }
      })
      await checkSpheres(page)
    }),
  } })
  process.exit(0)
}

async function sound(browser) {
  await (await import('./replay-audio.mjs')).checkReplayAudio(browser)
  await (await import('./recorder-render.mjs')).checkRecorder(browser)
  await (await import('./audio-modules-device.mjs')).checkAudioModules(browser)
}

async function explorer(browser) {
  await (await import('./explorer.mjs')).checkExplorer(browser)
}

async function achievements(browser) {
  await (await import('./achievements-device.mjs')).checkAchievements(browser)
}

async function titles(browser) {
  await (await import('./title-device.mjs')).checkTitles(browser)
}

const jumps = await import('./setting-jumps.mjs')
const jumpCases = Object.fromEntries(inGroups(jumps.cases, 9).map((some) =>
  [`jumps from ${some[0].key} to ${some.at(-1).key}`, (browser) => jumps.checkJumpCases(browser, some)]))
async function settingJumps(browser) {
  await jumps.checkSettingJumps(browser)
  await jumps.checkJumpOrder(browser)
}

const performanceStudies = bench(async (page, browser) => {
  // As patient as Playwright is by itself.
  page.setDefaultTimeout(30000)
  if (process.argv.includes('--color-performance')) {
    const { profileColor } = await import('./color-performance.mjs')
    await profileColor(page)
  }
  if (process.argv.includes('--ui-performance')) {
    const { profileInterface } = await import('./ui-performance.mjs')
    console.log('Chrome', browser.version())
    await profileInterface(page)
  }
}, { bare: true })

const panel = bench(async (page, browser) => {
  const { el: explorer, row, open, button, search: find } = explorerRows(page)
  const show = (patch) => page.evaluate((patch) => window.model.show(document.querySelector('settings-explorer'), { ...window.model.defaults, ...patch }), patch)
  await (await import('./active-strips.mjs')).checkActiveStrips(page)
  await (await import('./lfo-device.mjs')).checkLfoStudio(page)
  await (await import('./tour-rebuild.mjs')).checkTourRebuild(page)
  await (await import('./tour-appearance.mjs')).checkTourAppearance(page)
  await (await import('./tour-timeline.mjs')).checkTimeline(page, browser, outputFiles[0].text)
  await (await import('./tour-editing.mjs')).checkTourEditing(page)
  assert.equal(await row('~scene').getAttribute('aria-selected'), 'true')
  await explorer.getByText(/All settings are at their defaults/).waitFor()
  await show({ flow: 6.11, spray: 0.345 })
  const quickList = explorer.locator('scene-recipe')
  assert.equal(await quickList.locator('flow-slider').count(), 2)
  const quickFlow = quickList.getByRole('slider', { name: 'Flow rate', exact: true })
  await quickFlow.focus()
  await quickFlow.evaluate((input) => {
    input.value = String(window.model.defaults.flow)
    input.dispatchEvent(new Event('input'))
  })
  await quickFlow.press('ArrowUp')
  assert.ok(await explorer.evaluate((el) => el.settings.flow > window.model.defaults.flow))
  await show({ flow: 6.11, spray: 0.345 })
  // A night of random tours must not fill the list with what is left of old rows.
  assert.ok(await quickList.evaluate(async (list) => {
    const { settings, scene } = list, { defaults } = window.model, sizes = []
    for (let i = 0; i < 12; i++) {
      list.settings = i % 2 ? { ...defaults, mist: 0.77, density: 1.23 } : settings
      list.scene = `Scene ${i}`
      await list.updateComplete
      sizes.push(list.shadowRoot.childNodes.length)
    }
    Object.assign(list, { settings, scene })
    await list.updateComplete
    return Math.max(...sizes) <= Math.max(...sizes.slice(0, 2))
  }))
  // The slider shares compiled CSS across instances, while each shadow root
  // still inherits its scene color. Nothing gets a border from the focus.
  const sliders = explorer.locator('flow-slider')
  assert.ok(
    await sliders.evaluateAll(([a, b]) => {
      const first = a.shadowRoot.adoptedStyleSheets
      const second = b.shadowRoot.adoptedStyleSheets
      return first.length > 0 && first.every((sheet) => second.includes(sheet))
    }),
  )
  await explorer.evaluate((panel) => panel.style.setProperty('--aqua', '#89eca1'))
  const mapButton = button('Map LFO · Flow rate')
  await page.keyboard.press('Tab')
  await mapButton.focus()
  assert.ok(await mapButton.evaluate((el) => el.matches(':focus-visible')))
  assert.equal(await mapButton.evaluate((el) => getComputedStyle(el).outlineStyle), 'none')
  assert.equal(
    await sliders
      .first()
      .locator('output')
      .first()
      .evaluate((el) => getComputedStyle(el).color),
    'rgb(137, 236, 161)',
  )
  await explorer.evaluate((panel) => panel.style.removeProperty('--aqua'))
  assert.equal(await button('LFO A · Flow rate').count(), 0)
  await button('Map LFO · Flow rate').click()
  await explorer.evaluate((panel) =>
    panel.addEventListener('map-lfo', ({ detail }) => (window.route = detail)),
  )
  await checkSidechain(button('Sidechain · Flow rate'), 'flow')
  assert.equal(await page.evaluate(() => window.route), undefined)
  await explorer.evaluate((panel) =>
    panel.addEventListener('route-amount', ({ detail }) => {
      window.amount = detail
      window.model.show(panel, { ...panel.settings, ...window.model.editMapping(panel.settings, detail) })
    }),
  )
  const channelA = button('LFO A · Flow rate')
  const amount = explorer.getByLabel('LFO A amount · Flow rate', { exact: true })
  await channelA.hover()
  await page.mouse.down()
  await amount.waitFor()
  await page.mouse.up()
  assert.equal(await amount.inputValue(), '100')
  assert.equal(await page.evaluate(() => window.route), undefined)
  await amount.press('Home')
  assert.deepEqual(await page.evaluate(() => window.amount), { key: 'flow', bit: 1, amount: -1 })
  await amount.press('Escape')
  await amount.waitFor({ state: 'hidden' })
  await channelA.press('ArrowDown')
  assert.equal(await amount.inputValue(), '-100')
  await amount.press('ArrowRight')
  assert.equal(await page.evaluate(() => window.amount.amount), -0.99)
  const mapRange = explorer.locator('route-range')
  await mapRange.getByRole('checkbox').check()
  await mapRange.getByRole('slider', { name:'Min endpoint' }).press('ArrowRight')
  await mapRange.locator('summary').click()
  assert.equal(await mapRange.getByLabel('Max', { exact: true }).inputValue(), '24')
  assert.equal(await explorer.locator('setting-about').count(), 0, 'only the name of a setting opens its details')
  await mapRange.getByLabel('Min', { exact: true }).fill('3.125')
  await mapRange.getByLabel('Min', { exact: true }).press('Enter')
  assert.equal(await explorer.evaluate((panel) => panel.settings.routeRanges.flow[1].min), 3.125)
  const lower = mapRange.getByLabel('Min', { exact: true })
  await lower.fill('')
  await lower.press('Enter')
  assert.equal(await lower.inputValue(), '3.125')
  assert.equal(await explorer.evaluate((panel) => panel.settings.routeRanges.flow[1].min), 3.125)
  await mapRange.getByLabel('Curve', { exact: true }).fill('2.6')
  await mapRange.getByLabel('Curve', { exact: true }).press('Escape')
  assert.equal(await explorer.evaluate((panel) => panel.settings.routeRanges.flow[1].curve), 1)
  await mapRange.getByRole('checkbox').uncheck()
  assert.deepEqual(await explorer.evaluate((panel) => panel.settings.routeRanges), {})
  await amount.press('Enter')
  await channelA.click()
  await button('Disconnect').click()
  assert.deepEqual(await page.evaluate(() => window.route), { key: 'flow', bit: 1 })
  const exact = explorer.getByLabel('Exact value · Flow rate', { exact: true })
  await button('Edit value · Flow rate').click()
  await exact.fill('6.0375')
  await exact.press('Enter')
  assert.equal(await explorer.evaluate((panel) => panel.settings.flow), 6.0375)
  await button('Edit value · Flow rate').click()
  assert.equal(await exact.inputValue(), '6.0375')
  await exact.fill('9')
  await exact.press('Escape')
  assert.equal(await explorer.evaluate((panel) => panel.settings.flow), 6.0375)
  await button('Pin Flow rate').click()
  await find.fill('tempo')
  const paths = await explorer
    .locator('control-path')
    .evaluateAll((items) =>
      Object.fromEntries(items.map((item) => [item.field, item.shadowRoot.querySelector('setting-jump').shadowRoot.textContent.trim()])),
    )
  const [orbita, lfo] = await page.evaluate(() => ['orbita', 'lfo'].map(id => window.model.instruments[id].title))
  assert.ok(paths.audioTempo.includes('Apps › ' + orbita))
  assert.ok(paths.tempo.includes('Apps › ' + lfo))
  await find.fill('mOoN styLe')
  await explorer.getByLabel('Moon style', { exact: true }).selectOption({ index: 1 })
  await button('Pin Moon style').click()
  await find.fill('anti-aliasing')
  await button('Pin Anti-aliasing · FXAA').click()
  await find.fill('zz-no-matches')
  await explorer.getByText(/No settings found/).waitFor()
  await find.press('Escape')
  assert.equal(await find.inputValue(), '')
  // An app update can change a title or card order. Restore old stars by
  // title, then exercise the real tile independently of the setting pins.
  await page.evaluate(() =>
    localStorage.setItem('cascade.scene-stars.v1', JSON.stringify(['100% Electronica'])),
  )
  const star = async (active) => {
    await explorer.evaluate((el) => {
      el.style.visibility = 'hidden'
    })
    await page.evaluate(() => document.body.append(document.createElement('preset-browser')))
    const panel = page.locator('preset-browser')
    const favorites = panel.locator('.saved')
    await favorites.click()
    const title = panel.locator('.card').getByText('300% Electronica', { exact: true })
    await title.waitFor()
    assert.equal(await panel.locator('.card').count(), active ? 2 : 1)
    await favorites.click()
    const first = panel.locator('.tile[data-scene="0"] .favorite')
    assert.equal(await first.getAttribute('aria-pressed'), String(active))
    if (!active) {
      await panel.locator('.tile[data-scene="0"]').hover()
      await first.click()
    }
    await panel.evaluate((el) => el.remove())
    await explorer.evaluate((el) => el.style.removeProperty('visibility'))
  }
  await star(false)
  await page.reload()
  await page.addScriptTag({ content: outputFiles[0].text })
  await star(true)
  await page.evaluate(() => localStorage.removeItem('cascade.scene-stars.v1'))
  console.log('Scene stars and renamed presets survived a full reload')
  await open('~favorites')
  await button('Unpin Flow rate').click()
  await button('Unpin Moon style').click()
  await button('Unpin Anti-aliasing · FXAA').click()
  await explorer.getByText(/Pin a setting/).waitFor()
  await find.fill('LFO D · Attack')
  await button('Pin LFO D · Attack').click()
  await open('World')
  assert.equal(await find.inputValue(), '')
  await open('~scene')
  await mkdir('.cache', { recursive: true })
  await page.addStyleTag({ content: dress })
  await explorer.screenshot({ path: '.cache/explorer-scene.png' })
  assert.ok(
    await explorer.evaluate((panel) =>
      [...panel.shadowRoot.querySelectorAll('.tools,.scroll')].every(
        (el) => el.scrollWidth <= el.clientWidth,
      ),
    ),
  )
  await (await import('./light-panel.mjs')).checkLightPanel(page)
}, { bare: true })

const glass = bench(async (page, browser) => {
  await (await import('./beam-device.mjs')).checkBeam(page, browser, outputFiles[0].text)
  await (await import('./infinity-device.mjs')).checkInfinity(page)
  await (await import('./infinity-look.mjs')).checkInfinityLook(page)
  await (await import('./infinity-device.mjs')).checkInfinityAudio(page)
  await (await import('./blkhole-browser.mjs')).checkHole(page)
  await (await import('./fumarole-browser.mjs')).checkVents(page)
  await (await import('./audiowarmer-browser.mjs')).checkWarmth(page)
  await (await import('./gate-browser.mjs')).checkGate(page)
  await (await import('./spacedub-browser.mjs')).checkSpaceAudio(page)
  await (await import('./face-picker.mjs')).checkFacePicker(page)
  await (await import('./rack-ui.mjs')).checkRack(page)
})

const instruments = bench(async (page) => {
  await (await import('./analog-ui.mjs')).checkAnalogUI(page)
  await (await import('./reverb-device.mjs')).checkReverbDevice(page)
  await (await import('./return-devices.mjs')).checkReturnDevices(page)
  await (await import('./converter-device.mjs')).checkConverter(page)
  await (await import('./turbulence-browser.mjs')).checkFlight(page)
  await (await import('./studio-inserts-browser.mjs')).checkStudioInserts(page)
  await (await import('./landscape-effects.mjs')).checkLandscapeEffects(page)
  await (await import('./studio-options.mjs')).checkStudioOptions(page)
  await (await import('./valve-panels.mjs')).checkValvePanels(page)
  await (await import('./passive-inserts.mjs')).checkPassiveInserts(page)
  await (await import('./multitap-render.mjs')).checkMultitapRender(page)
  await (await import('./multitap-device.mjs')).checkMultitapDevice(page, outputFiles[0].text)
  await (await import('./carrier-device.mjs')).checkCarrier(page)
  await (await import('./steel-pan-device.mjs')).checkSteelPan(page)
  await (await import('./strike-device.mjs')).checkStrikeInputs(page)
  await (await import('./rainmaker-device.mjs')).checkRainmaker(page)
  await (await import('./sankyoku-device.mjs')).checkSankyoku(page)
  await (await import('./pan-ford-device.mjs')).checkPanFord(page)
})

const tapes = bench(async (page) => {
  await (await import('./brin-device.mjs')).checkBrin(page)
  await (await import('./scripture-device.mjs')).checkScripture(page)
  await (await import('./apollo-device.mjs')).checkApollo(page)
})

async function tension(browser) {
  const { checkTension, checkTensionScene } = await import('./tension-device.mjs')
  await bench(checkTension)(browser)
  await checkTensionScene(browser)
}

// A single page used to run all nineteen device checks in sequence.
// Use the same bench and independent browser contexts for each group.
const city = bench(async page => {
  await (await import('./city-device.mjs')).checkCity(page)
  await (await import('./wf2080-device.mjs')).checkWf2080(page)
  await (await import('./wf33-device.mjs')).checkWf33(page)
  await (await import('./leaky-pipe-device.mjs')).checkLeakyPipe(page)
})

const synths = bench(async page => {
  await (await import('./beat-devil-device.mjs')).checkBeatDevil(page)
  await (await import('./tekher-device.mjs')).checkTekher(page)
  await (await import('./spirit-device.mjs')).checkSpirit(page)
  await (await import('./didgeridoo-device.mjs')).checkDidgeridoo(page)
})

const plants = bench(async page => {
  await (await import('./growroom-device.mjs')).checkGrowroom(page)
  await (await import('./opium-device.mjs')).checkOpium(page)
  await (await import('./frondz-device.mjs')).checkFrondz(page)
  await (await import('./treez-device.mjs')).checkTreez(page)
  await (await import('./hydro-device.mjs')).checkHydro(page)
  await (await import('./debris-device.mjs')).checkDebris(page)
  await (await import('./open-wide-device.mjs')).checkOpenWide(page)
  await (await import('./shroomz-device.mjs')).checkShroomz(page)
})

const water = bench(async page => {
  await (await import('./whitewater-device.mjs')).checkWhitewater(page)
  await (await import('./fathomz-device.mjs')).checkFathomz(page)
  await (await import('./underwater-device.mjs')).checkUnderwater(page)
  await (await import('./mudd-device.mjs')).checkMudd(page)
  await (await import('./pelt-device.mjs')).checkPelt(page)
  await (await import('./toxic-device.mjs')).checkToxic(page)
})

const forest = bench(async (page, browser) => {
  await (await import('./moss-parts-device.mjs')).checkMossParts(page)
  await (await import('./old-growth-device.mjs')).checkOldGrowth(page)
  await (await import('./motion-device.mjs')).checkMotion(browser, outputFiles[0].text)
})

const weather = bench(async (page, browser) => {
  await (await import('./forecast-device.mjs')).checkForecast(page, browser, outputFiles[0].text)
  await (await import('./sensor-device.mjs')).checkSensor(page, browser, outputFiles[0].text)
  await (await import('./droplets-device.mjs')).checkDroplets(page, browser, outputFiles[0].text)
  await (await import('./scene-glass-device.mjs')).checkSceneGlass(page)
  await (await import('./console-parts-device.mjs')).checkConsoleParts(page)
  await (await import('./drawn-sliders.mjs')).checkDrawnSliders(page)
})

const sky = bench(async (page, browser) => {
  await (await import('./orrery-device.mjs')).checkOrrery(page)
  await (await import('./suno-device.mjs')).checkSuno(page)
  await (await import('./maker-plate-device.mjs')).checkMakerPlate(await browser.newContext())
})

const moon = bench(async (page, browser) => {
  await (await import('./moonbeamz-device.mjs')).checkMoonbeamz(page)
  const { checkDitto, checkDittoTabs } = await import('./ditto-device.mjs')
  await checkDitto(page)
  await checkDittoTabs(browser, outputFiles[0].text)
  const repl = await import('./script-device.mjs')
  await repl.checkScript(page)
  await (await import('./script-prompt-device.mjs')).checkScriptPrompt(page)
  await repl.checkScriptWindow(page)
  await (await import('./script-answers-device.mjs')).checkScriptAnswers(browser)
  const events = await import('./event-viewer-device.mjs')
  await events.checkEventViewer(page)
  await events.checkEventWindow(page)
  await (await import('./encascada-device.mjs')).checkEncascada(page)
})

const designer = bench(async (page, browser) => {
  await (await import('./encascada-motion.mjs')).checkDiagramsInMotion(browser, outputFiles[0].text)
  await (await import('./designer-device.mjs')).checkDesigner(page)
  await (await import('./menu-activity.mjs')).checkMenuActivity(page)
  await (await import('./spectra-device.mjs')).checkSpectra(page)
  await (await import('./skybox-device.mjs')).checkSkyboxDevice(page)
  await (await import('./aviary-device.mjs')).checkAviary(page)
})

const voices = bench(async (page) => {
  await (await import('./mushikago-device.mjs')).checkMushikago(page)
  await (await import('./field-recorder-device.mjs')).checkFieldRecorder(page)
  await (await import('./grain-device.mjs')).checkGrainDevice(page)
  await (await import('./chant-device.mjs')).checkChant(page)
  await (await import('./synth-device.mjs')).checkSynth(page)
  await (await import('./metal-device.mjs')).checkMetal(page)
  await (await import('./drone-device.mjs')).checkDrone(page)
  await (await import('./choir-device.mjs')).checkChoir(page)
  await (await import('./bells-device.mjs')).checkBells(page)
})

const halls = bench(async (page) => {
  await (await import('./falls-device.mjs')).checkFalls(page)
  await (await import('./noise-machine-device.mjs')).checkNoiseMachine(page)
  await (await import('./fire-device.mjs')).checkFire(page)
  await (await import('./saver-device.mjs')).checkSaver(page)
  await (await import('./hall-device.mjs')).checkHall(page)
  await (await import('./resort-device.mjs')).checkResort(page)
  await (await import('./waterway-device.mjs')).checkWaterway(page)
  await (await import('./entrances-device.mjs')).checkEntrances(page)
  await (await import('./headworks-device.mjs')).checkHeadworks(page)
  await (await import('./flood-device.mjs')).checkFlood(page)
  await (await import('./stacks-device.mjs')).checkStacks(page)
  await (await import('./wrlds-device.mjs')).checkWrlds(page)
})

const river = bench(async (page) => {
  await (await import('./river-device.mjs')).checkRiver(page)
  await (await import('./icicle-device.mjs')).checkIcicle(page)
  await (await import('./spheres-device.mjs')).checkSpheres(page)
})

const foam = bench(async (page) => {
  await (await import('./foam-device.mjs')).checkFoam(page)
  await (await import('./short-windows.mjs')).checkShortWindows(page)
  await (await import('./gallium-device.mjs')).checkGallium(page)
  await (await import('./caldera-device.mjs')).checkCaldera(page)
  await (await import('./campfire-device.mjs')).checkCampfire(page)
})

async function boulder(browser) {
  await (await import('./boulder-device.mjs')).checkBoulder(browser)
}

async function hush(browser) {
  await (await import('./placer-device.mjs')).checkPlacer(browser)
  await (await import('./hush-device.mjs')).checkHush(browser)
}

async function tinsel(browser) {
  await (await import('./tinsel-device.mjs')).checkTinsel(browser)
}

const dryft = bench(async (page, browser) => {
  const { checkBrassGauge, checkDryft } = await import('./dryft-device.mjs')
  await checkBrassGauge(page)
  await checkDryft(page)
  await (await import('./liquid-device.mjs')).checkLiquids(page, browser, outputFiles[0].text)
  await (await import('./altar-device.mjs')).checkAltar(page)
  await (await import('./post-device.mjs')).checkPost(page)
  await (await import('./flood-panel.mjs')).checkFloodPanel(page)
  await (await import('./palace-panel.mjs')).checkPalacePanel(page)
})

const darkroom = bench(async (page) => {
  await (await import('./darkroom-device.mjs')).checkDarkroom(page)
  await (await import('./lens-device.mjs')).checkLens(page)
  await (await import('./video-rack-device.mjs')).checkVideoRack(page)
  await (await import('./video-router-device.mjs')).checkPictureDevices(page)
  await (await import('./bash-device.mjs')).checkBashDevice(page)
  await (await import('./philter-device.mjs')).checkPhilter(page)
  await (await import('./texture-device.mjs')).checkTextureDevice(page)
  await (await import('./agate-device.mjs')).checkAgate(page)
  await (await import('./break-device.mjs')).checkBreakDevice(page)
  await checkTapePanel(page)
  await (await import('./pressure-panel.mjs')).checkFlightPressure(page)
})

const macros = bench(async (page) => {
  await checkParameterHints(page)
  await exerciseMacros(page)
  await checkMacroLooks(page)
  await checkProbeHold(page)
  await (await import('./probe-browser.mjs')).checkProbeControls(page)
})

const color = bench(async (page, browser) => {
  await checkColorConsole(page)
  await (await import('./color-journeys.mjs')).checkColorTouch(browser, outputFiles[0].text)
  await checkEqPanel(page)
  await checkEqMovement(page)
})

let result
const settings = bench(async (page) => {
  const { el: folders, open } = explorerRows(page)
  result = await page.evaluate(async () => {
    const seen = new Set(),
      mapped = new Set(),
      labels = new Set()
    const explorer = document.querySelector('settings-explorer')
    const show = (settings) => window.model.show(explorer, settings)
    // The folder of Explorer that is read, and what it draws.
    let folder = '', root
    const issues = []
    const locations = {}
    const appPaths = {}
    const hints = window.model.createHintReview()
    const captured = new WeakMap()
    const inspectedEQ = new WeakSet()
    function record(key, path) {
      locations[key] ??= []
      const paths = locations[key]
      if (!paths.includes(path)) paths.push(path)
    }
    function capture(control, key) {
      // A permanent control below a disclosure stays in place as it opens.
      // Record each instance once, but follow editors that switch parameters.
      if (!key || captured.get(control) === key) return
      captured.set(control, key)
      if (control.getRootNode().host.localName === 'scene-macros') return record(key, 'Macros')
      const color = window.model.colorLocation(key)
      if (color) return record(key, color)
      const path = []
      for (let node = control; node && node !== root; node = node.parentNode ?? node.host) {
        if (node.localName === 'settings-details' && node.heading) path.unshift(node.heading)
        if (node.dataset?.panel) path.unshift(node.dataset.panel)
        if (node.localName === 'side-chain') {
          return record(key, 'Input › ' + node.view)
        }
        if (node.localName === 'sound-mixer') return record(key, window.model.mixerPath(key))
        if (node.localName === 'instrument-view') {
          // Capture IDs and use the titles only to preserve the Explorer's reading order.
          const path = 'Apps › ' + node.app
          appPaths[path] = { id: node.app, label: 'Apps › ' + window.model.instruments[node.app].title }
          return record(key, path)
        }
        if (node.localName === 'zone-sends' && node.effect === 'reveal')
          return record(key, 'A/B › Second scene')
        if (
          node.parentNode?.localName === 'section' ||
          node.parentNode?.host?.localName === 'rhythm-studio'
        ) {
          for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
            if (sib.localName === 'strong') {
              if (sib.textContent.trim().length < 25) path.unshift(sib.textContent.trim())
              break
            }
          }
        }
      }
      // This scene lists settings from any folder, not their home.
      if (folder.startsWith('~')) return
      record(key, [...new Set([...folder.split(' › '), ...path])].join(' › '))
    }
    async function collect(start) {
      await explorer.updateComplete
      // Traverse Lit panels at any depth. Strip controls, EQ sections and
      // recipe banks can all be composed without maintaining a tag list.
      const roots = [start]
      for (const r of roots) {
        const children = [...r.querySelectorAll('*')].filter(
          (node) => node.shadowRoot && node.localName !== 'flow-slider',
        )
        await Promise.all(children.map((node) => node.updateComplete))
        roots.push(...children.map((node) => node.shadowRoot))
      }
      const fields = (selector) => roots.flatMap((r) => [...r.querySelectorAll(selector)])
      // The EQ mounts one editor at a time. Visit both curves without
      // changing or playing the scene, including the stored Side settings.
      for (const eq of fields('eq-studio')) {
        if (inspectedEQ.has(eq)) continue
        inspectedEQ.add(eq)
        const previous = eq.settings
        const authored = eq.authored
        // The saved mode and band types decide which fields can be edited.
        // Visit every address in the fixture, leaving the real bank alone.
        const at = eq.book.at
        eq.settings = {
          ...previous,
          [at('Mode')]: 1,
          // Oversampling appears only on an audio EQ with a Tideglass engine.
          ...(eq.bus === 'audio' ? { [at('Engine')]: 1 } : {}),
          [at('AType')]: 0,
          [at('FType')]: 0,
          [at('SideAType')]: 0,
          [at('SideFType')]: 0,
        }
        eq.authored = eq.settings
        await eq.updateComplete
        const picker = eq.shadowRoot.querySelector('select[aria-label="EQ band"]')
        for (const lane of [0, 1]) {
          eq.lane = lane
          for (const band of picker.options) {
            picker.value = band.value
            picker.dispatchEvent(new Event('change'))
            await eq.updateComplete
            await collect(eq.shadowRoot)
          }
        }
        eq.settings = previous
        eq.authored = authored
        eq.selected = 0
        eq.lane = 0
        await eq.updateComplete
      }
      for (const r of roots) hints.inspect(r)
      for (const routes of fields('parameter-routes')) {
        // Compact number entries disclose their sockets just like sliders.
        const map = routes.shadowRoot.querySelector('.map[aria-expanded=false]')
        if (map) {
          map.click()
          await routes.updateComplete
        }
        const keys = routes.shadowRoot.querySelectorAll('.channels button[data-bit]')
        const bits = new Set([...keys].map((button) => Number(button.dataset.bit)))
        if (keys.length === 5 && [1, 2, 4, 8, 16].every((bit) => bits.has(bit))) mapped.add(routes.param)
        if (map) {
          map.click()
          await routes.updateComplete
        }
      }
      // Fader banks share one set of mapping controls that follows the selected beat.
      for (const bank of fields('break-velocity,flight-levels')) {
        for (const input of bank.shadowRoot.querySelectorAll('input[data-setting]')) {
          input.dispatchEvent(new FocusEvent('focus'))
          await bank.updateComplete
          const routes = bank.shadowRoot.querySelector('parameter-routes')
          await routes.updateComplete
          if (
            routes.param === input.dataset.setting &&
            routes.shadowRoot.querySelectorAll('.channels button[data-bit]').length === 5
          )
            mapped.add(routes.param)
        }
      }
      for (const picker of fields('[data-setting]')) {
        // A row on the mapping side names a setting. Its control is on the face.
        if (picker.getRootNode().host?.localName === 'instrument-sides') continue
        capture(picker, picker.dataset.setting)
        if (window.schema.includes(picker.dataset.setting)) seen.add(picker.dataset.setting)
        // A console value can be a whole gauge. Check the native control
        // reached by search, including the selected item of a named group.
        const part = picker.querySelector(':scope > drag-value') ?? picker
        const exact = picker.querySelector(':scope > precise-value')
        const entry = part.shadowRoot?.querySelector('[data-entry]') ?? exact?.shadowRoot?.querySelector('input,button') ?? picker
        const group = entry.closest('[role="group"]')
        const namedChoice = group?.ariaLabel && entry.matches('button[aria-pressed="true"]') && entry.textContent.trim()
        if (!(entry.ariaLabel || namedChoice) || (entry.matches('button') && !hints.description(entry)))
          issues.push(picker.dataset.setting)
      }
      for (const slider of fields('flow-slider')) {
        capture(slider, slider.param)
        await slider.updateComplete
        const shadow = slider.shadowRoot
        const input = shadow.querySelector('input')
        if (
          !input?.labels.length ||
          (slider.caption && (input.labels[0].textContent.trim() !== slider.caption || input.ariaLabel !== slider.label)) ||
          window.model.controlHint(input)?.heading !== (slider.caption ? slider.label : input.labels[0].textContent.trim()) ||
          !input.getAttribute('aria-description') ||
          !Number.isFinite(input.valueAsNumber)
        )
          issues.push(slider.param)
        const map = shadow.querySelector('.map[aria-expanded=false]')
        if (map) {
          map.click()
          await slider.updateComplete
        }
        if (
          shadow.querySelectorAll('.channels button[aria-label^="LFO "]').length === 4 &&
          shadow.querySelector('.channels button[aria-label^="Sidechain · "]')
        )
          mapped.add(slider.param)
        hints.inspect(shadow, slider.param)
        hints.inspect(shadow.querySelector('precise-value')?.shadowRoot, slider.param)
        seen.add(slider.param)
      }
      for (const fader of fields('water-fader')) capture(fader, fader.param)
      for (const field of fields('flow-select')) {
        capture(field, field.field)
        await field.updateComplete
        const select = field.shadowRoot.querySelector('select')
        if (
          !select?.labels.length ||
          !select.getAttribute('aria-description') ||
          select.value !== String(explorer.settings[field.field])
        )
          issues.push(field.field)
        else if (window.schema.includes(field.field)) seen.add(field.field)
        labels.add(field.label)
      }
    }
    /** Open a folder of Explorer and read the controls it draws. */
    async function read(id) {
      const drawn = await window.model.readFolder(explorer, id)
      folder = id
      for (root of drawn) await collect(root)
    }
    await explorer.updateComplete
    const bank = document.createElement('scene-macros')
    bank.settings = bank.base = explorer.settings
    bank.compactSliders = true
    document.body.append(bank)
    await bank.updateComplete
    await collect(bank.shadowRoot)
    // Use a full Music section as well as the opening scene. Macros 11
    // and 12 are absent in scenes without suitable instruments.
    bank.settings = bank.base = window.model.preset(window.model.presets.findIndex(p => p.name === 'The Drowned Forge'))
    await bank.updateComplete
    await collect(bank.shadowRoot)
    bank.remove()
    show({
      ...explorer.settings,
      riverEnabled: true,
      demo: 'Tunnel',
      demoMix: 0.5,
      julia: 0.5,
      orbitLight: 0.4,
      orbitLens: 0.3,
      halation: 0.5,
      bloom: 0.4,
      glitch: 0.3,
      gradeFloor: 0,
      gradeCeiling: 8,
    })
    // Another choice brings these controls out.
    const choices = {
      'World › Power station': { region: 'Power station', citySluice: 0, cityBasin: 0, hallBays: 0, machineCut: 0 },
      'Fluid › Flood memory': { floodEnabled: true, hardFloor: false },
      'Fluid › Pressure & flight': { gasPressure: 100, liquid: 'Water', liquidMix: 0, freeze: 0 },
      'Fluid › Pool & shoreline': { hardFloor: true, checkerBall: 1, checkerFloor: 1 },
      'World › Checkerball & floor': { hardFloor: true, checkerBall: 1, checkerFloor: 1 },
      'Fluid › Upstream river': { riverLinked: false },
    }
    hints.inspect(explorer.shadowRoot)
    await read('~scene')
    // Input and Mixer have dedicated passes below. Visit every registered scene folder.
    for (const [place, pieces] of window.model.folderPieces) {
      const titles = pieces.filter((piece) => piece.place === place && piece.folder)
      for (const id of [place, ...titles.map(({ folder }) => `${place} › ${folder}`)]) {
        // Discover the cooling controls in panel order before trying a
        // pressure that hides them and leaves the boiling controls visible.
        if (id === 'Fluid › Pressure & flight') {
          const prior = explorer.settings
          show({ ...prior, ...choices[id] })
          await read(id)
          show(prior)
          await read(id)
          continue
        }
        await read(id)
        if (!choices[id]) continue
        const prior = explorer.settings
        show({ ...prior, ...choices[id] })
        await read(id)
        show(prior)
      }
    }
    const input = document.createElement('side-chain')
    input.settings = explorer.settings
    const detector = new window.model.Sidechain(
      () => undefined,
      () => input.settings,
    )
    input.addEventListener('get-chain', (e) => e.detail(detector))
    document.body.append(input)
    await input.updateComplete
    await collect(input.shadowRoot)
    for (const field of [
      'chainDepth',
      'chainCompAttack',
      'chainEqDGain',
    ]) {
      await input.reveal(field)
      await collect(input.shadowRoot)
    }
    input.remove()
    const mixer = document.createElement('sound-mixer')
    mixer.showAll = true
    mixer.settings = { ...explorer.settings, audioWander: 10, audioArea: 30 }
    // This pass enumerates every effect, including those absent from the first preset.
    const allEffects = Object.fromEntries(
      ['Master', ...window.model.channelIds].map((track) => [
        track,
        window.model.availableEffects(track),
      ]),
    )
    for (const track of Object.keys(allEffects)) {
      const keys = window.model.deviceKeys(track)
      mixer.settings[keys.audioArea] = 35
      mixer.settings[keys.audioWander] = 3
    }
    mixer.settings.effectChains = allEffects
    document.body.append(mixer)
    await mixer.updateComplete
    const consoleRoot = mixer.shadowRoot
    await collect(consoleRoot)
    for (const strip of consoleRoot.querySelectorAll('.console mix-strip')) {
      const track = strip.track
      strip.shadowRoot.querySelector('.owner').click()
      await mixer.updateComplete
      // A long rack builds one device per frame. Until then a row is only its title.
      while (consoleRoot.querySelector('rack-device[aria-busy=true]')) await new Promise(requestAnimationFrame)
      const first = track === 'TapeA' ? 'Echo' : track === 'TapeB' ? 'ReturnReverb' : 'Source'
      const devices = track === 'Master' ? [...allEffects[track], 'Stereoizer', 'Limiter'] : [first, ...allEffects[track]]
      for (const device of devices) {
        const row = consoleRoot.querySelector('rack-device[data-device="' + device + '"]')
        if (!row || mixer.track !== track) issues.push('Wrong device ' + track + ' ' + device)
        else await collect(row)
        // The tape deck mounts one service section at a time. Open every
        // page on the master, both returns and each channel insert.
        const deck = row?.querySelector('tape-studio')
        if (deck) {
          const toggle = deck.shadowRoot.querySelector('.service-toggle')
          const closed = toggle.getAttribute('aria-expanded') === 'false'
          if (closed) toggle.click()
          await deck.updateComplete
          for (const section of deck.shadowRoot.querySelectorAll('nav[aria-label="Service section"] button')) {
            section.click()
            await deck.updateComplete
            await collect(deck.shadowRoot.querySelector('.service-grid'))
          }
          if (closed) toggle.click()
          await deck.updateComplete
        }
        // The return and each insert keep evolving convolution controls
        // folded until a mode or a search opens them. Inspect without editing.
        const room = row?.querySelector('reverb-device')
        if (room) {
          const hold = device === 'ReturnReverb' ? 'audioIRHold' : window.model.deviceKeys(track).audioIRHold
          room.inspect(hold)
          await room.updateComplete
          await collect(room.shadowRoot)
          room.inspect()
          await room.updateComplete
        }
        if (device === 'SPACEDUB' && row) {
          const space = row.querySelector('space-device')
          space.openSetting(window.model.deviceKeys(track).audioEchoTime)
          await space.updateComplete
          await collect(space.shadowRoot)
          space.openSetting(window.model.deviceKeys(track).audioDubModel)
        }
        if (device === 'Echo' && row) {
          // The second bank shares one set of dials between 16 taps.
          const echo = row.querySelector('echo-device')
          const original = echo.settings
          echo.settings = { ...original, audioReturnEchoMode: 1 }
          await echo.updateComplete
          echo.inspect('audioReturnEchoGrid')
          await echo.updateComplete
          const ruler = echo.shadowRoot.querySelector('tap-ruler')
          await ruler.updateComplete
          for (const stem of ruler.shadowRoot.querySelectorAll('[data-tap]')) {
            stem.click()
            await echo.updateComplete
            await collect(echo.shadowRoot)
          }
          echo.settings = original
          await echo.updateComplete
        }
      }
      const channel = consoleRoot.querySelector('.editor mix-strip[horizontal]')
      if (!channel || channel.track !== track) throw Error('Missing channel strip for ' + track)
      await channel.updateComplete
      await collect(channel.shadowRoot)
      const controls = [...channel.shadowRoot.querySelectorAll('audio-fader')].map((el) =>
        el.shadowRoot.querySelector('input'),
      )
      const tone = channel.shadowRoot.querySelector('strip-tone').shadowRoot
      controls.push(
        ...channel.shadowRoot.querySelectorAll('[data-setting]'),
        ...tone.querySelectorAll('[data-setting]'),
        tone.querySelector('face-picker').shadowRoot.querySelector('[data-setting]'),
      )
      for (const control of controls) {
        control.focus()
        await mixer.updateComplete
        const route = consoleRoot.querySelector('parameter-routes')
        await route.updateComplete
        if (
          route.param === control.dataset.setting &&
          route.shadowRoot.querySelectorAll('.channels button[data-bit]').length === 5
        )
          mapped.add(route.param)
      }
    }
    for (const key of [
      'audioToneBirdsModel',
      'audioToneTapeAHz',
      'audioToneMasterBypass',
      'audioTapeHiss',
      'audioTapeATubePre',
      'audioTapeBBias',
      'audioTapeAMidQ',
      'audioTapeBAirHz',
      'audioMixRingsTapeA',
      'audioLevel',
      'audioEqEGain',
      'audioEqSideHQ',
      'audioEqBypass',
      'audioMixFallsSolo',
      'audioMixBellsAirHz',
      'audioFxMasterBurnDrive', 'audioFxMasterDottedMix', 'audioFxMasterTrailMix',
      'audioImageWidth', 'audioLimiterCeiling',
      'audioReturnEchoFeedback',
      'audioTapeBHeadBypass',
      'audioReturnReverbBypass',
      'audioRoom',
      'audioFxBirdsReverbMix',
      'audioFxBirdsWanderRate',
      'audioFxMasterEchoLeft',
      'audioFxTapeBRoom',
      'audioFxTapeBReverbBypass',
    ]) {
      if (!(await mixer.reveal(key))) issues.push('Jump to ' + key)
    }
    mixer.remove()
    for (const app of window.model.instrumentIds) {
      const view = document.createElement('instrument-view')
      Object.assign(view, { app, standalone: ['campfire', 'dryft', 'foam'].includes(app), settings: explorer.settings, playing: false, audible: false })
      document.body.append(view)
      await view.updateComplete
      await collect(view.shadowRoot)
      // Most instruments keep their mapping on the other side of the panel.
      for (const device of view.shadowRoot.querySelectorAll('*')) {
        const sides = device.shadowRoot?.querySelector('instrument-sides')
        if (!sides) continue
        sides.open = true
        await sides.updateComplete
        await collect(view.shadowRoot)
        sides.open = false
        await sides.updateComplete
      }
      if (app === 'stacks') {
        // The Round slider belongs to Repeat. A scene with the water
        // stopped only shows the button that would start it.
        view.settings = window.model.preset(window.model.presets.findIndex(p => p.name === 'Skógafoss'))
        await view.updateComplete
        const stacks = view.shadowRoot.querySelector('stacks-studio')
        stacks.openSetting('surgeRound')
        await stacks.updateComplete
        await collect(view.shadowRoot)
        if (!locations.surgeRound?.includes('Apps › ' + app)) issues.push('Stacks jump to Round')
      }
      if (app === 'bash') {
        const deck = view.shadowRoot.querySelector('bash-studio')
        deck.openSetting('bashSort')
        await deck.updateComplete
        await collect(deck.shadowRoot)
      }
      if (app === 'field') {
        const tape = view.shadowRoot.querySelector('field-recorder')
        tape.pins = []
        tape.openSetting('audioFieldRigEnable')
        await tape.updateComplete
        const desk = tape.shadowRoot.querySelector('field-mic-desk')
        for (const key of window.model.instruments.field.keys.filter(k => /^audioField(Mic|Rig)/.test(k))) {
          desk.openSetting(key)
          await desk.updateComplete
          const routes = desk.shadowRoot.querySelector('parameter-routes')
          await routes.updateComplete
          if (routes.param === key && routes.shadowRoot.querySelectorAll('button[data-bit]').length === 5) mapped.add(key)
          // The same inspector follows each selected microphone. Visit both pages.
          if (key.endsWith('Model') || key.endsWith('Pan')) await collect(desk.shadowRoot)
        }
      }
      if (app === 'gallium' || app === 'caldera') {
        view.settings = { ...explorer.settings, liquid: 'Water', liquidMix: 100, liquidB: app === 'gallium' ? 'Liquid metal' : 'Magma' }
        await view.updateComplete
        await collect(view.shadowRoot)
      }
      if (app === 'beamz') {
        const beam = view.shadowRoot.querySelector('beamz-studio')
        for (const field of ['fillPower', 'rimPower', 'lampMist', 'tubeMotion']) {
          if (!await beam.reveal(field)) issues.push(`Beamz jump to ${field}`)
          await collect(beam.shadowRoot)
        }
      }
      if (app === 'moonbeamz') {
        const device = view.shadowRoot.querySelector('moonbeamz-studio')
        for (const field of window.model.instruments.moonbeamz.keys) {
          if (!await device.reveal(field)) { issues.push('Moonbeamz jump to ' + field); continue }
          await collect(device.shadowRoot)
          // The strip shows the five mapping keys in place of the trims.
          const map = device.shadowRoot.querySelector('button.map')
          if (map) {
            map.click()
            await device.updateComplete
            await collect(device.shadowRoot)
          }
        }
      }
      if (app === 'dryft') {
        const device = view.shadowRoot.querySelector('dryft-studio')
        const amounts = new Set(window.model.moteLayers.map(layer => layer.amount))
        for (const field of window.model.instruments.dryft.keys) {
          if (!await device.reveal(field)) { issues.push('DRYFT jump to ' + field); continue }
          // The tube opens its layer. Focus its exact value to bring up the sockets.
          if (amounts.has(field)) {
            const gauge = device.shadowRoot.querySelector('brass-regulator[bare]')
            const value = gauge.shadowRoot.querySelector('precise-value')
            value.shadowRoot.querySelector('button').focus()
            await device.updateComplete
          }
          await collect(device.shadowRoot)
        }
      }
      if (app === 'sensor') {
        const sensor = view.shadowRoot.querySelector('sensor-studio')
        for (const field of ['senseFalls', 'senseDrops', 'pictureHue',
          'audioResponse', 'audioWaterTone', 'audioWaterMuteLevel', 'audioWaterMuteTone']) {
          if (!await sensor.reveal(field)) issues.push('Sens0R jump to ' + field)
          await collect(sensor.shadowRoot)
        }
      }
      if (app === 'interface') {
        // The desktop-only effects include line pitch on striped title bars.
        const saved = explorer.settings
        view.settings = { ...saved, ...window.model.palette('Amiga Workbench') }
        show(view.settings)
        await view.updateComplete
        await collect(view.shadowRoot)
        show(saved)
      }
      if (app === 'octopus') {
        const studio = view.shadowRoot.querySelector('octopus-studio')
        const before = studio.settings.octopus
        if (!await window.model.revealSetting(studio, 'octopusInput') || studio.settings.octopus !== before)
          issues.push('Octopus jump to the manual input')
        await collect(view.shadowRoot)
      }
      if (app === 'lfo') {
        const rack = view.shadowRoot.querySelector('lfo-rack')
        view.settings = {
          ...explorer.settings,
          envelopeA: true,
          envelopeB: true,
          envelopeC: true,
          envelopeD: true,
          syncA: true,
          syncB: true,
          syncC: true,
          syncD: true,
        }
        await view.updateComplete
        for (const button of rack.shadowRoot.querySelectorAll('.bank button')) {
          button.click()
          await collect(view.shadowRoot)
          if (button.getAttribute('aria-pressed') !== 'true' || !rack.shadowRoot.querySelector('.env svg'))
            issues.push('LFO ' + rack.channel)
          const chance = 'chance' + rack.channel
          if (!await rack.reveal(chance)) issues.push('LFO jump to ' + chance)
          await collect(rack.shadowRoot)
        }
      }
      if (app === 'chroma' || app === 'grip') {
        const device = view.shadowRoot.querySelector('chroma-flow, grip-hand')
        const tabs = device.shadowRoot.querySelector('studio-tabs')
        await tabs.updateComplete
        for (const tab of tabs.shadowRoot.querySelectorAll('[role="tab"]')) {
          tab.click()
          await device.updateComplete
          await collect(view.shadowRoot)
        }
      }
      if (app === 'designer') {
        const device = view.shadowRoot.querySelector('waterfall-designer')
        for (const tab of device.shadowRoot.querySelectorAll('[role="tab"]')) {
          tab.click()
          await device.updateComplete
          await collect(view.shadowRoot)
          for (const dial of device.shadowRoot.querySelectorAll('designer-dial')) {
            await dial.updateComplete
            const control = dial.shadowRoot.querySelector('input')
            control.focus({ preventScroll: true })
            await device.updateComplete
            const routes = device.shadowRoot.querySelector('parameter-routes')
            await routes.updateComplete
            if (
              routes.param === control.dataset.setting &&
              routes.shadowRoot.querySelectorAll('button[data-bit]').length === 5
            ) {
              mapped.add(routes.param)
            }
          }
        }
      }
      if (app === 'boulder') {
        // The scene inspected here has a river, where no boulder can stand.
        view.settings = { ...explorer.settings, riverEnabled: false }
        await view.updateComplete
        const studio = view.shadowRoot.querySelector('boulder-studio')
        await studio.updateComplete
        const shelf = studio.shadowRoot.querySelector('boulder-shelf')
        await shelf.updateComplete
        capture(shelf.shadowRoot.querySelector('[data-setting]'), 'rocks')
      }
      if (app === 'ripplez') {
        const { shadowRoot } = view.shadowRoot.querySelector('ripplez-studio')
        // The menu must show the rings without connecting a second pool monitor.
        if (shadowRoot.querySelector('pool-basin') || !shadowRoot.querySelector('img.puddle'))
          issues.push('RiPPLEZ preview needs its own still puddle')
        // Ripple strength scales every wave, so at zero nothing else looks alive.
        view.settings = { ...explorer.settings, ripple: 0 }
        await view.updateComplete
        await shadowRoot.host.updateComplete
        const alive = [...shadowRoot.querySelectorAll('.modules flow-slider')].filter(dial => !dial.closest('[data-idle]')).map(dial => dial.param)
        if (alive.join() !== 'ripple') issues.push('RiPPLEZ at zero strength keeps ' + alive)
        // An LFO can raise it from zero.
        view.settings = { ...view.settings, routes: { ripple: 1 }, swell: 1, rippleFoam: 1,
          region: 'Lake cliff', hardFloor: false, hallBypass: true, resortEnabled: false, cityBasin: 0, citySluice: 0, machineCut: 0 }
        await view.updateComplete
        await shadowRoot.host.updateComplete
        if (shadowRoot.querySelector('.modules [data-idle]')) issues.push('RiPPLEZ under an LFO is dimmed')
      }
      if (app === 'spheres') {
        const device = view.shadowRoot.querySelector('spheres-studio')
        for (const field of window.model.instruments.spheres.keys) {
          if (!await device.reveal(field)) issues.push('Spheres jump to ' + field)
          await collect(device.shadowRoot)
        }
      }
      if (app === 'shroomz') {
        const device = view.shadowRoot.querySelector('shroomz-studio')
        for (const line of device.shadowRoot.querySelectorAll('nav button')) {
          line.click()
          await device.updateComplete
          await collect(view.shadowRoot)
        }
      }
      if (app === 'altar') {
        // Search can inspect a slab while a different altar is in the scene.
        const altar = view.shadowRoot.querySelector('altar-studio')
        for (const key of window.model.instruments.altar.keys.filter(key => key.startsWith('slab'))) {
          altar.openSetting(key)
          await altar.updateComplete
          if (!altar.shadowRoot.querySelector('[data-param="' + key + '"]')) issues.push('ALT4R jump to ' + key)
          if (!locations[key]) await collect(view.shadowRoot)
        }
      }
      if (app === 'whitewater' || app === 'wrlds' || app === 'farbank') {
        // These show their settings a page at a time, and WHITEWATER lays
        // itself out by its size, a frame after it opens.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        const device = view.shadowRoot.querySelector(app + '-studio')
        for (const field of window.model.instruments[app].keys) {
          if (!await device.reveal(field)) issues.push(app + ' jump to ' + field)
          await collect(device.shadowRoot)
        }
      }
      if (app === 'panford') {
        // One line maps whichever setting was opened last.
        const bass = view.shadowRoot.querySelector('pan-ford-studio')
        for (const key of window.model.instruments.panford.keys) {
          bass.openSetting(key)
          await bass.updateComplete
          await collect(bass.shadowRoot)
        }
      }
      if (app === 'orrery') {
        const device = view.shadowRoot.querySelector('orrery-studio')
        const active = () => {
          let node = document.activeElement
          while (node.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
          return node
        }
        // Each value stands alone in the console and brings its own mapping.
        for (const [orreryEnabled, orreryPhaseLock] of [[false, true], [true, true], [true, false]]) {
          view.settings = { ...explorer.settings, orreryEnabled, orreryPhaseLock }
          await view.updateComplete
          await device.updateComplete
          for (const key of window.model.instruments.orrery.keys) {
            if (!await device.reveal(key)) { issues.push('Orrery jump to ' + key); continue }
            await collect(view.shadowRoot)
            const entry = active()
            if (!entry.getRootNode().host.matches('drag-value')) continue
            entry.click()
            await device.updateComplete
            const row = device.shadowRoot.querySelector('parameter-routes')
            await row?.updateComplete
            if (row?.shadowRoot.querySelectorAll('button[data-bit]').length === 5) mapped.add(row.param)
          }
        }
      }
      if (app === 'skybox') {
        const saved = explorer.settings
        for (const backdrop of ['Matrix rain', 'Red eclipse', 'Sunset clouds']) {
          view.settings = {
            ...explorer.settings,
            backdrop,
            orreryEnabled: false,
            sunlight: 1,
            aerialHaze: 1,
            hazeClouds: 1,
            codeGlow: 1,
            codeDensity: 1,
            sundogs: 1,
            galaxyGain: 1,
          }
          show(view.settings)
          await view.updateComplete
          await collect(view.shadowRoot)
        }
        show(saved)
      }
      if (app === 'liquid') {
        // Rainbow film is local to an open oil inlet.
        const saved = explorer.settings
        view.settings = { ...saved, liquid: 'Oil', liquidB: 'Water', liquidMix: 35, mixPattern: .9 }
        show(view.settings)
        await view.updateComplete
        await collect(view.shadowRoot)
        show(saved)
      }
      if (app === 'philter') {
        // Format controls appear once a video format is selected.
        view.settings = { ...explorer.settings, look: 'Photorealistic', filter: 'CRT' }
        await view.updateComplete
        await collect(view.shadowRoot)
      }
      if (app === 'textures') {
        // Capture mode-specific controls in their owning window.
        const saved = explorer.settings
        const editor = view.shadowRoot.querySelector('texture-studio')
        const modes = editor.shadowRoot.querySelector('face-picker').options.map(mode => mode.id)
        for (const look of modes) {
          view.settings = { ...saved, look }
          show(view.settings)
          await view.updateComplete
          await collect(view.shadowRoot)
        }
        show(saved)
      }
      view.remove()
    }
    for (const mode of ['through', 'zones']) {
      const sends = document.createElement('zone-sends')
      Object.assign(sends, { mode, settings: explorer.settings })
      document.body.append(sends)
      await sends.updateComplete
      await collect(sends.shadowRoot)
      sends.remove()
    }
    const grade = document.createElement('color-console')
    // Exercise conditional editors with their own sources present, then
    // test inactive-state guidance separately in color-browser.
    grade.settings = grade.base = {
      ...explorer.settings,
      gradeMix: 95,
      neutralTint: 12,
      eqMix: 60,
      toneMix: 45,
      paletteAmount: 60,
      paletteIndexed: 47,
      ...Object.fromEntries(window.model.bands.map((n) => ['eq' + n + 'Shift', 8])),
    }
    document.body.append(grade)
    const { bands, zones, stops, gradeKeys } = window.model
    async function collectColor(changes) {
      Object.assign(grade, changes)
      await grade.updateComplete
      await collect(grade.shadowRoot)
    }
    for (const tint of window.model.colorTargets) await collectColor({ page: 'Tints', tint })
    for (const band of bands) await collectColor({ page: 'Color EQ', band })
    await collectColor({ neutral: true })
    for (const stop of stops) await collectColor({ page: 'Palette', stop })
    for (const zone of zones) await collectColor({ page: 'Materials', zone })
    await collectColor({ page: 'Tone' })
    for (const key of window.model.effectKeys) {
      if (window.model.legacyControlKey(key)) continue
      if (!locations[key]) issues.push('Missing local effect path for ' + key)
      if (await grade.reveal(key)) issues.push('Global color claimed effect ' + key)
    }
    for (const key of gradeKeys) {
      if (window.model.legacyControlKey(key)) {
        if (locations[key] || (await grade.reveal(key))) issues.push('Obsolete Color control ' + key)
        continue
      }
      if (!locations[key]) issues.push('Missing Color path for ' + key)
      if (!(await grade.reveal(key))) issues.push('Jump to ' + key)
    }
    grade.remove()
    for (const [id, patch] of [
      ['Fluid', { liquid: 'Magma' }],
      ['Fluid', { liquid: 'Kool-Aid' }],
      ['World', { space: 'Vortex' }],
      ['Render', { filter: 'BBS ANSI', hdr: true }],
    ]) {
      show({ ...explorer.settings, ...patch })
      await read(id)
    }
    return {
      issues,
      locations, appPaths,
      hints: hints.report(),
      missing: window.schema.filter((key) => !seen.has(key)),
      missingRoutes: window.mappable.filter((key) => !mapped.has(key)),
      seen: seen.size,
      mapped: mapped.size,
      labels: labels.size,
    }
  })
  const { issues, hints, missing, missingRoutes } = result
  assert.deepEqual({ issues, empty: hints.empty, missing, missingRoutes }, {
    issues: [], empty: [], missing: [], missingRoutes: [],
  })
  const chooser = (label) => page.locator('settings-explorer .settings').getByLabel(label, { exact: true })
  // Enter Explorer from outside its shadow root for the delegated focus hint.
  await page.mouse.click(900, 20)
  assert.equal(await chooser('Texture mode').count(), 0)
  await chooser('Shading view').scrollIntoViewIfNeeded()
  await chooser('Shading view').focus()
  const help = page.getByRole('tooltip')
  await help.waitFor({ timeout: 2500 })
  assert.equal(await help.innerText(), await chooser('Shading view').getAttribute('aria-description'))
  await chooser('Shading view').press('Escape')
  await help.waitFor({ state: 'hidden', timeout: 1000 })
  // The display formats live in Apps → PHiLTER. That device's
  // tests cover JPEG and the other format selections and their hints.
  assert.equal(await chooser('Filter').count(), 0)
  await page.evaluate(() => {
    const view = document.createElement('instrument-view')
    const source = document.querySelector('settings-explorer')
    Object.assign(view, { app: 'interface', settings: source.settings, playing: false, audible: false })
    view.addEventListener('tune', (e) => {
      view.settings = window.model.applyPatch(view.settings, e.detail)
      window.model.show(source, view.settings)
    })
    document.body.append(view)
  })
  await page.locator('instrument-view').getByLabel('Text mode', { exact: true }).selectOption('PlayStation')
  await page.locator('instrument-view').getByLabel('Window theme', { exact: true }).selectOption('Aero glass')
  await page.evaluate(() => document.querySelector('instrument-view')?.remove())
  await open('Motion')
  assert.equal(await folders.getByRole('button', { name: /GR1PH4ND/ }).count(), 0)
  await open('Fluid')
  assert.equal(await folders.getByRole('button', { name: /Chroma Flow|Liquid Love|Walker House/ }).count(), 0)
  await open('Render')
  assert.equal(await folders.getByRole('button', { name: 'Glitch & bash' }).count(), 0)
  assert.equal(await folders.getByRole('button', { name: 'Bash image' }).count(), 0)
  await (await import('./settings-elements.mjs')).checkSettingsElements(page)
})

const equations = bench(async (page) => {
  const bg = (await readFile('packages/waterfall-core/public/preview.webp')).toString('base64')
  await page.addStyleTag({
    content: `body{margin:0;--tint:194 44%;--aqua:#62eed8;--blur:21px;--radius:15px;--opacity:.76;--sheen:.14;--rim:.19;background:#123 url(data:image/webp;base64,${bg}) center/cover fixed}
      live-math{display:block;margin:12px;width:min(354px,100vw - 24px);height:min(640px,100dvh - 210px)}`,
  })
  await page.evaluate(() => {
    const panel = document.createElement('live-math')
    const base = {
      ...window.model.defaults,
      routes: { flow: 1 },
      tension: 1,
      shapeA: 'Sine',
      rateA: 1,
      phaseA: 0,
      depthA: 100,
    }
    Object.assign(panel, { settings: base, base, paused: true, time: 9.999, particles: 10, skips: 1 })
    document.body.replaceChildren(panel)
  })
  const chooser = (label) => page.getByLabel(label, { exact: true })
  const math = page.locator('live-math')
  const tab = (name) => math.getByRole('tab', { name, exact: true })
  assert.equal(await math.locator('dt').count(), 6)
  assert.equal(await math.getByRole('tab').count(), 14)
  await math.screenshot({ path: '.cache/math.png' })
  const sampled = await math.evaluate(async (panel) => {
    const root = panel.shadowRoot
    const sample = () => [
      root.querySelector('header b').textContent,
      root.querySelector('live-plot').shadowRoot.querySelector('canvas').toDataURL(),
    ]
    // A figure draws once it is known to be in sight.
    const drawn = async () => {
      await panel.updateComplete
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    }
    await drawn()
    const initial = sample()
    panel.paused = false
    panel.base = { ...panel.base }
    panel.time = 10
    await drawn()
    const edited = sample()
    panel.time = 10.01
    await drawn()
    const playing = sample()
    panel.paused = true
    await drawn()
    return { initial, edited, playing, paused: sample() }
  })
  assert.notEqual(sampled.initial[0], sampled.edited[0])
  assert.equal(sampled.edited[0], sampled.playing[0])
  assert.notEqual(sampled.edited[1], sampled.playing[1])
  assert.notEqual(sampled.playing[0], sampled.paused[0])
  const topics = await page.evaluate(() => window.model.topics)
  let count = 0
  for (const name of topics) {
    await tab(name).click()
    assert.equal(await math.locator('[aria-selected=true]').count(), 1)
    assert.equal(await tab(name).getAttribute('aria-selected'), 'true')
    const expected = await page.evaluate(
      (key) => window.model.equations(window.model.defaults, 0)[key].map((r) => r.label),
      name,
    )
    assert.deepEqual(await math.locator('dt').allTextContents(), expected)
    count += expected.length
  }
  assert.ok(count >= 136, 'Keep the full equation catalogue available')
  const geometry = async (name) => {
    await tab(name).click()
    return math.evaluate(async (panel) => {
      const root = panel.shadowRoot
      const pane = root.querySelector('[role=tabpanel]')
      pane.scrollTop = 125
      const positions = [],
        readings = []
      for (const time of [9.75, 9.999, 10, 10.001, 10.25, 10.5, 10.75]) {
        panel.settings = window.model.modulate(panel.base, time)
        panel.time = time
        await panel.updateComplete
        readings.push(root.querySelector('dl').textContent)
        positions.push([
          pane.scrollTop,
          ...Array.from(root.querySelectorAll('dt,.formula,header b,.reading span'), (node) => {
            const { x, y, width, height } = node.getBoundingClientRect()
            return [x, y, width, height]
          }),
        ])
      }
      return { positions, readings }
    })
  }
  for (const name of ['Modulation', 'Waterfall']) {
    const { positions, readings } = await geometry(name)
    assert.ok(new Set(readings).size >= 3)
    for (const frames of positions) assert.deepEqual(frames, positions[0])
    if (name === 'Waterfall') assert.ok(positions[0][0] > 0)
  }
  await math.evaluate((panel) => {
    window.tuned = []
    panel.addEventListener('tune', (event) => window.tuned.push(event.detail))
  })
  const tuned = () => page.evaluate(() => window.tuned.splice(0))
  /** The middle of a figure's canvas, once it is scrolled into view. */
  const middle = async (topic, id) => {
    await tab(topic).click()
    const canvas = math.locator('live-plot canvas').nth(id)
    await canvas.scrollIntoViewIfNeeded()
    const box = await canvas.boundingBox()
    return { canvas, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const touch = await page.context().newCDPSession(page)
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  /** A finger that moves up step by step, until the browser scrolls with it. */
  const swipe = async (x, y) => {
    const finger = (type, up) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - up }] })
    await finger('touchStart', 0)
    for (let up = 5; up <= 90; up += 5) {
      await finger('touchMove', up)
      await page.waitForTimeout(16)
    }
    await finger('touchEnd', 90)
  }
  for (const topic of ['Waves', 'Combustion']) {
    const { canvas, x, y } = await middle(topic, 0)
    await page.mouse.click(x, y)
    await touch.send('Input.synthesizeTapGesture', { x, y, gestureSourceType: 'touch' })
    assert.deepEqual(await tuned(), [], topic + ': a press or a tap changes nothing')
    await swipe(x, y)
    await page.waitForFunction(() => document.querySelector('live-math').shadowRoot.querySelector('[role=tabpanel]').scrollTop > 40)
    assert.deepEqual(await tuned(), [], topic + ': a swipe that scrolls changes nothing')
    await math.getByRole('tabpanel').evaluate((pane) => { pane.scrollTop = 0 })
    const start = await math.evaluate((panel) => ({ phase: panel.base.phase, warmth: panel.base.warmth }))
    const key = topic === 'Waves' ? 'phase' : 'warmth'
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 60, y, { steps: 6 })
    assert.notEqual((await tuned()).at(-1)[key], start[key], topic + ' follows a drag')
    await canvas.dispatchEvent('pointercancel', { pointerId: 1, isPrimary: true })
    assert.deepEqual(await tuned(), [{ [key]: start[key] }], topic + ': a drag that is taken away puts the value back')
    await page.mouse.up()
    assert.deepEqual(await tuned(), [])
  }
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  const map = await middle('Space', 1)
  await page.mouse.click(map.x, map.y)
  assert.deepEqual((await tuned()).map((patch) => Object.keys(patch)), [['juliaX', 'juliaY']], 'A press on the map chooses a point')
  await tab('Waterfall').click()
  await tab('Waterfall').press('Home')
  await tab('Overview').press('ArrowRight')
  assert.equal(await tab('Waves').getAttribute('aria-selected'), 'true')
  await math.getByText('0.00008', { exact: true }).waitFor()
  await math.locator('summary').click()
  assert.equal(await math.locator('flow-slider').count(), 7)
  await math.locator('summary').click()
  await math.screenshot({ path: '.cache/waves.png' })
  // A saved wide view keeps three topics to a row where there is no room for it.
  await math.evaluate((panel) => { panel.wide = true })
  for (const [width, across, below] of [[1200, 7, 'Combustion'], [811, 7, 'Combustion'], [810, 3, 'Optics'], [768, 3, 'Optics']]) {
    await page.setViewportSize({ width, height: 1024 })
    assert.equal(await math.getByRole('tablist').evaluate((nav) => getComputedStyle(nav).gridTemplateColumns.split(' ').length), across, `${width} px`)
    await tab('Waves').click()
    await tab('Waves').press('Home')
    await tab('Overview').press('ArrowDown')
    assert.equal(await tab(below).getAttribute('aria-selected'), 'true', `${width} px`)
  }
  await math.evaluate((panel) => { panel.wide = false })
  await tab('Waves').click()
  await page.setViewportSize({ width: 320, height: 600 })
  await tab('Waves').press('End')
  assert.ok(await tab('Modulation').evaluate((b) => b.getBoundingClientRect().right <= innerWidth))
  assert.ok(await math.getByRole('tabpanel').evaluate((p) => p.scrollWidth <= p.clientWidth))
  for (const name of ['Combustion', 'Heat & ice']) {
    await tab(name).click()
    assert.ok(await math.getByRole('tabpanel').evaluate((p) => p.scrollWidth <= p.clientWidth), name)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  // This isolated HTTPS origin has real CacheStorage. Seed the opening in
  // one cache instance and ask the gallery to restore it with another.
  // tests/pictures.mjs checks the actual WebGPU pixels separately.
  await page.evaluate(async () => {
    const { PictureCache, ScenePictures } = window.model
    const canvas = document.createElement('canvas')
    canvas.width = 260
    canvas.height = 148
    const context = canvas.getContext('2d')
    const draw = (index) => {
      context.fillStyle = `hsl(${index * 173}deg 30% 24%)`
      context.fillRect(0, 0, 260, 148)
      context.fillStyle = 'white'
      context.fillText(String(index), 8, 15)
      return new Promise((resolve) => canvas.toBlob(resolve, 'image/webp'))
    }
    await new PictureCache('current').save(0, await draw(0))
    if (await new PictureCache('other').load(0)) throw Error('Stale picture after an update')
    const queue = new ScenePictures(new PictureCache('current'))
    window.pictureRequests = []
    window.pictureDraws = []
    queue.start(
      (index) => {
        window.pictureDraws.push(index)
        return draw(index)
      },
      () => true,
    )
    document.addEventListener('scene-picture', ({ detail }) => {
      if (!detail.memoryOnly) window.pictureRequests.push(detail.index)
      queue.request(detail)
    })
    const browser = document.createElement('preset-browser')
    window.cardsMade = 0
    const { card } = browser
    browser.card = function (scene) {
      window.cardsMade++
      return card.call(this, scene)
    }
    document.body.replaceChildren(browser)
    // The cards around the current scene come first. The others hold their
    // place, so the list never changes its length.
    await browser.updateComplete
    const list = browser.shadowRoot.querySelector('article')
    window.firstCards = [browser.shadowRoot.querySelectorAll('.card').length, list.scrollHeight]
  })
  const library = page.locator('preset-browser')
  const cards = library.locator('.card')
  await page.waitForFunction(
    () => document.querySelector('preset-browser').shadowRoot.querySelectorAll('.card').length === window.model.presets.length)
  assert.equal(await page.evaluate(() => window.cardsMade), await cards.count(), 'each card is made once')
  const [firstCards, firstHeight] = await page.evaluate(() => window.firstCards)
  assert.ok(firstCards >= 30 && firstCards < 200, `${firstCards} cards at first`)
  assert.ok(Math.abs((await library.locator('article').evaluate((a) => a.scrollHeight)) - firstHeight) < 2)
  assert.equal(await library.locator('.grid[data-later]').count(), 0)
  const totalGroups = await page.evaluate(
    () => new Set(window.model.presets.map((x) => window.model.category(x.name))).size,
  )
  assert.equal(await library.locator('h3').count(), totalGroups)
  assert.equal(await library.locator('h3').filter({ hasText: 'Living water' }).count(), 1)
  assert.ok((await library.locator('section').boundingBox()).width >= 1300)
  const requested = library.locator('.card[aria-pressed=true] scene-thumb img')
  await requested.waitFor()
  assert.ok(
    await requested.evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth === 260
    }),
  )
  await cards.nth(2).locator('scene-thumb img').waitFor()
  assert.ok(await page.evaluate(() => !window.pictureDraws.includes(0)))
  assert.ok(await page.evaluate(() => window.pictureRequests.length < window.model.presets.length / 2))
  await page.screenshot({ path: '.cache/library.png' })
  await library.evaluate(async () => {
    // Enter takes the first scene, and a cleared search shows the top of the
    // list, before the cards there have had their turn.
    const open = async () => {
      const library = document.createElement('preset-browser')
      library.index = 122
      document.querySelector('preset-browser').replaceWith(library)
      await library.updateComplete
      if (!library.shadowRoot.querySelector('.grid').dataset.later) throw Error('The first cards are there already')
      return library
    }
    const early = await open()
    const chosen = new Promise((done) => early.addEventListener('choose', done, { once: true }))
    early.shadowRoot.querySelector('input[type=search]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    if ((await chosen).detail !== 0) throw Error('Enter took another scene')
    const cleared = await open()
    cleared.filter(cleared.group, 'lunar')
    await cleared.updateComplete
    cleared.filter(cleared.group, '')
    while (!(await cleared.updateComplete)) continue
    if (cleared.shadowRoot.querySelector('.grid').dataset.later) throw Error('Empty space after a search')
    const replacement = document.createElement('preset-browser')
    replacement.index = 122
    cleared.replaceWith(replacement)
    await replacement.updateComplete
    // Someone can drag the scrollbar further than the cards reach.
    const list = replacement.shadowRoot.querySelector('article')
    const { scrollTop } = list
    list.scrollTop = list.scrollHeight
    list.dispatchEvent(new Event('scroll'))
    await replacement.updateComplete
    const last = [...list.querySelectorAll('.tile')].at(-1).getBoundingClientRect()
    if (last.top > list.getBoundingClientRect().bottom || [...list.querySelectorAll('.grid')].at(-1).dataset.later) throw Error('Empty space at the end of the library')
    list.scrollTop = scrollTop
  })
  const active = library.locator('.card[aria-pressed="true"]')
  const rect = await active.boundingBox(),
    list = await library.locator('article').boundingBox()
  assert.ok(rect.y >= list.y && rect.y + rect.height <= list.y + list.height)
  const search = chooser('Search presets')
  const tags = library.getByRole('group', { name: 'Quick tags' })
  const extra = tags.locator('.more')
  const facets = library.locator('tag-filters')
  assert.equal(await facets.count(), 0)
  await library.evaluate((el) => {
    window.browseActions = []
    for (const action of ['choose', 'mix-with', 'morph'])
      el.addEventListener(action, () => window.browseActions.push(action))
  })
  const selected = library.locator('.tile[data-scene="122"]')
  await selected.hover()
  const position = await library.locator('article').evaluate((a) => a.scrollTop)
  await selected.locator('.favorite').click()
  assert.equal(await selected.locator('.favorite').getAttribute('aria-pressed'), 'true')
  await selected.locator('.similar').click()
  assert.ok((await library.locator('h3').textContent()).includes('Similar to'))
  assert.equal(await cards.count(), 24)
  assert.equal(await selected.count(), 0)
  await library.locator('.back').click()
  assert.ok(Math.abs((await library.locator('article').evaluate((a) => a.scrollTop)) - position) < 2)
  assert.equal(await selected.locator('.favorite').getAttribute('aria-pressed'), 'true')
  await tags.locator('.saved').click()
  assert.equal(await cards.count(), 1)
  await selected.hover()
  await selected.locator('.favorite').click()
  assert.equal(await cards.count(), 0)
  await library.getByText('Show all scenes').click()
  assert.equal(await tags.locator('.saved').getAttribute('aria-pressed'), 'false')
  await (await import('./scene-ratings-device.mjs')).checkRatings(page, library)
  await extra.click()
  await facets.getByRole('tab', { name: 'Character' }).press('ArrowRight')
  assert.equal(await facets.getByRole('tab', { name: 'Material' }).getAttribute('aria-selected'), 'true')
  await facets.locator('[data-key="#spheres"]').click()
  const spheres = await cards.count()
  assert.ok(spheres >= 8)
  await facets.locator('[data-key="#mercury"]').click()
  assert.ok((await cards.count()) > spheres)
  await cards.first().locator('scene-thumb img').waitFor()
  await cards.first().hover()
  await page.screenshot({ path: '.cache/library-facets.png' })
  const narrowed = await cards.locator('strong').allTextContents()
  await extra.click()
  assert.equal(await facets.count(), 0)
  assert.deepEqual(await cards.locator('strong').allTextContents(), narrowed)
  await tags.getByRole('button', { name: 'Remove Mercury filter' }).click()
  assert.equal(await cards.count(), spheres)
  await extra.click()
  await facets.locator('.clear').click()
  await extra.click()
  assert.deepEqual(await page.evaluate(() => window.browseActions), [])
  const night = tags.getByRole('button', { name: 'Filter by night' })
  await search.fill('rain')
  const rainCount = await cards.count()
  await night.press('Enter')
  assert.equal(await search.inputValue(), 'rain #night')
  assert.equal(await night.getAttribute('aria-pressed'), 'true')
  assert.ok((await cards.count()) > 0 && (await cards.count()) < rainCount)
  await night.click()
  assert.equal(await search.inputValue(), 'rain')
  assert.equal(await cards.count(), rainCount)
  await search.fill('Ember Grotto')
  await library
    .getByRole('group', { name: 'Scene tags' })
    .getByRole('button', { name: 'Filter by blue hour' })
    .click()
  assert.equal(await search.inputValue(), 'Ember Grotto #blue-hour')
  assert.equal(await cards.count(), 1)
  await search.press('ArrowDown')
  assert.ok(await cards.first().evaluate((el) => el.matches(':focus')))
  for (const [alias, category] of [
    ['Boards of Canada', 'Committees of Manitoba'],
    ['Bastion', 'The Orchard Above the Storm'],
    ['Hotline Miami', 'Hotline Broward County'],
  ]) {
    await search.fill(alias)
    assert.equal(await cards.count(), 8)
    assert.equal(await library.locator('h3').filter({ hasText: category }).count(), 1)
  }
  for (const [style, names] of [
    ['#water-wheel', ['The Mill Without a Key', 'The Drowned Forge']],
    ['Julia', ['A Vein of Glass', 'The Copper Seahorse']],
    ['Portland', ['Multnomah Falls', 'Latourell Falls']],
    ['Takato Yamamoto', ['The Lacquer Garden']],
    ['H. R. Giger', ['The Singing Spine']],
    ['VRML', ['Annex D', 'Temple of the Glowing Orb']],
    ['PlayStation', ['Memory Card Sea', 'The Drowned Arcade']],
    [
      'Elden Ring',
      [
        'Tithe of Gold',
        'The Mercurial Well',
        'The Blue Inheritance',
        'A Crown for the Deep',
      ],
    ],
  ]) {
    await search.fill(style)
    const results = await cards.locator('strong').allTextContents()
    for (const name of names) assert.ok(results.includes(name), 'Search for ' + style + ' missed ' + name)
  }
  await chooser('Preset category').selectOption('Space')
  assert.equal(await cards.count(), 0)
  await library.getByText('Show all scenes').click()
  await search.fill('lunar falls')
  assert.equal(await cards.count(), 1)
  await library.evaluate((el) => el.addEventListener('choose', (e) => (window.chosen = e.detail)))
  await library.evaluate((el) => {
    window.morphClicks = 0
    el.addEventListener('morph', (e) => {
      window.morphClicks++
      window.target = e.detail
    })
  })
  await library.getByRole('button', { name: 'Morph to Lunar Falls' }).click()
  assert.equal(await page.evaluate(() => window.model.presets[window.target].name), 'Lunar Falls')
  await library.evaluate((el) => el.addEventListener('quick-morph', (e) => (window.quickResult = e.detail)))
  const morphButton = library.getByRole('button', { name: 'Morph to Lunar Falls' })
  const quick = library.getByRole('dialog', { name: 'Quick morph' })
  await morphButton.hover()
  await page.mouse.down()
  await quick.waitFor({ timeout: 3000 })
  await page.mouse.up()
  assert.equal(await quick.isVisible(), true)
  assert.equal(await page.evaluate(() => window.morphClicks), 1)
  const morphBank = quick.getByLabel('Quick morph preset', { exact: true })
  await morphBank.selectOption({ label: 'Liquid light' })
  assert.equal(await quick.getByLabel('Water reveal', { exact: true }).inputValue(), '85')
  assert.equal(await quick.getByLabel('Edge light', { exact: true }).inputValue(), '56')
  assert.equal(await quick.locator('morpheus-device').count(), 0)
  assert.equal(await quick.getByLabel('Morph shape preset', { exact: true }).count(), 0)
  await morphBank.selectOption({ label: 'Prism rush' })
  assert.equal(await quick.getByLabel('Prism spread', { exact: true }).inputValue(), '80')
  await morphBank.selectOption({ label: 'Whirlpool' })
  assert.equal(await quick.getByLabel('Prism spread', { exact: true }).inputValue(), '0')
  assert.equal(await quick.getByLabel('Water reveal', { exact: true }).inputValue(), '0')
  assert.equal(await quick.getByLabel('Edge light', { exact: true }).inputValue(), '0')
  await quick.getByLabel('Warp').press('End')
  await quick.getByRole('button', { name: /Start morph/ }).click()
  const quickResult = await page.evaluate(() => window.quickResult)
  assert.equal(quickResult.index, await page.evaluate(() => window.target))
  assert.equal(quickResult.options.warp, 100)
  assert.equal(quickResult.options.swirl, -85)
  await morphButton.press('ArrowDown')
  await quick.waitFor()
  await page.keyboard.press('Escape')
  await quick.waitFor({ state: 'hidden' })
  await cards.first().click()
  assert.equal(await page.evaluate(() => window.model.presets[window.chosen].name), 'Lunar Falls')
  await library.evaluate((el) => {
    window.mixes = []
    el.addEventListener('mix-with', ({ detail }) => window.mixes.push(detail))
  })
  await library.locator('.actions .mix span').click()
  await library.locator('footer .mix').click()
  assert.ok(
    await page.evaluate(() => window.mixes.length === 2 && window.mixes.every((i) => i === window.chosen)),
  )
  await library.evaluate((el) => {
    window.chosen = -1
    el.endpoint = 'B'
  })
  await library.locator('footer').getByRole('button', { name: 'Use Lunar Falls as scene B' }).click()
  assert.equal(await page.evaluate(() => window.model.presets[window.chosen].name), 'Lunar Falls')
  await library.evaluate((el) => {
    el.endpoint = undefined
  })
  await search.fill('')
  for (const [width, height] of [
    [1024, 700],
    [844, 390],
    [704, 800],
    [390, 844],
    [320, 560],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await library.evaluate((el) =>
        Array.from(el.shadowRoot.querySelectorAll('section,header,article,.caption')).every(
          (node) => node.scrollWidth <= node.clientWidth + 1,
        ),
      ),
      String(width),
    )
    assert.ok((await search.boundingBox()).width >= 90, 'Search input width at ' + width)
    if (width === 390) await page.screenshot({ path: '.cache/library-mobile.png' })
    await extra.click()
    await facets.getByRole('tab', { name: 'Sound' }).click()
    assert.ok((await library.locator('article').boundingBox()).height > 96, `grid at ${width}×${height}`)
    assert.ok(
      await library.evaluate(
        (el) =>
          el.shadowRoot.querySelector('section').scrollWidth <=
          el.shadowRoot.querySelector('section').clientWidth + 1,
      ),
    )
    if (width === 390) await page.screenshot({ path: '.cache/library-mobile-facets.png' })
    await extra.click()
  }
  await page.setViewportSize({ width: 1200, height: 800 })
  // Switching between detail, live tile and hover must release the previous
  // preview. Use the same public callback as the app.
  await library.evaluate((el) => {
    const count = { current: 0, peak: 0, starts: 0 }
    window.livePreviews = count
    el.preview = (canvas) => {
      count.starts++
      count.peak = Math.max(count.peak, ++count.current)
      canvas.dataset.time = '1.0'
      return () => --count.current
    }
  })
  const live = library.locator('.frame canvas[data-time]')
  await live.waitFor()
  await library.getByRole('button', { name: 'Live tiles' }).click()
  await library.locator('article canvas[data-time]').waitFor()
  await search.fill('lunar falls')
  await cards.first().hover()
  await live.waitFor()
  const starts = await page.evaluate(() => window.livePreviews.starts)
  for (const target of ['Favorite Lunar Falls', 'Morph to Lunar Falls']) {
    await library.getByRole('button', { name: target, exact: true }).hover()
    assert.ok(await live.isVisible(), 'Moving within the tile should preserve the live scene')
  }
  assert.equal(await page.evaluate(() => window.livePreviews.starts), starts)
  await library.evaluate((el) => el.remove())
  const previews = await page.evaluate(() => window.livePreviews)
  assert.equal(previews.peak, 1)
  assert.equal(previews.current, 0)
  assert.ok(previews.starts >= 3)
  await page.evaluate(() => {
    const library = document.createElement('tour-library')
    library.addEventListener('edit-tour', ({detail}) => {
      const editor = document.createElement('tour-editor')
      editor.settings = window.model.defaults
      editor.open(detail)
      library.replaceWith(editor)
    })
    document.body.replaceChildren(library)
  })
  const slides = page.locator('tour-library, tour-editor')
  assert.equal(await slides.getByText(/^(?:Showcase|Slideshow)$/).count(), 0)
  const picker = slides.locator('tour-picker')
  const afterDark = picker.getByRole('option', { name: 'After dark', exact: true })
  const edit = slides.getByRole('button', { name: 'Edit tour', exact: true })
  assert.equal(await slides.locator('tour-editor').count(), 0)
  assert.equal(await slides.locator('tour-sequence,[aria-label="Tour name"]').count(), 0)
  await afterDark.hover()
  await picker.getByRole('tooltip').getByText('After dark', { exact: true }).waitFor()
  assert.ok((await picker.locator('figure').count()) <= 4)
  await afterDark.click()
  assert.equal(await afterDark.getAttribute('aria-selected'), 'true')
  await page.screenshot({ path: '.cache/tours.png' })
  await picker.getByRole('searchbox').fill('manitoba')
  await picker.getByRole('searchbox').press('ArrowDown')
  await picker.getByRole('tooltip').waitFor()
  const bookends = await picker.locator('figcaption span').allTextContents()
  assert.equal(bookends.length, 4)
  assert.deepEqual(bookends.slice(0, 2), ['01', '02'])
  assert.equal(+bookends[3], +bookends[2] + 1)
  await picker.getByRole('option', { name: 'Committees of Manitoba' }).press('Escape')
  assert.equal(await afterDark.count(), 0)
  await picker.getByRole('searchbox').fill('')
  for (const width of [320, 375, 390, 571, 680, 681, 820, 1440]) {
    await page.setViewportSize({ width, height: width < 680 ? 640 : 730 })
    const section = slides.locator('section')
    assert.ok(
      await section.evaluate((el) => el.clientWidth + 1 >= el.scrollWidth),
      'Picker overflow at ' + width,
    )
    const play = await slides.getByRole('button', { name: 'Play tour' }).boundingBox()
    assert.ok(play.y >= 0 && play.y + play.height <= page.viewportSize().height, 'Cannot play without scrolling at ' + width)
    if (width === 390) await page.screenshot({ path: '.cache/tours-mobile.png' })
  }
  await page.setViewportSize({ width: 1200, height: 800 })
  const follow = slides.getByRole('group', { name: 'Follow action' })
  const chosen = () => follow.locator('[aria-pressed=true]').innerText()
  assert.equal(await chosen(), 'Loop')
  for (const choice of ['Stop', 'Random', 'Loop']) {
    await follow.getByRole('button', { name: choice, exact: true }).click()
    assert.equal(await chosen(), choice)
    assert.equal(await slides.getByText('Morph settings', { exact: true }).count(), Number(choice === 'Random'))
  }
  await edit.click()
  assert.equal(await page.locator('tour-library').count(), 0)
  assert.equal((await chooser('Scene 1').textContent()).trim(), 'The Belfry')
  assert.equal(await slides.locator('button.scene-name').count(), 1)
  await slides.getByRole('button', { name: /Edit scene 3 ·/ }).click()
  assert.equal((await chooser('Scene 3').textContent()).trim(), 'Black Mass')
  assert.ok((await chooser('Scene 3').boundingBox()).width > 200)
  await page.screenshot({ path: '.cache/tour-edit.png' })
  await slides.getByRole('button', { name: 'New', exact: true }).click()
  await slides.getByRole('button', { name: '+ Scene', exact: true }).click()
  await slides.evaluate(el => el.addEventListener('choose-tour-scene', e => el.chooseScene(e.detail.index, 'Black Mass'), {once:true}))
  await chooser('Scene 2').click()
  await chooser('Hold seconds 2').fill('2.5')
  await chooser('Hold seconds 2').press('Tab')
  await slides.locator('shot-controls summary').click()
  await chooser('Camera moves preset').selectOption('Pool skim')
  assert.equal(await slides.getByRole('button', { name: 'Apply Camera moves preset', exact: true }).count(),0)
  await chooser('Move · Ease').press('Home')
  await chooser('Move target').selectOption('Lip')
  await slides.getByRole('checkbox', { name: 'Hold the drop' }).click()
  await chooser('Transition 2').selectOption('Match')
  await slides.getByText('Match controls', { exact: true }).waitFor()
  await chooser('Match cuts preset').selectOption('Horizon')
  assert.equal(await slides.getByRole('button', { name: 'Apply Match cuts preset', exact: true }).count(),0)
  const matched = slides.locator('match-controls')
  await matched.getByRole('button', { name: 'Use probe · Arriving' }).click()
  assert.match(await matched.locator('p[role=status]').textContent(), /Pin a point/)
  await slides.evaluate((el) =>
    el.addEventListener('read-mark', (e) => e.detail([1.17, 2.22, -3.013]), { once: true }),
  )
  await matched.getByRole('button', { name: 'Use probe · Arriving' }).click()
  await chooser('Dissolve').press('Home')
  await page.setViewportSize({ width: 320, height: 610 })
  for (const id of ['match-controls', 'shot-controls', 'cue-rhythm']) {
    const extra = await slides.locator(id).evaluate((el) => el.scrollWidth - el.clientWidth)
    assert.ok(extra <= 1, id + ' overflows by ' + extra)
  }
  await matched.screenshot({ path: '.cache/match-controls.png' })
  await page.setViewportSize({ width: 920, height: 850 })
  await chooser('Move cue 2 earlier').click()
  await slides.getByRole('button', { name: '+ Current settings', exact: true }).click()
  await slides.evaluate((el) => el.addEventListener('play-tour-at', (e) => (window.played = e.detail.tour)))
  await slides.getByRole('button', { name: 'Play tour', exact: true }).click()
  // As a file holds it: a scene that picks its own panel look leaves that out.
  const tour = JSON.parse(await page.evaluate(() => JSON.stringify(window.played)))
  assert.equal(tour.cues[0].scene, 'Black Mass')
  assert.equal(tour.cues[0].hold, 2.5)
  const first = tour.cues[0]
  assert.deepEqual(
    [first.mode, first.matchTo, first.matchBX, first.matchBZ, first.matchBlend],
    ['Match', 4, 1.17, -3.01, 0],
  )
  assert.deepEqual([first.shot.target, first.shot.ease, first.accentWindow], ['Lip', 0, 0.7])
  assert.equal(tour.cues[2].settings.liquid, 'Water')
  await slides.evaluate(el => { el.remove(); document.body.append(el) })
  assert.equal(await chooser('Tour name').inputValue(), 'My tour')
  assert.equal(await slides.locator('tour-sequence .clip').count(), 3)
  await slides.getByRole('button', { name: 'JSON', exact: true }).click()
  // Files leave out later settings while unused, as they did before those existed.
  const filed = await page.evaluate(() => JSON.parse(JSON.stringify(window.played, window.model.skipUnused)))
  assert.deepEqual(JSON.parse(await chooser('Tour JSON').inputValue()), filed)
  const fileEvent = page.waitForEvent('download')
  await slides.getByRole('button', { name: 'Download JSON' }).click()
  const tourFile = await fileEvent
  assert.match(tourFile.suggestedFilename(), /WaterfallSim-tour-[0-9]+\.json$/)
  const rawTour = await readFile(await tourFile.path())
  assert.deepEqual(JSON.parse(rawTour.toString()), filed)
  const fileSelector = page.waitForEvent('filechooser')
  await slides.getByRole('button', { name: 'Open JSON' }).click()
  const fileInput = await fileSelector
  const packedTour = (buffer) => ({ name: 'live.json', mimeType: 'application/json', buffer })
  await fileInput.setFiles(packedTour(Buffer.from('invalid')))
  await slides.getByText(/Could not open tour/).waitFor()
  assert.equal(await chooser('Tour name').inputValue(), 'My tour')
  await chooser('Tour name').fill('A temporary edit')
  await slides.locator('input[type=file]').setInputFiles(packedTour(rawTour))
  await slides.getByText(/Opened “My tour”/).waitFor()
  assert.equal(await chooser('Tour name').inputValue(), 'My tour')
  assert.deepEqual(JSON.parse(await chooser('Tour JSON').inputValue()), filed)
  await page.setViewportSize({ width: 320, height: 568 })
  assert.ok(
    await slides.locator('.transfer').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  )
  await chooser('Tour JSON').fill(JSON.stringify({ ...tour, loop: false, name: 'No loop' }))
  await slides.getByRole('button', { name: 'Import tour' }).click()
  assert.equal(await chooser('Tour name').inputValue(), 'No loop')
  assert.equal(await chosen(), 'Stop')
  await page.setViewportSize({ width: 320, height: 568 })
  const overflow = await slides.evaluate((el) =>
    [...el.shadowRoot.querySelectorAll('.cue,.row')]
      .filter((row) => row.scrollWidth > row.clientWidth + 1)
      .map((row) => ({
        name: row.className,
        actual: row.scrollWidth,
        expected: row.clientWidth,
        children: [...row.children].map((child) => [
          child.tagName,
          child.className,
          child.clientWidth,
          child.scrollWidth,
        ]),
      })),
  )
  assert.deepEqual(overflow, [])
  await slides.evaluate((el) => el.remove())
  console.log('Stable equation layouts, responsive library and transition controls passed')
})

const measuring = process.argv.some((flag) => ['--color-performance', '--ui-performance'].includes(flag))
if (preflight) {
  const { others } = await (await import('./sharing-window.mjs')).sharingChecks()
  // Keep this path separate from the complete source and package checks.
  await runParts({ alone: { 'Explorer folders': others['Explorer folders'], macros, forest } })
  result = { preflight: true }
} else if (audioPanels) {
  // The packaged browser smoke test skips interface checks. Exercise the
  // live displays independently of the full graphics and tours suite.
  const { checkLfoStudio } = await import('./lfo-device.mjs')
  const { checkRack } = await import('./rack-ui.mjs')
  await runParts({ alone: {
    'LFO Studio': bench(checkLfoStudio),
    'Mixer inserts': bench(checkRack),
    Equalizer: bench(async page => {
      await checkEqPanel(page)
      await checkEqMovement(page)
    }),
  } })
  result = { audioPanels: true }
} else if (process.argv.includes('--sidechain')) {
  await runParts({alone:{sensor:bench(async (page,browser) =>
    (await import('./sensor-device.mjs')).checkSensor(page,browser,outputFiles[0].text))}})
  result = { sidechain:true }
} else if (process.argv.includes('--tension')) {
  async function navigation(browser) {
    const keys = ['tension', 'contactAngle', 'capillaryWaves']
    await jumps.checkSettingJumps(browser, keys)
    await jumps.checkJumpCases(browser, jumps.cases.filter(row => keys.includes(row.key)))
  }
  await runParts({ alone: { tension, navigation } })
  result = { tension: true }
} else await runUI(shard, runParts, {
  // The three longest graphics groups benefit from WebGL on the card.
  vulkan: process.env.CASCADE_INTERFACE_GPU === '1' ? [river, plants, boulder] : [],
  // These listen to sound as it plays or measure time.
  alone: { sound, ...(measuring && { performanceStudies }) },
  sideBySide: {
    river, plants, boulder, moon, sky, designer, dryft, panel, city, water, forest, synths, hush, tinsel,
    explorer, achievements, titles, instruments, glass, darkroom, halls, voices, tapes, color, weather, foam, macros,
    ...jumpCases, settings, equations, settingJumps, tension,
  },
})
if (!shard) {
  const { locations, appPaths } = result
  delete result.locations
  delete result.appPaths
  if (process.argv.includes('--write-paths')) {
    const groups = {}
    const others = []
    const label = path => appPaths[path]?.label ?? path
    const alternate = path => appPaths[path] ? `{ app: ${JSON.stringify(appPaths[path].id)} }` : JSON.stringify(path)
    for (const [key, [path, ...more]] of Object.entries(locations)) {
      groups[path] ??= []
      groups[path].push(key)
      if (more.length) others.push(`  ${JSON.stringify(key)}: [${more.map(alternate).join(',')}],`)
    }
    const data = Object.entries(groups)
      .sort(([a], [b]) => label(a).localeCompare(label(b)))
      .map(([path, keys]) => {
        const name = appPaths[path] ? `[appLocation(${JSON.stringify(appPaths[path].id)})]` : JSON.stringify(path)
        return `  ${name}: ${JSON.stringify(keys.join(' '))},`
      })
      .join('\n')
    await writeFile(
      'packages/waterfall-core/src/ui/setting-locations.ts',
      `// Generated from Lit controls by npm run play -- --test --interface --write-paths.\nimport { additionalLocations, appLocation } from './setting-paths'\n\nexport const settingLocations:Record<string,string>={\n${data}\n}\nexport const { otherLocations, fallbackApps } = additionalLocations({\n${others.sort().join('\n')}\n})\n`,
    )
  }
  console.log('Lit controls passed', result)
}
