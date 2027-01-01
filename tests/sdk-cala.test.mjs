import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { test } from 'node:test'

const root = resolve('packages/waterfall-core/extensions/cala')
const bundle = await build({
  stdin: {
    resolveDir: root,
    contents: `
    export * from '@calastudio/sdk/automation'
    export * from '@calastudio/sdk/document'
    export * from '@calastudio/sdk/art'
    export * from '@calastudio/sdk/files'
    export * from '@calastudio/sdk/ink'
    export * from '@calastudio/sdk/keys'
    export * from '@calastudio/sdk/state'
    export * from '@calastudio/sdk/frame'
    export * from '@calastudio/sdk/flow'
    export * from '@calastudio/sdk/targets'
    export * from '@calastudio/sdk/clock'
    export * from '@calastudio/sdk/wave'
    export * from '@calastudio/sdk/moving'
    export * from '@calastudio/sdk/orb'
`,
  },
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  write: false,
  metafile: true,
})
const kit = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
test('The headless SDK works without the Studio desktop, Lit or a browser environment', () => {
  assert(
    !Object.keys(bundle.metafile.inputs).some(file =>
      /\/(?:@waterfallsim\/studio|lit|lit-html|lit-element|@lit|three)\//.test(file),
    ),
  )
})

const {
  turn,
  vector,
  readDesign,
  address,
  sourceCell,
  position,
  placements,
  update,
  counts,
  Workshop,
  StudioState,
  parseDesign,
  writeDesign,
  readFile,
  projectFile,
  frame,
  cellAt,
  stepIndex,
  readFolio,
  parseFolio,
  writeFolio,
  shuffled,
} = kit

const original = update(kit.opening, { turns: kit.layouts[0].turns })

test('B3 has six copies, with an exact reversible count', () => {
  assert.equal(address(9), 'B3')
  assert.equal(original.turns[9], 3)
  const changed = turn(original, 9)
  const links = []
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 12; x++) {
      const i = sourceCell(x, y)
      if (original.turns[i] !== changed.turns[i]) links.push(position(x, y))
    }
  assert.deepEqual(links, ['B3', 'F3', 'J3', 'B7', 'F7', 'J7'])
  assert.deepEqual(placements(9), links)
  assert.deepEqual(counts(original), [24, 24, 24, 24])
  assert.deepEqual(counts(changed), [30, 24, 24, 18])
  assert.deepEqual(turn(changed, 9, 3), original)
  assert.equal(turn(original, 9, 4), original)
  assert.deepEqual(turn(changed, 9, -1), original)
  assert.equal(changed.colors, original.colors)
  assert.throws(() => turn(original, -1))
  assert.throws(() => turn(original, 16))
  assert.throws(() => turn(original, 3, 0.2))
  assert.throws(() => sourceCell(0, 8))
  assert.throws(() => position(12, 0))
})
test('Frozen edits and independently undoable folios', () => {
  const a = new Workshop(original),
    b = new Workshop(original)
  const input = JSON.parse(writeDesign(original)).design
  const read = readDesign(input)
  input.turns[1] = 0
  assert.deepEqual(read, original)
  assert.throws(() => {
    read.colors.Field = 'oops'
  })
  assert.throws(() => {
    read.turns.splice(0)
  })
  assert.throws(() => {
    a.pins.push(read)
  })
  a.turn(9)
  a.pin()
  const pinned = a.pins[0]
  a.turn(9)
  assert.notDeepEqual(pinned, a.design)
  a.recall(0)
  assert.deepEqual(a.design, pinned)
  a.undo()
  a.undo()
  assert.deepEqual(a.design, pinned)
  a.unpin(0)
  assert.equal(a.pins.length, 0)
  a.undo()
  assert.deepEqual(a.pins, [pinned])
  assert.deepEqual(b.design, original)
  assert.equal(b.canUndo, false)
  assert.equal(b.pins.length, 0)
  while (a.pins.length < 12) a.pin()
  assert.throws(() => a.pin())
  assert.throws(() => a.unpin(12))
  assert.throws(() => a.recall(NaN))
})
test('A drag is one undo, cancel preserves redo, a change cuts off redo', () => {
  const book = new Workshop(original)
  const events = []
  const off = book.subscribe(item => events.push(item.design.grout))
  for (const grout of [4, 7, 8]) book.preview({ grout })
  assert.equal(book.canUndo, false)
  assert.equal(book.design.grout, 8)
  assert.equal(book.saved.design.grout, 3)
  book.commit()
  assert.equal(book.revision, 1)
  book.undo()
  book.preview({ grout: 1 })
  book.cancel()
  assert.equal(book.revision, 0)
  assert.equal(book.canRedo, true)
  book.redo()
  assert.equal(book.design.grout, 8)
  book.undo()
  book.preview({ grout: 3 })
  book.commit()
  assert.equal(book.canRedo, true)
  assert.throws(() => book.preview({ grout: 22 }))
  assert.equal(book.previewing, false)
  off()
  const n = events.length
  book.turn(0)
  assert.equal(book.canRedo, false)
  assert.equal(events.length, n)
  book.dispose()
  assert.throws(() => book.turn(0))
  assert.throws(() => book.subscribe(() => {}))
})
test('Only consecutive edits within a group merge', () => {
  const book = new Workshop(original)
  for (const title of ['m', 'mi', 'mix']) book.patch({ title }, 'name')
  assert.equal(book.revision, 1)
  book.commit()
  book.patch({ title: 'next' }, 'name')
  assert.equal(book.revision, 2)
  book.undo()
  assert.equal(book.design.title, 'mix')
  book.undo()
  assert.deepEqual(book.design, original)
})
test('Project files contain one design. A malformed file cannot mutate a session.', async () => {
  const a = new Workshop(original),
    notices = []
  const state = new StudioState(a, { announce: m => notices.push(m) })
  a.patch({ title: 'Mañana 🌿 新しい مرحبا 🧑🏽‍🎨' })
  a.pin()
  a.patch({ title: 'Second' })
  const file = projectFile(a.design)
  assert.deepEqual(await readFile(file), a.design)
  assert(!/Mañana/.test(await file.text()))
  assert.equal(file.name, 'Cala-Second.cala.json')
  const before = a.saved
  await state.openFile(new Blob(['{}']))
  assert.equal(a.saved, before)
  assert.match(notices.at(-1), /Could not open/)
  await assert.rejects(() => readFile(new Blob(['x'.repeat(17000)])))
  const load = state.openFile(file)
  a.turn(1)
  await load
  assert.match(notices.at(-1), /changed/)
  await state.openFile(file)
  assert.deepEqual(a.saved, before)
  assert.deepEqual(a.pins, before.pins)
  state.dispose()
})
test('The project reader rejects unsafe or malformed fields', () => {
  const project = JSON.parse(writeDesign(original))
  const turns = [...original.turns]
  for (const patch of [
    { motif: '<script>' },
    { title: 8 },
    { title: 'a'.repeat(57) },
    { title: 'a\\b\nc' },
    { title: '\ud800' },
    { title: 'reversed\u202e.json' },
    { title: 'name\u2066.json' },
    { title: 'two\u2028lines' },
    { turns: [4, ...turns.slice(1)] },
    { turns: [0.5, ...turns.slice(1)] },
    { turns: new Array(16) },
    { turns: turns.slice(1) },
    { glow: -1 },
    { glow: null },
    { glow: 10.1 },
    { glow: 101 },
    { speed: -1 },
    { speed: 0 },
    { speed: 31 },
    { speed: '7' },
    { light: 'Rain' },
    { shade: 101 },
    { shade: -1 },
    { shade: 34.1 },
    { inlet: -1 },
    { inlet: 40 },
    { inlet: 4.01 },
    { inlet: '3' },
    { grout: -1 },
    { grout: 11 },
    { grout: 0.2 },
    { grout: Infinity },
    { grout: NaN },
    { grout: '7' },
    { grout: null },
    { extra: 'x' },
    { colors: { ...original.colors, Band: '#112233"\nonload="alert()' } },
    { colors: { Field: '#000000' } },
    { colors: null },
  ]) {
    assert.throws(() => readDesign({ ...original, ...patch }))
    assert.throws(() => vector({ ...original, ...patch }))
  }
  const get = { ...original }
  Object.defineProperty(get, 'title', {
    get() {
      throw Error('Unexpected access')
    },
  })
  assert.throws(() => readDesign(get), /fields/)
  for (const malformed of [
    null,
    {},
    [],
    { ...project, kind: 'old' },
    { ...project, version: 2 },
    { ...project, pins: [] },
  ]) {
    assert.throws(() => parseDesign(JSON.stringify(malformed)))
  }
  assert.throws(() => readFolio({ design: original, pins: [{}] }))
  assert.throws(() => readFolio({ design: original, pins: new Array(13).fill(original) }))
  assert.throws(() => parseDesign(' '.repeat(17000) + writeDesign(original)))
})
test('Every exported wall matches its 96 source tiles across all motif, palette and layout combinations', () => {
  let combinations = 0
  for (const motif of kit.motifs)
    for (const { colors } of kit.palettes)
      for (const { turns } of kit.layouts) {
        const d = update(original, {
          motif,
          colors,
          turns,
          grout: combinations % 11,
          title: 'do not include in artwork',
        })
        const svg = vector(d)
        assert.equal(svg.includes(d.title), false)
        assert(
          !/(<image|<script|<style|onload=|blob:|file:|http[s]?:\/\/(?!www.w3.org\/2000\/svg))/.test(svg),
        )
        const cells = Array.from(svg.matchAll(/<use href="#tile" data-position="(.*?)" data-angle="(\d+)"/g))
        assert.equal(cells.length, 96)
        for (let i = 0; i < cells.length; i++) {
          const [, name, a] = cells[i]
          assert.equal(name, position(i % 12, Math.floor(i / 12)))
          assert.equal(+a, 90 * turns[sourceCell(i % 12, Math.floor(i / 12))])
        }
        assert.deepEqual(parseDesign(writeDesign(d)), d)
        assert.equal((vector(d, 'repeat').match(/<use /g) || []).length, 16)
        assert.equal((vector(d, 'tile').match(/<use /g) || []).length, 1)
        combinations++
      }
  assert.equal(combinations, 336)
  assert.deepEqual(shuffled(42), shuffled(42))
  assert.notDeepEqual(shuffled(42), shuffled(43))
  assert.throws(() => shuffled(NaN))
})
test('All tile centres map back through portrait, landscape and tablet frames', () => {
  for (const [w, h] of [
    [320, 640],
    [360, 780],
    [430, 932],
    [640, 320],
    [768, 1024],
    [768, 360],
    [920, 800],
    [1024, 768],
    [1280, 800],
    [1920, 1080],
    [2560, 1080],
  ]) {
    const f = frame(w, h)
    assert.equal(cellAt(f, 0, 0), undefined)
    assert(f.y + f.panelH < f.water)
    for (let n = 0; n < 96; n++) {
      const x = n % 12,
        y = Math.floor(n / 12)
      const u = (f.x + ((x + 0.5) * f.panelW) / 12) / f.w
      const v = (f.y + ((y + 0.5) * f.panelH) / 8) / f.h
      assert.deepEqual(cellAt(f, u, v), { wall: n, bench: sourceCell(x, y) })
    }
  }
})
test('Focus boundaries and correlated cells stay in sync', () => {
  const view = new StudioState(new Workshop(original))
  assert.equal(stepIndex(3, 'ArrowRight', 'bench'), 3)
  assert.equal(stepIndex(4, 'ArrowLeft', 'bench'), 4)
  assert.equal(stepIndex(44, 'End', 'wall'), 47)
  assert.equal(stepIndex(44, 'End', 'wall', true), 95)
  assert.equal(stepIndex(44, 'Home', 'wall'), 36)
  assert.equal(stepIndex(44, 'ArrowUp', 'wall'), 32)
  assert.equal(stepIndex(0, '?', 'bench'), undefined)
  view.select('wall', 77)
  assert.deepEqual(view.cursors, { bench: 9, wall: 77 })
  view.turn()
  assert.deepEqual(view.design, turn(original, 9))
  view.select('bench', 9)
  assert.deepEqual(view.cursors, { bench: 9, wall: 25 })
  view.dispose()
})
test('A folio contains only the current design and pins, with no revision trail', async () => {
  const book = new Workshop(original)
  book.pin()
  book.turn(2)
  book.patch({ title: 'unused title' })
  book.patch({ title: 'final' })
  const raw = writeFolio(book.saved)
  assert.deepEqual(parseFolio(raw), book.saved)
  assert(!raw.includes('unused title'))
  for (const malformed of [
    'bad',
    raw.replace('folio', 'wrong'),
    raw.replace('"version":1', '"version":2'),
    raw + ' '.repeat(262144),
  ])
    assert.throws(() => parseFolio(malformed))
  const other = new Workshop(kit.opening),
    before = other.saved
  const ui = new StudioState(other)
  const file = kit.collectionFile(book.saved)
  await ui.openFile(file, true)
  assert.deepEqual(other.saved, book.saved)
  assert.equal(other.revision, 1)
  other.undo()
  assert.deepEqual(other.saved, before)
  await ui.openFile(file)
  assert.deepEqual(other.saved, before)
  assert.equal(other.canRedo, true)
  ui.dispose()
})

