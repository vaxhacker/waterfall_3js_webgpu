import { launcher, checkLauncher } from './app-launcher.mjs'
import { checkRanch } from './heydude-window.mjs'
import { strict as assert } from 'node:assert'

export const apps = {
  achievements: 'achievements-browser',
  history: 'history-browser',
  bindings: 'bindings-studio',
  pathfinder: 'pathfinder-studio',
  ditto: 'ditto-editor',
  waterfallscript: 'script-listener',
  events: 'event-viewer',
  onair: 'on-air',
  encascada: 'encascada-book',
  orbita:'clock-studio',
  textures:'texture-studio',
  designer:'waterfall-designer',
  spectra:'spectra-scope',
  lfo:'lfo-rack',
  px24: 'px24-studio',
  octopus: 'octopus-studio',
  sensor:'sensor-studio',
  interface: 'interface-studio',
  metal: 'metal-studio',
  drone: 'drone-studio',
  brin: 'brin-studio',
  choir: 'choir-studio',
  bells: 'bells-studio',
  falls: 'falls-studio',
  fire: 'fire-studio',
  synth: 'synth-studio',
  chant: 'chant-studio',
  grains: 'grain-studio',
  drums: 'break-editor',
  infinity: 'infinity-looper',
  agate: 'rhythm-studio',
  beamz: 'beamz-studio',
  orrery: 'orrery-studio',
  suno: 'suno-studio',
  moonbeamz: 'moonbeamz-studio',
  growroom: 'growroom-studio',
  opium: 'opium-studio',
  frondz: 'frondz-studio',
  treez: 'treez-studio',
  hydro: 'hydro-studio',
  debris: 'debris-studio',
  tension: 'tension-studio',
  openwide: 'open-wide-studio',
  shroomz: 'shroomz-studio',
  underwater: 'underwater-studio',
  fathomz: 'fathomz-studio',
  mudd: 'mudd-studio',
  videofx: 'video-effects-studio',
  videodub: 'video-dub',
  router: 'video-router',
  lightwriter: 'light-writer',
  pelt: 'pelt-studio',
  toxic: 'toxic-studio',
  hush: 'hush-studio',
  felis: 'felis-studio',
  heydude: 'heydude-studio',
  oldgrowth: 'old-growth-studio',
  tinsel: 'tinsel-studio',
  forecast: 'local-forecast',
  skybox: 'skybox-studio',
  birds: 'aviary-studio',
  crickets: 'mushikago-studio',
  field: 'field-recorder',
  apollo: 'apollo-studio',
  scripture: 'scripture-studio',
  saver: 'saver-studio',
  hall: 'hall-studio',
  lens: 'lens-controls',
  darkroom: 'darkroom-studio',
  altar: 'altar-studio',
  philter: 'philter-studio',
  demo: 'scene-exe',
  julia: 'julia-fracter',
  bash: 'bash-studio',
  videorack: 'video-rack',
  steel: 'steel-pan',
  carrier: 'carrier-studio',
  didgeridoo: 'wind-drone',
  spirit: 'spirit-studio',
  tekher: 'tekher-studio',
  rainmaker: 'rainmaker-studio',
  city: 'city-studio',
  wf2080: 'wf2080-studio',
  wf33: 'wf33-studio',
  leakypipe: 'leakypipe-studio',
  noisemachine: 'noise-machine-studio',
  puremoods: 'puremoods-studio',
  scrubz: 'scrubz-studio',
  beatdevil: 'beat-devil-studio',
  sankyoku: 'sankyoku-studio',
  panford: 'pan-ford-studio',
  resort: 'resort-studio',
  liquid: 'liquid-mixer',
  headworks: 'headworks-studio',
  boulder: 'boulder-studio',
  entrances: 'entrances-studio',
  cliffz: 'cliffz-studio',
  flood: 'flood-studio',
  ripplez: 'ripplez-studio',
  stacks: 'stacks-studio',
  farbank: 'farbank-studio',
  whitewater: 'whitewater-studio',
  foam: 'foam-studio',
  wrlds: 'wrlds-studio',
  river: 'upstream-river',
  icicle: 'icicle-studio',
  spheres: 'spheres-studio',
  gallium: 'gallium-studio',
  caldera: 'caldera-studio',
  walker: 'walker-house',
  chroma: 'chroma-flow',
  grip: 'grip-hand',
  campfire: 'campfire-studio',
  dryft: 'dryft-studio',
  orbit: 'orbit-controls',
  skip: 'skip-controls',
  splash: 'splash-controls',
  pour: 'pour-controls',
  drop: 'object-controls',
  loupe: 'loupe-controls',
  speed: 'speed-controls',
  droplets: 'droplet-studio',
}

