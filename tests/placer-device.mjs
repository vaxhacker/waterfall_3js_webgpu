/** Standalone browser regression test. Use real panels and a real landscape,
 * with the same tune/applyPatch round trip as instrument-view. */
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/ui/shroomz'
    import './src/ui/tidepool'
    import { habitats } from './src/ui/tidepool-looks'
    import './src/ui/spheres-studio'
    import './src/ui/hush'
    import './src/ui/tinsel'
    import { preset, presets } from './src/sim/settings'
    import { landscapes } from './src/gpu/cache'
    import { applyPatch } from './src/sim/recipe'
    const base = preset(presets.findIndex(p => p.name === 'Lunar Falls'))
    const terrain = landscapes.read(base).terrain
    window.show = (tag, width) => {
      const el = document.createElement(tag+'-studio')
      el.style.width = width+'px'
      const sim = { terrain, time: 1, riverTravel: 0, spheres: {responses: []}, bodies: [] }
      Object.assign(el, {settings: applyPatch(base, { fungi: 32, orbCount: 1, orbLead: 1, orbRadius: .35, orbX: 0, orbZ: 3, orbY: 2 }),
        pins: [], readTerrain: () => terrain, readLand: () => terrain, readSpheres: () => sim })
      if (tag === 'tidepool') {
        el.settings = applyPatch(base, habitats[1].patch)
        el.watchVideo = () => () => {}
      }
      el.addEventListener('tune', e => { el.settings = applyPatch(el.settings, e.detail) })
      document.body.replaceChildren(el)
      window.studio = el
    }
  ` },
  bundle: true, write: false, plugins: [litStyles], loader: { '.bin':'binary', '.wgsl':'text', '.webp':'empty' },
})
if (import.meta.main) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try { await checkPlacer(browser) } finally { await browser.close() }
}

export async function checkPlacer(browser) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 900 }, hasTouch: true })
  try { await exercise(page) } finally { await page.close() }
}

async function exercise(page) {
  const errors = []
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
  page.setDefaultTimeout(20000)
  await page.setContent('<body style="background:#191625;margin:0">')
  await page.addScriptTag({ content: outputFiles[0].text })
  const show = async (tag, width) => page.evaluate(([t,w]) => window.show(t,w), [tag,width])
  const read = key => page.evaluate(k => window.studio.settings[k], key)
  const button = name => page.getByRole('button', { name, exact: true })
  const capture = async (name, target = page.locator('body > *').first()) => {
    if (!process.env.PICTURES) return
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    await target.screenshot({ path: process.env.PICTURES + '/' + name + '.png' })
  }
  // Compare each of 5,184 mask cells with a fresh query at its centre.
  // A stale mask, reflected Z axis or shifted origin will all fail here.
  const checkMask = async map => {
    await map.locator('canvas.mask[data-ready]').waitFor()
    const report = await map.evaluate(el => {
      const { board } = el, canvas = el.shadowRoot.querySelector('canvas.mask')
      const image = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
      const area = board.area ?? {x:-8,z:-4.4,across:15.4}
      let mismatches = 0, open = 0, closed = 0
      for (let j = 0; j < 72; j++) for (let i = 0; i < 72; i++) {
        const point = {x:area.x+(i+.5)*area.across/72, z:area.z+(j+.5)*area.across/72}
        const allowed = !!board.resolve(point)
        const alpha = image.data[4 * ((6*j+3)*image.width + 6*i+3) + 3]
        if (allowed === !!alpha) mismatches++
        if (allowed) open++
        else closed++
      }
      return {mismatches,open,closed}
    })
    assert.equal(report.mismatches,0)
    assert.ok(report.open && report.closed)
  }
  for (const width of [640, 340]) {
    await show('spheres', width)
    await page.locator('.map-switch').click()
    const orb = button('Move sphere group')
    await orb.waitFor()
    const map = page.locator('placement-map'), rect = await map.boundingBox()
    const before = await read('orbX')
    await orb.hover()
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width * .68, rect.y + rect.height * .4, { steps: 6 })
    assert.notEqual(await read('orbX'), before)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('orbX'), before)
    await page.touchscreen.tap(rect.x + rect.width * .62, rect.y + rect.height * .48)
    assert.notEqual(await read('orbX'), before)
    const tapped = await read('orbX')
    await orb.press('ArrowLeft')
    assert.ok(await read('orbX') < tapped)
    const edited = await read('orbX')
    await orb.press('Control+ArrowLeft')
    assert.equal(await read('orbX'), edited)
    for (const reason of ['pointercancel', 'lostpointercapture']) {
      await orb.hover()
      await page.mouse.down()
      await page.mouse.move(rect.x + rect.width*.44, rect.y + rect.height*.5, { steps: 4 })
      assert.notEqual(await read('orbX'), edited)
      await map.locator('.surface').evaluate((el, type) => {
        if (type === 'pointercancel') el.dispatchEvent(new PointerEvent(type, {pointerId: 1}))
        else el.releasePointerCapture(1)
      }, reason)
      await page.mouse.move(rect.x + rect.width*.41, rect.y + rect.height*.52)
      await page.mouse.up()
      assert.equal(await read('orbX'), edited, reason + ' must restore the original position')
      assert.equal(await map.locator('.blocked').count(), 0)
    }
    // PressDrag consumes five pixels of slack, then moves at 12% with Shift.
    const box = await orb.boundingBox()
    await orb.hover()
    await page.keyboard.down('Shift')
    await page.mouse.down()
    await page.mouse.move(box.x + box.width/2 + 55, box.y + box.height/2)
    await page.mouse.up()
    await page.keyboard.up('Shift')
    const travel = (await read('orbX') - edited) * rect.width / 24
    assert.ok(Math.abs(travel - 6) < .5, 'fine movement in CSS pixels')
    await capture('spheres-' + width)
    // A released pointer outside the map must roll back even after several
    // accepted frames. A replacement scene takes precedence over Escape.
    const prior = await read('orbX')
    await orb.hover()
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width*.52, rect.y + rect.height*.45, { steps: 4 })
    assert.notEqual(await read('orbX'),prior)
    await page.mouse.move(rect.x + rect.width + 75, rect.y + rect.height*.45)
    assert.equal(await map.locator('.blocked').count(),1)
    await page.mouse.up()
    assert.equal(await read('orbX'),prior)
    await orb.hover()
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width*.43, rect.y + rect.height*.42, {steps: 3})
    await page.evaluate(() => { const el = window.studio; el.settings = { ...el.settings, orbX: -1.23 }; el.scene = {} })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('orbX'), -1.23)
    // Even a press that hasn't travelled far enough to start a drag
    // belongs to the old scene.
    await orb.hover()
    await page.mouse.down()
    await page.evaluate(() => { window.studio.scene = {} })
    await page.mouse.move(rect.x + rect.width*.67, rect.y + rect.height*.48)
    await page.mouse.up()
    assert.equal(await read('orbX'), -1.23)
    await button('Bend').click()
    assert.equal(await read('orbAnchor'),2)
    await checkMask(map)
    const station = await read('orbAlong')
    await page.touchscreen.tap(rect.x + rect.width * .08, rect.y + rect.height * .12)
    assert.equal(await read('orbAlong'), station, 'dry land must not move a river anchor')
    await capture('channel-' + width)
    await button('Pool').click()
    assert.equal(await read('orbAnchor'),0)
    await show('shroomz', width)
    await button('Place').click()
    await map.waitFor()
    assert.equal(await read('mushroomPatches'), '')
    const first = map.locator('button').first()
    await first.waitFor()
    await page.locator('.patch-panel select').last().selectOption({index: 4})
    const placed = await read('mushroomPatches')
    assert.ok(placed)
    await button('Remove').click()
    assert.notEqual(await read('mushroomPatches'),placed)
    await button('Reset').click()
    assert.equal(await read('mushroomPatches'),'')
    await checkMask(map)
    await button('Ring').click()
    assert.ok(await read('mushroomPatches'))
    await page.locator('.patch-panel select').first().selectOption({index: 1})
    await button('Zoom').click()
    assert.equal(await map.evaluate(el => el.board.area.across), 4.8)
    await checkMask(map)
    await capture('shroomz-' + width, page.locator('.patch-panel'))
    await button('Whole').click()
    assert.equal(await map.evaluate(el => el.board.area), undefined)
    await button('Auto').click()
    assert.equal(await read('mushroomPatches'), '')
    await button('Done').click()
    await button('Place').waitFor()
  }
  for (const width of [820, 340]) {
    await show('tidepool', width)
    await page.getByRole('tab', { name: 'Reef', exact: true }).click()
    await button('Place').click()
    const map = page.locator('placement-map')
    await map.locator('canvas.mask[data-ready]').waitFor()
    assert.equal(await map.locator('button').count(),22)
    await checkMask(map)
    await capture('reef-' + width, page.locator('.chart'))
    const site = await map.evaluate(el => {
      const b = el.board, a = b.area
      for (let i = 0; i < 35; i++) {
        const p = { x: -1.1 + i * .05, z: 3.03 }
        if (b.valid(p)) return [(p.x-a.x)/a.across,(p.z-a.z)/a.across]
      }
    })
    assert.ok(site)
    const rect = await map.boundingBox()
    const x = rect.x + site[0]*rect.width, y = rect.y + site[1]*rect.height
    await page.touchscreen.tap(x,y)
    assert.ok(await read('reefLayout'))
    await button('Green sea anemone').press('ArrowUp')
    const moved = await read('reefLayout')
    await button('Green sea anemone').hover()
    await page.mouse.down()
    await page.mouse.move(x - 12,y - 14,{steps:4})
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('reefLayout'),moved)
    await page.getByRole('slider', {name:'Depth below surface'}).press('ArrowRight')
    assert.notEqual(await read('reefLayout'), moved)
    await button('Zoom').click()
    await checkMask(map)
    await capture('reef-zoom-' + width, page.locator('.chart'))
    await button('Pool').click()
    await checkMask(map)
    await capture('reef-pool-' + width, page.locator('.chart'))
    const placed = await map.evaluate(el => el.board.pieces.find(p => p.id === 0))
    await button('Dive to resident').click()
    assert.equal(await read('frameX'),placed.x)
    assert.equal(await read('frameZ'),placed.z)
    await button('Restore view').click()
    await button('Place').click()
    await button('Reset site').click()
    assert.equal(await read('reefLayout'),'')
    await button('Done').click()
  }
  for (const [app,key,add,tag] of [['hush','deer','Add a deer','deer-map'],['tinsel','xmasTrees','Put up this tree','tree-map']]) {
    await show(app,560)
    const map = page.locator(tag)
    if (!await read(key)) await button(add).click()
    const first = map.locator('.thing').first()
    await first.waitFor()
    const before = await read(key)
    const rect = await map.boundingBox()
    await first.hover()
    await page.mouse.down()
    await page.mouse.move(rect.x+rect.width*.51,rect.y+rect.height*.65,{steps:6})
    assert.equal(await map.getAttribute('held'),'')
    assert.ok(await map.locator('canvas.mask').evaluate(c=>c.width===44*6))
    await map.locator('canvas.mask[data-ready]').waitFor()
    await capture(app, map)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read(key),before)
    assert.equal(await map.getAttribute('held'),null)
    await first.press('Delete')
    assert.notEqual(await read(key),before)
  }
  assert.deepEqual(errors, [])
  console.log('PLACER · both sizes, drag, Escape, touch, keyboard, patch arrangement and reset')
}