test('Freehand paths stay bounded, smooth, reversible and free of arbitrary SVG', () => {
  const { trail, readStroke, strokePath, pointLimit, strokeLimit, readStrokes } = kit
  let points = []
  for (let x = 0; x <= 100; x++) points = trail(points, [x, Math.round(50 + 49 * Math.cos(x * 0.21))])
  assert.equal(points.length, pointLimit * 2)
  assert.deepEqual(points.slice(0, 2), [0, 99])
  assert.equal(points.at(-2), 100)
  const stroke = readStroke({ ink: 'Accent', size: 24, repeat: true, points })
  const path = strokePath(stroke)
  assert.equal((path.match(/M/g) || []).length, 4)
  assert(!/undefined|NaN|[<>]/.test(path))
  assert(path.includes('Q'))
  assert.throws(() => readStroke({ ...stroke, points: [100, 101] }))
  assert.throws(() => readStroke({ ...stroke, points: [0] }))
  assert.throws(() => readStroke({ ...stroke, size: 0 }))
  assert.throws(() => readStroke({ ...stroke, ink: 'red" onload="alert()' }))
  assert.throws(() => readStroke({ ...stroke, points: [...points, 1, 2] }))
  assert.throws(() => readStrokes(new Array(strokeLimit + 1).fill(stroke)))
  const full = update(original, { motif: 'Plain', strokes: new Array(strokeLimit).fill(stroke) })
  assert.deepEqual(parseDesign(writeDesign(full)), full)
  assert.deepEqual(readFolio({ design: full, pins: new Array(12).fill(full) }).design, full)
  assert(vector(full).includes(strokePath(stroke)))
  assert.equal((vector(full).match(/stroke-linecap="round"/g) || []).length, strokeLimit)
  assert(!vector(full).includes('onload'))
  const w = new Workshop(full)
  w.patch({ strokes: [] })
  w.undo()
  assert.deepEqual(w.design, full)
  assert.throws(() => {
    w.design.strokes[0].points[0] = 53
  })
})

test('Concurrent edits stay separate from the requested file and encoding never changes transport', async () => {
  const book = new Workshop()
  const files = [],
    messages = []
  const state = new StudioState(book, {
    paused: true,
    deliver: file => files.push(file),
    announce: text => messages.push(text),
  })
  let finish
  const gate = new Promise(resolve => {
    finish = resolve
  })
  const original = book.design
  const request = state.exportFile(async ({ design }) => {
    await gate
    return kit.projectFile(design)
  })
  assert(state.loading)
  assert(state.clock.time.paused)
  book.turn(5)
  await state.exportFile(() => {
    throw Error('This second renderer must not start')
  })
  assert.equal(messages.length, 1)
  assert.equal(files.length, 0)
  finish()
  await request
  assert(!state.loading)
  assert(state.clock.time.paused)
  assert.equal(files.length, 1)
  assert.deepEqual(await kit.readFile(files[0]), original)
  assert.notDeepEqual(book.design, original)
  state.pause(false)
  await state.exportFile(async () => {
    throw Error('Encoding failed')
  })
  assert(!state.loading)
  assert(!state.clock.time.paused)
  assert.match(messages.at(-1), /Could not export/)
  const abandoned = state.exportFile(async ({ design }) => kit.projectFile(design))
  state.dispose()
  await abandoned
  assert.equal(files.length, 1)
  assert(!state.loading)
})

