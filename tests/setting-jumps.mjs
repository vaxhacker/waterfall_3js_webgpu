// Jump to every setting in Explorer's tree and look at what the ring is
// around, or at what has the keyboard if the jump stays in Explorer. It renders the windows of the app without starting a GPU.
//   node tests/setting-jumps.mjs [--only flow,wind | --all] [--scene 'Power station']
//     [--shuffle 3] [--phone] [--report file.json]
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import './background.mjs'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'
import { noShaderPictures } from './shader-pictures.mjs'

let bundled
const bundle = async () => bundled ??= (await build({
  plugins: [litStyles, noShaderPictures],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import {CascadeLab} from './packages/waterfall-core/src/launch'
      import {loadStudios} from './packages/waterfall-core/src/ui/studio-loader'
      import {settingPlace} from './packages/waterfall-core/src/ui/setting-place'
      import {choices, isChoice, isField, isSwitch} from './packages/waterfall-core/src/ui/catalog'
      import {legacyControlKey} from './packages/waterfall-core/src/sim/legacy-controls'
      import {defaults, presets} from './packages/waterfall-core/src/sim/settings'
      import {landscapes} from './packages/waterfall-core/src/gpu/cache'
      class WindowFixture extends CascadeLab {
        firstUpdated() {}
        // The renderer normally supplies the ground for the placement buttons.
        prepareLand() {
          const {terrain} = landscapes.read(this.lab.settings)
          Object.defineProperty(this.lab, 'land', {value: terrain, configurable: true})
        }
      }
      customElements.define('window-fixture',WindowFixture)
      Object.assign(window,{choices,isChoice,isSwitch,loadStudios,presets,settingPlace,every:Object.keys(defaults).filter(key=>isField(key)&&!legacyControlKey(key))})
    `,
  },
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'binary' },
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
    if (key === 'xmasTrees' || key === 'deer') app.prepareLand()
    const { base } = explorer
    jump.field = key
    await jump.updateComplete
    if (app.apps.size > 2) app.apps = new Set([...app.apps].slice(-1))
    const place = settingPlace(key, base)
    const stays = place.window === 'explorer'
    const focusPath = () => {
      const path = []
      for (let el = document.activeElement; el; el = el.shadowRoot?.activeElement) path.push(el)
      return path
    }
    // Explorer draws no ring around its own controls. The keyboard is there.
    const landing = () => focusPath().findLast((el) => names(el).some((name) => name in base) && el !== jump)
    // A press takes the keyboard from the last control, and closes its menu.
    jump.shadowRoot.querySelector('button').focus()
    pressJump()
    const at = performance.now()
    const ring = () => document.querySelector('setting-spotlight')
    while (!(stays ? landing() : ring()) && !app.message && performance.now() - at < 15000) await new Promise((done) => setTimeout(done, 4))
    // Let the hint and any redraw of the control arrive.
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame)
    const control = stays ? landing() : ring()?.control
    // Icicle rings a painted thermometer beside the slider. Measure the
    // ring there and check the setting and keyboard on the slider itself.
    const field = control?.matches('i[data-ring]') ? control.parentElement.querySelector(':scope > flow-slider') : control
    const inside = field ? [field, ...field.querySelectorAll('*'), ...(field.shadowRoot?.querySelectorAll('*') ?? [])] : []
    const focused = focusPath()
    const edges = (el) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return [left, top, right, bottom] }
    // What a click on the middle of the control reaches.
    let hit
    if (control) {
      const [left, top, right, bottom] = edges(control)
      const at = (root) => root?.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      for (let next = at(document); next && next !== hit; next = at(next.shadowRoot)) hit = next
    }
    const windowOf = (el) => {
      for (; el; el = el.assignedSlot ?? el.parentElement ?? el.getRootNode().host)
        if (el.matches?.('studio-window, scene-crossfader, .top')) return el
    }
    const around = control && (stays ? !ring() : ring().style.visibility !== 'hidden' && edges(ring()).every((edge, i) => {
      const own = edges(control)[i]
      return Math.abs(edge - own) <= 8 || (i < 2 ? edge === 4 : true)
    }))
    // A number editor can be inert itself. PAN•FORD puts the whole cell
    // around a dial or a button's shadow host to rest.
    const inert = inside.some((el) => {
      if (!names(el).includes(key)) return false
      for (; el; el = el.assignedSlot ?? el.parentElement ?? el.getRootNode().host) {
        if (el.inert) return true
      }
      return false
    })
    results.push({
      key, place, inert,
      front: app.foreground,
      found: inside.find((el) => names(el).includes(key)) ? key : inside.map((el) => names(el).find((name) => name in base)).find(Boolean) ?? control?.className,
      option: control?.textContent.trim() || focused.at(-1)?.ariaLabel, covered: control && windowOf(hit) !== windowOf(control),
      searched: app.foreground === 'explorer' && !!explorer.query,
      around, focused: focused.some((el) => inside.includes(el)), hint: app.message || ring()?.note || '',
      size: control && edges(control).slice(2).map((v, i) => Math.round(v - edges(control)[i])),
      same: explorer.base === base, explorer: app.explorerOpen, tag: control?.localName,
      // Explorer shows a copy above a folder that leaves the control out.
      stray: stays && !!explorer.shadowRoot.querySelector('settings-folders')?.shadowRoot.querySelector('.stray'),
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
    if (!app.explorerOpen) app.toggleExplorer()
    await app.updateComplete
    window.explorer = app.shadowRoot.querySelector('settings-explorer')
    await explorer.updateComplete
    window.jump = document.createElement('setting-jump')
    explorer.shadowRoot.append(jump)
    // A press brings Explorer to the front, as the mouse does.
    window.pressJump = () => {
      const button = jump.shadowRoot.querySelector('button')
      for (const type of ['pointerdown', 'pointerup']) button.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true }))
      button.click()
    }
  })
  return { page, errors }
}

/** What went wrong with a jump, if anything. A ring around another control
 * is right only when words on screen say why. */
const fault = ({ key, place, front, found, around, focused, inert, hint, same, explorer, covered, searched }) => {
  // Explorer leaves these out of a scene that has no such macro.
  if (/^macro1[12]$/.test(key) && /does not use/.test(hint)) return
  if (!around) return 'no ring around a control'
  // The A/B button sits in the toolbar, and is off while no scene is drawn.
  if (place.window === 'mix' && covered) return 'something covers the A/B button'
  if (place.window === 'mix') return hint ? undefined : 'nothing says how to start a mix'
  if (front !== (place.app ?? place.window)) return `${front} is in front`
  if (/^.+ is idle here · \S.+\.$/.test(hint)) {
    if (found !== key || !inert) return 'the idle hint is not on the requested inert control'
    if (focused) return 'an idle control took the keyboard'
  } else if (!focused) return 'the control does not have the keyboard'
  if (found !== key && !hint) return `the ring is around ${found}, unexplained`
  if (!same) return 'the scene changed'
  if (covered) return 'something covers the control'
  if (searched && !hint) return 'only a search result shows it'
  return explorer ? undefined : 'Explorer closed'
}

// One setting for each way a jump can go: every kind of window and control,
// and settings another choice has taken out of play.
const sample = [
  'flow', 'dropTaper', 'filter', 'skipShape', 'bankStart', 'whirlSpeed', 'orreryPhaseLock', 'tension', 'contactAngle', 'capillaryWaves',
  'floodPeriod', 'roofWorkers', 'celSteps', 'orreryYear', 'dropHertz', 'worksCrest', 'divisionA',
  'stormClouds', 'airTemp', 'audioBreakKit', 'audioBreakSeed',
  'chainEqAQ', 'chainEqWidth', 'chainEqSideFQ', 'chainEqAHz', 'audioLevel', 'tintFireHue', 'macro1', 'mixBias', 'audioMixFallsMute', 'audioWf2080Sound', 'revealLevel', 'pourX', 'crestGlint',
]

/** Scenes where another choice hides or replaces the control, and what the
 * ring belongs around. `mix` opens an A/B mix with that blend. An `idle`
 * control cannot take the keyboard. */
export const cases = [
  { key: 'moteWind', size: [390, 844], found: 'moteWind' },
  { key: 'realSurges', found: 'realSurges' },
  { key: 'surgeRate', size: [390, 844], found: 'surgeRate' },
  { key: 'surgeRound', found: 'surgePattern', hint: /to use Repeat/ },
  { key: 'surgeRound', scene: { realSurges: .5, realHeight: 50 }, found: 'surgeRound' },
  { key: 'surgePattern', size: [390, 844], found: 'surgePattern', hint: /to use Repeat/ },
  { key: 'audioWf2080Layer1', found: 'audioWf2080Layer1' },
  { key: 'audioWf2080Layer4', size: [390, 844], found: 'audioWf2080Layer4' },
  { key: 'audioFieldMic2Mute', scene: { audioFieldMic2Model: 0 }, found: 'audioFieldMic2Model', hint: /Choose mic 2/ },
  { key: 'audioFieldMic2Mute', scene: { audioFieldMic2Model: 1 }, found: 'audioFieldMic2Mute' },
  { key: 'audioMixFallsMute', size: [700, 900], found: 'audioMixFallsMute' },
  // Inspect the dormant bank and the active one. The hidden pad shortcut
  // must never take the ring or the keyboard from the grid editor.
  { key: 'audioReturnEchoGrid', scene: { audioReturnEchoMode: 0 }, found: 'audioReturnEchoGrid' },
  { key: 'audioReturnEchoGrid', scene: { audioReturnEchoMode: 1 }, size: [390, 844], found: 'audioReturnEchoGrid' },
  // An empty slot leads to the named Add effect picker. It has no setting of its own.
  { key: 'audioFxWf2080ConverterQuantizer', size: [390, 844], found: '', option: 'Add effect to WF-2080', hint: /Add Bitcrusher to WF-2080/ },
  // The Add effect list a jump opens must not stay over the next one.
  { key: 'audioBreakRate', after: 'audioGlueMix', found: 'audioBreakRate' },
  { key: 'audioBreakKit', found: 'audioBreakKit', option: 'Drum sound' },
  { key: 'audioBreakKit', size: [390, 844], found: 'audioBreakKit', option: 'Drum sound' },
  { key: 'orreryYear', found: 'orreryEnabled', option: 'In orbit', hint: /Switch on In orbit/ },
  { key: 'moonPhase', scene: { orreryEnabled: true, orreryPhaseLock: false }, found: 'orreryPhaseLock', hint: /^Turn on Manual phases to set Lunar phase\.$/ },
  { key: 'orreryShadow', scene: { orreryEnabled: true, orreryPhaseLock: true }, found: 'orreryPhaseLock', hint: /^Turn off Manual phases to set / },
  { key: 'moonLight', scene: { orreryEnabled: false, moon: 5 }, found: 'moonLight', name: 'Moonbeamz' },
  { key: 'impactMist', after: 'orreryYear', found: 'impactMist', name: 'DRYFT' },
  { key: 'waterwaySource', scene: { riverEnabled: false }, found: 'waterwaySource', name: 'Upstream River' },
  { key: 'waterwayEntry', scene: { riverEnabled: false }, found: 'waterwayEntry', name: 'Entrances', option: 'Auto' },
  { key: 'waterwayEntry', scene: { riverEnabled: true, waterwayEntry: 'Roman arch' }, size: [390, 844], found: 'waterwayEntry', name: 'Entrances', option: 'Roman arch' },
  { key: 'slideSteps', scene: { riverEnabled: true }, found: 'slideSteps', idle: true, hint: /Upstream river is on.*Direct feed/ },
  { key: 'slideSteps', scene: { riverEnabled: false, slideRun: 0 }, size: [390, 844], found: 'slideSteps', idle: true, hint: /Raise Slope/ },
  { key: 'slideSteps', scene: { riverEnabled: false, slideRun: 3 }, found: 'slideSteps' },
  { key: 'riverSpeed', scene: { riverEnabled: true, riverLinked: false }, found: 'riverLinked', hint: /Turn on Link to waterfall/ },
  { key: 'riverDepth', scene: { riverEnabled: true }, found: 'riverDepth', name: 'Upstream River' },
  // The sound buttons move to the upper rack on the first phone layout.
  { key: 'audioWf2080Sound', size: [390, 844], found: 'audioWf2080Sound' },
  { key: 'chainEqAGain', scene: { chainEqAType: 3 }, found: 'chainEqAType', hint: /bell or a shelf/ },
  { key: 'audioEqAGain', scene: { audioEqAType: 3, effectChains: { Master: ['EQ'] } }, found: 'audioEqAType', hint: /bell or a shelf/ },
  { key: 'floorDrain', scene: { hardFloor: false }, found: 'hardFloor', hint: /Turn on Hard floor/ },
  { key: 'floodPeriod', scene: { hardFloor: true }, found: 'hardFloor', hint: /Turn off Hard floor/ },
  { key: 'riverWidth', scene: { riverEnabled: false }, found: 'riverEnabled', hint: /Turn on Upstream river/ },
  { key: 'turbulence', scene: { riverEnabled: false, riverLinked: true }, found: 'turbulence' },
  { key: 'turbulence', scene: { riverEnabled: true, riverLinked: true }, found: 'turbulence' },
  { key: 'foam', scene: { riverEnabled: true, riverLinked: true }, found: 'foam' },
  { key: 'foam', scene: { riverEnabled: false, riverLinked: false }, found: 'foam' },
  { key: 'foam', scene: { riverEnabled: true, riverLinked: false }, found: 'foam' },
  // First visit to a map. No earlier jump has filled the survey cache.
  { key: 'xmasTrees', found: 'xmasTrees' },
  { key: 'xmasTrees', size: [390, 844], found: 'xmasTrees' },
  { key: 'deer', found: 'deer' },
  { key: 'warp', scene: { space: 'Vortex' }, found: 'warp' },
  { key: 'sugar', scene: { liquid: 'Kool-Aid' }, found: 'sugar' },
  { key: 'tension', scene: { liquidMix: 100 }, found: 'liquidMix', name: 'Liquid Love', hint: /Reduce the B share/ },
  { key: 'tension', scene: { liquidMix: 35 }, found: 'tension', name: 'TENSION' },
  { key: 'capillaryWaves', size: [390, 844], found: 'capillaryWaves', name: 'TENSION' },
  // The switch that brings these back is in an app, not in Explorer.
  { key: 'floodBase', scene: { worksEnabled: true, fallDirection: 1, hardFloor: false }, found: 'worksEnabled', name: 'HEADWORKS', hint: /Turn off HEADWORKS/ },
  { key: 'roofWorkers', scene: { region: 'Power station', resortEnabled: true, hallBypass: false, hallBays: 3 }, found: 'resortEnabled', name: 'Riveria', hint: /removes the station roof/ },
  { key: 'roofInterval', scene: { region: 'Power station', resortEnabled: false, hallBypass: false, hallBays: 3, hallCut: 50 }, found: 'hallCut', name: 'Liminal Spaces', hint: /removes the station roof/ },
  { key: 'riverVelocity', scene: { riverEnabled: true, riverLinked: true }, found: 'riverLinked', hint: /Turn off/ },
  { key: 'rasterLines', scene: { filter: 'CRT', look: 'Ultra photorealistic' }, found: 'rasterLines', name: 'PHiLTER' },
  { key: 'palmGirth', scene: { palms: 0 }, found: 'palmGirth', idle: true, hint: /is idle here · Plant palms first\.$/ },
  { key: 'palmGirth', scene: { palms: 4 }, found: 'palmGirth' },
  { key: 'whirlX', size: [390, 844], scene: { whirlSpeed: 0 }, found: 'whirlX', idle: true, hint: /is idle here · Start the whirlpool first\.$/ },
  { key: 'palmSeed', scene: { palms: 0 }, found: 'palmSeed', idle: true, hint: /is idle here · Plant palms first\.$/ },
  { key: 'palmSeed', scene: { palms: 4 }, found: 'palmSeed' },
  { key: 'redwoodSeed', size: [390, 844], scene: { space: 'Gorge', redwoods: 0 }, found: 'redwoodSeed', idle: true, hint: /is idle here · Grow redwoods first\.$/ },
  { key: 'redwoodSeed', size: [390, 844], scene: { space: 'Gorge', redwoods: 9 }, found: 'redwoodSeed' },
  { key: 'audioPanFordTime', scene: { audioPanFordTail: 0 }, found: 'audioPanFordTime', idle: true, hint: /is idle here · Echo type is Room\.$/ },
  { key: 'audioPanFordBeats', scene: { audioPanFordTail: 1, audioPanFordSync: 0 }, found: 'audioPanFordBeats', idle: true, hint: /is idle here · Echo repeat timing is Seconds\.$/ },
  { key: 'revealLevel', mix: 'through', found: 'revealLevel' },
  { key: 'revealLevel', mix: 'through', kept: true, found: 'revealLevel' },
  { key: 'revealBend', mix: 'zones', found: 'row blend', hint: /Choose Through water to/ },
  { key: 'revealLevel', mix: 'none', found: 'row blend', hint: /Through water or Material zones/ },
  { key: 'sendRevealSky', mix: 'through', found: 'row blend', hint: /Choose Material zones to/ },
  { key: 'revealLevel', mix: 'through', size: [390, 844], found: 'revealLevel' },
]

export async function checkJumpCases(browser, some) {
  const wrong = []
  for (const { key, scene, mix, kept, after, size: [width, height] = [1440, 900], found, option, idle, hint, name } of some) {
    const { page, errors } = await openWindows(browser, { viewport: { width, height } })
    const say = (why) => wrong.push(`${key} ${JSON.stringify(scene ?? mix ?? width)}: ${why}`)
    try {
      await page.evaluate(async ({ scene, mix, kept, key }) => {
        const app = document.querySelector('window-fixture')
        if (scene) app.change(new CustomEvent('tune', { detail: scene }))
        if (mix) {
          // There is no GPU here. Give the mix what it asks of a running one.
          app.canvas = document.createElement('canvas')
          app.lab.invalidate = app.lab.stage.scrub = () => {}
          app.lab.ready = true
          app.openMix()
          if (mix !== 'none') app.lab.crossfader.coverage = mix
          app.requestUpdate()
          await app.updateComplete
          if (kept) app.finishMix('keep')
        }
        await app.updateComplete
        jump.scene = explorer.base
        jump.field = key
        await jump.updateComplete
      }, { scene, mix, kept, key })
      const label = await page.evaluate(() => jump.shadowRoot.querySelector('button').ariaLabel)
      if (after) await page.evaluate(visit, [after])
      const [got] = await page.evaluate(visit, [key])
      if (!got.around) say('no ring on show')
      if (got.searched && !got.hint) say('only a search result shows it')
      if (got.covered) say('something covers the control')
      if (got.stray) say('its folder does not have the control')
      if (idle && !got.inert) say('the idle control is not inert')
      if (idle && got.focused) say('an idle control took the keyboard')
      if (!idle && !got.focused) say('the control does not have the keyboard')
      if (got.found !== found) say(`the ring is around ${got.found}`)
      if (option && !got.option?.includes(option)) say(`the ring is around the option ${got.option}`)
      if (hint ? !hint.test(got.hint) : found === key && got.hint) say(`it says “${got.hint}”`)
      if (name && !label.endsWith(name)) say(`the button says “${label}”`)
      if (!got.same) say('the scene changed')
      if (key === 'riverWidth') {
        // Opening the river under a stationary pointer can summon the tip on
        // the row below the highlighted switch. Both hints should be readable.
        await page.locator('upstream-river').getByRole('slider', { name: 'Riffles', exact: true }).hover({ timeout: 4000 })
        const tip = page.locator('tip-surface')
        await tip.waitFor({ timeout: 3500 })
        if (await tip.evaluate((tip) => {
          const box = tip.getBoundingClientRect()
          const ring = document.querySelector('setting-spotlight:not([leaving])')
          return [ring, ring.shadowRoot.querySelector('span')].some((el) => {
            const r = el.getBoundingClientRect()
            return box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top
          })
        })) say('a tooltip covers the switch or its explanation')
      }
      if (errors.length) say(errors.join())
    } catch (error) { say(error.message.split('\n')[0]) }
    await page.close()
  }
  assert.deepEqual(wrong, [])
}

/** Tab changes the front window without sending a pointer event. */
async function checkFolderFocus(page) {
  const app = page.locator('window-fixture')
  const folder = app.locator('studio-window.folder-window')
  await app.evaluate(async el => {
    const detail = { path: '~recent', name: 'Recent', links: [{ key: 'flow' }] }
    el.shadowRoot.querySelector('settings-explorer').dispatchEvent(new CustomEvent('open-folder-panel', { detail }))
    await el.updateComplete
  })
  await folder.locator('.handle').waitFor()
  const focused = el => el.shadowRoot.activeElement?.matches('.handle') === true
  assert.ok(await folder.evaluate(focused), 'the folder took focus when it replaced Explorer')

  // Start from a known Tab stop immediately before the folder. Hold a
  // second visit to Mixer until the user has taken the keyboard back.
  const finish = await folder.evaluateHandle(async el => {
    const host = el.getRootNode().host
    const mixer = await host.showStudio('mixer')
    const before = document.createElement('button')
    el.before(before)
    before.focus()
    const expand = mixer.expand
    let release, started = false, opened = false
    const held = new Promise(resolve => { release = resolve })
    mixer.expand = async function (...args) {
      started = true
      await held
      return expand.apply(this, args)
    }
    const request = host.openStudio('mixer', () => { opened = true })
    await host.updateComplete
    return async () => {
      before.remove()
      delete mixer.expand
      release()
      await request
      return { started, opened }
    }
  })
  await page.keyboard.press('Tab')
  assert.ok(await folder.evaluate(focused), 'Tab reached the folder')
  assert.deepEqual(await finish.evaluate(done => done()), { started: true, opened: false })
  await finish.dispose()
  assert.ok(await folder.evaluate(focused), 'the late Mixer visit left the keyboard in the folder')

  // A folder can also be the slower of two visits. Reopen the same
  // folder, then move to Mixer after expansion starts but before focus.
  assert.ok(await folder.evaluate(async el => {
    const host = el.getRootNode().host
    const expand = el.expand
    let release, pending
    const held = new Promise(resolve => { release = resolve })
    el.expand = (...args) => pending = held.then(() => expand.apply(el, args))
    host.folderWindows.open({ path: '~recent', name: 'Recent', links: [{ key: 'flow' }] }, host.loadedScene)
    await host.updateComplete
    delete el.expand
    const mixer = await host.showStudio('mixer')
    release()
    await pending
    return !!pending && mixer?.shadowRoot.activeElement?.matches('.handle')
  }), 'the late folder visit left the keyboard in Mixer')
}

/** A user can go back to an existing window while a new one unfolds. The
 * earlier request must yield even if there was no second setting jump. */
export async function checkWindowActivation(browser) {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { page, errors } = await openWindows(browser, { viewport })
    try {
      const problems = await page.evaluate(async () => {
        const app = document.querySelector('window-fixture')
        const explorer = app.shadowRoot.querySelector('#explorer')
        const prototype = customElements.get('studio-window').prototype
        const expand = prototype.expand
        const wrong = []
        const visits = [
          ['designer', 'explorer'], ['mixer', 'explorer'], ['mixer', 'control'],
          ['mixer', 'explorer', true], ['mixer', 'control', true], ['mixer', 'canvas', true],
        ]
        for (const [id, choice, queued] of visits) {
          let release, paused = false, opened = false
          const held = new Promise(resolve => { release = resolve })
          prototype.expand = async function (...args) {
            if (this.id === id) {
              paused = true
              await held
            }
            return expand.apply(this, args)
          }
          try {
            const request = id === 'mixer' ? app.openStudio(id, () => { opened = true }) : app.openInstrument(id)
            await app.updateComplete
            await new Promise(requestAnimationFrame)
            if (!paused) wrong.push(`${id} never began unfolding`)
            // The same click must retire a second command still in the queue.
            const next = queued ? app.openStudio(id, () => { opened = true }) : undefined
            const target = choice === 'canvas' ? app : choice === 'control' ? app.shadowRoot.querySelector(`#${id}`) : explorer
            const control = target.shadowRoot.querySelector(
              choice === 'canvas' ? 'canvas' : choice === 'control' ? 'button[aria-label^="Close "]' : '.handle',
            )
            control.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }))
            control.focus()
            if (target !== app && app.foreground !== target.id) wrong.push(`could not raise ${target.id}`)
            release()
            await Promise.all([request, next])
            if ((target !== app && app.foreground !== target.id) || target.shadowRoot.activeElement !== control)
              wrong.push(`${id} reclaimed the keyboard from ${choice}`)
            if (opened) wrong.push(`${id} ran the old editor command`)
          } finally {
            release()
            prototype.expand = expand
          }
        }
        // A deeply nested editor can already be searching its pages.
        // Going back by hand must stop that search without a second jump.
        const orrery = customElements.get('orrery-studio').prototype
        const turn = orrery.turnToKey
        const handle = explorer.shadowRoot.querySelector('.handle')
        handle.focus()
        let pages = 0
        orrery.turnToKey = function (field) {
          if (!pages++) {
            handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }))
            handle.focus()
          }
          return turn.call(this, field)
        }
        try { await app.openInstrument('orrery', 'orreryYear') }
        finally { orrery.turnToKey = turn }
        if (pages !== 1 || app.foreground !== 'explorer' || explorer.shadowRoot.activeElement !== handle ||
          document.querySelector('setting-spotlight')) wrong.push('Orrery kept searching after a manual focus change')
        return wrong
      })
      assert.deepEqual(problems, [], `window activation at ${viewport.width}px`)
      await checkFolderFocus(page)
      assert.deepEqual(errors, [])
    } finally { await page.close() }
  }
}

