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
      const studio = document.createElement('hush-studio'), camera = new CameraRig()
      camera.frame(scene)
      camera.update(innerWidth / innerHeight, scene.fov, 0, scene, terrain)
      Object.assign(studio, { readTerrain: () => terrain, readLand: () => terrain, running: true, pins: [] })
      // The same scene as one deep lake.
      const lake = Object.create(terrain, { heights: { value: terrain.heights.map(() => -9) } })
      window.sink = (deep) => {
        studio.readLand = () => deep ? lake : terrain
        studio.requestUpdate()
        return studio.updateComplete
      }
      window.visit = (name) => {
        const next = name ? preset(presets.findIndex(p => p.name === name)) : scene, there = landscapes.read(next).terrain
        Object.assign(studio, { readTerrain: () => there, readLand: () => there, settings: next, live: next })
        return studio.updateComplete
      }
      // The search for places runs between the frames.
      window.places = async (what = 'done') => { while (!studio.offer?.[what]) await new Promise((next) => setTimeout(next, 20)); await studio.updateComplete }
      window.start = (patch = {}) => {
        window.sent = []
        studio.settings = studio.live = { ...scene, ...patch }
        return studio.updateComplete
      }
      const take = ({ detail }) => {
        window.sent.push(detail)
        studio.settings = studio.live = applyPatch(studio.settings, detail)
      }
      studio.addEventListener('tune', take)
      window.signals = []
      for (const name of ['map-lfo', 'pin-setting']) studio.addEventListener(name, ({ detail }) => window.signals.push([name, detail]))
      Object.assign(window, { studio, hushKeys, hushLooks, reveal: (key) => revealSetting(studio, key), herd: () => readDeer(studio.settings.deer).filter(Boolean), read: (text) => readDeer(text).filter(Boolean),
        inScene: (x, y, z) => { const p = inPicture(camera.camera, x, y, z); return [p.x * innerWidth, p.y * innerHeight] },
        stands: () => herdingOf(studio.settings, terrain).herd.map(({ slot, x, y, z }) => ({ slot, x, y, z })) })
      updateWindowStyle(shell.style, scene)
      window.start()
      shell.append(studio)
      document.body.append(shell)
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
  await page.evaluate(() => window.places())
  await rest()
  return {
    page, context, errors, studio, rest, down, move, up,
    drag: async (a, b) => { await down(a); await move(a, b); await up() },
    middle: async (locator) => { const { x, y, width, height } = await locator.boundingBox(); return [x + width / 2, y + height / 2] },
    asked: async () => { await rest(); return page.evaluate(() => window.sent.splice(0)) },
    herd: () => page.evaluate(() => window.herd()),
    button: (name) => studio.getByRole('button', { name, exact: true }),
    // A pose can have the name of a whole group under the map.
    choice: (name) => studio.locator('.this, .all').getByRole('radio', { name, exact: true }),
    slider: (name) => studio.getByRole('slider', { name, exact: true }),
  }
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`)

// Project both handles into a known part of the portrait without needing WebGPU.
// The portrait ignores pointers over the artwork, but the prints must accept them.
async function pullAntlers({ studio, middle, drag, rest }) {
  await studio.locator('deer-portrait deer-glass').evaluate(el => el.follow((_, joint, [x]) => ({ x: .5 + Math.sign(x) * .12, y: .45 })))
  await rest()
  const grips = studio.locator('deer-portrait drag-target'), age = () => studio.evaluate(el => el.settings.deerAntlers)
  assert.equal(await grips.count(), 2)
  const before = await age(), [x, y] = await middle(grips.first())
  await drag([x, y], [x, y + 20])
  const shorter = await age()
  assert.ok(shorter < before, 'pull down to shorten')
  const [u, v] = await middle(grips.last())
  await drag([u, v], [u, v - 20])
  assert.ok(await age() > shorter, 'pull the other antler up to grow both')
}

async function desktop(browser) {
  const t = await open(browser, { width: 1600, height: 1000 }), { page, studio, asked, herd, button, choice, slider, middle, drag, rest } = t
  const place = studio.locator('deer-map .place'), arrangement = studio.locator('.herds button'), deer = studio.locator('.deer'), chosen = studio.locator('.deer[aria-pressed=true]'), map = studio.locator('deer-map')
  assert.deepEqual(await asked(), [], 'opening changes nothing')
  assert.equal(await studio.locator('.count output').textContent(), '0 of 9')

  await pullAntlers(t)
  await asked()
  // With no deer yet, the choices are about the first one.
  await choice('Doe').click()
  assert.equal(await studio.locator('deer-portrait drag-target').count(), 0)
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
  const mark = await middle(place.first())
  await drag(at, mark)
  const moved = await herd()
  near(moved[1].x, (mark[0] - corner.x) / meter - 8, .8, 'it goes to the free place it is pulled to')
  assert.deepEqual(moved[0], before[0], 'the other stays')
  const again = await middle(chosen)
  await t.down(again)
  await t.move(again, [corner.x + 7.3 * meter, corner.y + 2.4 * meter])
  assert.equal(await studio.locator('.why').textContent(), 'The falls come down here', 'it stays behind the hand and says why')
  assert.ok(await place.count() > 0, 'the free places stay on the map')
  await page.keyboard.press('Escape')
  await t.up()
  assert.deepEqual(await herd(), moved, 'Escape puts it back')
  await page.waitForTimeout(550)
  assert.equal(await studio.locator('.why').textContent(), '')
  const turn = studio.locator('drag-target.turn'), handle = await middle(turn), ring = await middle(chosen)
  await drag(handle, [ring[0] + 90, ring[1]])
  near((await herd())[1].heading, 90, 12, 'it faces right')

  // The keyboard does the same.
  await asked()
  await chosen.focus()
  let [, walked] = await herd(), steps = 0
  for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown']) {
    await chosen.press(key)
    const [, now] = await herd()
    steps += +(Math.hypot(now.x - walked.x, now.z - walked.z) > .05)
    walked = now
  }
  assert.ok(steps >= 3, `arrows took it ${steps} of 4 steps`)
  for (const key of ['Shift+ArrowLeft', 'Shift+ArrowRight']) await chosen.press(key)
  const [, hopped] = await herd()
  assert.ok(Math.hypot(hopped.x - walked.x, hopped.z - walked.z) > .8, 'with Shift to another place')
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

  // Another scene ends the drag, with deer of its own and without any.
  const list = () => page.evaluate(() => window.studio.settings.deer), mine = await list()
  await page.mouse.click(...await middle(place.last()))
  const other = await list()
  assert.notEqual(other, mine)
  for (const next of [other, '']) {
    await page.evaluate((deer) => window.start({ deer }), mine)
    const taken = await middle(chosen), gone = [taken[0] + .5 * meter, taken[1]]
    await t.down(taken)
    await t.move(taken, gone)
    assert.equal((await asked()).length > 0, true)
    await page.evaluate((deer) => window.start({ deer }), next)
    await t.move(gone, [gone[0] + .5 * meter, gone[1]])
    await t.up()
    // Where the new scene has none, nobody hears the pointer come up.
    if (!next) await page.evaluate((deer) => window.start({ deer }), other)
    const theirs = await middle(deer.first())
    await t.move([theirs[0] - 12, theirs[1]], [theirs[0] + 12, theirs[1]])
    assert.deepEqual(await asked(), [], 'the herd of the scene before does not come along')
    assert.equal(await map.getAttribute('held'), null)
  }
  await page.evaluate((deer) => window.start({ deer }), mine)

  // A press on a free place sends the chosen one there, and nothing else on the map adds one.
  const goal = await middle(place.last()), [stood] = await herd()
  await page.mouse.click(...goal)
  assert.equal((await herd()).length, 1)
  assert.notDeepEqual((await herd())[0], stood)
  near((await herd())[0].x, (goal[0] - corner.x) / meter - 8, .8, 'it stands where the place was')
  const box = await map.boundingBox(), all = await herd()
  await page.mouse.click(box.x + .5 * box.width, box.y + .95 * box.height)
  assert.deepEqual(await herd(), all, 'the open water takes nobody')
  await button('Add a deer').click()
  await studio.locator('.off').click()
  assert.equal((await herd()).length, 1)
  await button('Clear').click()
  assert.deepEqual(await herd(), [])
  assert.equal(await button('Clear').isDisabled(), true)
  // Without deer a press on a place puts one there.
  await place.first().click()
  assert.equal((await herd()).length, 1)
  await button('Clear').click()
  const full = studio.getByText('There is no other good place here.', { exact: true })
  for (let i = 0; i < 9 && !await full.count(); i++) await button('Add a deer').click()
  const many = (await herd()).length
  assert.ok(many >= 3 && (many === 9 || await full.isVisible()), `${many} deer have a place`)

  // A picture puts a whole arrangement in their place. This takes the last one with more than one deer.
  let last = await arrangement.count()
  assert.ok(last >= 2, 'there is a choice of arrangements')
  do {
    assert.ok(last, 'an arrangement has more than one deer')
    await asked()
    await arrangement.nth(--last).click()
  } while ((await herd()).length < 2)
  assert.equal(await arrangement.nth(last).getAttribute('aria-checked'), 'true')
  for (const one of await deer.all()) {
    await one.press('Enter')
    const [x, y] = await middle(studio.locator('.off'))
    for (const other of await studio.locator('.deer[aria-pressed=false]').all()) {
      const [left, top] = await middle(other)
      assert.ok(Math.hypot(x - left, y - top) > 28, 'the button that takes a deer away covers no other one')
    }
  }
  const [{ deer: arranged }, ...others] = await asked()
  assert.deepEqual([others.length, await herd()], [0, await page.evaluate((text) => window.read(text), arranged)], 'one step to take back')
  const together = (await herd()).length
  await chosen.press('Delete')
  assert.equal((await herd()).length, together - 1, 'one deer leaves, the others stay')
  assert.equal(await studio.locator('.herds [aria-checked=true]').count(), 0, 'and it is nobody\'s arrangement any more')

  // Where no ground carries a deer it says so, until there is one.
  const told = studio.getByText('There is no good place for a deer here.', { exact: true })
  await button('Clear').click()
  await page.evaluate(() => window.sink(true).then(() => window.places()))
  assert.equal(await told.count(), 0)
  await button('Add a deer').click()
  assert.ok(await told.isVisible())
  assert.deepEqual(await herd(), [])
  await page.evaluate(() => window.sink(false).then(() => window.places()))
  assert.equal(await told.count(), 0, 'other land, another chance')
  await button('Add a deer').click()
  assert.equal(await studio.locator('.count output').textContent(), '1 of 9')

  // Looks set everything, go round, and make way for a change of one's own.
  await asked()
  await button('Next ready-made look').click()
  const looks = await page.evaluate(() => window.hushLooks), names = Object.keys(looks), pill = studio.locator('look-pill')
  /** A look sets everything but where the deer stand. */
  const picked = async (name) => {
    const [patch, more] = await asked()
    assert.equal(more, undefined)
    assert.deepEqual(patch, looks[name], name)
  }
  const placed = await herd()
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
  assert.deepEqual(await herd(), placed, 'and all of them left the deer where they were')
  // To a scene without deer a look brings some.
  await button('Clear').click()
  await asked()
  await button('Next ready-made look').click()
  await page.evaluate(() => window.places())
  await page.waitForFunction(() => window.herd().length > 0)
  assert.deepEqual((await asked()).map((patch) => Object.keys(patch).length > 1 ? 'look' : Object.keys(patch)[0]), ['look', 'deer'])

  // Every setting is there once, with its LFO and pin buttons.
  assert.ok(await studio.getByText('How often they lift their heads, prick their ears and look around.').isVisible())
  await slider('Watchfulness').press('ArrowRight')
  assert.equal(Object.keys((await asked())[0]).join(), 'deerAlert')
  assert.equal(await studio.locator('flow-slider').count(), 17)
  const shape = {
    Points: 'deerPoints', Spread: 'deerSpread', Thickness: 'deerThickness', 'Point length': 'deerPointLength',
    Curve: 'deerCurve', Unevenness: 'deerUneven', Color: 'deerStain',
  }
  for (const [name, key] of Object.entries(shape)) {
    await slider(name).press('ArrowRight')
    assert.deepEqual(await asked(), [{ [key]: looks[names[1]][key] + .01 }], name)
  }
  await slider('Antler age').press('Home')
  assert.equal(await studio.locator('.antlers').getByRole('slider', { disabled: true }).count(), 8)
  await slider('Antler age').press('ArrowRight')
  assert.equal(await studio.locator('.antlers').getByRole('slider', { disabled: true }).count(), 0)
  await slider('Velvet').press('End')
  assert.equal(await slider('Color').isDisabled(), true, 'velvet covers the bone')
  await slider('Velvet').press('Home')
  assert.equal(await slider('Color').isDisabled(), false)
  await asked()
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

  // Undo or another scene during the search: the deer of the look stay away. The mist asks for a new search.
  const left = await page.evaluate(async () => {
    const leave = async (patch, away) => {
      await window.start(patch)
      const before = window.studio.settings
      window.studio.renderRoot.querySelector('look-pill').renderRoot.querySelectorAll('button')[1].click()
      await window.studio.updateComplete
      const searching = !window.studio.offer?.done
      await away(before)
      await window.places()
      return [searching, window.sent.length, window.studio.settings.deer]
    }
    return {
      undo: await leave({ mist: 31 }, (before) => { window.studio.settings = window.studio.live = before }),
      scene: await leave({ mist: 32 }, () => window.visit('First Snow')),
    }
  })
  assert.deepEqual(left, { undo: [true, 1, ''], scene: [true, 1, ''] }, 'searching, edits asked for, deer')
  // Where nothing finds a place a look says so.
  await page.evaluate(() => window.visit().then(() => window.sink(true)).then(() => window.start()))
  await button('Next ready-made look').click()
  await page.evaluate(() => window.places())
  await studio.getByText('There is no good place for a deer here.', { exact: true }).waitFor()
  await page.evaluate(() => window.sink(false).then(() => window.start()))


  for (const width of [960, 768, 620, 390, 320]) {
    await page.setViewportSize({ width, height: 815 })
    await rest()
    const wide = await studio.evaluate((el) => [el, ...el.shadowRoot.querySelectorAll('article, section, .count, .level, flow-slider, picture-choice, look-pill, deer-map')]
      .filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.param ?? n.localName))
    assert.deepEqual(wide, [], `${width} px`)
    const poses = await studio.locator('.poses button span').evaluateAll(labels => labels.map(label => label.getBoundingClientRect()))
    for (const [i, box] of poses.entries()) if (i && Math.abs(box.y - poses[i - 1].y) < 1) {
      assert.ok(box.left > poses[i - 1].right, `pose labels touch at ${width} px`)
    }
  }
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

async function phone(browser) {
  const t = await open(browser, { width: 390, height: 844, phone: true }), { page, studio, herd, middle, drag, rest } = t
  await pullAntlers(t)
  await page.evaluate(() => window.start(window.hushLooks['Fallow herd']))
  await page.evaluate(() => window.places())
  const arrangement = studio.locator('.herds button')
  assert.ok(await arrangement.count() >= 1, 'an upright phone has an arrangement of its own')
  await arrangement.first().click()
  if ((await herd()).length < 2) await t.button('Add a deer').click()
  await studio.locator('deer-map').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await rest()
  const map = await studio.locator('deer-map').boundingBox()
  assert.ok(map.width >= 350 && map.height >= 290, `the map is wide enough for a thumb, ${map.width} × ${map.height}`)
  const scrolled = () => page.evaluate(() => document.querySelector('#hush').shadowRoot.querySelector('#content').scrollTop)
  const top = await scrolled(), before = await herd(), last = String(before.length - 1), second = studio.locator(`.deer[data-slot="${last}"]`), at = await middle(second)
  await drag(at, [at[0] + 14, at[1] - 12])
  assert.equal(await scrolled(), top, 'a finger on a deer does not scroll')
  assert.notDeepEqual((await herd())[last], before[last])
  assert.equal(await studio.locator('.deer[aria-pressed=true]').getAttribute('data-slot'), last)
  // Beside the deer the page scrolls, and nothing is added.
  await drag([map.x + 195, map.y + 200], [map.x + 195, map.y + 60])
  assert.ok(await scrolled() > top + 40)
  assert.equal((await herd()).length, before.length)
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
  console.log('HUSH · 19 settings, map, places, arrangements, looks, phone')
}