test('Both launcher finishes are self-contained graphic assets', () => {
  const { glass, tile } = kit.studioMark()
  assert.notEqual(glass, tile)
  for (const url of [glass, tile]) {
    assert(url.startsWith('data:image/svg+xml,'))
    const xml = decodeURIComponent(url.slice(url.indexOf(',') + 1))
    assert.equal((xml.match(/<svg /g) || []).length, 1)
    assert(xml.endsWith('</svg>'))
    assert(!/<(?:image|script|foreignObject)|href=|url\((?!#)/i.test(xml))
  }
})

test('A pen tap is an explicit disc in the same paths used for previews and files', () => {
  for (const points of [
    [50, 50],
    [50, 50, 50, 50],
    [20, 60],
    [20, 60, 20, 60, 20, 60],
  ]) {
    for (const repeat of [false, true]) {
      const strokes = [{ ink: 'Band', size: 9, repeat, points }]
      const d = update(original, { motif: 'Plain', strokes })
      const [mark] = kit.drawing(d)
      assert.equal(mark.width, 0)
      assert.equal((mark.d.match(/M/g) || []).length, repeat && points[0] !== 50 ? 4 : 1)
      assert(vector(d).includes(mark.d))
      assert(mark.d.includes('a4.5 4.5'))
      assert(!vector(d).includes('stroke-linecap'))
    }
  }
})

test('Each perimeter edge has one partner. Every arc is continuous and reversible.', () => {
  const { mouth, rim, ports, pointAt, channelPath, trace, portAt, channels, longest, opposite } = kit
  assert.equal(new Set(ports).size, 40)
  const check = (point, expected) => assert(Math.hypot(point[0] - expected[0], point[1] - expected[1]) < 1e-9)
  for (const turns of [
    ...kit.layouts.map(l => l.turns),
    ...Array.from({ length: 128 }, (_, i) => shuffled(9482 + i)),
  ]) {
    const routes = channels(turns)
    const all = routes.flatMap(r => [r.inlet, r.outlet])
    assert.equal(all.length, 40)
    assert.equal(new Set(all).size, 40)
    assert.equal(Math.max(...routes.map(r => r.bends.length)), longest(turns).bends.length)
    for (const inlet of all) {
      const start = mouth(inlet)
      assert.equal(portAt(start.x, start.y, start.edge), inlet)
      const route = trace(turns, inlet)
      const { bends, outlet } = route
      assert.notEqual(inlet, outlet)
      assert(bends.length > 0 && bends.length <= 192)
      assert.equal(new Set(bends.map(({ x, y, edge }) => x * 32 + y * 4 + edge)).size, bends.length)
      const reverse = trace(turns, outlet)
      assert.equal(reverse.outlet, inlet)
      assert.equal(reverse.bends.length, bends.length)
      check(pointAt(route, -1), rim(start))
      check(pointAt(route, bends.length + 1), rim(mouth(outlet)))
      for (let i = 0; i < bends.length; i++) {
        const bend = bends[i]
        check(pointAt(route, i), rim(bend))
        check(pointAt(route, i + 1), rim({ ...bend, edge: bend.leave }))
        check(pointAt(route, i + 0.3), pointAt(reverse, bends.length - i - 0.3))
        const middle = pointAt(route, i + 0.5)
        assert(middle[0] >= bend.x && middle[0] <= bend.x + 1)
        assert(middle[1] >= bend.y && middle[1] <= bend.y + 1)
        if (i > 0) assert.equal(bend.edge, opposite(bends[i - 1].leave))
      }
      assert.equal((channelPath(route).match(/A/g) || []).length, bends.length)
    }
  }
  for (const bad of [NaN, 1.2, -1, 40]) assert.throws(() => trace(original.turns, bad))
  assert.throws(() => trace([1, 2, 3], 0))
  assert.throws(() => trace(Array(16).fill(4), 0))
  assert.throws(() => portAt(3, 2, 0))
  assert.throws(() => channelPath(trace(original.turns, 1), -2))
})
test('Turning the opening repeat reroutes all six copies. A half turn preserves connections.', () => {
  const { opening, trace, portName, ports } = kit
  assert.deepEqual(new Workshop().design, opening)
  const initial = trace(opening.turns, opening.inlet)
  assert.equal(portName(initial.inlet), 'East 4')
  assert.equal(portName(initial.outlet), 'West 4')
  assert.equal(initial.bends.length, 60)
  const turned = trace(turn(opening, 9).turns, opening.inlet)
  assert.equal(portName(turned.outlet), 'East 1')
  assert.equal(turned.bends.length, 22)
  for (let n = 0; n < 16; n++)
    for (let inlet = 0; inlet < ports.length; inlet++) {
      assert.deepEqual(trace(turn(opening, n, 2).turns, inlet), trace(opening.turns, inlet))
    }
})
test('One-turn goals are reachable and the hint solver finds shortest edits', () => {
  const { newTarget, routeHint, trace, ports } = kit
  for (const { turns } of kit.layouts)
    for (let inlet = 0; inlet < ports.length; inlet++) {
      const next = newTarget(turns, inlet)
      if (!next) continue
      const hint = routeHint(turns, inlet, next.outlet)
      assert.equal(hint.length, 1)
      assert.equal(routeHint(turns, inlet, next.outlet, 0), undefined)
      const changed = turn(update(original, { turns }), hint[0])
      assert.equal(trace(changed.turns, inlet).outlet, next.outlet)
      assert.deepEqual(routeHint(changed.turns, inlet, next.outlet), [])
    }
  const view = new StudioState(new Workshop(kit.opening))
  view.tryRoute()
  assert.equal(view.workshop.revision, 0)
  view.requestingHint = true
  view.turn(view.challenge.hint[0])
  assert(view.challenge.solved)
  view.undo()
  assert(!view.challenge.solved)
  view.undo(true)
  for (let i = 0; i < 5; i++) {
    view.tryRoute()
    const target = view.challenge.target
    assert(target.moves > 0 && target.moves <= 3)
    assert.equal(routeHint(view.design.turns, view.design.inlet, target.outlet, target.moves - 1), undefined)
    view.requestingHint = true
    const picks = view.challenge.hint
    assert.equal(picks.length, target.moves)
    for (const n of picks) view.turn(n)
    assert(view.challenge.solved)
    const before = view.workshop.revision
    view.resetRoute()
    assert(!view.challenge.solved)
    assert.deepEqual(view.design.turns, target.start)
    assert.equal(view.workshop.revision, before + 1)
    view.undo()
    assert(view.challenge.solved)
  }
  view.finishRoute()
  assert.equal(view.challenge, undefined)
  view.dispose()
  assert.throws(() => routeHint(original.turns, 0, 2, 4))
})
test('A single integrator keeps views in phase even through speed changes', () => {
  const clock = new kit.WaterClock(9)
  const a = [],
    b = []
  const off = clock.subscribe(t => a.push(t))
  clock.subscribe(t => b.push(t))
  clock.advance(1)
  clock.setRate(5)
  clock.advance(0.5)
  assert.equal(clock.time.seconds, 1.5)
  assert.equal(clock.time.distance, 11.5)
  clock.pause(true)
  assert.equal(clock.time.paused, true)
  assert.deepEqual(a, b)
  off()
  clock.pause(false)
  assert.equal(a.length + 1, b.length)
  assert.throws(() => clock.setRate(-1))
  assert.throws(() => clock.advance(NaN))
  assert.throws(() => kit.travel(1, 0, -0.1))
  clock.dispose()
  assert.throws(() => clock.subscribe(() => {}))
})
test('Surface waves radiate symmetrically, stay finite, and damp to rest', () => {
  const { Basin } = kit
  const b = new Basin(15, 15)
  const initial = b.sample()
  assert(initial.every(v => v === 0))
  b.disturb(0.5, 0.5, 5)
  assert(initial.every(v => v === 0))
  b.step()
  const a = b.sample()
  const mid = 7 * 15 + 7
  assert(a[mid + 1] > 0)
  assert.equal(a[mid + 1], a[mid - 1])
  assert.equal(a[mid + 1], a[mid - 15])
  assert.equal(a[mid + 2], 0)
  for (let n = 0; n < 1100; n++) b.step()
  assert(b.sample().every(v => Number.isFinite(v) && Math.abs(v) < 0.0001))
  for (const bad of [-1, 1.1, NaN]) assert.throws(() => b.disturb(0.7, bad, 1))
  assert.throws(() => b.disturb(0, 0.5, Infinity))
  assert.throws(() => new Basin(1, 1))
})
test('Animated vector export is bounded and contains no external references or executable text', async () => {
  const { movingVector, currentFile, opening, trace, channelPath } = kit
  const d = update(opening, { title: '<foreignObject> & other text' })
  const svg = movingVector(d)
  assert.equal(await currentFile(d).text(), svg)
  assert(!svg.includes(d.title))
  assert(!/(<image|<script|onload=|blob:|file:|http[s]?:\/\/(?!www.w3.org\/2000\/svg))/.test(svg))
  assert.equal((svg.match(/<animate /g) || []).length, 1)
  assert(svg.includes(channelPath(trace(d.turns, d.inlet))))
  assert(!movingVector(update(d, { glow: 0 })).includes('<animate'))
  assert(!svg.includes('\\n'))
})

test('A canceled or stale pointer cannot commit, cancel or overwrite a subsequent gesture', () => {
  const book = new Workshop()
  const first = book.beginGesture()
  first.preview({ speed: 12 })
  assert.equal(book.design.speed, 12)
  assert.equal(book.saved.design.speed, 9)
  assert.equal(book.beginGesture(), undefined)
  assert.throws(() => book.preview({ glow: 23 }))
  book.commit()
  assert.equal(book.revision, 0)
  book.turn(9)
  assert.equal(first.active, false)
  assert.equal(book.design.speed, 9)
  const second = book.beginGesture()
  second.preview({ glow: 23 })
  first.preview({ speed: 4 })
  first.cancel()
  first.commit()
  assert(second.active)
  assert.equal(book.revision, 1)
  assert.equal(book.design.glow, 23)
  second.commit()
  assert.equal(book.revision, 2)
  assert.equal(book.design.speed, 9)
  const third = book.beginGesture()
  third.preview({ shade: 89 })
  book.undo()
  assert.equal(third.active, false)
  assert.equal(book.design.glow, 78)
  assert(book.canRedo)
  const fourth = book.beginGesture()
  fourth.preview({ speed: 21 })
  fourth.cancel()
  assert(book.canRedo)
  assert.equal(book.design.speed, 9)
  const last = book.beginGesture()
  book.dispose()
  assert.equal(last.active, false)
  assert.throws(() => book.beginGesture())
  assert.throws(() => book.undo())
})

test('A run of typing that returns to its start leaves no undo step', () => {
  const book = new Workshop(original)
  for (const title of ['m', 'mi', original.title]) book.patch({ title }, 'name')
  assert.deepEqual(book.design, original)
  assert.equal(book.canUndo, false)
  book.patch({ grout: 5 }, 'grout')
  book.commit()
  for (const grout of [6, 5]) book.patch({ grout }, 'grout')
  assert.equal(book.revision, 1)
  book.undo()
  assert.deepEqual(book.design, original)
  book.redo()
  assert.equal(book.design.grout, 5)
})

test('Undo works from a slider or list, and Save from any field', t => {
  class Node {
    constructor(tag, type = '') {
      Object.assign(this, { tag, type, isContentEditable: false })
    }
    matches(selector) {
      return selector.split(',').includes(this.tag)
    }
  }
  const before = globalThis.HTMLElement
  globalThis.HTMLElement = Node
  t.after(() => {
    if (before) globalThis.HTMLElement = before
    else delete globalThis.HTMLElement
  })
  const calls = [], state = {
    workshop: { previewing: false }, loading: false, notify: text => calls.push(text),
    undo: forward => calls.push(forward ? 'redo' : 'undo'), save: async kind => calls.push(kind),
  }
  let blocked = false
  const keys = kit.shortcuts(state, () => calls.push('close'), () => blocked)
  const press = (node, key, more = {}) => {
    const event = { key, ctrlKey: true, composedPath: () => [node], preventDefault() { this.defaultPrevented = true }, ...more }
    keys(event)
    // The browser must not act on a shortcut too, and must keep every other key.
    const taken = calls.splice(0).join()
    assert.equal(!!event.defaultPrevented, taken !== '', key)
    return taken
  }
  for (const node of [new Node('input', 'range'), new Node('input', 'color'), new Node('select')]) {
    assert.equal(press(node, 'z'), 'undo')
    assert.equal(press(node, 'z', { shiftKey: true }), 'redo')
    assert.equal(press(node, 's'), 'project')
    assert.equal(press(node, 'Escape', { ctrlKey: false }), '')
  }
  for (const node of [new Node('input', 'text'), new Node('input', 'number')]) {
    assert.equal(press(node, 'z'), '')
    assert.equal(press(node, 's'), 'project')
  }
  // A drag still under way or a file still being made is reported instead of saved.
  state.workshop.previewing = true
  assert.match(press(new Node('div'), 's'), /Finish the current edit/)
  state.workshop.previewing = false
  state.loading = true
  assert.match(press(new Node('div'), 's'), /Wait for the current file/)
  state.loading = false
  blocked = true
  assert.equal(press(new Node('div'), 's'), '', 'A host can hold every shortcut back')
  blocked = false
  const held = { key: 's', ctrlKey: true, repeat: true, composedPath: () => [], preventDefault() { this.defaultPrevented = true } }
  keys(held)
  assert.deepEqual([held.defaultPrevented, calls.length], [true, 0], 'A held key saves once')
  assert.equal(press(new Node('instrument-menu'), 'z'), '')
  assert.equal(press(new Node('div'), 'Escape', { ctrlKey: false }), 'close')
})

test('A cancelled slider goes back to the design while the pointer is still down', async t => {
  const result = await build({
    stdin: { resolveDir: root, contents: "export * from '@calastudio/sdk/controls'" },
    bundle: true, platform: 'node', target: 'node22', format: 'esm', write: false,
    // The faces need a page. Only the pointer rules are under test.
    plugins: [{ name: 'faces', setup(b) {
      b.onResolve({ filter: /^@waterfallsim\/studio\/ui\/(panel-dial|number-field)$/ }, ({ path }) => ({ path, namespace: 'face' }))
      b.onLoad({ filter: /.*/, namespace: 'face' }, () => ({ contents: `
        export const dialField = (label, value, min, max, tip, change, step, enter) => ({ change, enter })
        export const numberField = (label, value, min, max, tip, enter) => ({ enter })` }))
    } }],
  })
  const { ParameterControl } = await import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
  class Slider {
    type = 'range'
    value = '9'
    held = new Set()
    hasPointerCapture = id => this.held.has(id)
    // As in Chrome, the thumb inside the range input takes the capture right after the press.
    setPointerCapture = id => { this.held.add(id); queueMicrotask(() => this.held.delete(id)) }
  }
  const page = Object.assign(new EventTarget(), { setTimeout, clearTimeout })
  /** The browser tells the window about every pointer, also away from the slider. */
  const tell = (type, more = {}) => page.dispatchEvent(Object.assign(new Event(type), { pointerId: 4, buttons: 0, ...more }))
  const before = globalThis.HTMLInputElement, outside = globalThis.window
  globalThis.HTMLInputElement = Slider
  globalThis.window = page
  t.after(() => {
    if (before) globalThis.HTMLInputElement = before
    else delete globalThis.HTMLInputElement
    if (outside) globalThis.window = outside
    else delete globalThis.window
  })
  const book = new Workshop(original), control = new ParameterControl(), thumb = new Slider()
  const face = control.render(book, 'grout')
  const press = (key, more = {}) => {
    const event = { type: 'keydown', key, preventDefault() { this.defaultPrevented = true }, ...more }
    face.values[face.strings.findIndex(part => part.endsWith('@keydown='))](event)
    return !!event.defaultPrevented
  }
  const pointer = { button: 0, isPrimary: true, pointerId: 4, composedPath: () => [thumb], preventDefault() {} }
  control.start('grout', pointer)
  thumb.value = '8'
  control.adjust('grout', 8)
  assert.equal(book.design.grout, 8)
  assert.equal(press('Escape'), true, 'Escape cancels the drag')
  assert.deepEqual(book.design, original)
  await null
  assert.equal(thumb.hasPointerCapture(4), false, 'The slider itself no longer has the capture')
  // Neither a held Escape, another key nor another pointer hands the drag back.
  const others = [
    () => press('Escape', { repeat: true }), () => press('Shift'), () => press('ArrowRight'),
    () => control.end({ ...pointer, pointerId: 5 }), () => control.start('grout', { ...pointer, pointerId: 5 }),
    () => tell('pointermove', { buttons: 1 }), () => tell('pointerup', { pointerId: 5 }),
  ]
  for (const other of others) {
    other()
    thumb.value = '7'
    control.adjust('grout', 7)
    assert.equal(thumb.value, String(original.grout))
    assert.deepEqual(book.design, original)
  }
  thumb.value = '6'
  control.end(pointer)
  thumb.held.clear()
  assert.equal(thumb.value, String(original.grout))
  assert.deepEqual(book.design, original)
  assert.equal(book.canUndo, false)
  control.start('grout', pointer)
  control.adjust('grout', 5)
  control.end(pointer)
  thumb.held.clear()
  assert.equal(book.design.grout, 5)
  // Undo ends a drag. Later moves of the held thumb show the design.
  control.start('grout', pointer)
  control.adjust('grout', 7)
  book.undo()
  thumb.value = '7'
  control.adjust('grout', 7)
  assert.equal(thumb.value, String(book.design.grout))
  control.end(pointer)
  thumb.held.clear()
  // The browser can take a pointer away, also one from a second finger.
  const on = name => face.values[face.strings.findIndex(part => part.endsWith('@' + name + '='))]
  for (const name of ['pointercancel', 'lostpointercapture']) {
    const kept = book.design
    on('pointerdown').handleEvent({ ...pointer, isPrimary: false })
    control.adjust('grout', 2)
    assert.equal(book.design.grout, 2)
    on(name)(pointer)
    thumb.held.clear()
    assert.deepEqual(book.design, kept, name)
  }
  // A cancelled touch need not send lostpointercapture or pointerup.
  // The next touch has a different id.
  on('pointerdown').handleEvent(pointer)
  control.adjust('grout', 3)
  on('pointercancel')(pointer)
  const vanished = new Slider()
  vanished.setPointerCapture = () => { throw new DOMException('pointer gone', 'NotFoundError') }
  let blocked = false
  on('pointerdown').handleEvent({
    ...pointer, pointerId: 5, composedPath: () => [vanished], preventDefault() { blocked = true },
  })
  assert.ok(blocked)
  assert.equal(book.previewing, false)
  const next = { ...pointer, pointerId: 7 }
  on('pointerdown').handleEvent(next)
  control.adjust('grout', 6)
  on('pointerup')(next)
  assert.equal(book.design.grout, 6, 'the next touch can edit immediately')
  // An exact entry counts while the thumb is held, before and after a cancel.
  const typed = part => part?.enter ?? part?.values?.map(typed).find(Boolean)
  for (const [face, prepare] of [
    [control.render(book, 'grout'), () => control.adjust('grout', 7)], [control.render(book, 'grout', false), () => press('Escape')],
  ]) {
    const kept = book.saved.design
    control.start('grout', pointer)
    prepare()
    typed(face)(4)
    assert.deepEqual([book.saved.design.grout, book.previewing, thumb.value], [4, false, '4'])
    thumb.value = '8'
    control.adjust('grout', 8)
    control.end(pointer)
    thumb.held.clear()
    assert.equal(book.saved.design.grout, 4, 'The held thumb has nothing left to say')
    book.commit()
    book.undo()
    assert.deepEqual(book.design, kept, 'One step holds the entry alone')
  }
  book.patch({ grout: 5 })
  book.commit()
  // Let go beside the slider, or outside the window where nobody saw it, the keyboard works again.
  for (const [type, grout] of [['pointerup', 6], ['pointercancel', 7], ['pointermove', 8]]) {
    control.start('grout', pointer)
    press('Escape')
    control.adjust('grout', 2)
    assert.notEqual(book.design.grout, 2)
    tell(type)
    control.adjust('grout', grout)
    assert.equal(book.design.grout, grout, type)
  }
  control.disconnect()
})

test('The exact entry beside a slider or dial reaches the design, then a drag goes on from it', async t => {
  const result = await build({
    stdin: { resolveDir: root, contents: "export * from '@calastudio/sdk/controls'" },
    bundle: true, platform: 'browser', target: 'es2022', format: 'esm', write: false, loader: { '.css': 'text' },
    plugins: [{ name: 'studio', setup(b) {
      b.onResolve({ filter: /^@waterfallsim\/studio\/ui\/(panel-dial|number-field)$/ }, ({ path }) =>
        ({ path: resolve(path.replace('@waterfallsim/studio', 'packages/waterfall-core/src') + '.ts') }))
    } }],
    banner: { js: 'const HTMLElement = class extends EventTarget {}, customElements = { define() {}, get() {} }, window = Object.assign(new EventTarget(), { setTimeout, clearTimeout }),' +
      'document = { createTreeWalker() {}, createComment() {}, createElement: () => ({}) };' +
      'const HTMLInputElement = class { type = "range"; hasPointerCapture() { return true } setPointerCapture() {} }; globalThis.CalaThumb = HTMLInputElement;' },
  })
  const { ParameterControl } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
  const Thumb = globalThis.CalaThumb
  delete globalThis.CalaThumb
  const bound = (part, name) => {
    if (!part?.strings) return Array.isArray(part) ? part.map(p => bound(p, name)).find(Boolean) : undefined
    const at = part.strings.findIndex(text => text.endsWith('@' + name + '='))
    // The number field and the wrapper each have one of these.
    const found = name !== 'change' || part.strings.join('').includes('type="number"') ? part.values[at] : undefined
    return found ?? part.values.map(p => bound(p, name)).find(Boolean)
  }
  for (const rotary of [true, false]) {
    const book = new Workshop(original), control = new ParameterControl()
    t.after(() => { control.disconnect(); book.dispose() })
    const type = (n, key = 'grout', owner = control) => bound(owner.render(book, key, rotary), 'change')({ currentTarget: {
      value: String(n), valueAsNumber: n, validity: { valid: true }, checkValidity: () => true } })
    type(5)
    assert.equal(book.saved.design.grout, 5)
    // The press would take the focus and hand the entry over in the middle of a drag.
    // Listening on the way down, the control asks for it first. The dial then reads it.
    let left = true
    const typing = (n, key = 'grout', owner = control) => {
      const field = new Thumb(), view = owner.render(book, key, rotary), leave = bound(view, 'focusout')
      Object.assign(field, { type: 'number', isConnected: true })
      field.blur = () => {
        left = true
        type(n, key, owner)
        leave()
      }
      left = false
      bound(view, 'focusin')({ composedPath: () => [field] })
      return field
    }
    const pointer = { button: 0, isPrimary: true, pointerId: 4, composedPath: () => [new Thumb()], preventDefault() {} }
    const press = bound(control.render(book, 'grout', rotary), 'pointerdown')
    assert.equal(press.capture, true)
    typing(6)
    press.handleEvent(pointer)
    assert.deepEqual([book.design.grout, book.previewing], [6, true])
    control.adjust('grout', 8)
    control.end(pointer)
    assert.equal(book.saved.design.grout, 8, rotary ? 'dial' : 'slider')
    book.undo()
    assert.equal(book.design.grout, 6)
    // The same from the field of another control, in another window.
    const other = new ParameterControl()
    t.after(() => other.disconnect())
    typing(45, 'shade', other)
    press.handleEvent(pointer)
    control.adjust('grout', 7)
    control.end(pointer)
    assert.deepEqual([book.saved.design.shade, book.saved.design.grout], [45, 7])
    // Tab from a held Speed thumb to Glow. The exact entry supersedes the
    // unfinished preview, including moves and releases from its old pointer.
    const before = book.saved
    bound(control.render(book, 'speed', rotary), 'pointerdown').handleEvent(pointer)
    control.adjust('speed', 12)
    assert.equal(book.design.speed, 12)
    type(60, 'glow', other)
    assert.equal(book.previewing, false)
    control.adjust('speed', 13)
    control.end(pointer)
    assert.deepEqual([book.saved.design.speed, book.saved.design.glow], [before.design.speed, 60])
    book.undo()
    assert.deepEqual(book.saved, before)
    book.redo()
    assert.equal(book.design.glow, 60)
    // A number typed while the thumb is held still ends the drag.
    press.handleEvent(pointer)
    type(4)
    control.adjust('grout', 8)
    control.end(pointer)
    assert.deepEqual([book.saved.design.grout, book.previewing], [4, false])
    // A second finger leaves the field alone, and so does a press on the field itself.
    typing(9)
    press.handleEvent({ ...pointer, isPrimary: false })
    control.end(pointer)
    const field = new Thumb()
    field.type = 'number'
    press.handleEvent({ ...pointer, composedPath: () => [field] })
    assert.equal(left, false)
    // A field that was removed is left alone too.
    typing(9).isConnected = false
    press.handleEvent(pointer)
    control.end(pointer)
    assert.equal(left, false)
    typing(9)
    // A host can take the control away when the entry arrives.
    const stop = book.subscribe(() => { if (!book.previewing) control.disconnect() })
    press.handleEvent(pointer)
    stop()
    assert.deepEqual([book.design.grout, book.previewing], [9, false])
  }
})

test('Save takes in the number still being typed, and a rejected one saves nothing', t => {
  class Field extends EventTarget {
    constructor(value, valid) {
      super()
      Object.assign(this, { value, valid, isContentEditable: false, type: 'number' })
    }
    matches(selector) { return selector.split(',').some(part => ['input', 'input[type="number"]'].includes(part)) }
    checkValidity() { return this.valid }
    // As in the browser, only leaving the field ends an entry.
    blur() {
      this.left = true
      this.exits = (this.exits ?? 0) + 1
      this.dispatchEvent(new Event('change'))
    }
    focus() { this.left = false }
  }
  const before = globalThis.HTMLElement
  globalThis.HTMLElement = Field
  t.after(() => {
    if (before) globalThis.HTMLElement = before
    else delete globalThis.HTMLElement
  })
  const files = [], said = [], work = new kit.Workshop(original)
  const state = new kit.StudioState(work, { deliver: file => files.push(file), announce: text => said.push(text) })
  t.after(() => { state.dispose(); work.dispose() })
  const keys = kit.shortcuts(state, () => {}, () => false)
  const save = field => keys({ key: 's', metaKey: true, composedPath: () => [field], preventDefault() {} })
  const typed = new Field('12', true)
  typed.addEventListener('change', () => work.patch({ speed: Number(typed.value) }))
  save(typed)
  assert.equal(work.design.speed, 12)
  assert.deepEqual([typed.exits, typed.left], [1, false], 'the field keeps the focus')
  // During a drag the entry stays pending and the drag goes on.
  const drag = work.beginGesture()
  drag.preview({ glow: 60 })
  const waiting = new Field('14', true)
  waiting.addEventListener('change', () => work.patch({ speed: Number(waiting.value) }))
  save(waiting)
  assert.deepEqual([waiting.exits, files.length, work.design.speed, work.design.glow], [undefined, 1, 12, 60])
  assert.match(said.at(-1), /Finish the current edit/)
  drag.cancel()
  const trial = new Field('15', true)
  trial.addEventListener('change', () => work.preview({ speed: Number(trial.value) }))
  save(trial)
  assert.deepEqual([trial.exits, files.length, said.length], [1, 1, 3], 'the entry began a preview')
  work.cancel()
  return files[0].text().then(text => {
    assert.equal(parseDesign(text).speed, 12)
    // The field reports the bad entry and puts the old value back.
    const bad = new Field('900', false)
    let reported = 0
    bad.addEventListener('change', () => { reported++; bad.value = '12'; bad.valid = true })
    save(bad)
    assert.deepEqual([reported, files.length, work.design.speed], [1, 1, 12])
    save(bad)
    assert.equal(files.length, 2)
  })
})

test('Desktop shortcuts reach a page without focus, pass fields that keep their keys, and leave with the desktop', async t => {
  const stubs = {
    lit: `export const html = () => '', nothing = '', css = html
      export class LitElement {
        ownerDocument = globalThis.calaPage; heard = []
        addEventListener(type, run, capture = false) { this.heard.push({ type, run, capture }) }
        removeEventListener(type, run, capture = false) {
          this.heard = this.heard.filter(item => item.type !== type || item.run !== run || item.capture !== capture)
        }
        get renderRoot() { return { querySelector: () => this.menu ?? null } }
        connectedCallback() {} disconnectedCallback() {} requestUpdate() {} remove() {}
      }`,
    '@waterfallsim/sdk/automation': 'export const command = () => ({}), offerPage = () => () => {}, scriptPanel = () => ({})',
    '@calastudio/sdk/automation': 'export const projectAutomation = () => ({ close() {} })',
    '@waterfallsim/studio/ui/desktop': 'export class Desktop { apps = []; install() {} close(id) { this.shut = id } }',
    '@waterfallsim/studio/ui/foundation': 'export const foundation = []',
    '@waterfallsim/studio/ui/icons': 'export const icon = () => ""',
    '@waterfallsim/studio/ui/instrument-menu': '',
    '@calastudio/sdk/orb': 'export const studioMark = () => ""',
    '@calastudio/sdk/tools': 'export const studioTools = () => []',
    '@calastudio/sdk/backdrop': 'export const installBackdrop = () => {}',
    './desktop.css': 'export default ""',
  }
  const result = await build({
    stdin: { resolveDir: root, contents: "export * from '@calastudio/sdk/desktop'" },
    bundle: true, platform: 'node', target: 'node22', format: 'esm', write: false,
    plugins: [{ name: 'stubs', setup(b) {
      b.onResolve({ filter: /.*/ }, ({ path }) => path in stubs ? { path, namespace: 'stub' } : undefined)
      b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: stubs[path] }))
    } }],
  })
  class Node {
    isContentEditable = false
    matches = () => false
  }
  class Page {
    body = new Node()
    heard = new Set()
    addEventListener(type, run) { this.heard.add(run) }
    removeEventListener(type, run) { this.heard.delete(run) }
  }
  const page = new Page(), motion = { matches: false, addEventListener() {}, removeEventListener() {} }
  const globals = { calaPage: page, window: globalThis, HTMLElement: Node, matchMedia: () => motion }
  const before = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const [key, own] of Object.entries(before)) {
      if (own) Object.defineProperty(globalThis, key, own)
      else delete globalThis[key]
    }
  })
  const { CalaDesktop } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
  const files = [], host = new CalaDesktop({ initial: original, page: true, deliver: file => files.push(file) })
  const inside = []
  const event = (key, target) => ({ type: 'keydown', key, ctrlKey: true, target, composedPath: () => [target, ...inside, host],
    preventDefault() { this.defaultPrevented = true } })
  const onPage = (key, target = page.body) => { const e = event(key, target); for (const run of page.heard) run(e); return e }
  host.connectedCallback()
  host.state.workshop.patch({ grout: 5 })
  onPage('z', new Node())
  assert.equal(host.state.design.grout, 5, 'Only a page without focus is ours')
  onPage('z')
  assert.equal(host.state.design.grout, original.grout)
  onPage('s')
  assert.equal(files.length, 1)
  // The script field and Apps stop their keys on the way up. Save is taken on the way down.
  host.menu = {}
  const script = event('s', new Node())
  for (const { run, capture } of host.heard) if (capture) run(script)
  assert.deepEqual([files.length, script.defaultPrevented], [2, true])
  for (const { run, capture } of host.heard) if (!capture) run(script)
  assert.equal(files.length, 2, 'One press saves once')
  const other = event('z', new Node())
  for (const { run, capture } of host.heard) if (capture) run(other)
  assert.equal(other.defaultPrevented, undefined, 'Other keys stay with the field')
  host.menu = undefined
  host.state.workshop.patch({ grout: 7 })
  const back = event('z', new Node())
  for (const { run, capture } of host.heard) if (!capture) run(back)
  assert.equal(host.state.design.grout, original.grout, 'Undo works inside the desktop')
  // A desktop open as an app in this one saves its own project.
  const own = []
  inside.push(new CalaDesktop({ initial: original, deliver: file => own.push(file) }))
  inside[0].connectedCallback()
  const inner = event('s', new Node())
  for (const { run, capture } of host.heard) if (capture) run(inner)
  assert.deepEqual([files.length, inner.defaultPrevented], [2, undefined])
  for (const { run, capture } of inside[0].heard) if (capture) run(inner)
  assert.deepEqual([files.length, own.length, inner.defaultPrevented], [2, 1, true])
  inside.pop().dispose()
  // Adoption changes the owner before the old page is told.
  host.ownerDocument = new Page()
  host.disconnectedCallback()
  assert.equal(page.heard.size, 0)
  assert.equal(host.heard.length, 0)
  host.connectedCallback()
  assert.equal(host.ownerDocument.heard.size, 1)
  host.disconnectedCallback()
  host.dispose()
  const embedded = new CalaDesktop({ initial: original })
  embedded.connectedCallback()
  assert.equal(page.heard.size, 0, 'An embedded desktop leaves the page alone')
  embedded.disconnectedCallback()
  embedded.dispose()
})

