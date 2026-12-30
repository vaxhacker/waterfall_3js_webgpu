import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Exercise the same public subpath a consumer uses, with no DOM, GPU or application shell.
const { outputFiles, metafile } = await build({
  stdin: { contents: "export * from '@mapsimulator/sdk/model'", resolveDir: resolve('examples/map') },
  bundle: true, platform: 'node', format: 'esm', write: false, metafile: true,
})
const { MapProject, terrains, cellAddress } = await import('data:text/javascript;base64,' +
  Buffer.from(outputFiles[0].contents).toString('base64'))

const kinds = ['hex', 'square', 'stars', 'provinces', 'dungeon', 'planet', 'board']

function blank(kind = 'square', start = 0) {
  const project = new MapProject()
  project.generate(kind, 25, 6, 6)
  const sheet = JSON.parse(project.save())
  sheet.cells.forEach(c => { c.terrain = 'floor' })
  sheet.units = [{ ...sheet.units[0], cell: start }]
  sheet.cities = []
  sheet.links = []
  project.load(JSON.stringify(sheet))
  return project
}

test('the standalone consumer only depends on the public core history', () => {
  assert.deepEqual(metafile.inputs['examples/map/model.ts'].imports.map(i => i.original),
    ['@waterfallsim/sdk/history'])
  const a = new MapProject()
  assert.deepEqual([a.state.kind, a.state.columns, a.state.rows], ['hex', 20, 14])
  assert.equal(a.canUndo, false)
  assert.equal(a.canRedo, false)
  assert.throws(() => terrains.push('invalid'), TypeError)
})

test('all seven layouts reproduce at the size limits with independent, addressable places', () => {
  const first = new MapProject()
  const second = new MapProject()
  const worlds = new Set()
  for (const kind of kinds) {
    for (const [columns, rows, seed] of [[6, 6, 0], [20, 14, 117], [42, 28, 4294967295]]) {
      first.generate(kind, seed, columns, rows)
      second.generate(kind, seed, columns, rows)
      assert.equal(first.save(), second.save())
      const { units, cities, links, cells } = first.state
      assert.equal(cells.length, columns * rows)
      assert.equal(new Set(cells.map(c => [c.x, c.y].join())).size, cells.length)
      assert.ok(cells.every(c => terrains.includes(c.terrain) &&
        [c.x, c.y, c.elevation].every(v => v >= 0 && v <= 1)))
      assert.ok(units.length >= 2 && cities.length >= 2)
      if (kind === 'dungeon') assert.deepEqual(links, [])
      else assert.ok(links.length > 0)
      const pieces = [...units, ...cities]
      assert.equal(new Set(pieces.map(p => p.id)).size, pieces.length)
      assert.equal(new Set(pieces.map(p => p.cell)).size, pieces.length)
      assert.ok(pieces.every(p => cells[p.cell].terrain !== 'wall'))
      if (columns === 20) {
        const content = JSON.stringify(cells)
        worlds.add(content)
        second.generate(kind, seed + 1, columns, rows)
        assert.notEqual(JSON.stringify(second.state.cells), content)
      }
      second.load(first.save())
      assert.deepEqual(second.state, first.state)
    }
  }
  assert.equal(worlds.size, kinds.length)
})

test('every generated star has a lane home and each dungeon floor is reachable without shortcuts', () => {
  const p = new MapProject()
  for (const [columns, rows] of [[6, 6], [11, 17], [42, 28]]) {
    for (const kind of ['stars', 'dungeon']) {
      p.generate(kind, 134, columns, rows)
      const { cells, links, units } = p.state
      const edges = cells.map(() => [])
      if (kind === 'stars') {
        for (const [a, b] of links) {
          edges[a].push(b)
          edges[b].push(a)
        }
      } else {
        cells.forEach((cell, i) => {
          if (!Math.floor(i / columns) || Math.floor(i / columns) === rows - 1 ||
            !(i % columns) || i % columns === columns - 1) assert.equal(cell.terrain, 'wall')
          if (cell.terrain === 'floor') edges[i].push(i - 1, i + 1, i - columns, i + columns)
        })
      }
      const seen = new Set([units[0].cell])
      for (const node of seen)
        for (const next of edges[node]) if (cells[next].terrain !== 'wall') seen.add(next)
      assert.equal(seen.size, cells.filter(c => c.terrain !== 'wall').length)
    }
  }
})

