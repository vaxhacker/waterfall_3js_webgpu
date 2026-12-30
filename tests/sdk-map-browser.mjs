import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// Read the exported host and project. Make every edit through the installed
// windows so these regressions cover pointer capture, focus and real controls.
const snapshot = page => page.evaluate(() => window.mapSimulator.project.save())
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const panel = (page, id) => page.locator('#desktop-' + id)
const sheet = (page, id) => panel(page, id).locator('map-surface canvas')
const wallpaper = page => page.locator('#wallpaper canvas')
const state = async page => JSON.parse(await snapshot(page))

function signature(canvas) {
  const preview = document.createElement('canvas')
  preview.width = 48
  preview.height = 32
  const ctx = preview.getContext('2d')
  ctx.drawImage(canvas, 0, 0, preview.width, preview.height)
  const pixels = new Uint32Array(ctx.getImageData(0, 0, preview.width, preview.height).data.buffer)
  // Downsampling alone can miss the entire one-pixel grid on a 10×10 board.
  const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
  let mark = 0
  for (const pixel of new Uint32Array(data.buffer)) mark = Math.imul(mark ^ pixel, 31)
  return { colors: new Set(pixels).size, mark }
}

async function projection(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
  const sample = await wallpaper(page).evaluate(signature)
  assert.ok(sample.colors > 20, 'Expected a rendered desktop map')
  return sample.mark
}

async function onlyApp(page, id) {
  await panel(page, id).waitFor({ state: 'visible' })
  assert.deepEqual(await page.locator('desktop-window').evaluateAll(list => list.map(node => node.id)), ['desktop-' + id])
  assert.equal(await page.evaluate(() => window.mapSimulator.desktop.active), id)
}

async function close(page, id, title) {
  await onlyApp(page, id)
  const saved = await snapshot(page)
  await button(page, 'Close ' + title).click()
  await panel(page, id).waitFor({ state: 'detached' })
  assert.equal(await page.locator('desktop-window').count(), 0)
  assert.equal(await snapshot(page), saved)
}

async function launch(page, id, title, keyword = title) {
  const saved = await snapshot(page)
  const apps = button(page, 'Apps')
  const dialog = page.getByRole('dialog', { name: 'Apps' })
  await apps.press('ArrowDown')
  const search = dialog.getByLabel('Find an app')
  await search.fill(keyword)
  const results = dialog.getByRole('button').filter({ hasText: title })
  await results.waitFor()
  assert.equal(await dialog.getByRole('button').count(), 1, keyword)
  await search.press('Enter')
  await dialog.waitFor({ state: 'hidden' })
  await onlyApp(page, id)
  assert.equal(await snapshot(page), saved, 'Browsing or opening ' + title + ' changed the map')
  return panel(page, id)
}

async function pick(page, id, index, touch = false) {
  const canvas = sheet(page, id)
  const { x, y } = await canvas.evaluate((el, i) => {
    const cell = window.mapSimulator.project.state.cells[i]
    return { x: el.clientWidth * cell.x, y: el.clientHeight * cell.y }
  }, index)
  if (touch) await canvas.tap({ position: { x, y } })
  else await canvas.click({ position: { x, y } })
  assert.equal(await page.evaluate(tool => window.mapSimulator.session.cursors[tool], id), index)
}

async function atlas(page) {
  await onlyApp(page, 'atlas')
  const kinds = ['hex', 'square', 'planet', 'stars', 'provinces', 'dungeon', 'board']
  const tools = panel(page, 'atlas')
  assert.equal(await tools.locator('[data-kind]').count(), kinds.length)
  const samples = new Set()
  const worlds = new Set()
  for (const kind of kinds) {
    const before = await snapshot(page)
    const card = tools.locator('[data-kind="' + kind + '"]')
    await card.click()
    assert.equal(await card.getAttribute('aria-pressed'), 'true')
    assert.equal(await snapshot(page), before, 'Browsing replaced the document')
    const sample = await card.locator('canvas').evaluate(signature)
    assert.ok(sample.colors > 20, kind + ' thumbnail blank')
    samples.add(sample.mark)
    await button(tools, 'Create map').click()
    const a = await state(page)
    assert.equal(a.kind, kind)
    assert.equal(a.cells.length, a.columns * a.rows)
    worlds.add(await projection(page))
  }
  assert.equal(samples.size, kinds.length, 'Repeated thumbnail art')
  assert.equal(worlds.size, kinds.length, 'Repeated desktop art')
  await close(page, 'atlas', 'Atlas')
}