test('A fault in a listener is not reported as an unreadable file', async () => {
  const work = new kit.Workshop(), reports = []
  const state = new kit.StudioState(work, { announce: text => reports.push(text) })
  const stop = work.subscribe(() => { throw Error('listener') })
  const file = projectFile({ ...original, title: 'Opened' })
  await assert.rejects(state.openFile(file), /listener/)
  assert.equal(work.design.title, 'Opened')
  assert.deepEqual(reports.filter(text => /Could not open|Choose a Cala/.test(text)), [])
  stop()
  state.dispose()
  work.dispose()
})

test('An unreadable file is reported even if the design changed meanwhile', async () => {
  const work = new kit.Workshop(), reports = []
  const state = new kit.StudioState(work, { announce: text => reports.push(text) })
  let ready
  const reading = state.openFile({ size: 100, text: () => new Promise(resolve => { ready = resolve }) })
  work.patch({ title: 'Changed' })
  ready('not a design')
  await reading
  assert.equal(work.design.title, 'Changed')
  assert.match(reports.at(-1), /Could not open this project/)
  state.dispose()
  work.dispose()
})

test('Export names keep vowel signs and accents', () => {
  for (const title of ['हिन्दी', 'नीला नदी', 'Cafe\u0301', 'தமிழ்'])
    assert.equal(kit.filename({ ...original, title }), 'Cala-' + title.replace(' ', '-'))
  // An emoji can leave only its invisible joiner or variation selector behind.
  for (const title of ['❤️', '☀️ ❤️', '\u200d', '\u0301', ' ', '!'])
    assert.equal(kit.filename({ ...original, title }), 'Cala-' + original.motif)
  assert.equal(kit.filename({ ...original, title: '❤️ Azul' }), 'Cala-Azul')
})