test('generated dungeon routes use only contiguous floor tiles, including trips to both cities', () => {
  const p = new MapProject()
  for (const seed of [0,173,2911]) {
    p.generate('dungeon',seed,24,16)
    const { columns, units, cities, cells, links } = p.state
    assert.deepEqual(links, [])
    for (const unit of units) for (const city of cities) {
      const route = p.previewMove(unit.id, city.cell)
      assert.equal(route[0],unit.cell)
      assert.equal(route.at(-1),city.cell)
      for (const [i,at] of route.entries()) {
        assert.equal(cells[at].terrain,'floor')
        if (!i) continue
        const prev = route[i-1]
        const dx = Math.abs(prev%columns-at%columns)
        const dy = Math.abs(Math.floor(prev/columns)-Math.floor(at/columns))
        assert.equal(dx+dy,1)
      }
    }
  }
})

test('board addresses agree with the printed file and rank beyond Z', () => {
  const p = new MapProject()
  assert.equal(cellAddress(p.state,0).label,'1 · 1')
  p.generate('board',4,42,10)
  assert.deepEqual(cellAddress(p.state,0),{column:'A',row:10,label:'A10'})
  assert.equal(cellAddress(p.state,25).label,'Z10')
  assert.equal(cellAddress(p.state,26).label,'AA10')
  assert.equal(cellAddress(p.state,419).label,'AP1')
  assert.throws(()=>cellAddress(p.state,420),RangeError)
})

test('route previews preserve the document, notifications and redo on both success and failure', () => {
  const p=blank('dungeon')
  const {id}=p.state.units[0]
  p.paint([1],{terrain:'wall'})
  p.move(id,2)
  p.undo()
  const before=p.state
  let changes=0
  p.addEventListener('change',()=>changes++)
  const route=p.previewMove(id,2)
  assert.deepEqual(route,[0,6,7,8,2])
  assert.deepEqual(p.previewMove(id,0),[0])
  assert.throws(()=>p.previewMove(id,1),/No route/)
  assert.throws(()=>p.previewMove(id,-1),RangeError)
  assert.equal(changes,0)
  assert.equal(p.state,before)
  assert.equal(p.canRedo,true)
  p.move(id,2)
  assert.deepEqual(p.state.units[0].route,route)
  assert.equal(changes,1)
})

test('one brush stroke publishes once, retains untouched cells and leaves redo intact on failures', () => {
  const p = new MapProject()
  const other = new MapProject()
  const original = p.state
  const seen = []
  p.addEventListener('change', () => seen.push(p.state))
  p.undo()
  p.redo()
  p.paint([1, 7, 7, 19], { region: 0, terrain: 'floor', elevation: 0 })
  const painted = p.state
  for (const i of [1, 7, 19])
    assert.deepEqual(painted.cells[i], { ...original.cells[i], region: 0, terrain: 'floor', elevation: 0 })
  assert.equal(painted.cells[2], original.cells[2])
  assert.deepEqual(other.state, original)
  assert.throws(() => { painted.cells[1].region = 200 }, TypeError)
  assert.throws(() => { painted.links[0][1] = 42 }, TypeError)
  assert.throws(() => { painted.units[0].route.push(1) }, TypeError)
  assert.throws(() => { painted.cities.pop() }, TypeError)
  p.paint([1], { region: 0 })
  p.paint([], { terrain: 'sand' })
  p.undo()
  assert.equal(p.canUndo, false)
  assert.throws(() => p.paint([1, 7, 280], { region: 200 }), /Cell/)
  assert.equal(p.state, original)
  assert.equal(p.canRedo, true)
  p.redo()
  assert.equal(p.state, painted)
  p.undo()
  p.paint([2], { region: 200 })
  assert.equal(p.canRedo, false)
  assert.deepEqual(seen, [painted, original, painted, original, p.state])
})

