import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// The TINSEL window with a real pointer, finger and keyboard on the land of a
// scene, without WebGPU.
const { outputFiles } = await build({
  stdin: {
    contents: `
      import './src/ui/tinsel'
      import './src/ui/studio-window'
      import './src/ui/tree-grip'
      import { landscapes } from './src/gpu/cache'
      import { CameraRig } from './src/sim/camera'
      import { readTrees } from './src/sim/placed-trees'
      import { inPicture } from './src/sim/scene-crop'
      import { applyPatch } from './src/sim/recipe'
      import { preset, presets } from './src/sim/settings'
      import { tinselKeys, tinselLooks } from './src/ui/tinsel-settings'
      import { plantingOf } from './src/ui/planting'
      import { revealSetting } from './src/ui/reveal'
      import { updateWindowStyle } from './src/ui/window-theme'
      const scene = preset(presets.findIndex(p => p.name === 'Golden Hour')), { terrain } = landscapes.read(scene)
      const shell = Object.assign(document.createElement('studio-window'), { id: 'tinsel', className: 'instrument', heading: 'TINSEL', subtitle: 'Golden Hour' })
      const studio = document.createElement('tinsel-studio'), grip = document.createElement('tree-grip'), camera = new CameraRig()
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
      Object.assign(window, { studio, grip, tinselKeys, tinselLooks, reveal: (key) => revealSetting(studio, key), trees: () => readTrees(studio.settings.xmasTrees).filter(Boolean),
        inScene: (x, y, z) => { const p = inPicture(camera.camera, x, y, z); return [p.x * innerWidth, p.y * innerHeight] },
        stands: () => plantingOf(studio.settings, terrain).all.map(({ slot, x, y, z, height }) => ({ slot, x, y, z, height })) })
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
  const tree = studio.locator('.thing'), chosen = studio.locator('.thing[aria-pressed=true]'), map = studio.locator('tree-map'), count = studio.locator('.count output')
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
  await drag(at, [at[0] + .6 * meter, at[1] + 1.6 * meter])
  const moved = await trees()
  assert.ok(Math.hypot(moved[1].x - before[1].x, moved[1].z - before[1].z) > .5, 'the tree went along')
  assert.deepEqual(moved[0], before[0], 'the other stays')
  const again = await middle(chosen)
  await t.down(again)
  await t.move(again, [corner.x + 7.3 * meter, corner.y + 2.4 * meter])
  assert.equal(await studio.locator('.hand').count(), 1, 'under the falls the map marks where the hand is')
  assert.equal(await page.locator('tree-grip .hand').count(), 1, 'and so does the scene')
  await page.keyboard.press('Escape')
  await t.up()
  assert.deepEqual(await trees(), moved, 'Escape puts it back')
  assert.equal(await page.locator('.hand').count(), 0)
  const turn = studio.locator('drag-target.turn'), ring = await middle(chosen)
  await drag(await middle(turn), [ring[0] + 90, ring[1]])
  near((await trees())[1].turn, 270, 12, 'a quarter turn')

  // The keyboard does the same.
  await asked()
  await chosen.focus()
  const [, start] = await trees()
  await chosen.press('ArrowLeft')
  await chosen.press('Shift+ArrowLeft')
  const [, walked] = await trees()
  assert.ok(Math.hypot(walked.x - start.x, walked.z - start.z) > .1, 'arrows move it')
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

  // A free spot takes another, and the cross sends it away.
  const box = await map.boundingBox()
  await page.mouse.click(box.x + .9 * box.width, box.y + .7 * box.height)
  assert.equal((await trees()).length, 2)
  near((await trees())[1].x, -8 + .9 * 15.4, 1.6, 'it stands where the map was pressed')
  await studio.locator('.off').click()
  assert.equal((await trees()).length, 1)
  await button('Clear').click()
  assert.deepEqual(await trees(), [])
  assert.equal(await button('Clear').isDisabled(), true)
  for (let i = 0; i < 7; i++) await button('Add a tree').click()
  assert.equal(await count.textContent(), '7 of 7')
  assert.equal(await button('Add a tree').isDisabled(), true)

  // Where no ground carries a tree it says so, until there is one.
  const told = studio.getByText('There is no ground for a tree here.', { exact: true })
  await page.evaluate(() => window.start(window.tinselLooks['Town square']))
  await page.evaluate(() => window.sink(true))
  assert.equal(await told.count(), 0)
  await button('Put up this tree').click()
  assert.ok(await told.isVisible())
  await page.evaluate(() => window.sink(false))
  assert.equal(await told.count(), 0, 'other land, another chance')

  // Looks set everything and bring their trees, until somebody has placed one.
  await page.evaluate(() => window.start())
  await button('Next ready-made look').click()
  const looks = await page.evaluate(() => window.tinselLooks), names = Object.keys(looks), pill = studio.locator('look-pill'), many = (text) => (text.length - 1) / 6
  const named = async (name) => assert.match(await pill.locator('[part~=trigger]').first().textContent(), new RegExp(name))
  const picked = async (name, kept) => {
    const [{ xmasTrees, ...rest }, more] = await asked(), { xmasTrees: own, ...look } = looks[name]
    assert.equal(more, undefined)
    assert.deepEqual(rest, look, name)
    if (kept) assert.equal(xmasTrees, kept, `${name} leaves the trees where they are`)
    else assert.equal(many(xmasTrees), many(own), `${name} brings its trees`)
    await named(name)
  }
  await picked(names[0])
  await button('Next ready-made look').click()
  await picked(names[1])
  await button('Previous ready-made look').click()
  await picked(names[0])
  await studio.locator('.thing').first().press('ArrowLeft')
  await asked()
  const placed = await page.evaluate(() => window.studio.settings.xmasTrees)
  await button('Previous ready-made look').click()
  await picked(names.at(-1), placed)
  await choice('Topper', 'Bow').click()
  assert.deepEqual(await asked(), [{ xmasTopper: 'Bow' }])
  await named('Your own')
  await button('Next ready-made look').click()
  await picked(names[0], placed)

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

  // The same ring in the scene, with a handle at the tip.
  await page.evaluate(() => {
    document.querySelector('#tinsel').hidden = true
    return window.start({ ...window.tinselLooks['Nordic farmhouse'] })
  })
  await rest()
  const first = (await page.evaluate(() => window.stands()))[0], middleOf = await page.evaluate(({ x, y, z, height }) => window.inScene(x, y + .2 * height, z), first)
  await drag(middleOf, [middleOf[0] - 60, middleOf[1] + 30])
  const [after] = await page.evaluate(() => window.stands())
  assert.ok(Math.hypot(after.x - first.x, after.z - first.z) > .2, 'the tree in the scene goes along')
  assert.equal(await page.locator('tree-grip .ring').count(), 1)
  const [{ turn: facing }] = await trees(), handle = await middle(page.locator('tree-grip .turn'))
  await drag(handle, [handle[0] - 140, handle[1]])
  assert.notEqual((await trees())[0].turn, facing)
  const tip = await middle(page.locator('tree-grip .grow'))
  await drag(tip, [tip[0], tip[1] - 60])
  assert.ok((await trees())[0].height > first.height + .2, 'pulling the tip up makes it taller')
  await page.evaluate(() => { document.querySelector('#tinsel').hidden = false })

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
  const shell = await page.locator('#tinsel').boundingBox()
  assert.ok(shell.y > .38 * 844, 'the falls and the tree stay in view above the window')
  assert.ok(shell.height > 430, 'the picture in its frame is all there')
  await studio.locator('tree-map').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await rest()
  const map = await studio.locator('tree-map').boundingBox()
  assert.ok(map.width >= 340 && map.height >= 240, `the map is wide enough for a thumb, ${map.width} × ${map.height}`)
  const scrolled = () => page.evaluate(() => document.querySelector('#tinsel').shadowRoot.querySelector('#content').scrollTop)
  const top = await scrolled(), before = await trees(), third = studio.locator('.thing[data-slot="2"]'), at = await middle(third)
  await drag(at, [at[0] + 20, at[1] + 50])
  assert.equal(await scrolled(), top, 'a finger on a tree does not scroll')
  assert.notDeepEqual((await trees())[2], before[2])
  assert.equal(await studio.locator('.thing[aria-pressed=true]').getAttribute('data-slot'), '2')
  // Beside the trees the page scrolls, and nothing is added.
  await drag([map.x + 175, map.y + 200], [map.x + 175, map.y + 60])
  assert.ok(await scrolled() > top + 40)
  assert.equal((await trees()).length, 3)
  assert.deepEqual(t.errors, [])
  await t.context.close()
}

export async function checkTinsel(browser) {
  await desktop(browser)
  await phone(browser)
  console.log('TINSEL · 24 settings, map, handles in the scene, looks, phone')
}