test('Project and folio files round trip at their declared capacity', async () => {
  const stroke = { ink: 'Field', size: 24, repeat: true, points: new Array(2 * kit.pointLimit).fill(100) }
  const full = update(kit.opening, {
    title: '🔵'.repeat(28),
    strokes: new Array(kit.strokeLimit).fill(stroke),
  })
  const collection = { design: full, pins: new Array(kit.pinLimit).fill(full) }
  assert.deepEqual(await kit.readFile(kit.projectFile(full)), full)
  const file = kit.collectionFile(collection)
  assert(file.size <= 262144)
  assert.deepEqual(await kit.readCollection(file), collection)
  await assert.rejects(kit.readCollection(new Blob([' '.repeat(262145)])))
})

// Build the plumbing independently of the SDK. The doubled lattice has a node at
// every edge midpoint. Adjacent tiles share a node, so following the other link
// never needs the app's direction, repeat, crossing or inlet arithmetic.
const stride = 25
const directions = [-stride, 1, stride, -1]
const rimNodes = [
  ...Array.from({ length: 12 }, (_, i) => 1 + 2 * i),
  ...Array.from({ length: 8 }, (_, i) => (1 + 2 * i) * stride + 24),
  ...Array.from({ length: 12 }, (_, i) => 16 * stride + 23 - 2 * i),
  ...Array.from({ length: 8 }, (_, i) => (15 - 2 * i) * stride),
]
const tileMap = []
for (const top of [0, 4])
  for (const left of [0, 4, 8])
    for (let key = 0; key < 16; key++) {
      const x = left + (key % 4)
      const y = top + Math.floor(key / 4)
      tileMap.push({ x, y, key, centre: (2 * y + 1) * stride + 2 * x + 1 })
    }