test('stacking applies only to units and preserves independent names, properties and routes', () => {
  const p = blank()
  const [first] = p.state.units
  const outpost = { name: 'Windward', color: '#00aAdD', cell: 0, radius: 0, population: 0 }
  const city = p.city(outpost)
  const patrol = { name: 'Pipit', cell: 1, color: '#cceeff', speed: 1.5, strength: 0, symbol: '●' }
  const second = p.unit(patrol)
  assert.throws(() => p.unit({ ...patrol, cell: 0 }), /stacking/)
  assert.throws(() => p.unit({ ...patrol, cell: 0 }, second), /stacking/)
  assert.throws(() => p.previewMove(second, 0), /stacking/)
  assert.throws(() => p.move(second, 0), /stacking/)
  p.stacking(true)
  assert.equal(p.previewMove(second, 0).at(-1), 0)
  p.move(second, 0)
  assert.deepEqual(p.state.units[1].route, [1, 0])
  assert.throws(() => p.stacking(false), /stacking/)
  assert.throws(() => p.city(outpost), /one city/)
  assert.throws(() => p.paint([4, 0], { terrain: 'wall' }), /wall/)
  assert.equal(p.state.cells[4].terrain, 'floor')
  p.city({ ...outpost, population: 1800, radius: 3 }, city)
  const edited = { ...patrol, cell: 0, name: 'Kestrel' }
  assert.equal(p.unit(edited, second), second)
  edited.name = 'external mutation'
  assert.deepEqual(p.state.units[1], { ...patrol, cell: 0, name: 'Kestrel', id: second, route: [1, 0] })
  assert.equal(p.state.units[0], first)
  const stacked = p.save()
  p.unit({ ...patrol, cell: 2 }, second)
  assert.deepEqual(p.state.units[1].route, [])
  p.stacking(false)
  p.remove(city)
  p.remove(second)
  assert.equal(p.state.cities.length, 0)
  assert.deepEqual(p.state.units, [first])
  const stripped = p.save()
  p.load(stacked)
  assert.equal(p.save(), stacked)
  p.undo()
  assert.equal(p.save(), stripped)
  p.redo()
  assert.equal(p.save(), stacked)
})

test('hexes have six neighbors with alternating offsets, and only planets wrap at the seam', () => {
  const p = blank('hex', 7)
  const { id } = p.state.units[0]
  for (const [at, neighbors] of [[7, [1, 2, 6, 8, 13, 14]], [13, [6, 7, 12, 14, 18, 19]]]) {
    p.move(id, at)
    for (const to of neighbors) {
      p.move(id, to)
      assert.deepEqual(p.state.units[0].route, [at, to])
      p.undo()
    }
  }
  for (const kind of ['square', 'board', 'provinces', 'planet']) {
    const m = blank(kind)
    m.move(id, 5)
    assert.equal(m.state.units[0].route.length, kind === 'planet' ? 2 : 6)
    m.move(id, 35)
    assert.deepEqual(m.state.units[0].route, [5, 11, 17, 23, 29, 35])
  }
})

test('shortest paths detour around walls and a sealed destination cannot move a piece', () => {
  const p = blank('dungeon')
  const { id } = p.state.units[0]
  p.paint([1], { terrain: 'wall' })
  p.move(id, 2)
  assert.deepEqual(p.state.units[0].route, [0, 6, 7, 8, 2])
  assert.equal(p.state.units[0].cell, 2)
  const traced = p.state
  p.paint([6], { terrain: 'wall' })
  assert.deepEqual(p.state.units[0].route, [])
  const sealed = p.state
  assert.throws(() => p.move(id, 0), /No route/)
  assert.throws(() => p.move(id, 1), /No route/)
  assert.equal(p.state, sealed)
  p.undo()
  assert.equal(p.state, traced)
  p.link(0, 2)
  p.move(id, 0)
  assert.deepEqual(p.state.units[0].route, [2, 0])
})