const simulation = (fixture) =>
  fixture.evaluate((el) => ({
    audio: el.lab.audio.enabled,
    settings: JSON.stringify(el.lab.settings),
    paused: el.lab.sim.paused,
  }))

// A window may offer a filter as soon as it has shown real route rows.
// Observe the public event before opening it, independently of the header.
export async function watchWindowActions(fixture) {
  await fixture.evaluate(root => {
    root.addEventListener('routes-available', event => {
      const path = event.composedPath()
      if (path.some(el => el instanceof Element && el.matches('rack-add, app-preview'))) return
      const owner = path.find(el => el instanceof Element && el.matches('studio-window'))
      if (owner) owner.hasTestRoutes = true
    }, true)
  })
}

export async function checkWindowActions(shell) {
  const { id, heading, routes, labels, pressed, bus, inMixer } = await shell.evaluate(async el => {
    await el.updateComplete
    const bar = el.shadowRoot.querySelector('section.glass > header')
    const instrument = el.querySelector(':scope > instrument-view')?.spec
    return {
      bus: instrument?.bus, inMixer: instrument?.console,
      id: el.id, heading: el.heading, routes: !!el.hasTestRoutes,
      labels: [...bar.querySelectorAll('button')].map(button => button.getAttribute('aria-label')),
      pressed: bar.querySelector('button.used-routes')?.getAttribute('aria-pressed'),
    }
  })
  const expected = [`Fold ${heading}`, `Close ${heading}`]
  if (routes) expected.unshift(`Used routes only · ${heading}`)
  if (bus) expected.unshift(...(inMixer ? ['Chain in Mixer'] : ['Chain', 'Open in Mixer']))
  assert.deepEqual(labels, expected, `${id} title actions`)
  assert.equal(pressed, routes ? 'false' : undefined, `${id} must start with all routes visible`)
}

/** Opens these apps from the menu, folds them, opens them again and closes
 * them. Every open window makes each frame slower for all of them, eight times
 * slower with forty open, so give it a dozen or so at a time. */
