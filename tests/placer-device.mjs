/** Standalone browser regression test. Use real panels and a real landscape,
 * with the same tune/applyPatch round trip as instrument-view. */
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/ui/shroomz'
    import './src/ui/frondz'
    import { Terrain } from './src/sim/terrain'
    import './src/ui/spheres-studio'
    import './src/ui/hush'
    import './src/ui/tinsel'
    import { preset, presets } from './src/sim/settings'
    import { landscapes } from './src/gpu/cache'
    import { applyPatch } from './src/sim/recipe'
    const base = preset(presets.findIndex(p => p.name === 'Lunar Falls'))
    const terrain = landscapes.read(base).terrain
    window.show = (tag, width, flat = false) => {
      const ground = flat ? new Terrain(new Float32Array(), 0) : terrain
      if (flat) {
        ground.heights.fill(.35)
        if (tag === 'spheres') ground.rocks = [{ left:-1, right:1, z:2, deep:.6, top:3 }]
      }
      const el = document.createElement(tag+'-studio')
      el.style.width = width+'px'
      const sim = { terrain: ground, time: 1, riverTravel: 0, spheres: {responses: []}, bodies: [] }
      Object.assign(el, {settings: applyPatch(base, { fungi: 32, orbCount: 1, orbLead: 1, orbRadius: .35, orbX: 0, orbZ: 3, orbY: 2 }),
        pins: [], readTerrain: () => ground, readLand: () => ground, readSpheres: () => sim })
      if (flat) el.settings = applyPatch(el.settings, { fungi:0, palms:12, orbZ:2, orbY:5, orbPhase:0, orbYaw:0, orbAnchor:0, orbDrift:0, orbPulse:0 })
      el.addEventListener('tune', e => { el.settings = applyPatch(el.settings, e.detail) })
      document.body.replaceChildren(el)
      window.studio = el
    }
  ` },
  bundle: true, write: false, plugins: [litStyles], loader: { '.bin':'binary', '.wgsl':'text', '.webp':'empty' },
})
if (import.meta.main && process.argv.includes('--play')) {
  await (await import('./placer-play.mjs')).playground()
} else if (import.meta.main) {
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

    // Inspector and gesture controls use the same rules as the map.
    const fixture = tag => page.evaluate(([tag,width]) => window.show(tag,width,true),[tag,width])
    await fixture('spheres')
    await page.locator('.map-switch').click()
    await page.getByLabel('Height reference').selectOption({label:'Fixed'})
    await page.getByLabel('Group elevation').fill('1')
    assert.equal(await read('orbY'),5)
    assert.equal(await page.getByLabel('Group elevation').inputValue(),'5')
    await page.getByLabel('Group elevation').fill('6')
    assert.equal(await read('orbY'),6)
    const turn = page.getByRole('slider',{name:'Turn',exact:true})
    await turn.press('ArrowUp')
    assert.equal(await read('orbYaw'),1)
    await turn.hover()
    await page.mouse.down()
    await page.mouse.move((await turn.boundingBox()).x + (await turn.boundingBox()).width/2 + 27,
      (await turn.boundingBox()).y + (await turn.boundingBox()).height/2)
    assert.equal(await read('orbYaw'),45)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('orbYaw'),1)
    await button('Show clearances').click()
    assert.ok(await map.locator('.reserve[data-layer=rock]').count())
    await button('Store layout').click()
    await button('Store A').click()
    await turn.press('Home')
    assert.equal(await read('orbYaw'),-180)
    await button('Recall A').click()
    assert.equal(await read('orbYaw'),1)
    await capture('sphere-deck-' + width)
    await fixture('shroomz')
    await button('Place').click()
    await button('Paint').click()
    const bounds = await map.boundingBox()
    const at = (x,z) => [bounds.x+(x+8)*bounds.width/15.4,bounds.y+(z+4.4)*bounds.width/15.4]
    await page.mouse.move(...at(-6,0))
    await page.mouse.down()
    await page.mouse.move(...at(-6,4),{steps:10})
    assert.ok(await read('mushroomPatches'))
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('mushroomPatches'),'')
    assert.equal(await read('fungi'),0)
    await page.touchscreen.tap(...at(-6,2))
    await page.touchscreen.tap(...at(-5,2))
    assert.equal(await read('fungi'),2)
    await button('Lock patch 1').click()
    await button('Erase').click()
    const two = await read('mushroomPatches')
    await page.mouse.click(...at(-6,2))
    assert.equal(await read('mushroomPatches'),two)
    await page.mouse.click(...at(-5,2))
    assert.notEqual(await read('mushroomPatches'),two)
    await button('Unlock').click()
    await button('Group').click()
    const selectedCap = button('Mushroom patch 1')
    await selectedCap.tap()
    assert.equal(await button('Include patch 1').getAttribute('aria-pressed'),'false')
    assert.ok(await button('Move down').isDisabled())
    await selectedCap.press('Enter')
    assert.equal(await button('Include patch 1').getAttribute('aria-pressed'),'true')
    const beforeGroup = await read('mushroomPatches')
    await button('Move down').click()
    assert.notEqual(await read('mushroomPatches'),beforeGroup)
    await button('Duplicate').click()
    assert.equal(await map.locator('button[data-id]').count(),2)
    await capture('pads-' + width)
    await fixture('frondz')
    await button('Place').click()
    const pad = page.getByRole('group',{name:'Palm side and distance'})
    await pad.press('ArrowRight')
    assert.equal(await read('palmSide'),.05)
    await page.getByRole('slider',{name:'Seed',exact:true}).press('End')
    assert.equal(await read('palmSeed'),15)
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