test('star travel follows visible lanes, and removing an edge only clears affected traces', () => {
  const p = blank('stars')
  const { id } = p.state.units[0]
  assert.throws(() => p.move(id, 1), /No route/)
  p.link(0, 8)
  p.link(1, 8)
  p.link(1, 13)
  p.move(id, 1)
  assert.deepEqual(p.state.units[0].route, [0, 8, 1])
  p.link(13, 1)
  assert.deepEqual(p.state.units[0].route, [0, 8, 1])
  p.link(8, 1)
  assert.deepEqual(p.state.units[0].route, [])
  assert.throws(() => p.move(id, 0), /No route/)
  p.undo()
  const before = p.save()
  p.generate('hex', -7, 21, 8)
  p.undo()
  assert.equal(p.save(), before)
  const reopened = new MapProject()
  reopened.load(before)
  assert.deepEqual(reopened.state, p.state)
  reopened.move(id, 0)
  assert.deepEqual(reopened.state.units[0].route, [1, 8, 0])
})

test('malformed edits do not publish a partial change or alter the current history branch', () => {
  const p = blank()
  p.paint([1], { terrain: 'sand' })
  p.undo()
  const before = p.state
  const u = before.units[0]
  const city = { cell: 0, name: 'A', color: '#1a2b3c', population: 1, radius: 1 }
  let changes = 0
  p.addEventListener('change', () => changes++)
  for (const invalid of [
    () => p.generate('cube', 42, 6, 6),
    () => p.generate('hex', Infinity, 6, 6),
    () => p.generate('hex', 13.5, 6, 6),
    ...[5, 6.5, 43].map(n => () => p.generate('square', 0, n, 6)),
    ...[5, 6.5, 29].map(n => () => p.generate('square', 0, 6, n)),
    () => p.stacking(1),
    ...[-1, 36, NaN, 1.25].flatMap(i => [
      () => p.paint([3, i], { region: 1 }), () => p.unit({ ...u, cell: i }),
      () => p.city({ ...city, cell: i }), () => p.link(0, i), () => p.move(u.id, i),
    ]),
    ...[{ terrain: 'bay' }, { x: 0.6 }, { elevation: undefined }, { elevation: -1 },
      { elevation: 1.1 }, { region: 0.2 }, { region: -1 }, { region: 256 }].map(patch => () => p.paint([1], patch)),
    ...[{ speed: 0 }, { speed: Infinity }, { symbol: '' }, { name: ' ' },
      { color: '#zzz123' }, { strength: NaN }].map(d => () => p.unit({ ...u, ...d }, u.id)),
    ...[{ population: -1 }, { population: 2.4 }, { radius: NaN }, { color: 'red' }]
      .map(d => () => p.city({ ...city, ...d })),
    () => p.unit({}, u.id), () => p.unit(u, 'missing'), () => p.city(city, u.id), () => p.move('missing', 3),
    () => p.link(4, 4), () => p.remove('missing'),
  ]) assert.throws(invalid)
  assert.equal(changes, 0)
  assert.equal(p.state, before)
  assert.equal(p.canRedo, true)
  p.redo()
  assert.equal(p.state.cells[1].terrain, 'sand')
})