export async function checkAppWindows(fixture, page, some) {
  await watchWindowActions(fixture)
  const menu = launcher(fixture)
  const state = () => simulation(fixture)
  const initial = await state()
  for (const [id, tag] of some) {
    await menu.choose(id)
    console.log('Checking Apps window', id)
    const shell = fixture.locator('studio-window#' + id)
    await shell.locator(tag).waitFor({ state: 'visible' })
    assert.equal(await shell.getAttribute('front'), '')
    await checkWindowActions(shell)
    assert.equal(await menu.trigger.getAttribute('aria-expanded'), 'false')
    if (id === 'scrubz') {
      const app = shell.locator('scrubz-studio')
      const linked = await app.evaluate(el => {
        const view = el.getRootNode().host
        return el.preview === false && el.muted === !view.audible && el.paused === !view.playing
          && el.jog === view.audio?.jog && el.shadowRoot.querySelector('tape-jog').jog === el.jog
      })
      assert.ok(linked, 'SCRUBZ must get the speaker tape and playback state from the open window')
      const torque = app.getByRole('slider', { name: 'Torque' })
      const inertia = app.getByRole('slider', { name: 'Inertia' })
      const brake = app.getByRole('slider', { name: 'Brake' })
      const values = () => Promise.all([torque, inertia, brake].map(slider => slider.inputValue()))
      await app.getByRole('button', { name: 'Direct' }).click()
      assert.deepEqual(await values(), ['94', '0', '98'])
      await app.getByRole('button', { name: 'Glide' }).click()
      assert.deepEqual(await values(), ['18', '78', '32'])
      await torque.press('ArrowUp')
      assert.deepEqual(await values(), ['19', '78', '32'])
      assert.equal(await app.getByRole('button', { name: 'Glide' }).getAttribute('aria-pressed'), 'false')
      await app.getByRole('button', { name: 'Studio' }).click()
      assert.deepEqual(await values(), ['50', '24', '65'])
    }
    if (id === 'octopus') await (await import('./octopus-device.mjs')).checkOctopus(shell.locator(tag), page)
    if (id === 'suno') {
      assert.ok(await shell.locator('header suno-mark:not([faceplate])').isVisible())
      assert.ok(await shell.locator('suno-studio suno-mark[faceplate]').isVisible())
    }
    if (id === 'orrery' || id === 'moonbeamz' || id === 'panford') {
      const button = await menu.trigger.boundingBox()
      const bounds = await shell.boundingBox()
      assert.ok(bounds.y >= button.y + button.height, id + ' covers the Apps button')
      assert.ok(bounds.y + bounds.height <= page.viewportSize().height)
    }
    if (id === 'designer') {
      const bounds = await shell.boundingBox()
      const viewport = page.viewportSize()
      assert.equal(bounds.width, Math.min(990, viewport.width - 16))
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= viewport.width)
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= viewport.height)
    }
    await page.mouse.move(1, 1)
    await shell.screenshot({ path: '.cache/window-' + id + '.png' })
    await shell.getByRole('button', { name: /^Fold / }).first().click()
    assert.ok(await shell.locator(tag).isHidden())
    await menu.choose(id)
    await shell.locator(tag).waitFor({ state: 'visible' })
    assert.equal(await shell.count(), 1)
  }
  assert.deepEqual(await state(), initial)
  if (some.some(([id]) => id === 'droplets')) {
    const droplets = fixture.locator('#droplets')
    await droplets.locator('header h2').dblclick()
    assert.ok(await droplets.locator('droplet-studio').isHidden())
    await droplets.locator('header h2').dblclick()
    await droplets.locator('droplet-studio').waitFor()
  }
  for (const [id] of some.toReversed()) {
    const shell = fixture.locator('studio-window#' + id)
    await shell
      .getByRole('button', { name: /^Close / })
      .first()
      .click()
    await shell.waitFor({ state: 'detached' })
  }
  assert.deepEqual(await state(), initial)
}