async function landform(page) {
  // The board starts with only grass and sand. A single sparse drag should
  // still paint every intermediate space and undo in one history gesture.
  const panel = await launch(page, 'terrain', 'Landform', 'elevation')
  const before = await snapshot(page)
  const oldImage = await projection(page)
  await panel.locator('.paints button').filter({ hasText: 'forest' }).click()
  // Keep the editor armed. A drag on the exposed wallpaper must still be inert.
  const right = page.viewportSize().width - 45
  await page.mouse.move(right, 300)
  await page.mouse.down()
  await page.mouse.move(right, 420)
  await page.mouse.up()
  assert.equal(await snapshot(page), before)
  assert.equal(await projection(page), oldImage)
  const canvas = sheet(page, 'terrain')
  await canvas.scrollIntoViewIfNeeded()
  const rect = await canvas.boundingBox()
  const at = (col, row) => page.mouse.move(rect.x + rect.width * (col + 0.5) / 10, rect.y + rect.height * (row + 0.5) / 10)
  await at(1, 1)
  await page.mouse.down()
  await at(8, 1)
  assert.equal(await snapshot(page), before, 'The draft entered saved history before release')
  assert.notEqual(await projection(page), oldImage)
  await page.mouse.up()
  const painted = await snapshot(page)
  const changed = JSON.parse(painted).cells.flatMap((cell, i) => cell.terrain === 'forest' ? [i] : [])
  assert.deepEqual(changed, [11, 12, 13, 14, 15, 16, 17, 18])
  await page.getByRole('button', { name: /undo/i }).click()
  assert.equal(await snapshot(page), before)
  await page.getByRole('button', { name: /redo/i }).click()
  assert.equal(await snapshot(page), painted)

  await at(3, 2)
  await canvas.evaluate(el => {
    el.addEventListener('pointerdown', e => { el.dataset.pointer = String(e.pointerId) }, { once: true })
  })
  await page.mouse.down()
  const pointerId = Number(await canvas.getAttribute('data-pointer'))
  await at(6, 2)
  await canvas.dispatchEvent('pointercancel', { pointerType: 'mouse', pointerId, bubbles: true })
  await page.mouse.up()
  assert.equal(await snapshot(page), painted)
  assert.equal(await page.evaluate(() => window.mapSimulator.session.atlas === window.mapSimulator.project.state), true)

  for (const cancel of [() => page.keyboard.press('Escape'), () => page.evaluate(() => window.dispatchEvent(new Event('blur')))]) {
    await at(4, 3)
    await page.mouse.down()
    await at(8, 3)
    await cancel()
    await page.mouse.up()
    assert.equal(await snapshot(page), painted, 'Interrupted drag committed a partial stroke')
    assert.equal(await page.evaluate(() => window.mapSimulator.session.atlas === window.mapSimulator.project.state), true)
  }

  await button(panel, 'Relief').click()
  const height = panel.getByLabel('Height %', { exact: true })
  await height.fill('83')
  await height.press('Enter')
  await pick(page, 'terrain', 22)
  await canvas.press('ArrowRight')
  await canvas.press('Space')
  let map = await state(page)
  for (const i of [22, 23]) {
    assert.equal(map.cells[i].elevation, 0.83)
    assert.equal(map.cells[i].terrain, JSON.parse(before).cells[i].terrain)
  }
  await button(panel, 'Region').click()
  const region = panel.getByLabel('Region', { exact: true })
  await region.fill('42')
  await region.press('Enter')
  await pick(page, 'terrain', 22)
  map = await state(page)
  assert.equal(map.cells[22].region, 42)
  assert.equal(map.cells[22].elevation, 0.83)
  await close(page, 'terrain', 'Landform')
}