test('invalid imported geometry, identities, occupancy and routes cannot replace the open document', () => {
  const p = blank()
  p.link(2, 35)
  p.move(p.state.units[0].id, 35)
  p.city({ name: 'Flint', cell: 4, color: '#fff000', radius: 2, population: 577 })
  const before = p.save()
  const bad = ['null', '[]', '{', '{}', 'false', before.replace('"seed":25', '"seed":1e400')]
  for (const corrupt of [
    a => { a.stacking = 'false' },
    a => { a.kind = 'unknown' },
    a => { a.rows++ },
    a => { a.cells.pop() },
    a => { a.cells[2] = a.cells[3] },
    a => { a.cells[2].x = -0.1 },
    a => { a.cells[2].y = 1.1 },
    a => { a.cells[2].region = '0' },
    a => { a.cells[2].terrain = 'wall' },
    a => { delete a.cells[1].elevation },
    a => { a.links.push([35, 2]) },
    a => { a.links.push([4]) },
    a => { a.links.push([0, 1, 2]) },
    a => { a.links[0][0] = 36 },
    a => { a.cities[0].id = a.units[0].id },
    a => { a.cities[0].color = '#11335500' },
    a => { a.units.push({ ...a.units[0], id: 'another' }) },
    a => { a.units[0].symbol = null },
    a => { a.units[0].speed = '3' },
    a => { a.units[0].route = [0, 35] },
    a => { a.units[0].route = [0, 1, 2] },
    a => { a.units[0].route = [0, 1, 0, 1, 2, 35] },
    a => { a.units[0].route = [36, 35] },
    a => { a.units[0].route = null },
  ]) {
    const data = JSON.parse(before)
    corrupt(data)
    bad.push(JSON.stringify(data))
  }
  let count = 0
  p.addEventListener('change', () => count++)
  for (const json of bad) assert.throws(() => p.load(json))
  assert.equal(count, 0)
  assert.equal(p.save(), before)
  p.undo()
  assert.deepEqual(p.state.cities, [])
  assert.deepEqual(p.state.units[0].route, [0, 1, 2, 35])
})

// Exercise the actual Lit bindings separately so the model-only check above
// still catches accidental dependencies on Studio or the browser.
const studio = JSON.parse(await readFile('src/package.json', 'utf8'))
const { outputFiles: views } = await build({
  stdin: {
    contents: ['apps', 'surface', 'script', 'automation'].map(name =>
      "export * from '@mapsimulator/sdk/" + name + "'").join('\n'),
    resolveDir: resolve('examples/map'),
  },
  alias: Object.fromEntries(Object.entries(studio.exports).map(([name, file]) =>
    [studio.name + name.slice(1), resolve('src', file)])),
  bundle: true, platform: 'node', format: 'esm', write: false, loader: { '.css': 'empty' },
  banner: { js: 'const customElements = { define() {} }, ResizeObserver = class {}' },
})
const { MapSession, MapSurface, mapApps, mapScriptApp, mapAutomation } = await import(
  'data:text/javascript;base64,' + Buffer.from(views[0].contents).toString('base64')
)
function handler(template, event) {
  const index = template.strings.findIndex(part => part.endsWith('@' + event + '='))
  assert.notEqual(index, -1, 'Missing handler for ' + event)
  return template.values[index]
}

test('only the latest map file can replace the map or report a read error', async () => {
  const desk = new MapSession()
  const archive = mapApps(desk).find(app => app.id === 'archive')
  function open(text) {
    const file = { size: 128, text }
    return handler(archive.view().values[1], 'change')({ target: { files: [file] } })
  }
  const other = new MapProject()
  other.generate('board', 101, 8, 8)
  const first = other.save()
  other.generate('board', 202, 8, 8)
  const second = other.save()
  for (const fail of [false, true]) {
    let finish
    const pending = open(() => new Promise((resolve, reject) => {
      finish = () => fail ? reject(Error('Old failure')) : resolve(first)
    }))
    await open(async () => second)
    finish()
    await pending
    assert.equal(desk.project.save(), second)
    assert.equal(desk.message, '')
  }
  const pending = open(async () => first)
  archive.closed()
  await pending
  assert.equal(desk.project.save(), second)
  await open(async () => '{}')
  assert.ok(desk.message)
  desk.project.undo()
  assert.equal(desk.project.canUndo, false)
  const beforePaint = open(async () => first)
  desk.touch('terrain', {phase: 'start', cells: [0]})
  await beforePaint
  desk.touch('terrain', {phase: 'finish', cells: [0]})
  assert.equal(desk.project.state.seed, 173)
  const beforeDisposal = open(async () => second)
  desk.dispose()
  await beforeDisposal
  assert.equal(desk.project.state.seed, 173)
})