function pipeGraph() {
  const first = new Int16Array(17 * stride)
  const second = new Int16Array(17 * stride)
  function link(a, b) {
    if (first[a] === -1) first[a] = b
    else second[a] = b
    if (first[b] === -1) first[b] = a
    else second[b] = a
  }
  return {
    build(turns) {
      first.fill(-1)
      second.fill(-1)
      for (const { key, centre } of tileMap) {
        // Upright ribbons run around the northwest and southeast corners.
        const west = centre - 1, east = centre + 1
        const north = centre - stride, south = centre + stride
        if (turns[key] === 0 || turns[key] === 2) {
          link(north, west)
          link(south, east)
        } else {
          link(north, east)
          link(south, west)
        }
      }
    },
    check(route, inlet, board) {
      let previous = -1, node = rimNodes[inlet], count = 0
      const fail = reason => assert.fail(`Board ${board}, inlet ${inlet}, bend ${count + 1}: ${reason}`)
      if (route.inlet !== inlet) fail('wrong inlet')
      for (;;) {
        const next = first[node] === previous ? second[node] : first[node]
        if (next === -1) break
        const bend = route.bends[count]
        if (!bend) fail('route ended inside the wall')
        // Two adjacent edge midpoints determine exactly one tile, and their
        // even coordinates give the corner around which the water must turn.
        const ax = node % stride, ay = Math.floor(node / stride)
        const bx = next % stride, by = Math.floor(next / stride)
        const x = Math.floor((ax + bx) / 4), y = Math.floor((ay + by) / 4)
        const centre = (2 * y + 1) * stride + 2 * x + 1
        const entry = directions.indexOf(node - centre)
        const leave = directions.indexOf(next - centre)
        if (bend.x !== x || bend.y !== y || bend.edge !== entry || bend.leave !== leave)
          fail(`expected (${x},${y}) ${entry}→${leave}, saw (${bend.x},${bend.y}) ${bend.edge}→${bend.leave}`)
        const cx = ax % 2 ? bx : ax
        const cy = ay % 2 ? by : ay
        if (bend.centre[0] !== cx / 2 || bend.centre[1] !== cy / 2) fail('wrong arc centre')
        if (bend.sign !== (ax - cx) * (by - cy) - (ay - cy) * (bx - cx)) fail('wrong sweep direction')
        count++
        previous = node
        node = next
      }
      if (count !== route.bends.length) fail('extra bend after the outlet')
      if (rimNodes[route.outlet] !== node) fail('wrong outlet')
    },
  }
}