async function pieces(page) {
  const initial = await state(page)
  const cities = await launch(page, 'cities', 'City Designer')
  await pick(page, 'cities', 1)
  await cities.getByLabel('Name', { exact: true }).fill('North Port')
  await cities.getByLabel('Population', { exact: true }).fill('8439')
  await button(cities, 'Place city').click()
  const town = (await state(page)).cities.at(-1)
  assert.deepEqual([town.name, town.cell, town.population], ['North Port', 1, 8439])
  await cities.getByLabel('Name', { exact: true }).fill('North Harbour')
  await button(cities, 'Update city').click()
  const edited = await state(page)
  assert.equal(edited.cities.length, initial.cities.length + 1)
  assert.equal(edited.cities.find(c => c.id === town.id).name, 'North Harbour')
  await close(page, 'cities', 'City Designer')

  const units = await launch(page, 'units', 'Unit Designer')
  await pick(page, 'units', 2)
  await units.getByLabel('Name', { exact: true }).fill('First watch')
  await button(units, 'Guard').click()
  await units.getByLabel('Speed', { exact: true }).fill('2')
  await button(units, 'Place unit').click()
  const one = await snapshot(page)
  const guard = JSON.parse(one).units.at(-1)
  assert.deepEqual([guard.name, guard.cell, guard.symbol, guard.speed], ['First watch', 2, 'guard', 2])
  await button(units, 'Duplicate').click()
  await units.getByLabel('Name', { exact: true }).fill('Second watch')
  await button(units, 'Place unit').click()
  assert.match(await units.getByRole('status').innerText(), /stack/i)
  assert.equal(await snapshot(page), one)
  const stacking = units.getByRole('switch', { name: 'Unit stacking' })
  await stacking.click()
  await button(units, 'Place unit').click()
  const stacked = await snapshot(page)
  assert.equal(JSON.parse(stacked).units.filter(u => u.cell === 2).length, 2)
  await stacking.click()
  assert.equal(await snapshot(page), stacked, 'A rejected policy change dropped overlapping units')
  assert.equal(await stacking.getAttribute('aria-checked'), 'true')
  await close(page, 'units', 'Unit Designer')

  const move = await launch(page, 'move', 'Movement')
  await move.getByLabel('Moving unit').selectOption({ label: 'Second watch' })
  await pick(page, 'move', 7)
  assert.equal(await snapshot(page), stacked, 'Route previews must not reposition units')
  assert.deepEqual(await page.evaluate(() => window.mapSimulator.session.plannedMove.route), [2,3,4,5,6,7])
  await button(move, 'Move unit').click()
  const moved = await state(page)
  const second = moved.units.find(u => u.name === 'Second watch')
  assert.deepEqual(second.route, [2, 3, 4, 5, 6, 7])
  assert.equal(second.cell, 7)
  assert.equal(moved.units.find(u => u.id === guard.id).cell, 2)
  assert.deepEqual(moved.cities, edited.cities)
  await close(page, 'move', 'Movement')
  // Closing a window must leave the wallpaper animating. Compare complete
  // rasters, with a frame boundary between reads, even for tiny tokens.
  const firstFrame = await projection(page)
  let changed = false
  for(let i=0; i<8 && !changed; i++) changed = await projection(page) !== firstFrame
  assert.ok(changed, 'Expected the moving unit to change the wallpaper')
  assert.deepEqual(await state(page), moved)
  const again = await launch(page, 'move', 'Movement')
  await button(again, 'Replay route').click()
  assert.deepEqual(await state(page), moved)
  await again.getByRole('switch', { name: 'Unit stacking' }).click()
  assert.equal((await state(page)).stacking, false)
  await close(page, 'move', 'Movement')
}

async function connections(page) {
  const routes = await launch(page, 'routes', 'Connections', 'star lanes')
  const old = await snapshot(page)
  await pick(page, 'routes', 56)
  await button(routes, 'Set start').click()
  await pick(page, 'routes', 88)
  assert.equal(await snapshot(page), old)
  await button(routes, 'Add link').click()
  assert.deepEqual((await state(page)).links.at(-1), [56, 88])
  await button(routes, 'Set start').click()
  await pick(page, 'routes', 56)
  await button(routes, 'Remove link').click()
  assert.equal(await snapshot(page), old)
  await close(page, 'routes', 'Connections')
}

async function layers(page) {
  const view = await launch(page, 'view', 'Projection')
  const before = await snapshot(page)
  const withGrid = await projection(page)
  await view.getByRole('switch', { name: 'Show grid' }).click()
  assert.equal(await page.evaluate(() => window.mapSimulator.session.grid), false)
  const clean = await projection(page)
  assert.notEqual(clean, withGrid)
  await view.getByRole('switch', { name: 'Show labels' }).click()
  assert.notEqual(await projection(page), clean)
  assert.equal(await snapshot(page), before)
  await close(page, 'view', 'Projection')
}