/** A jump that waits for its window must not take over from a later one. */
export async function checkJumpOrder(browser) {
  await checkWindowActivation(browser)
  const { page } = await openWindows(browser)
  const wrong = await page.evaluate(async () => {
    const app = document.querySelector('window-fixture')
    const press = async (key) => { jump.field = key; await jump.updateComplete; pressJump() }
    const wait = (ms) => new Promise((done) => setTimeout(done, ms))
    const lands = (key) => { const control = document.querySelector('setting-spotlight')?.control; return [control?.param, control?.key, control?.field].includes(key) }
    const wrong = []
    for (const [slow, id] of [['flow', 'designer'], ['audioMixFallsMute', 'mixer']]) {
      // Hold the first window's unfolding until the second jump is done.
      let release
      const held = new Promise((done) => (release = done))
      const own = customElements.get('studio-window').prototype.expand
      customElements.get('studio-window').prototype.expand = async function (...args) { if (this.id === id) await held; return own.apply(this, args) }
      await press(slow)
      await wait(50)
      await press('dropTaper')
      await wait(600)
      const before = document.querySelector('setting-spotlight')?.control
      release()
      await wait(600)
      const after = document.querySelector('setting-spotlight')?.control
      const focused = []
      for (let el = document.activeElement; el; el = el.shadowRoot?.activeElement) focused.push(el)
      if (!before || after !== before) wrong.push(`${slow} took the ring from a later jump`)
      if (!focused.some((el) => el.closest('#droplets'))) wrong.push(`${slow} took the keyboard from a later jump`)
      customElements.get('studio-window').prototype.expand = own
    }
    // The Orrery looks on several pages. A later jump ends the search.
    const orrery = customElements.get('orrery-studio').prototype
    const turnToKey = orrery.turnToKey
    let pages = 0
    orrery.turnToKey = function (key) {
      if (!pages++) void press('dropTaper')
      return turnToKey.call(this, key)
    }
    await press('orreryYear')
    await wait(1500)
    orrery.turnToKey = turnToKey
    if (pages !== 1) wrong.push(`the Orrery turned ${pages} pages after a later jump`)
    if (!lands('dropTaper')) wrong.push('the Orrery took the ring from a later jump')
    // The same jump from another window opens the setting without a ring.
    document.querySelector('setting-spotlight')?.remove()
    app.foreground = 'designer'
    app.instrumentFromSearch(new CustomEvent('open-apps', { detail: 'moon' }))
    await wait(900)
    if (document.querySelector('setting-spotlight')) wrong.push('a jump from outside Explorer drew a ring')
    if (app.foreground === 'designer') wrong.push('a jump from outside Explorer went nowhere')
    return wrong
  })
  await page.close()
  assert.deepEqual(wrong, [])
}