test('The pipe audit detects a wrong turn even if the outlet and length agree', () => {
  const graph = pipeGraph()
  const { turns, inlet } = kit.opening
  const route = kit.trace(turns, inlet)
  graph.build(turns)
  graph.check(route, inlet, 'opening')
  const bends = route.bends.map((b, i) => (i === 1 ? { ...b, leave: (b.leave + 2) % 4 } : b))
  assert.throws(() => graph.check({ ...route, bends }, inlet, 'opening'), /opening, inlet 15, bend 2/)
})

test('Every possible connection pattern pairs all 40 ports, with a 68-bend maximum', t => {
  const { trace, opening, layouts, mouths } = kit
  assert.equal(mouths, rimNodes.length)
  const graph = pipeGraph()
  let maximum = 0, starts = 0, bends = 0
  const visited = new Uint8Array(mouths)
  for (let board = 0; board < 65536; board++) {
    const turns = Array.from({ length: 16 }, (_, i) => (board >> i) & 1)
    graph.build(turns)
    visited.fill(0)
    for (const forward of kit.channels(turns)) {
      const reverse = trace(turns, forward.outlet)
      graph.check(forward, forward.inlet, board)
      graph.check(reverse, forward.outlet, board)
      assert.equal(reverse.outlet, forward.inlet)
      assert.equal(reverse.bends.length, forward.bends.length)
      visited[forward.inlet]++
      visited[forward.outlet]++
      maximum = Math.max(maximum, forward.bends.length)
      bends += forward.bends.length + reverse.bends.length
      starts += 2
    }
    for (const visits of visited) assert.equal(visits, 1)
  }
  assert.equal(starts, 2621440)
  assert.equal(maximum, 68)
  assert.equal(trace(layouts.find(p => p.name === 'Maze').turns, opening.inlet).bends.length, maximum)
  t.diagnostic(`${starts} directed routes, ${bends} bends checked against the edge graph`)
})

test('Every quarter turn changes one bench tile and exactly six wall positions', t => {
  // Validate the wall lookup separately so a wrong repeat cannot agree with
  // itself. This mapping is independent of the design and of the turn.
  for (const { x, y, key } of tileMap) assert.equal(sourceCell(x, y), key)
  for (let key = 0; key < 16; key++) {
    const expected = tileMap.filter(p => p.key === key).map(p => 'ABCDEFGHIJKL'[p.x] + (p.y + 1))
    assert.equal(expected.length, 6)
    assert.deepEqual(placements(key), expected)
  }
  let edits = 0
  for (let board = 0; board < 65536; board++) {
    // Mix both decorative orientations of each pipe throughout the sweep.
    const turns = Array.from({ length: 16 }, (_, i) => ((board >> i) & 1) + 2 * ((board >> ((i + 1) % 16)) & 1))
    const before = update(kit.opening, { turns })
    for (let key = 0; key < 16; key++) {
      const after = turn(before, key)
      for (let i = 0; i < 16; i++) {
        const expected = i === key ? (turns[i] + 1) % 4 : turns[i]
        if (before.turns[i] !== turns[i] || after.turns[i] !== expected)
          assert.fail(`Board ${board}, turn ${address(key)}, unexpected rotation at ${address(i)}`)
      }
      edits++
    }
  }
  t.diagnostic(`${edits} edits checked across all connection patterns`)
})

test('Shared catalogs, ranges, defaults and starter material cannot be changed by another host', () => {
  for (const value of [
    kit.motifs,
    kit.inks,
    kit.glazeKeys,
    kit.palettes,
    kit.layouts,
    kit.lights,
    kit.ports,
    kit.edges,
    kit.stepX,
    kit.stepY,
    kit.settings,
    kit.settings.controls,
    kit.settings.controls.shade,
    kit.settings.defaults,
    kit.penDials.controls.size,
    kit.penDials.advice,
    kit.opening.turns,
    kit.opening.colors,
  ])
    assert(Object.isFrozen(value))
  const invalid = Array(16).fill(0)
  invalid[10] = 4
  assert.throws(() => kit.trace(invalid, 0))
  assert.throws(() => kit.crossing(2, 4))
  assert.throws(() => kit.stepIndex(-1, 'ArrowUp', 'bench'))
})

test('Independent sessions reproduce mixed edit, pin, undo, redo and cancellation sequences', () => {
  let seed = 37
  const pick = n => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  for (let run = 0; run < 32; run++) {
    const book = new Workshop()
    const tape = [{ design: structuredClone(kit.opening), pins: [] }]
    let at = 0
    for (let action = 0; action < 60; action++) {
      const copy = structuredClone(tape[at])
      const item = copy.design
      const op = pick(10)
      if (op === 0) {
        book.undo()
        at = Math.max(0, at - 1)
      } else if (op === 1) {
        book.redo()
        at = Math.min(tape.length - 1, at + 1)
      } else {
        if (op === 2 && copy.pins.length < kit.pinLimit) {
          copy.pins.unshift(structuredClone(item))
          book.pin()
        } else if (op === 3 && copy.pins.length) {
          const which = pick(copy.pins.length)
          copy.pins.splice(which, 1)
          book.unpin(which)
        } else if (op === 4 && copy.pins.length) {
          const which = pick(copy.pins.length)
          copy.design = structuredClone(copy.pins[which])
          book.recall(which)
        } else if (op === 5 || op === 6) {
          const speed = pick(24) + 1,
            session = book.beginGesture()
          session.preview({ speed: 1 })
          session.preview({ speed })
          if (op === 6) session.cancel()
          else {
            session.commit()
            item.speed = speed
          }
        } else if (op === 7) {
          item.inlet = pick(40)
          book.patch({ inlet: item.inlet })
        } else {
          const n = pick(16),
            step = pick(2) ? 1 : -1
          item.turns[n] = (item.turns[n] + 4 + step) % 4
          book.turn(n, step)
        }
        if (JSON.stringify(copy) !== JSON.stringify(tape[at])) {
          tape.splice(at + 1, tape.length, copy)
          at++
        }
      }
      assert.deepEqual(book.saved, tape[at])
      assert.equal(book.canUndo, at > 0)
      assert.equal(book.canRedo, at < tape.length - 1)
      assert.equal(book.previewing, false)
    }
    book.dispose()
  }
})