async function files(page) {
  const file = await launch(page, 'archive', 'Map Files')
  const before = await snapshot(page)
  const download = async (title, name) => {
    const ready = page.waitForEvent('download')
    await button(file, title).click()
    const item = await ready
    assert.equal(item.suggestedFilename(), name)
    return readFile(await item.path())
  }
  const json = await download('Save map', 'MapSimulator.json')
  assert.deepEqual(JSON.parse(json.toString()), JSON.parse(before))
  const png = await download('Export PNG', 'MapSimulator.png')
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  const image = await page.evaluate(async bytes => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + bytes
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, 64, 64)
    const pixels = ctx.getImageData(0, 0, 64, 64).data
    return { width: img.width, height: img.height, colors: new Set(new Uint32Array(pixels.buffer)).size }
  }, png.toString('base64'))
  assert.equal(image.width, 2400)
  assert.equal(image.height, 2400)
  assert.ok(image.colors > 40)
  const input = file.locator('input[type=file]')
  const load = buffer => input.setInputFiles({ name: 'MapSimulator.json', mimeType: 'application/json', buffer })
  await load(Buffer.from('{"kind":"bad"}'))
  await file.getByRole('status').filter({ hasText: /unknown map kind/i }).waitFor()
  assert.equal(await snapshot(page), before)
  await button(page, 'Undo').click()
  const previous = await snapshot(page)
  assert.notEqual(previous, before)
  await load(json)
  await page.waitForFunction(text => window.mapSimulator.project.save() === text, before)
  await button(page, 'Undo').click()
  assert.equal(await snapshot(page), previous, 'Opening a file must remain undoable')
  await close(page, 'archive', 'Map Files')
}

async function touchJourney(page) {
  await onlyApp(page, 'atlas')
  const atlas = panel(page, 'atlas')
  await atlas.locator('[data-kind="board"]').tap()
  await button(atlas, 'Create map').tap()
  const saved = await snapshot(page)
  await button(page, 'Close Atlas').tap()
  await button(page, 'Apps').tap()
  const apps = page.getByRole('dialog', { name: 'Apps' })
  await apps.getByRole('button').filter({ hasText: 'Landform' }).tap()
  await onlyApp(page, 'terrain')
  const terrain = panel(page, 'terrain')
  await terrain.locator('.paints button').filter({ hasText: 'snow' }).tap()
  await pick(page, 'terrain', 44, true)
  assert.equal((await state(page)).cells[44].terrain, 'snow')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  const rect = await sheet(page, 'terrain').boundingBox()
  assert.ok(rect.width >= 180 && rect.x >= 0 && rect.x + rect.width <= page.viewportSize().width)
  if (process.env.SDK_PICTURES) await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'map-phone.png') })
  await button(page, 'Desktop').tap()
  await terrain.waitFor({ state: 'hidden' })
  const painted = await snapshot(page)
  await page.touchscreen.tap(150, 300)
  assert.equal(await snapshot(page), painted)
  await button(page, 'Desktop').tap()
  await onlyApp(page, 'terrain')
  await button(page, 'Undo').tap()
  assert.equal(await snapshot(page), saved)
  await page.setViewportSize({width:320,height:640})
  await terrain.getByLabel('File', {exact:true}).selectOption('3')
  await terrain.getByLabel('Rank', {exact:true}).fill('10')
  await terrain.getByLabel('Rank', {exact:true}).press('Enter')
  await button(terrain,'Nudge right').tap()
  await button(terrain,'Paint').tap()
  assert.equal((await state(page)).cells[4].terrain,'snow')
  await button(page,'Undo').tap()
  assert.equal(await snapshot(page),saved)
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'})
  await page.evaluate(async()=>{
    const host=window.mapSimulator
    host.session.move(host.project.state.units[0].id,4)
    if(host.session.motion)throw Error('Expected reduced motion to keep the endpoint only')
    host.project.undo()
  })
  assert.equal(await snapshot(page),saved)
  for (const id of ['atlas','terrain','units','cities','move','routes','view','archive']){
    await page.evaluate(id=>window.mapSimulator.open(id), id)
    const surface=page.locator('[data-panel="'+id+'"]')
    await surface.waitFor()
    const overflow=await surface.evaluate(el=>el.scrollWidth-el.clientWidth)
    assert.ok(overflow<=1, id+' overflows the phone by '+overflow+'px')
    assert.equal(await snapshot(page), saved)
  }
}

export async function mapChecks(page, mobile) {
  if (mobile) {
    // The installed desktop and music checks share a mouse-only context.
    // Use a real touch context for the handset instead of synthetic clicks.
    const phone = await page.context().browser().newPage({ hasTouch: true, offline: true, viewport: page.viewportSize() })
    try {
      const errors = []
      phone.on('pageerror', e => errors.push(e.message))
      await phone.goto(page.url())
      await touchJourney(phone)
      assert.deepEqual(errors, [])
    } finally {
      await phone.close()
    }
    return
  }
  await onlyApp(page, 'atlas')
  assert.equal(await wallpaper(page).evaluate(el => getComputedStyle(el).pointerEvents), 'none')
  await page.locator('instrument-menu waterfall-orb img').evaluate(img => img.decode())
  if (process.env.SDK_PICTURES) await page.screenshot({ path: resolve(process.env.SDK_PICTURES, 'map-desktop.png') })
  await atlas(page)
  await landform(page)
  await pieces(page)
  await connections(page)
  await layers(page)
  await files(page)
}
