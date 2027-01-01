import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// The TINSEL window with a real pointer, finger and keyboard on the land of a
// scene, without WebGPU.
const { outputFiles } = await build({
  stdin: {
    contents: `
      import './packages/waterfall-core/src/ui/tinsel'
      import './packages/waterfall-core/src/ui/studio-window'
      import { landscapes } from './packages/waterfall-core/src/gpu/cache'
      import { CameraRig } from './packages/waterfall-core/src/sim/camera'
      import { readTrees } from './packages/waterfall-core/src/sim/placed-trees'
      import { inPicture } from './packages/waterfall-core/src/sim/scene-crop'
      import { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      import { preset, presets } from './packages/waterfall-core/src/sim/settings'
      import { tinselKeys, tinselLooks } from './packages/waterfall-core/src/ui/tinsel-settings'
      import { plantingOf } from './packages/waterfall-core/src/ui/planting'
      import { revealSetting } from './packages/waterfall-core/src/ui/reveal'
      import { updateWindowStyle } from './packages/waterfall-core/src/ui/window-theme'
      const scene = preset(presets.findIndex(p => p.name === 'Golden Hour')), { terrain } = landscapes.read(scene)
      const shell = Object.assign(document.createElement('studio-window'), { id: 'tinsel', className: 'instrument', heading: 'TINSEL', subtitle: 'Golden Hour' })
      const studio = document.createElement('tinsel-studio'), camera = new CameraRig()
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
      Object.assign(window, { studio, tinselKeys, tinselLooks, reveal: (key) => revealSetting(studio, key), trees: () => readTrees(studio.settings.xmasTrees).filter(Boolean), read: (text) => readTrees(text).filter(Boolean),
        inScene: (x, y, z) => { const p = inPicture(camera.camera, x, y, z); return [p.x * innerWidth, p.y * innerHeight] },
        stands: () => plantingOf(studio.settings, terrain).all.map(({ slot, x, y, z, height }) => ({ slot, x, y, z, height })) })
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
  const cdp = await context.newCDPSession(page), studio = page.locator('tinsel-studio')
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
  await studio.locator('tree-map .ground > canvas').first().waitFor()
  await page.evaluate(() => window.places())
  await rest()
  return {
    page, context, errors, studio, rest, down, move, up,
    drag: async (a, b) => { await down(a); await move(a, b); await up() },
    middle: async (locator) => { const { x, y, width, height } = await locator.boundingBox(); return [x + width / 2, y + height / 2] },
    asked: async () => { await rest(); return page.evaluate(() => window.sent.splice(0)) },
    trees: () => page.evaluate(() => window.trees()),
    button: (name) => studio.getByRole('button', { name, exact: true }),
    choice: (group, name) => studio.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name, exact: true }),
    slider: (name) => studio.getByRole('slider', { name, exact: true }),
  }
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`)

async function desktop(browser) {
  const t = await open(browser, { width: 1600, height: 1000 }), { page, studio, asked, trees, button, choice, slider, middle, drag, rest } = t
  const place = studio.locator('tree-map .place'), arrangement = studio.locator('.places button'), tree = studio.locator('.thing'), chosen = studio.locator('.thing[aria-pressed=true]'), map = studio.locator('tree-map'), count = studio.locator('.count output')
  assert.deepEqual(await asked(), [], 'opening changes nothing')
  assert.equal(await count.textContent(), '0 of 7')

  // One press puts up a dressed tree. Its height can be set before and after.
  await slider('Height of the first tree').press('ArrowRight')
  assert.deepEqual(await asked(), [], 'there is no tree to change yet')
  await button('Put up this tree').click()
  assert.equal((await trees()).length, 1)
  assert.equal(await button('Put up this tree').count(), 0)
  const [{ height }] = await trees()
  await slider('Height of this tree').press('ArrowRight')
  assert.ok((await trees())[0].height > height)
  const exact = studio.getByRole('textbox', { name: 'Exact value · Height of this tree', exact: true })
  await exact.fill('9')
  await exact.press('Enter')
  assert.equal((await trees())[0].height, 9)
  await exact.fill('2.4')
  await exact.press('Enter')
  near((await trees())[0].height, 2.4, .1, 'the typed height')
  await button('Add a tree').click()
  assert.equal(await tree.count(), 2)
  assert.equal(await chosen.getAttribute('data-slot'), '1', 'the new one has the ring')

  // Drag, take back, and turn.
  const before = await trees(), at = await middle(chosen), { width, ...corner } = await map.boundingBox(), meter = width / 15.4
  const mark = await middle(place.first())
  await drag(at, mark)
  const moved = await trees()
  near(moved[1].x, (mark[0] - corner.x) / meter - 8, .8, 'it goes to the free place it is pulled to')
  assert.deepEqual(moved[0], before[0], 'the other stays')
  const again = await middle(chosen)
  await t.down(again)
  await t.move(again, [corner.x + 7.3 * meter, corner.y + 2.4 * meter])
  assert.equal(await studio.locator('.why').textContent(), 'The falls come down here', 'it stays behind the hand and says why')
  await page.keyboard.press('Escape')
  await t.up()
  assert.deepEqual(await trees(), moved, 'Escape puts it back')
  await page.waitForTimeout(550)
  assert.equal(await studio.locator('.why').textContent(), '')
  const turn = studio.locator('drag-target.turn'), handle = await middle(turn), ring = await middle(chosen)
  // Jump straight out of the map so the captured pointer has no in-map steps.
  for (const from of [ring, handle]) {
    await t.down(from)
    await page.mouse.move(corner.x + width + 20, ring[1])
    await t.up()
    assert.deepEqual(await trees(), moved, 'the picture outside the map cannot move or turn the tree')
  }
  await drag(handle, [Math.min(ring[0] + 90, corner.x + width - 4), ring[1]])
  near((await trees())[1].turn, 270, 12, 'a quarter turn')

  // The keyboard does the same.
  await asked()
  await chosen.focus()
  // Four clear steps can finish exactly where they started.
  let [, walked] = await trees(), steps = 0
  for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown']) {
    await chosen.press(key)
    const [, now] = await trees()
    const distance = Math.hypot(now.x - walked.x, now.z - walked.z)
    assert.ok(distance <= .21, `${key} moved the tree ${distance} m without Shift`)
    steps += +(distance > .05)
    walked = now
  }
  assert.ok(steps >= 3, `arrows took it ${steps} of 4 steps`)
  for (const key of ['Shift+ArrowLeft', 'Shift+ArrowRight']) await chosen.press(key)
  const [, hopped] = await trees()
  assert.ok(Math.hypot(hopped.x - walked.x, hopped.z - walked.z) > .8, 'with Shift to another place')
  await turn.locator('[role=slider]').press('ArrowRight')
  assert.notEqual((await trees())[1].turn, walked.turn)
  await chosen.press('Delete')
  assert.equal(await tree.count(), 1)
  assert.equal(await chosen.evaluate((el) => el.matches(':focus')), true, 'the next one has the focus')

  // One that is deleted in the hand stays away when the mouse passes another.
  await button('Add a tree').click()
  const grabbed = await middle(chosen), away = [grabbed[0] + .8 * meter, grabbed[1] + .4 * meter]
  await t.down(grabbed)
  await t.move(grabbed, away)
  await page.keyboard.press('Delete')
  await t.move(away, [corner.x + 7 * meter, corner.y + 8 * meter])
  await t.up()
  assert.equal((await trees()).length, 1)
  const passed = await middle(tree)
  await t.move([passed[0] - 12, passed[1]], [passed[0] + 12, passed[1]])
  assert.equal((await trees()).length, 1, 'it does not come back')
  assert.equal(await map.getAttribute('held'), null)
  await drag(await middle(tree), [passed[0] + .5 * meter, passed[1]])
  assert.equal((await trees()).length, 1, 'and the next drag is a new one')

  // A press on a free place sends the chosen one there, and nothing else on the map adds one.
  const goal = await middle(place.last()), [stood] = await trees()
  await page.mouse.click(...goal)
  assert.equal((await trees()).length, 1)
  assert.notDeepEqual((await trees())[0], stood)
  near((await trees())[0].x, (goal[0] - corner.x) / meter - 8, .8, 'it stands where the place was')
  const box = await map.boundingBox(), all = await trees()
  await page.mouse.click(box.x + .5 * box.width, box.y + .95 * box.height)
  assert.deepEqual(await trees(), all, 'the open water takes no tree')
  await button('Add a tree').click()
  await studio.locator('.off').click()
  assert.equal((await trees()).length, 1)
  await button('Clear').click()
  assert.deepEqual(await trees(), [])
  assert.equal(await button('Clear').isDisabled(), true)
  const full = studio.getByText('There is no other good place here.', { exact: true })
  for (let i = 0; i < 7 && !await full.count(); i++) await button('Add a tree').click()
  const many = (await trees()).length
  assert.ok(many >= 3 && (many === 7 || await full.isVisible()), `${many} trees have a place`)

  // A picture puts a whole arrangement in their place.
  await asked()
  assert.ok(await arrangement.count() >= 2, 'there is a choice of arrangements')
  await arrangement.last().click()
  assert.equal(await arrangement.last().getAttribute('aria-checked'), 'true')
  const [{ xmasTrees: arranged }, ...others] = await asked()
  assert.deepEqual([others.length, await trees()], [0, await page.evaluate((text) => window.read(text), arranged)], 'one step to take back')

  // Where no ground carries a tree it says so, until there is one.
  const told = studio.getByText('There is no good place for a tree here.', { exact: true })
  await page.evaluate(() => window.start())
  await page.evaluate(() => window.sink(true).then(() => window.places()))
  assert.equal(await told.count(), 0)
  await button('Put up this tree').click()
  assert.ok(await told.isVisible())
  await page.evaluate(() => window.sink(false).then(() => window.places()))
  assert.equal(await told.count(), 0, 'other land, another chance')

  // The first look brings trees, the next ones leave them where they are.
  await page.evaluate(() => window.start())
  await button('Next ready-made look').click()
  await page.evaluate(() => window.places())
  await page.waitForFunction(() => window.trees().length > 0)
  assert.deepEqual((await asked()).map((patch) => Object.keys(patch).length > 1 ? 'look' : Object.keys(patch)[0]), ['look', 'xmasTrees'])
  const looks = await page.evaluate(() => window.tinselLooks), names = Object.keys(looks), pill = studio.locator('look-pill'), placed = await trees()
  const named = async (name) => assert.match(await pill.locator('[part~=trigger]').first().textContent(), new RegExp(name))
  const picked = async (name) => {
    const [patch, more] = await asked()
    assert.equal(more, undefined)
    assert.deepEqual(patch, looks[name], name)
    assert.deepEqual(await trees(), placed, `${name} leaves the trees where they are`)
    await named(name)
  }
  await named(names[0])
  await button('Next ready-made look').click()
  await picked(names[1])
  await button('Previous ready-made look').click()
  await picked(names[0])
  await button('Previous ready-made look').click()
  await picked(names.at(-1))
  await choice('Topper', 'Bow').click()
  assert.deepEqual(await asked(), [{ xmasTopper: 'Bow' }])
  await named('Your own')
  await button('Next ready-made look').click()
  await picked(names[0])

  // Every setting is there once, with its LFO and pin buttons.
  for (const [group, name, patch] of [
    ['Kind of tree', 'Blue spruce', { xmasKind: 'Blue spruce' }], ['Color of the lights', 'Ice white', { xmasLightColor: 'Ice white' }],
    ['Movement of the lights', 'Chase', { xmasLightShow: 'Chase' }], ['Colors of the decorations', 'Candy', { xmasTheme: 'Candy' }], ['Garland', 'Ribbon', { xmasGarland: 'Ribbon' }],
  ]) {
    await choice(group, name).click()
    assert.deepEqual(await asked(), [patch])
    assert.equal(await choice(group, name).getAttribute('aria-checked'), 'true')
  }
  assert.equal(await studio.locator('flow-slider').count(), 17)
  for (const name of ['Width', 'Fullness', 'Snow', 'Sway', 'Lights', 'Brightness', 'Bulb size', 'Tempo', 'Baubles', 'Bauble size', 'Shine', 'Small ornaments', 'Garland turns', 'Topper glow', 'Topper size', 'Presents', 'Toy train']) {
    // The train stands still in this look, so it can only go faster.
    await slider(name).press(name === 'Toy train' ? 'ArrowRight' : 'ArrowLeft')
    assert.equal(Object.keys((await asked())[0] ?? {}).length, 1, name)
  }
  await button('Map LFO · Snow').click()
  await button('LFO A · Snow').click()
  await button('Map LFO · Snow').click()
  await button('Pin Kind of tree').click()
  assert.deepEqual(await page.evaluate(() => window.signals), [['map-lfo', { key: 'xmasSnow', bit: 1 }], ['pin-setting', 'xmasKind']])
  const missing = await page.evaluate(async () => {
    const lost = []
    for (const key of window.tinselKeys) if (!await window.reveal(key)) lost.push(key)
    return lost
  })
  assert.deepEqual(missing, [], 'search reaches every control')
  await page.evaluate(() => window.start({ ...window.tinselLooks['Town square'], xmasLights: 0 }))
  assert.equal(await studio.getByRole('slider', { name: 'Brightness', disabled: true }).count(), 1)

  // Undo or another scene during the search: the trees of the look stay away. The mist asks for a new search.
  const left = await page.evaluate(async () => {
    const leave = async (patch, away) => {
      await window.start(patch)
      const before = window.studio.settings
      window.studio.renderRoot.querySelector('look-pill').renderRoot.querySelectorAll('button')[1].click()
      await window.studio.updateComplete
      const searching = !window.studio.offer?.done
      await away(before)
      await window.places()
      return [searching, window.sent.length, window.studio.settings.xmasTrees]
    }
    return {
      undo: await leave({ mist: 31 }, (before) => { window.studio.settings = window.studio.live = before }),
      scene: await leave({ mist: 32 }, () => window.visit('First Snow')),
    }
  })
  assert.deepEqual(left, { undo: [true, 1, ''], scene: [true, 1, ''] }, 'searching, edits asked for, trees')
  // Where nothing finds a place a look says so.
  await page.evaluate(() => window.visit().then(() => window.sink(true)).then(() => window.start()))
  await button('Next ready-made look').click()
  await page.evaluate(() => window.places())
  await studio.getByText('There is no good place for a tree here.', { exact: true }).waitFor()
  await page.evaluate(() => window.sink(false).then(() => window.start()))


  for (const width of [960, 768, 620, 390, 320]) {
    await page.setViewportSize({ width, height: 815 })
    await rest()
    const wide = await studio.evaluate((el) => [el, ...el.shadowRoot.querySelectorAll('article, section, .count, .level, flow-slider, step-slider, picture-choice, look-pill, tree-map')]
      .filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.param ?? n.className ?? n.localName))
    assert.deepEqual(wide, [], `${width} px`)
  }
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

async function phone(browser) {
  const t = await open(browser, { width: 390, height: 844, phone: true }), { page, studio, trees, middle, drag, rest } = t
  await page.evaluate(() => window.start(window.tinselLooks['Candy shop']))
  await page.evaluate(() => window.places())
  const arrangement = studio.locator('.places button')
  assert.ok(await arrangement.count() >= 1, 'an upright phone has an arrangement of its own')
  await arrangement.first().click()
  const shell = await page.locator('#tinsel').boundingBox()
  assert.ok(shell.y > .38 * 844, 'the falls and the tree stay in view above the window')
  assert.ok(shell.height > 430, 'the picture in its frame is all there')
  await studio.locator('tree-map').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await rest()
  const map = await studio.locator('tree-map').boundingBox()
  assert.ok(map.width >= 340 && map.height >= 240, `the map is wide enough for a thumb, ${map.width} × ${map.height}`)
  const scrolled = () => page.evaluate(() => document.querySelector('#tinsel').shadowRoot.querySelector('#content').scrollTop)
  const top = await scrolled(), before = await trees(), last = String(before.length - 1), third = studio.locator(`.thing[data-slot="${last}"]`), at = await middle(third)
  await drag(at, [at[0] + 14, at[1] + 12])
  assert.equal(await scrolled(), top, 'a finger on a tree does not scroll')
  assert.notDeepEqual((await trees())[last], before[last])
  assert.equal(await studio.locator('.thing[aria-pressed=true]').getAttribute('data-slot'), last)
  // Beside the trees the page scrolls, and nothing is added.
  await drag([map.x + 175, map.y + 200], [map.x + 175, map.y + 60])
  assert.ok(await scrolled() > top + 40)
  assert.equal((await trees()).length, before.length)
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

export async function checkTinsel(browser) {
  await desktop(browser)
  await phone(browser)
  console.log('TINSEL · 24 settings, map, places, arrangements, looks, phone')
}