test('map draft fields accept a change back to the originally displayed value', () => {
  const desk = new MapSession()
  const apps = mapApps(desk)
  function* fields(template) {
    for (const child of template.values) {
      if (!child?.strings) continue
      // The shared field is a label around its number input.
      const input = child.values.find(value => value?.strings?.some(part => part.includes('type="number"')))
      if (input && typeof child.values[0] === 'string') yield [child.values[0], input]
      else yield* fields(child)
    }
  }
  for (const [id, draft, names] of [
    ['atlas', desk.recipe, ['columns', 'rows', 'seed']],
    ['units', desk.unit, ['strength', 'speed']],
    ['cities', desk.city, ['population']],
  ]) {
    const app = apps.find(app => app.id === id)
    let view = app.view()
    const refresh = () => { view = app.view() }
    desk.addEventListener('change', refresh)
    for (const name of names) {
      const start = draft[name]
      for (const n of [start + 1, start]) {
        const field = [...fields(view)].find(([label]) => label.toLowerCase() === name)
        handler(field[1], 'change')({currentTarget: {valueAsNumber: n, checkValidity: () => true}})
        assert.equal(draft[name], n, name)
      }
    }
    desk.removeEventListener('change', refresh)
  }
  assert.equal(desk.project.canUndo, false, 'Draft updates are not document edits')
})

test('only the captured pointer can interrupt a paint stroke', () => {
  const desk = new MapSession()
  const surface = new MapSurface()
  const canvas = {
    setPointerCapture() {}, hasPointerCapture: () => false, focus() {},
    getBoundingClientRect: () => ({left: 0, top: 0, width: 420, height: 280}),
  }
  Object.defineProperty(surface, 'canvas', {value: canvas})
  surface.atlas = desk.atlas
  surface.editable = true
  surface.addEventListener('map-touch', e => desk.touch('terrain', e.detail))
  const send = (type, pointerId) => handler(surface.render(), type).call(surface,
    {type, pointerId, button: 0, clientX: 10, clientY: 10})
  desk.brush.terrain = 'floor'
  for (const cancel of ['pointercancel', 'lostpointercapture']) {
    send('pointerdown', 1)
    send('pointerdown', 2)
    send(cancel, 2)
    desk.touch('units', {phase: 'cancel', cells: []})
    send('pointerup', 1)
    assert.equal(desk.project.state.cells[0].terrain, 'floor')
    desk.project.undo()
    send('pointerdown', 1)
    send(cancel, 1)
    send('pointerup', 1)
    assert.equal(desk.project.canUndo, false)
    assert.equal(desk.atlas, desk.project.state)
  }
  send('pointerdown', 1)
  send('blur')
  send('pointerup', 1)
  assert.equal(desk.project.canUndo, false)
})

test('Map scripts reject an oversized paste in full and respect claimed and repeated Enter', () => {
  const desk = new MapSession()
  desk.project.stacking(true)
  const editor = mapScriptApp(mapAutomation(desk), () => {})
  const view = editor.view()
  assert.doesNotMatch(view.strings.join(''), /maxlength/i)
  const input = value => handler(view, 'input')({currentTarget: {value}})
  const enter = flags => handler(view, 'keydown')({key: 'Enter', preventDefault() {}, stopPropagation() {}, ...flags})
  input('undo()'.padEnd(8192) + ' + 5')
  enter()
  assert.equal(desk.project.state.stacking, true)
  assert.ok(editor.view().values.some(value => typeof value === 'string' && value.includes('8192')))
  input('undo()')
  for (const flags of [{repeat: true}, {defaultPrevented: true}, {keyCode: 229}]) enter(flags)
  assert.equal(desk.project.state.stacking, true)
  enter()
  assert.equal(desk.project.state.stacking, false)
})
