import { fileURLToPath } from 'node:url'
import { checkPX24Mapping } from './px24-mapping.mjs'
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { noShaderPictures } from './shader-pictures.mjs'
import { inGroups, runParts } from './side-by-side.mjs'
import { runUI, uiShard } from './ui-shard.mjs'
import { mkdir } from 'node:fs/promises'

// Render the production toolbar with a real player, without initializing
// WebGPU on each change of viewport. Check both a scene and a long tour.
const shard = uiShard(import.meta.url)
const renames = process.argv.includes('--app-titles') ? await import('./app-titles-device.mjs') : undefined
const result = await build({
  plugins: [litStyles, noShaderPictures, ...(renames ? [renames.renameTitles] : [])],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   import {CascadeLab} from './packages/waterfall-core/src/launch'
   import {TourPlayer,tours} from './packages/waterfall-core/src/sim/tours'
   import {copySettings,defaults,palette,themes} from './packages/waterfall-core/src/sim/settings'
   import {availableEffects} from './packages/waterfall-core/src/sim/effect-chains'
   window.toolbarEffects=availableEffects
   window.copyToolbarSettings=copySettings
   class HeaderFixture extends CascadeLab {
     firstUpdated(){}
     render(){if(this.full)return super.render();return this.popup==='help'?this.shortcuts():this.top(defaults)}
     help(){this.menu('help')}
     async setTour(mode){
       this.presenting=mode==='manual'
       this.tour=mode==='idle'?undefined:new TourPlayer(tours[0],this.presenting)
       this.requestUpdate()
       await this.updateComplete
     }
     get themes(){return themes}
     async setTheme(theme){
       this.lab.settings={...this.lab.settings,...palette(theme),theme}
       this.requestUpdate()
       await this.updateComplete
     }
   }
   customElements.define('toolbar-fixture',HeaderFixture)
   import {loadStudios} from './packages/waterfall-core/src/ui/studio-loader'
   window.loadStudios=loadStudios
  `,
  },
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
  bundle: true,
  write: false,
  target: 'es2022',
})
const toolsOnly = process.argv.includes('--tools')
await mkdir('.cache', { recursive: true })

async function launch(browser) {
  await (await import('./launch-browser.mjs')).checkLaunch(browser)
  await (await import('./app-launcher.mjs')).checkTouchLauncher(browser, result.outputFiles[0].text)
  await (await import('./next-tour.mjs')).checkNextTour(browser, result.outputFiles[0].text)
}

/** Gives a part of the suite its own page with the toolbar on it. Unless it is
 * `bare`, the page is as the first part leaves it, with the entire window tree
 * of the app and the instruments loaded. */
const bench = (check, { bare = false, hasTouch = false } = {}) => async (browser) => {
  const page = await browser.newPage({ hasTouch, viewport: { width: 820, height: 556 } })
  // The background run shares a small CPU set. Capturing overlapping
  // instrument windows also composites their translucent glass and the scene.
  page.setDefaultTimeout(process.argv.includes('--background') ? 25000 : 4000)
  const issues = []
  page.on('pageerror', (e) => {
    issues.push(e.stack || e.message)
    console.log(e.stack || e.message)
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
  for (const file of ['preview.webp', 'intro.webm']) {
    await page.route(origin+file, route => route.fulfill({path: 'packages/waterfall-core/public/' + file}))
  }
  await page.goto(origin)
  await page.addScriptTag({ content: result.outputFiles[0].text })
  const fixture = page.locator('toolbar-fixture')
  if (!bare) {
    await showWindows(fixture, page)
    await page.evaluate(() => window.loadStudios())
  }
  await check(fixture, page)
  assert.deepEqual(issues, [])
  await page.close()
}

async function showWindows(fixture, page) {
  await page.setViewportSize({ width: 1420, height: 810 })
  await fixture.evaluate(async el => {
    el.popup = null
    el.full = true
    el.requestUpdate()
    await el.updateComplete
    // Render the entire production window tree without starting a GPU.
    const sheet = document.createElement('style')
    sheet.textContent = '.loading{display:none}'
    el.shadowRoot.append(sheet)
  })
}

// The fixture has no GPU. Set the two compositor flags directly so we
// can check the CSS for a single open window as well as an overlap.
const windowTitles = bench(async (fixture, page) => {
  await watchWindowActions(fixture)
  await page.setViewportSize({ width: 390, height: 844 })
  await fixture.evaluate(async el => {
    await el.showStudio('mixer')
    el.shadowRoot.querySelector('studio-glass').setAttribute('active', '')
  })
  const mixer = fixture.locator('studio-window#mixer')
  const bar = mixer.locator('section.glass > header').first()
  await checkWindowActions(mixer)
  const color = () => bar.evaluate(el => getComputedStyle(el).backgroundColor)
  const glass = fixture.locator('studio-glass')
  assert.ok(await bar.isVisible())
  assert.match(await color(), /^rgb\(/, 'the toolbar must not show through a single phone title')
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  })
  assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches))
  assert.match(await color(), /^rgb\(/)
  await session.send('Emulation.setEmulatedMedia', { features: [] })
  await session.detach()
  await glass.evaluate(el => el.setAttribute('layered', ''))
  assert.match(await color(), /^rgb\(/, 'the title stays solid with another window underneath')
  await mixer.evaluate(el => el.style.setProperty('--desk-bar', '#234567'))
  assert.equal(await color(), 'rgb(35, 69, 103)', 'a desktop skin still sets its own title color')
  await mixer.evaluate(el => el.style.removeProperty('--desk-bar'))
  await glass.evaluate(el => el.removeAttribute('layered'))
  await page.setViewportSize({ width: 844, height: 390 })
  assert.match(await color(), /^rgb\(/, 'the title stays solid in landscape')
  await page.setViewportSize({ width: 1420, height: 810 })
  assert.equal(await color(), 'rgba(0, 0, 0, 0)', 'a single wide window keeps the scene visible')
}, { hasTouch: true })

const header = bench(async (fixture, page) => {
  const failures = []
  let shortest = Infinity
  const widths = [
    320, 325, 345, 350, 355, 356, 360, 363, 364, 375, 376, 390, 400, 410, 411, 420, 421, 430, 456, 460, 475, 476, 480, 511, 512,
    532, 533, 550, 570, 571, 630, 660, 661, 675, 676, 695, 696, 710, 711, 740, 755, 756, 810, 811, 820, 850, 851, 900,
    870, 871, 957, 958, 965, 966, 976, 977, 1010, 1011, 1024, 1090, 1091, 1160, 1161, 1190, 1191, 1210, 1211, 1250, 1251, 1280,
    1290, 1291, 1350, 1351, 1360, 1361, 1439, 1440, 1441, 1460, 1461, 1480, 1481, 1580, 1581, 1500, 1501, 1600, 1601, 1660, 1661, 1730, 1731, 1920,
  ]
  for (const mode of ['tour', 'idle', 'manual']) {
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
  await fixture.evaluate(el => el.setTour('idle'))
  await page.setViewportSize({width:1440,height:820})
  const source = fixture.getByRole('link', {name:'WaterfallSim source on GitHub'})
  assert.equal(await source.innerText(), 'WɐtérfɐllSim')
  assert.equal(await source.locator('img').evaluate(img => img.complete && img.naturalWidth > 0),true)
  await page.screenshot({path:'.cache/brand-head.png',clip:{x:0,y:0,width:1440,height:85}})
  await fixture.evaluate(el=>el.help())
  for (const width of [960,320]) {
    await page.setViewportSize({width,height:750})
    const updates = fixture.getByRole('button',{ name:'Changes', exact:true })
    await updates.click()
    const changes = fixture.getByRole('dialog',{ name:'Changes' })
    assert.ok(await changes.locator('release-notes article').count() >= 2)
    assert.ok(await changes.evaluate(el=>el.scrollWidth<=el.clientWidth))
    await changes.getByRole('button',{name:'← Controls'}).click()
    assert.ok(await updates.evaluate(el=>el.matches(':focus')))
    const link = fixture.getByRole('button',{name:'Credits',exact:true})
    await link.click()
    const credits = fixture.getByRole('dialog',{name:'Credits'})
    await credits.getByText('Nuknuk X. Lollersons').waitFor()
    assert.equal(await credits.locator('dt').count(),11)
    assert.deepEqual(await credits.locator('aside a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
      ['https://www.legowelt.org/samples/', './LICENSE.txt', './THIRD-PARTY-NOTICES.txt'])
    const samples = credits.getByRole('link', { name: 'Legowelt', exact: true })
    assert.equal(await samples.getAttribute('target'), '_blank')
    assert.match(await samples.getAttribute('rel'), /\bnoopener\b/)
    const seal = credits.getByRole('img',{name:'The Waterfall Co.',exact:true})
    assert.ok(await seal.isVisible())
    assert.equal(await fixture.locator('company-seal').count(),1)
    const player = credits.getByRole('link', { name: 'Listen to Pressure Drop in a new tab' })
    assert.equal(await player.locator('company-seal').count(), 1)
    assert.equal(await player.evaluate(a => a.href), 'https://vaxhacker.github.io/pressure-drop/')
    assert.equal(await player.getAttribute('target'), '_blank')
    assert.ok(await player.evaluate(a => a.relList.contains('noopener') && a.relList.contains('noreferrer')))
    assert.equal(await credits.locator('blockquote').innerText(),
      'The brightest and best in waterfall simulation technologies, today and tomorrow.')
    assert.ok(await credits.evaluate(el=>el.scrollWidth<=el.clientWidth))
    await page.screenshot({path:'.cache/brand-credits-'+width+'.png'})
    const back = credits.getByRole('button', { name: '← Controls' })
    await back.press('Tab')
    assert.ok(await player.evaluate(a => a.matches(':focus-visible')))
    await back.click()
    assert.ok(await link.evaluate(el=>el.matches(':focus')))
    assert.equal(await fixture.locator('company-seal').count(),0)
  }
  await showWindows(fixture, page)
  await (await import('./volume-panel.mjs')).checkVolumePanel(page, page.locator('.utilities .volume'),
    () => fixture.evaluate(el => el.editable.audioLevel),
    () => page.screenshot({ path: '.cache/volume-panel.png' }))
  await page.setViewportSize({ width: 390, height: 780 })
  await fixture.evaluate(el => { el.explorerOpen = false; el.help(); return el.updateComplete })
  await (await import('./volume-panel.mjs')).checkVolumePanel(page, page.locator('.mobile-options .volume'),
    () => fixture.evaluate(el => el.editable.audioLevel))
  await fixture.evaluate(el => { el.popup = null; el.explorerOpen = true; el.requestUpdate(); return el.updateComplete })
  await page.setViewportSize({ width: 1420, height: 810 })
  if (!toolsOnly) await (await import('./motion-window.mjs')).checkMotionWindow(fixture, page)
  console.log(JSON.stringify(failures))
  assert.equal(failures.length, 0)
  console.log(widths.length * 4, 'toolbar layouts passed, shortest title', shortest)
}, { bare: true })

const owners = bench(async (fixture, page) => {
  await (await import('./bindings-device.mjs')).checkBindingOwners(fixture, page)
})
const bindings = bench(async (fixture, page) => {
  await (await import('./bindings-device.mjs')).checkBindings(fixture, page)
})

const desktop = bench(async (fixture, page) => {
  await (await import('./desktop-ink.mjs')).inspectDesktopInk(fixture, page)
  await (await import('./display-appearance.mjs')).checkDisplay(fixture,page)
  await (await import('./performance-panel.mjs')).checkPerformancePanel(fixture,page)
  await checkInputWindow(fixture,page)
})

// Scene changes replace the active preset. Keep them on their own page.
const handoffs = bench(async (fixture, page) => {
  await (await import('./handoffs.mjs')).checkHandoffs(fixture, page)
})

const designHistory = bench(async (fixture, page) => {
  await (await import('./design-history.mjs')).checkDesignHistory(fixture, page)
})

const debugTrace = bench(async (fixture, page) => {
  await (await import('./performance-trace.mjs')).checkDebugTrace(fixture, page)
})

const longChain = bench(async (fixture, page) => {
  await (await import('./source-history.mjs')).checkLongChain(fixture, page)
})

const sourceHistory = bench(async (fixture, page) => {
  await (await import('./source-history.mjs')).checkSourceHistory(fixture, page)
})

const octopusDecks = bench(async (fixture, page) => {
  await (await import('./octopus-handoff.mjs')).checkOctopusDecks(fixture, page)
})

const octopusRestore = bench(async (fixture, page) => {
  await (await import('./octopus-handoff.mjs')).checkOctopusRestore(fixture, page)
})

const previews = bench(async (fixture, page) => {
  const { auditPreviews } = await import('./preview-layout.mjs')
  const ids = ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed', 'history', 'panford', 'whitewater', 'spheres', 'ripplez',
    'oldgrowth', 'pelt', 'openwide', 'stacks', 'dryft', 'encascada']
  await auditPreviews(fixture, page, process.env.WATERFALL_APP_LAYOUTS === '1'
    ? undefined
    : { samples: [[1280, 720, ids], [820, 560, ids]] })
})

const { apps, checkAppMenu, checkAppWindows, watchWindowActions, checkWindowActions } = await import('./app-windows.mjs')
const appMenu = bench(checkAppMenu)
const appFolders = bench(async fixture => (await import('./app-launcher.mjs')).checkAppFolders(fixture))
const presetManager = bench(async (fixture, page) => (await import('./app-launcher.mjs')).checkPresetManager(fixture, page))
const customFolders = bench(async (fixture, page) => (await import('./app-launcher.mjs')).checkCustomFolders(fixture, page))
const appWindows = Object.fromEntries(inGroups(Object.entries(apps), 12).map((some) =>
  [`windows from ${some[0][0]} to ${some.at(-1)[0]}`, bench((fixture, page) => checkAppWindows(fixture, page, some))]))

const appsButton = bench(async (fixture, page) => {
  await (await import('./apps-button.mjs')).checkAppsButton(fixture, page)
})

const titleRoom = bench(async (fixture, page) => {
  await (await import('./title-device.mjs')).checkTitleRoom(fixture, page)
})

const showNow = async (browser) => {
  await (await import('./title-device.mjs')).checkShowNow(browser, result.outputFiles[0].text)
}

const pullouts = bench(async (fixture, page) => {
  // The campfire is lit in the window of a phone.
  await page.setViewportSize({ width: 375, height: 680 })
  await (await import('./tool-pullouts.mjs')).checkToolPullouts(fixture, page)
  if (!toolsOnly) await (await import('./app-windows.mjs')).checkCampfireWindow(fixture)
})

const toolFit = bench(async (fixture, page) => {
  await (await import('./tool-fit.mjs')).checkToolFit(fixture, page)
  await (await import('./river-device.mjs')).checkRiverWindow(fixture, page)
})
const hushFit = bench(async (fixture, page) => {
  await (await import('./hush-fit.mjs')).checkHushFit(fixture, page)
})
const tinselFit = bench(async (fixture, page) => {
  await (await import('./tinsel-fit.mjs')).checkTinselFit(fixture, page)
})

const { checkClickMapping, checkInputWindow, checkMixerMapping } = await import('./input-window.mjs')
const clickMapping = bench(checkClickMapping, { hasTouch:true })
const px24Mapping = bench(checkPX24Mapping, { hasTouch:true })
const mixerMapping = bench(checkMixerMapping)
const docks = bench(async (root, page) => (await import('./magnetic-docks.mjs')).checkDocks(root, page), { hasTouch: true })
const toolbarApps = bench(async (root, page) => (await import('./magnetic-docks.mjs')).checkToolbarApps(root, page), { hasTouch: true })
if (process.argv.includes('--docks')) {
  await runParts({ alone: { docks, toolbarApps } })
} else if (process.argv.includes('--orb')) {
  const { checkLauncher, checkTouchLauncher } = await import('./app-launcher.mjs')
  const launcher = bench((fixture, page) => checkLauncher(fixture, page, apps))
  const touch = browser => checkTouchLauncher(browser, result.outputFiles[0].text)
  await runParts({ alone: { appsButton, launcher, touch } })
} else if (process.argv.includes('--release-preflight')) {
  assert.equal(process.argv[1], fileURLToPath(import.meta.url), 'Diagnostics require a standalone invocation')
  assert.deepEqual(process.argv.slice(2), ['--release-preflight'])
  const { checkAppDirectory } = await import('./app-launcher.mjs')
  const directory = bench((fixture, page) => checkAppDirectory(fixture, page, apps))
  await runParts({ alone: { directory } })
} else if (process.argv.includes('--bindings')) {
  await runParts({ alone: { owners, bindings } })
} else if (process.argv.includes('--input-dispatch')) {
  await runParts({ alone: { owners, bindings, clickMapping, mixerMapping, handoffs, designHistory, sourceHistory, header } })
} else if (renames) {
  await runParts({ alone: { appTitles: bench(renames.checkRenamedApps) } })
} else if (process.argv.includes('--app-windows')) {
  await runParts({ sideBySide: { handoffs, appMenu, appFolders, presetManager, customFolders, windowTitles, ...appWindows } })
} else if (process.argv.includes('--window-titles')) {
  await runParts({ alone: { windowTitles } })
} else if (process.argv.includes('--presets')) {
  const monitor = bench(async (fixture, page) => (await import('./performance-panel.mjs')).checkPerformancePanel(fixture, page))
  const touch = async browser => (await import('./app-launcher.mjs')).checkTouchLauncher(browser, result.outputFiles[0].text)
  await runParts({ alone: { windowTitles, presetManager, appFolders, customFolders, monitor, touch } })
} else if (process.argv.includes('--sidechain')) {
  await runParts({alone:{clickMapping, px24Mapping, mixerMapping, mapping:bench(checkInputWindow), routeCurve:bench((fixture,page)=>checkInputWindow(fixture,page,true))}})
} else {
  const { checkInstrumentMaster, checkStreamInstruments, checkStreamMeters, checkVolumePlayback, checkSpeakerTape } = await import('./volume-panel.mjs')
  const playback = Object.fromEntries(['Match', 'A/B'].map(mode => [
    'master volume during ' + mode, bench((fixture, page) => checkVolumePlayback(fixture, page, mode)),
  ]))
  playback['Volume and SCRUBZ share the speaker tape'] = bench(checkSpeakerTape, { hasTouch: true })
  playback['instrument switches respect master silence'] = bench(checkInstrumentMaster)
  playback['instrument controls follow separate stream volume'] = bench(checkStreamInstruments)
  playback['instrument readouts follow separate stream volume'] = bench(checkStreamMeters)
  // Run just the Web Audio regressions with node tests/toolbar.mjs --volume.
  const sharing = process.argv.includes('--volume') ? undefined : await (await import('./sharing-window.mjs')).sharingChecks()
  await runUI(shard, runParts, !sharing ? { alone: playback } : {
    // Listen to each live audio graph in isolation.
    alone: { ...sharing.sound, ...playback },
    sideBySide: {
      ...(!toolsOnly && { ...appWindows, bindings, owners, desktop, clickMapping, px24Mapping, mixerMapping, handoffs, designHistory, sourceHistory, longChain, debugTrace, octopusRestore, octopusDecks, appMenu, appFolders, presetManager, customFolders, appsButton, titleRoom, showNow, hushFit, tinselFit }),
      launch, ...sharing.others, header, docks, toolbarApps, windowTitles, pullouts, toolFit, previews,
    },
  })
}
