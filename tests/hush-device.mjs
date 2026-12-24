import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// The HUSH window with a real pointer, finger and keyboard on the land of a
// scene, without WebGPU. Prints stand in for the deer on the map.
const { outputFiles } = await build({
  stdin: {
    contents: `
      import './src/ui/hush'
      import './src/ui/studio-window'
      import './src/ui/deer-grip'
      import { landscapes } from './src/gpu/cache'
      import { CameraRig } from './src/sim/camera'
      import { readDeer } from './src/sim/placed-deer'
      import { inPicture } from './src/sim/scene-crop'
      import { applyPatch } from './src/sim/recipe'
      import { preset, presets } from './src/sim/settings'
      import { hushKeys, hushLooks } from './src/ui/hush-settings'
      import { herdingOf } from './src/ui/herding'
      import { revealSetting } from './src/ui/reveal'
      import { updateWindowStyle } from './src/ui/window-theme'
      const scene = preset(presets.findIndex(p => p.name === 'Golden Hour')), { terrain } = landscapes.read(scene)
      const shell = Object.assign(document.createElement('studio-window'), { id: 'hush', className: 'instrument', heading: 'HUSH', subtitle: 'Golden Hour' })
      const studio = document.createElement('hush-studio'), grip = document.createElement('deer-grip'), camera = new CameraRig()
      camera.frame(scene)
      camera.update(innerWidth / innerHeight, scene.fov, 0, scene, terrain)
      Object.assign(studio, { readTerrain: () => terrain, readLand: () => terrain, running: true, pins: [] })
      Object.assign(grip, { land: terrain, camera })
      // The same scene as one deep lake.
      const lake = Object.assign(Object.create(terrain), { at: () => -9 })
      window.sink = (deep) => {
        studio.readLand = () => deep ? lake : terrain
        studio.requestUpdate()
        return studio.updateComplete
      }
      window.start = (patch = {}) => {
        window.sent = []
        studio.settings = studio.live = grip.settings = { ...scene, ...patch }
        return studio.updateComplete
      }
      const take = ({ detail }) => {
        window.sent.push(detail)
        studio.settings = studio.live = grip.settings = applyPatch(studio.settings, detail)
      }
      studio.addEventListener('tune', take)
      grip.addEventListener('tune', take)
      window.signals = []
      for (const name of ['map-lfo', 'pin-setting']) studio.addEventListener(name, ({ detail }) => window.signals.push([name, detail]))
      Object.assign(window, { studio, grip, hushKeys, hushLooks, reveal: (key) => revealSetting(studio, key), herd: () => readDeer(studio.settings.deer).filter(Boolean),
        inScene: (x, y, z) => { const p = inPicture(camera.camera, x, y, z); return [p.x * innerWidth, p.y * innerHeight] },
        stands: () => herdingOf(studio.settings, terrain).herd.map(({ slot, x, y, z }) => ({ slot, x, y, z })) })
      updateWindowStyle(shell.style, scene)
      window.start()
      shell.append(studio)
      document.body.append(grip, shell)
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'dataurl' },
  plugins: [litStyles],
  bundle: true, target: 'es2022', write: false, format: 'iife',
})

async function open(browser, { width, height, phone = false }) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone })
  const page = await context.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;background:#543"></body>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const cdp = await context.newCDPSession(page), studio = page.locator('hush-studio')
  const rest = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] })
  const down = async (at) => {
    if (phone) return touch('touchStart', at)
    await page.mouse.move(...at)
    await page.mouse.down()
  }
  const move = async ([x0, y0], [x1, y1]) => {
    for (let i = 1; i <= 10; i++) {
      const at = [x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10]
      await (phone ? touch('touchMove', at) : page.mouse.move(...at))
    }
    await rest()
  }
  const up = async () => { await (phone ? touch('touchEnd') : page.mouse.up()); await rest() }
  await studio.locator('deer-map .ground > canvas').waitFor()
  await rest()
  return {
    page, context, errors, studio, rest, down, move, up,
    drag: async (a, b) => { await down(a); await move(a, b); await up() },
    middle: async (locator) => { const { x, y, width, height } = await locator.boundingBox(); return [x + width / 2, y + height / 2] },
    asked: async () => { await rest(); return page.evaluate(() => window.sent.splice(0)) },
    herd: () => page.evaluate(() => window.herd()),
    button: (name) => studio.getByRole('button', { name, exact: true }),
    choice: (name) => studio.getByRole('radio', { name, exact: true }),
    slider: (name) => studio.getByRole('slider', { name, exact: true }),
  }
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`)

async function desktop(browser) {
  const t = await open(browser, { width: 1600, height: 1000 }), { page, studio, asked, herd, button, choice, slider, middle, drag, rest } = t
  const deer = studio.locator('.deer'), chosen = studio.locator('.deer[aria-pressed=true]'), map = studio.locator('deer-map')
  assert.deepEqual(await asked(), [], 'opening changes nothing')
  assert.equal(await studio.locator('.count output').textContent(), '0 of 9')

  // With no deer yet, the choices are about the first one.
  await choice('Doe').click()
  await choice('Grazing').click()
  assert.deepEqual(await asked(), [])
  await button('Add a deer').click()
  assert.deepEqual((await herd()).map(({ role, stance }) => [role, stance]), [['female', 'Grazing']])
  await choice('Buck').click()
  await choice('Standing').click()
  assert.deepEqual((await herd()).map(({ role, stance }) => [role, stance]), [['male', 'Standing']])
  await button('Add a deer').click()
  assert.equal(await deer.count(), 2)
  assert.equal(await chosen.getAttribute('data-slot'), '1', 'the new one has the ring')

  // Drag, take back, and turn.
  const before = await herd(), at = await middle(chosen), { width, ...corner } = await map.boundingBox(), meter = width / 15.4
  await drag(at, [at[0] + 1.2 * meter + 5, at[1] + .6 * meter])
  const moved = await herd()
  assert.ok(Math.hypot(moved[1].x - before[1].x, moved[1].z - before[1].z) > .5, 'the deer went along')
  assert.deepEqual(moved[0], before[0], 'the other stays')
  const again = await middle(chosen)
  await t.down(again)
  await t.move(again, [corner.x + 7.3 * meter, corner.y + 2.4 * meter])
  assert.equal(await studio.locator('.hand').count(), 1, 'under the falls the map marks where the hand is')
  assert.equal(await page.locator('deer-grip .hand').count(), 1, 'and so does the scene')
  await page.keyboard.press('Escape')
  await t.up()
  assert.deepEqual(await herd(), moved, 'Escape puts it back')
  assert.equal(await page.locator('.hand').count(), 0)
  const turn = studio.locator('drag-target.turn'), handle = await middle(turn), ring = await middle(chosen)
  await drag(handle, [ring[0] + 90, ring[1]])
  near((await herd())[1].heading, 90, 12, 'it faces right')

  // The keyboard does the same.
  await asked()
  await chosen.focus()
  const [, start] = await herd()
  await chosen.press('ArrowUp')
  await chosen.press('Shift+ArrowUp')
  const [, walked] = await herd()
  assert.ok(walked.z < start.z - .5, `arrows take it toward the falls, from ${start.z} to ${walked.z}`)
  await turn.locator('[role=slider]').press('ArrowRight')
  assert.notEqual((await herd())[1].heading, walked.heading)
  await chosen.press('Delete')
  assert.equal(await deer.count(), 1)
  assert.equal(await chosen.evaluate((el) => el.matches(':focus')), true, 'the next one has the focus')

  // One that is deleted in the hand stays away when the mouse passes another.
  await button('Add a deer').click()
  const grabbed = await middle(chosen)
  await t.down(grabbed)
  await t.move(grabbed, [grabbed[0] + .8 * meter, grabbed[1] + .4 * meter])
  await page.keyboard.press('Delete')
  await t.move([grabbed[0] + .8 * meter, grabbed[1] + .4 * meter], [corner.x + 7 * meter, corner.y + 8 * meter])
  await t.up()
  assert.equal((await herd()).length, 1)
  const passed = await middle(deer)
  await t.move([passed[0] - 12, passed[1]], [passed[0] + 12, passed[1]])
  assert.equal((await herd()).length, 1, 'it does not come back')
  assert.equal(await map.getAttribute('held'), null)
  await drag(await middle(deer), [passed[0] + .5 * meter, passed[1]])
  assert.equal((await herd()).length, 1, 'and the next drag is a new one')

  // A free spot takes another, and the cross sends it away.
  const box = await map.boundingBox()
  await page.mouse.click(box.x + .2 * box.width, box.y + .62 * box.height)
  assert.equal((await herd()).length, 2)
  near((await herd())[1].x, -8 + .2 * 15.4, 1.6, 'it stands where the map was pressed')
  await studio.locator('.off').click()
  assert.equal((await herd()).length, 1)
  await button('Clear').click()
  assert.deepEqual(await herd(), [])
  assert.equal(await button('Clear').isDisabled(), true)
  for (let i = 0; i < 9; i++) await button('Add a deer').click()
  assert.equal(await studio.locator('.count output').textContent(), '9 of 9')
  assert.equal(await button('Add a deer').isDisabled(), true)

  // Where no ground carries a deer it says so, until there is one.
  const told = studio.getByText('There is no ground for a deer here.', { exact: true })
  await button('Clear').click()
  await page.evaluate(() => window.sink(true))
  assert.equal(await told.count(), 0)
  await button('Add a deer').click()
  assert.ok(await told.isVisible())
  assert.deepEqual(await herd(), [])
  await page.evaluate(() => window.sink(false))
  assert.equal(await told.count(), 0, 'other land, another chance')
  await button('Add a deer').click()
  assert.equal(await studio.locator('.count output').textContent(), '1 of 9')

  // Looks set everything, go round, and make way for a change of one's own.
  await asked()
  await button('Next ready-made look').click()
  const looks = await page.evaluate(() => window.hushLooks), names = Object.keys(looks), pill = studio.locator('look-pill')
  /** Everything a look sets, with as many deer. Where they stand depends on the scene. */
  const picked = async (name) => {
    const [{ deer, ...rest }, more] = await asked(), { deer: herd, ...look } = looks[name]
    assert.equal(more, undefined)
    assert.deepEqual([rest, deer.length], [look, herd.length], name)
  }
  await picked(names[0])
  assert.match(await pill.locator('[part~=trigger]').first().textContent(), new RegExp(names[0]))
  await button('Previous ready-made look').click()
  await picked(names.at(-1))
  await choice('Red').click()
  assert.deepEqual(await asked(), [{ deerKind: 'Red deer' }])
  assert.equal(await choice('Stag').count(), 1, 'a red buck is a stag')
  assert.match(await pill.locator('[part~=trigger]').first().textContent(), /Your own/)
  await button('Next ready-made look').click()
  await picked(names[0]) // The next one follows the last one.

  // Every setting is there once, with its LFO and pin buttons.
  assert.ok(await studio.getByText('How often they lift their heads, prick their ears and look around.').isVisible())
  await slider('Watchfulness').press('ArrowRight')
  assert.equal(Object.keys((await asked())[0]).join(), 'deerAlert')
  assert.equal(await studio.locator('flow-slider').count(), 10)
  await button('Map LFO · Spots').click()
  await button('LFO A · Spots').click()
  await button('Map LFO · Spots').click()
  await button('Pin Kind of deer').click()
  assert.deepEqual(await page.evaluate(() => window.signals), [['map-lfo', { key: 'deerSpots', bit: 1 }], ['pin-setting', 'deerKind']])
  await page.evaluate(() => { window.studio.live = { ...window.studio.settings, deerWet: .9 } })
  assert.equal(await studio.getByLabel('Live Wet fur').count(), 1)
  await page.evaluate(() => { window.studio.live = window.studio.settings })
  const missing = await page.evaluate(async () => {
    const lost = []
    for (const key of window.hushKeys) if (!await window.reveal(key)) lost.push(key)
    return lost
  })
  assert.deepEqual(missing, [], 'search reaches every control')
  await page.evaluate(() => window.start({ ...window.hushLooks['Buck in the mist'], deerMovement: 0 }))
  assert.equal(await studio.getByRole('slider', { name: 'Watchfulness', disabled: true }).count(), 1)

  // The same ring in the scene.
  await page.evaluate(() => {
    document.querySelector('#hush').hidden = true
    return window.start(window.hushLooks['Red stag'])
  })
  await rest()
  const third = () => page.evaluate(() => window.stands()[2])
  const first = await third(), foot = await page.evaluate(({ x, y, z }) => window.inScene(x, y, z), first)
  await drag(foot, [foot[0] + 70, foot[1] + 8])
  const after = await third()
  assert.ok(after.x > first.x + .2, `the deer in the scene goes right, from ${first.x} to ${after.x}`)
  assert.equal(await page.locator('deer-grip .ring').count(), 1)
  const [, , { heading }] = await herd(), print = await middle(page.locator('deer-grip .turn'))
  await drag(print, [print[0] - 140, print[1]])
  assert.notEqual((await herd())[2].heading, heading)
  await page.evaluate(() => { document.querySelector('#hush').hidden = false })

  for (const width of [960, 768, 620, 390, 320]) {
    await page.setViewportSize({ width, height: 815 })
    await rest()
    const wide = await studio.evaluate((el) => [el, ...el.shadowRoot.querySelectorAll('article, section, .count, .level, flow-slider, picture-choice, look-pill, deer-map')]
      .filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.param ?? n.localName))
    assert.deepEqual(wide, [], `${width} px`)
  }
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

async function phone(browser) {
  const t = await open(browser, { width: 390, height: 844, phone: true }), { page, studio, herd, middle, drag, rest } = t
  await page.evaluate(() => window.start(window.hushLooks['Fallow herd']))
  await studio.locator('deer-map').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await rest()
  const map = await studio.locator('deer-map').boundingBox()
  assert.ok(map.width >= 350 && map.height >= 290, `the map is wide enough for a thumb, ${map.width} × ${map.height}`)
  const scrolled = () => page.evaluate(() => document.querySelector('#hush').shadowRoot.querySelector('#content').scrollTop)
  const top = await scrolled(), before = await herd(), second = studio.locator('.deer[data-slot="2"]'), at = await middle(second)
  await drag(at, [at[0] + 50, at[1] - 30])
  assert.equal(await scrolled(), top, 'a finger on a deer does not scroll')
  assert.notDeepEqual((await herd())[2], before[2])
  assert.equal(await studio.locator('.deer[aria-pressed=true]').getAttribute('data-slot'), '2')
  // Beside the deer the page scrolls, and nothing is added.
  await drag([map.x + 195, map.y + 200], [map.x + 195, map.y + 60])
  assert.ok(await scrolled() > top + 40)
  assert.equal((await herd()).length, 5)
  // A finger on the name moves the window up, clear of the bank below, and down again.
  const shell = page.locator('#hush'), height = async () => (await shell.boundingBox()).y
  const title = async () => { const { x, y, height } = await shell.locator('.handle').boundingBox(); return [x + 60, y + height / 2] }
  const docked = await height(), name = await title()
  await drag(name, [name[0], name[1] - 150])
  near(await height(), docked - 150, 1, 'the window follows the finger')
  const raised = await title()
  await drag(raised, [raised[0], raised[1] + 90])
  near(await height(), docked - 60, 1, 'and comes down again')
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

export async function checkHush(browser) {
  await desktop(browser)
  await phone(browser)
  console.log('HUSH · 12 settings, map, ring in the scene, looks, phone')
}
