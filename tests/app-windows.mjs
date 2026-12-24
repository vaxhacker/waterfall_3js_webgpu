import { launcher, checkLauncher } from './app-launcher.mjs'
import { strict as assert } from 'node:assert'

export const apps = {
  achievements: 'achievements-browser',
  history: 'history-browser',
  ditto: 'ditto-editor',
  lisp: 'lisp-listener',
  events: 'event-viewer',
  onair: 'on-air',
  encascada: 'encascada-book',
  orbita:'clock-studio',
  textures:'texture-studio',
  designer:'waterfall-designer',
  spectra:'spectra-scope',
  lfo:'lfo-rack',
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
  steel: 'steel-pan',
  carrier: 'carrier-studio',
  didgeridoo: 'wind-drone',
  spirit: 'spirit-studio',
  tekher: 'tekher-studio',
  rainmaker: 'rainmaker-studio',
  city: 'city-studio',
  wf2080: 'wf2080-studio',
  sankyoku: 'sankyoku-studio',
  panford: 'pan-ford-studio',
  resort: 'resort-studio',
  liquid: 'liquid-mixer',
  headworks: 'headworks-studio',
  boulder: 'boulder-studio',
  flood: 'flood-studio',
  ripplez: 'ripplez-studio',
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

export async function checkAppWindows(fixture, page) {
  await page.setViewportSize({ width: 1420, height: 810 })
  const menu = launcher(fixture)
  await checkLauncher(fixture, page, apps)
  const state = () =>
    fixture.evaluate((el) => ({
      audio: el.lab.audio.enabled,
      settings: JSON.stringify(el.lab.settings),
      paused: el.lab.sim.paused,
    }))
  const initial = await state()
  for (const [id, tag] of Object.entries(apps)) {
    await menu.choose(id)
    console.log('Checking Apps window', id)
    const shell = fixture.locator('studio-window#' + id)
    await shell.locator(tag).waitFor({ state: 'visible' })
    assert.equal(await shell.getAttribute('front'), '')
    assert.equal(await menu.trigger.getAttribute('aria-expanded'), 'false')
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
  const droplets = fixture.locator('#droplets')
  await droplets.locator('header h2').dblclick()
  assert.ok(await droplets.locator('droplet-studio').isHidden())
  await droplets.locator('header h2').dblclick()
  await droplets.locator('droplet-studio').waitFor()
  for (const id of Object.keys(apps).reverse()) {
    const shell = fixture.locator('studio-window#' + id)
    await shell
      .getByRole('button', { name: /^Close / })
      .first()
      .click()
    await shell.waitFor({ state: 'detached' })
  }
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