test('the newest file selection wins in either completion order, even if the newer file is invalid', async () => {
  for (const newestFirst of [true, false])
    for (const invalid of [false, true]) {
      const work = new kit.Workshop()
      const reports = []
      const state = new kit.StudioState(work, { announce: text => reports.push(text) })
      const chosen = title => {
        let release
        const text = new Promise(done => {
          release = done
        })
        const result = state.openFile({ size: 100, text: () => text })
        return async () => {
          release(title === null ? 'broken' : kit.writeDesign({ ...work.design, title }))
          await result
        }
      }
      const initial = work.design.title
      const old = chosen('Earlier')
      const next = chosen(invalid ? null : 'Latest')
      if (newestFirst) {
        await next()
        await old()
      } else {
        await old()
        await next()
      }
      assert.equal(work.design.title, invalid ? initial : 'Latest')
      assert.equal(work.canUndo, !invalid)
      assert.equal(reports.length, 1)
      if (work.canUndo) {
        work.undo()
        assert.equal(work.design.title, initial)
      }
      state.dispose()
      work.dispose()
    }
})

test('a pending import cannot cross an edit, undo, preview, or teardown', async () => {
  for (const kind of ['undo', 'preview', 'close']) {
    const work = new kit.Workshop()
    const reports = []
    const state = new kit.StudioState(work, { announce: text => reports.push(text) })
    const initial = work.design
    let ready
    const reading = state.openFile({
      size: 100,
      text: () =>
        new Promise(resolve => {
          ready = resolve
        }),
    })
    if (kind === 'undo') {
      work.patch({ title: 'Changed' })
      work.undo()
    }
    if (kind === 'preview') {
      work.preview({ title: 'Preview' })
      work.cancel()
    }
    if (kind === 'close') state.dispose()
    ready(kit.writeDesign({ ...initial, title: 'Do not apply' }))
    await reading
    assert.deepEqual(work.design, initial)
    assert.equal(work.canUndo, false)
    if (kind === 'close') assert.deepEqual(reports, [])
    state.dispose()
    work.dispose()
  }
})

test('the SDK exposes a detached, bounded catalog over the same project as the editor', async () => {
  const work = new kit.Workshop()
  const api = kit.projectAutomation(work)
  const call = (name, args, signal) => api.call('cala_' + name, args, signal)
  const tools = api.list()
  assert.ok(tools.length >= 22)
  assert.equal(new Set(tools.map(t => t.name)).size, tools.length)
  for (const item of tools) {
    assert.ok(item.title && item.description)
    assert.equal(item.inputSchema.additionalProperties, false)
  }
  tools[0].title = 'altered'
  assert.notEqual(api.list()[0].title, 'altered')
  const controls = await call('get_controls')
  const current = await call('get_status')
  assert.equal(current.title, work.design.title)
  current.turns[0] = 123
  assert.notEqual(work.design.turns[0], 123)
  const invalid = [
    ['set_project', {}],
    ['set_project', { unknown: 1 }],
    ['set_project', { title: 'a'.repeat(57) }],
    ['set_project', { grout: NaN }],
    ['set_project', { speed: 0 }],
    ['set_turns', { values: [0] }],
    ['set_colors', { Field: '#zzzzzz' }],
    ['remove_entry', { index: 1 }],
    ['apply_preset', {}],
    ['put_stroke', { ink: 'Field', size: 1, repeat: true, points: [1, 2, 3] }],
  ]
  for (const [name, args] of invalid) assert.ok((await call(name, args)).error, name)
  assert.equal(work.canUndo, false)
  const stopped = AbortSignal.abort()
  assert.ok((await call('set_project', { title: 'Ignored' }, stopped)).error)
  assert.equal(work.canUndo, false)
  for (const [field, range] of Object.entries(controls.controls)) {
    for (const n of [range[1], range[2]]) {
      const out = await call('set_project', { [field]: n })
      assert.equal(out[field], n)
      assert.equal(work.design[field], n)
    }
    assert.ok((await call('set_project', { [field]: range[2] + 1 })).error)
  }
  const outside = await call('set_colors', { Field: '#abcdef' })
  assert.equal(outside.colors.Field, '#ABCDEF')
  assert.equal(
    (await call('put_stroke', { ink: 'Field', size: 6, repeat: false, points: [0, 10, 90, 25] })).strokes,
    1,
  )
  assert.deepEqual((await call('get_stroke', { index: 1 })).points, [0, 10, 90, 25])
  assert.equal((await call('remove_stroke', { index: 1 })).strokes, 0)
  assert.equal((await call('save_entry')).saved, 1)
  assert.equal((await call('inspect_saved', { index: 1 })).title, work.design.title)
  assert.equal((await call('remove_entry', { index: 1 })).saved, 0)
  const client = api.waterfallScript.session()
  api.close()
  await assert.rejects(client.run('get_status()'))
  assert.ok((await call('get_status')).error)
  work.dispose()
})

test('multi-command scripts commit one real edit and discard partial or stale changes', async () => {
  const work = new kit.Workshop()
  const api = kit.projectAutomation(work)
  const initial = work.saved
  const session = api.waterfallScript.session()
  const response = await session.run(
    'set_project({title:"First"}); turn({position:1}); save_entry(); get_status().title',
  )
  assert.equal(response.value, 'First')
  assert.equal(work.pins.length, 1)
  assert.equal(work.design.turns[0], (initial.design.turns[0] + 1) % 4)
  assert.equal(work.revision, 1)
  const done = work.saved
  await assert.rejects(session.run('set_project({title:"Must roll back"}); remove_entry({index:2})'))
  assert.equal(work.saved, done)
  assert.equal(work.revision, 1)
  await api.waterfallScript.call('undo')
  assert.deepEqual(work.saved, initial)
  await api.waterfallScript.call('redo')
  assert.deepEqual(work.saved, done)
  const gesture = work.beginGesture()
  gesture.preview({ title: 'Still editing' })
  const status = (await session.run('get_status()')).value
  assert.equal(status.editing, true)
  assert.deepEqual(status, await api.waterfallScript.call('get_status'))
  await assert.rejects(session.run('set_project({title:"Conflict"})'))
  assert.ok((await api.call('cala_undo')).error)
  assert.equal(work.design.title, 'Still editing')
  gesture.cancel()
  assert.equal(work.saved, done)
  assert.equal(JSON.parse(api.run('get_status().title')), 'First')
  api.close()
  work.dispose()
})

test('Every script command works in both a fresh session and a public tool call', async () => {
  const live = new kit.Workshop()
  const staged = new kit.Workshop()
  const direct = kit.projectAutomation(live)
  const script = kit.projectAutomation(staged)
  const session = script.waterfallScript.session()
  const scriptNames = JSON.parse(script.run('help()'))
  const examples = [
    ['get_status'],
    ['get_controls'],
    ['set_project', { title: 'Example' }],
    ['list_presets'],
    ['apply_preset', { turns: 1, colors: 1 }],
    ['set_colors', { Field: '#CCBBAA' }],
    ['turn', { position: 16 }],
    ['set_turns', { values: Array(16).fill(2) }],
    ['seed_turns', { seed: 4294967295 }],
    ['inspect_flow'],
    ['put_stroke', { ink: 'Field', size: 6, repeat: false, points: [0, 10, 90, 25] }],
    ['get_stroke', { index: 1 }],
    ['remove_stroke', { index: 1 }],
    ['save_entry'],
    ['list_saved'],
    ['inspect_saved', { index: 1 }],
    ['reset_project'],
    ['load_entry', { index: 1 }],
    ['remove_entry', { index: 1 }],
  ]
  assert.deepEqual([...scriptNames].sort(), examples.map(([name]) => name).sort())
  for (const [name, input] of examples) {
    const command = name + '(' + (input ? JSON.stringify(input) : '') + ')'
    const viaTool = await direct.call('cala_' + name, input ?? {})
    assert.equal(viaTool.error, undefined, name)
    const viaScript = await session.run(command)
    assert.deepEqual(JSON.parse(JSON.stringify(viaScript.value)), viaTool, name)
    assert.deepEqual(staged.saved, live.saved, name)
  }
  direct.close()
  script.close()
  staged.dispose()
  live.dispose()
})

test('View changes follow successful commits and cannot escape a discarded script', async () => {
  const model = new kit.Workshop()
  let count = 0
  const api = kit.projectAutomation(model, [], () => count++)
  const run = source => api.waterfallScript.session().run(source)
  const initial = model.saved
  await assert.rejects(run('seed_turns({seed:12}); remove_entry({index:2})'))
  assert.equal(count, 0)
  assert.equal(model.saved, initial)
  await run('seed_turns({seed:12}); seed_turns({seed:13}); turn({position:4})')
  assert.equal(count, 1)
  assert.equal(model.revision, 1)
  await api.waterfallScript.call('set_project', { title: 'Untouched' })
  assert.equal(count, 1)
  await api.waterfallScript.call('reset_project')
  assert.equal(count, 2)
  api.close()
  model.dispose()
})