/** The menu itself, every window open at once, and a window on a phone. */
export async function checkAppMenu(fixture, page) {
  await checkLauncher(fixture, page, apps)
  const state = () => simulation(fixture)
  const initial = await state()
  // One frame takes long under so many windows, so they are opened and closed
  // from inside the page, without a mouse that waits for frames.
  const wrong = await fixture.evaluate(async (el, apps) => {
    const wrong = [], shell = (id) => el.shadowRoot.querySelector('studio-window#' + id)
    const find = (root, tag) => {
      for (const node of root.querySelectorAll('*')) {
        const found = node.localName === tag ? node : node.shadowRoot && find(node.shadowRoot, tag)
        if (found) return found
      }
    }
    for (const [id] of apps) {
      await el.openInstrument(id)
      if (!shell(id)?.hasAttribute('front')) wrong.push(id + ' did not open in front')
    }
    await new Promise(requestAnimationFrame)
    for (const [id, tag] of apps) if (!find(shell(id), tag)?.getClientRects().length) wrong.push(id + ' is not shown')
    for (const [id] of apps.toReversed()) {
      shell(id).shadowRoot.querySelector('button[aria-label^="Close "]').click()
      await el.updateComplete
      if (shell(id)) wrong.push(id + ' did not close')
    }
    return wrong
  }, Object.entries(apps))
  assert.deepEqual(wrong, [])
  assert.deepEqual(await state(), initial)
  const mobile = launcher(fixture)
  for (const [width, target, icon] of [[320, 36, 36], [375, 44, 44]]) {
    await page.setViewportSize({ width, height: 680 })
    await mobile.trigger.locator('waterfall-orb svg').waitFor()
    const touch = await mobile.trigger.boundingBox()
    assert.ok(touch.width >= target && touch.height >= 44 && touch.y >= 0 && touch.y < 60 && touch.x + touch.width <= width)
    const glass = await mobile.trigger.getAttribute('data-finish') === 'glass'
    assert.equal(await mobile.trigger.locator('waterfall-orb').evaluate(el => el.offsetWidth), glass ? icon : icon - 3)
  }
  await mobile.choose('steel')
  await fixture.locator('#steel steel-pan').waitFor()
  assert.deepEqual(await state(), initial)
  const box = await fixture.locator('#steel').boundingBox()
  assert.ok(
    box.x >= 0 && box.x + box.width <= 375 && box.y >= 0 && box.y + box.height <= 680,
    JSON.stringify(box),
  )
  await fixture.locator('#steel').getByRole('button', {name:/^Close /}).first().click()
  await fixture.locator('#steel').waitFor({state:'detached'})
  await mobile.choose('heydude')
  const ranch = fixture.locator('studio-window#heydude')
  await checkRanch(ranch.locator('heydude-studio'))
  await ranch.getByRole('button', { name: /^Close / }).first().click()
  await ranch.waitFor({ state: 'detached' })
  // The open face fills a phone. After folding, Apps must be reachable
  // through the normal hit test, including after an orientation change.
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 390, height: 844 })
  await mobile.choose('panford')
  const pan = fixture.locator('studio-window#panford')
  await pan.getByRole('button', { name: /^Fold / }).first().click()
  await pan.getByRole('button', { name: /^Expand / }).first().waitFor()
  for (const [width, height] of [[390, 844], [844, 390], [820, 1180]]) {
    await page.setViewportSize({ width, height })
    await mobile.trigger.click({ trial: true })
  }
  await pan.getByRole('button', { name: /^Close / }).first().click()
  await pan.waitFor({ state: 'detached' })
  await page.setViewportSize(viewport)
  assert.deepEqual(await state(), initial)
}

// Exercise the real event path through the window and back to the simulator.
// A scene fire and a sound source can be used independently.
export async function checkCampfireWindow(fixture) {
  const menu = launcher(fixture)
  const state = () => fixture.evaluate(({ lab }) => [lab.settings.fire, lab.sim.quench.out, lab.audio.enabled])
  const before = await state()
  assert.deepEqual(before.slice(0, 2), [false, false])
  await menu.trigger.click()
  const results = () => menu.dialog.getByRole('option').evaluateAll(rows => rows.map(el => el.dataset.app))
  await menu.search.fill('#fire #audio')
  assert.deepEqual(await results(), ['fire'])
  await menu.search.fill('#fire #light')
  assert.deepEqual(await results(), ['campfire'])
  await menu.search.press('Enter')
  const shell = fixture.locator('studio-window#campfire')
  const panel = shell.locator('campfire-studio')
  const power = panel.getByRole('switch', {name: 'Campfire'})
  await power.waitFor()
  assert.deepEqual(await state(), before)
  await power.click()
  await panel.locator('[data-state="Burning"]').waitFor()
  assert.deepEqual(await state(), [true, false, before[2]])
  await panel.getByRole('button', {name: 'Douse fire'}).click()
  await panel.locator('[data-state="Doused"]').waitFor()
  assert.deepEqual(await state(), [true, true, before[2]])
  await panel.getByRole('button', {name: 'Relight', exact: true}).click()
  await panel.locator('[data-state="Burning"]').waitFor()
  assert.deepEqual(await state(), [true, false, before[2]])
  await power.click()
  assert.deepEqual(await state(), before)
  await shell.getByRole('button', {name: 'Close Campfire'}).click()
  await shell.waitFor({state:'detached'})
  console.log('Campfire in Apps · keywords, lighting, quenching and relighting the same fire passed')
}