export async function checkSettingJumps(browser, only = sample, report, scene, shuffle, phone) {
  const { page, errors } = await openWindows(browser, phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : {})
  if (scene) await page.evaluate(async (scene) => {
    const app = document.querySelector('window-fixture')
    const index = presets.findIndex(({ name }) => name === scene)
    if (index < 0) throw Error(`No scene ${scene}`)
    app.load(index)
    await app.updateComplete
  }, scene)
  // Flip every switch and turn every choice to find controls that only some
  // scenes show. The seed makes a run repeatable.
  if (shuffle) await page.evaluate(async (seed) => {
    const app = document.querySelector('window-fixture')
    const patch = {}
    let n = seed * 7919
    const next = () => {
      n = (n * 48271) % 2147483647
      return n / 2147483647
    }
    for (const key of every) {
      if (key === 'theme') continue
      if (isSwitch(key)) patch[key] = next() < 0.5
      else if (isChoice(key)) { const list = [...choices[key][1]]; patch[key] = list[Math.floor(next() * list.length)] }
    }
    app.change(new CustomEvent('tune', { detail: patch }))
    await app.updateComplete
  }, shuffle)
  const every = await page.evaluate(() => every)
  // Every strip repeats the same effects. A shuffled scene skips them.
  const keys = only !== 'all' ? only : shuffle ? every.filter((key) => !key.startsWith('audioFx')) : every
  assert.deepEqual(keys.filter((key) => !every.includes(key)), [], 'not settings')
  const results = []
  for (let i = 0; i < keys.length; i += 100) {
    results.push(...await page.evaluate(visit, keys.slice(i, i + 100)))
    if (report) await writeFile(report, JSON.stringify(results))
  }
  await page.close()
  assert.deepEqual(errors, [])
  if (shuffle) return results
  const lost = results.flatMap((result) => { const why = fault(result); return why ? [`${result.key}: ${why}`] : [] })
  assert.deepEqual(lost, [], `${lost.length} of ${results.length} jumps end in the wrong place`)
  return results
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const value = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : process.argv[at + 1] }
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    if (process.argv.length < 3 || process.argv.includes('--cases')) {
      const only = value('--only')?.split(',')
      const some = only ? cases.filter(({ key }) => only.includes(key)) : cases
      await checkJumpCases(browser, some)
      await checkJumpOrder(browser)
      console.log(some.length, 'cases passed')
    }
    const results = await checkSettingJumps(browser, value('--only')?.split(',') ?? (process.argv.includes('--all') || process.argv.includes('--shuffle') ? 'all' : undefined), value('--report'), value('--scene'), Number(value('--shuffle') ?? 0), process.argv.includes('--phone'))
    const own = results.filter(({ key, found }) => key === found).length
    console.log(`${results.length} jumps: ${own} on the setting's own control, ${results.length - own} on the choice that brings it back`)
  } finally { await browser.close() }
}
