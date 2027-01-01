import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Another way to lay a pile, in which every boulder rolls toward the first one
// until it leans on whoever is between them. Where one stands then depends on
// all the others, whatever packages/waterfall-core/src/sim/rock-places.ts does.
const leaning = `
export function layPile(falls, pile) {
  globalThis.layings = (globalThis.layings ?? 0) + 1
  const poses = pile.map((rock, i) => rock && layOwn(falls, pile.map((q, j) => j === i ? q : null))[i])
  const order = [0, 6, 1, 4, 5, 2, 7, 3].filter(i => poses[i]), middle = poses[order[0]]?.x, done = []
  for (const i of order.sort((a, b) => Math.abs(poses[a].x - middle) - Math.abs(poses[b].x - middle))) {
    const p = poses[i], side = Math.sign(p.x - middle), next = done.filter(q => q.x === middle || Math.sign(q.x - middle) === side).sort((a, b) => side * (b.x - a.x))[0]
    const x = next ? side * Math.max(side * middle, side * next.x + (Math.abs(p.z - next.z) < .5 ? .62 : .28) * (next.size + p.size)) : p.x
    done.push(poses[i] = { ...p, x })
  }
  return poses
}`
async function bundle(plugins = []) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { BoulderPile } from './packages/waterfall-core/src/sim/boulder-pile'
        export { BoulderBench } from './packages/waterfall-core/src/ui/boulder-bench'
        export { laid } from './packages/waterfall-core/src/ui/boulder-poses'
        export { boulderLayout, eye } from './packages/waterfall-core/src/ui/boulder-view'
        export { writeRocks } from './packages/waterfall-core/src/sim/placed-rocks'
        export { boulderShapes } from './packages/waterfall-core/src/sim/boulder-shapes'
        export { rockMesh } from './packages/waterfall-core/src/sim/rock-shapes'`,
      resolveDir: process.cwd(),
    },
    bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm', loader: { '.bin': 'binary' }, plugins,
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}
const lean = { name: 'lean', setup: (b) => b.onLoad({ filter: /rock-places\.ts$/ }, ({ path }) => ({
  loader: 'ts', resolveDir: dirname(path), contents: readFileSync(path, 'utf8').replace('export function layPile', 'function layOwn') + leaning,
})) }
const app = await bundle(), kits = Object.entries({ app, leaning: await bundle([lean]) })
const { BoulderPile } = app

const X = [-.62, 1.08, -1.88, 1.9, .4, -1.46, -.46, 1.6]
const boulders = Object.fromEntries([...'ABCDEFGHN'].map((name) => [name, { name }]))
const make = (names) => {
  const pile = new BoulderPile(8, (a, b) => Math.abs(X[a] - X[b]))
  pile.at = [...names].map((n) => boulders[n] ?? null)
  return pile
}
const show = (pile) => pile.at.map((b) => b?.name ?? '.').join('')

test('two boulders trade, and only while the hand is there', () => {
  let p = make('AB......')
  p.lift(boulders.A)
  p.over(1)
  assert.equal(show(p), 'BA......')
  p.over(0)
  assert.equal(show(p), 'AB......', 'going back undoes it')
  p = make('ABC.....')
  p.lift(boulders.A)
  p.over(1)
  p.over(2)
  assert.equal(show(p), 'CBA.....', 'one that was only passed is back in its place')
  p.cancel()
  assert.equal(show(p), 'ABC.....')
  p.lift(boulders.A)
  p.over(4)
  p.drop()
  assert.equal(show(p), '.BC.A...', 'to a free place nothing else moves')
})

test('a boulder from the shelf makes room', () => {
  let p = make('AB......')
  p.lift(boulders.N)
  p.over(1)
  assert.equal(show(p), 'AN.....B', 'the nearest free place takes the other')
  p.over(3)
  assert.equal(show(p), 'AB.N....')
  p.away()
  assert.equal(show(p), 'AB......')
  p = make('ABCDEFGH')
  p.lift(boulders.N)
  p.over(3)
  assert.equal(show(p), 'ABCNEFGH', 'a full pile gives one up')
  p.over(4)
  assert.equal(show(p), 'ABCDNFGH')
  p.away()
  assert.equal(show(p), 'ABCDEFGH')
})

test('back from the ledge a boulder still has its own place to trade', () => {
  const p = make('ABCDEFGH')
  p.lift(boulders.C)
  p.away()
  assert.equal(show(p), 'AB.DEFGH')
  p.over(5)
  assert.equal(show(p), 'ABFDECGH')
})

test('taps fill the big places first, and stop when all are taken', () => {
  const p = make('........')
  assert.deepEqual(p.open, [0, 6, 1, 4, 5, 2, 7, 3])
  p.at[6] = p.at[5] = boulders.A
  assert.deepEqual(p.open, [0, 1, 4, 2, 7, 3])
})

test('whatever the hand does on the way, only the last place counts', () => {
  let seed = 11
  const dice = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let n = 0; n < 20000; n++) {
    const q = make([...'ABCDEFGH'].map((c) => dice() < .6 ? c : '.').join('')), was = [...q.at], had = q.list
    const fresh = dice() < .4 || !had.length, who = fresh ? boulders.N : had[dice() * had.length | 0]
    q.lift(who)
    for (let k = dice() * 9 | 0; k--;) dice() < .2 ? q.away() : q.over(dice() * 8 | 0)
    const end = dice() * 8 | 0
    q.over(end)
    const now = [...q.at]
    q.cancel()
    assert.deepEqual(q.at, was)
    q.lift(who)
    q.over(end)
    assert.deepEqual(q.at, now)
    q.drop()
    assert.equal(now[end], who)
    assert.equal(new Set(q.list).size, q.list.length)
    assert.ok(now.filter((v, i) => v !== was[i]).length <= 2, 'never more than two have moved')
    assert.equal(q.list.length, had.length + (fresh && had.length < 8 ? 1 : 0))
  }
})

// The bench: a hand in pixels and seconds, without the page.
const roller = (seed) => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const pileOf = (kit, dice, share) => kit.writeRocks(Array.from({ length: 8 }, () => dice() < share ? { shape: kit.boulderShapes[dice() * 5 | 0], material: 'Slate', turn: dice() * 4 | 0 } : null))
const screens = { desktop: [640, 1200, 900], phone: [378, 390, 844], side: [360, 844, 390] }
function open(kit, text = '', { screen = 'desktop', touch = false, calm = false, rate = 60 } = {}) {
  const layout = kit.boulderLayout(...screens[screen]), sent = [text]
  const bench = new kit.BoulderBench(layout, { changed: () => sent.push(bench.text), said() {}, buzz() {} })
  bench.calm = calm
  bench.load(text)
  const run = (seconds, each) => {
    for (let n = Math.round(seconds * rate); n > 0; n--) {
      bench.frame(1 / rate)
      each?.()
    }
  }
  /** Moves the pointer steadily, `shake` pixels off to any side in each frame. */
  const glide = (a, b, seconds, shake = 0, dice = Math.random) => {
    const n = Math.max(1, Math.round(seconds * rate)), off = () => 2 * shake * (dice() - .5)
    for (let i = 1; i <= n; i++) {
      bench.move({ x: a.x + (b.x - a.x) * i / n + off(), y: a.y + (b.y - a.y) * i / n + off() })
      bench.frame(1 / rate)
    }
  }
  const shelf = (shape) => ({ x: layout.first + layout.step * kit.boulderShapes.indexOf(shape), y: layout.ground - 20 })
  const down = (at, shape) => bench.down(at, touch, shape)
  /** The boulder of a place, picked up a little beside its middle, and what it is. */
  const lift = (place, dx = 5, dy = 3) => {
    const a = bench.aim(place), at = bench.hit({ x: a.x + dx, y: a.y + dy }) ? { x: a.x + dx, y: a.y + dy } : a
    down(at)
    const piece = bench.chosen
    bench.move({ x: at.x + 9, y: at.y })
    bench.frame(1 / 60)
    return { piece, at }
  }
  /** Where the pointer has to be for a place. A finger holds a boulder above itself. */
  const over = (place) => {
    const { x, y } = bench.aim(place)
    return { x, y: y + (touch ? 12 : 0) }
  }
  return { bench, layout, sent, run, glide, shelf, down, lift, over }
}
/** The boulder seen at each fourth pixel, found by drawing every face of it. */
function drawn(kit, { bench, layout }) {
  const { eye, rockMesh } = kit, { scale, foot, across, floor } = layout.falls, wide = Math.ceil(layout.w / 4), high = Math.ceil(floor / 4)
  const who = Array(wide * high), near = Array(wide * high).fill(-Infinity)
  for (const { boulder: b } of bench.standing) {
    const low = rockMesh(`low ${b.shape}`), tall = rockMesh(`tall ${b.shape}`), a = b.yaw * Math.PI / 180, points = []
    for (let i = 0; i < low.vertices.length; i += 8) {
      const [p, q, r] = [0, 1, 2].map((n) => low.vertices[i + n] * (1 - b.cut) + tall.vertices[i + n] * b.cut)
      const x = b.at[0] + b.by[0] * (Math.cos(a) * p + Math.sin(a) * r), y = b.at[1] + b.by[1] * q, z = b.at[2] + b.by[2] * (Math.cos(a) * r - Math.sin(a) * p), w = (eye.far - z) / eye.far
      points.push([(across + x / w * scale) / 4, (foot - (eye.y + (y - eye.y) / w) * scale) / 4, z, y])
    }
    for (let i = 0; i < low.indices.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((n) => points[low.indices[i + n]]), whole = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1])
      for (let y = Math.max(0, Math.ceil(Math.min(p[1], q[1], r[1]))); y < high && y <= Math.max(p[1], q[1], r[1]); y++) {
        for (let x = Math.max(0, Math.ceil(Math.min(p[0], q[0], r[0]))); x < wide && x <= Math.max(p[0], q[0], r[0]); x++) {
          const u = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / whole, v = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / whole, t = 1 - u - v
          if (!(u >= 0 && v >= 0 && t >= 0)) continue
          const z = u * p[2] + v * q[2] + t * r[2], up = u * p[3] + v * q[3] + t * r[3]
          if (up < 0 || z <= near[y * wide + x]) continue
          near[y * wide + x] = z
          who[y * wide + x] = b
        }
      }
    }
  }
  return who.flatMap((boulder, i) => boulder ? [{ boulder, at: { x: i % wide * 4, y: Math.floor(i / wide) * 4 } }] : [])
}
/** Runs a check with the app's own way to lay a pile, and with the leaning one. */
const both = (name, check) => {
  for (const [way, kit] of kits) test(`${name} (${way})`, () => check(kit))
}

both('whatever part of a boulder is seen picks up that boulder', (kit) => {
  const dice = roller(3)
  for (let n = 0; n < 4; n++) {
    const t = open(kit, pileOf(kit, dice, .85), { screen: n % 2 ? 'phone' : 'desktop' }), spots = drawn(kit, t)
    for (const { at, boulder } of spots.filter((_, i) => i % 29 === n)) assert.equal(t.bench.hit(at, 12), boulder)
  }
})

both('a hand reaches every place from every pile, and going back undoes it', (kit) => {
  const dice = roller(21)
  for (let n = 0; n < 9; n++) {
    const text = pileOf(kit, dice, .2 + .8 * dice()) || '2BA', touch = n % 3 === 2, t = open(kit, text, { touch, screen: touch ? 'phone' : 'desktop' }), { bench } = t
    const all = bench.standing, { place } = all[dice() * all.length | 0], spots = drawn(kit, t).filter((s) => s.boulder === bench.standing.find((q) => q.place === place).boulder)
    // Held by any part of it, also by its edge.
    const { at } = spots[dice() * spots.length | 0] ?? { at: bench.aim(place) }
    t.down(at)
    const piece = bench.chosen
    let hand = at
    const go = (to, seconds) => {
      t.glide(hand, to, seconds)
      hand = to
      t.run(.12)
    }
    go({ x: at.x + 30, y: at.y - 30 }, .15)
    for (let k = 0; k < 14; k++) {
      const to = k < 8 ? k : dice() * 8 | 0
      go(t.over(to), dice() < .5 ? .05 : .4)
      assert.equal(bench.place(piece), to, `${text} ${to}`)
      assert.equal(t.sent.at(-1), bench.text)
    }
    go(at, .3)
    assert.equal(bench.text, text, 'back where it was picked up')
    go(t.over((place + 3) % 8), .2)
    bench.cancel()
    assert.deepEqual([bench.text, t.sent.at(-1), bench.holding], [text, text, false])
  }
})

both('places never swap back and forth under the hand', (kit) => {
  const dice = roller(5)
  let changes = 0, rows = 0
  for (let n = 0; n < (kit === app ? 12 : 6); n++) {
    const phone = n % 3 === 1, t = open(kit, pileOf(kit, dice, .3 + .7 * dice()) || '2BA', { screen: phone ? 'phone' : 'desktop', touch: phone }), { bench, layout: { w, falls } } = t
    let piece, hand
    if (n % 4 === 3) {
      hand = t.shelf('Dome')
      t.down(hand, 'Dome')
      t.glide(hand, { x: w / 2, y: falls.foot }, .2)
      piece = bench.chosen
    } else ({ piece, at: hand } = t.lift(bench.standing[dice() * bench.count | 0].place))
    // Slowly over the whole falls, row by row, with a hand that is never quite still.
    for (let y = falls.foot + 8, way = 1; y > falls.brink; y -= 46, way = -way) {
      const from = { x: way > 0 ? 0 : w, y }, been = [bench.place(piece)]
      t.glide(hand, from, .2)
      const seen = [[bench.place(piece), 0]]
      for (let x = 0; x < w; x += 2) {
        hand = { x: from.x + way * x, y }
        bench.move({ x: hand.x + 2 * dice() - 1, y: y + 2 * dice() - 1 })
        bench.frame(1 / 60)
        const place = bench.place(piece)
        if (place !== seen.at(-1)[0]) {
          assert.ok(seen.at(-2)?.[0] !== place || x - seen.at(-1)[1] > 12, `${been} back to ${place} after ${x - seen.at(-1)[1]} pixels`)
          seen.push([place, x])
        }
      }
      assert.ok(seen.length <= 9, `${seen.length} places in one row`)
      changes += seen.length - 1
      rows++
      // And a hand that only shakes changes nothing more than once.
      let last = bench.place(piece), swaps = 0
      for (let k = 0; k < 30; k++) {
        bench.move({ x: hand.x + 5 * dice() - 2.5, y: y + 5 * dice() - 2.5 })
        bench.frame(1 / 60)
        if (bench.place(piece) !== last) swaps++
        last = bench.place(piece)
      }
      assert.ok(swaps <= 1, `${swaps} swaps with a still hand`)
    }
  }
  assert.ok(changes / rows > 1 && changes / rows < 6, `${(changes / rows).toFixed(2)} changes a row`)
})

both('the pile shows what letting go leaves, and lands there', (kit) => {
  const dice = roller(9)
  for (let n = 0; n < 16; n++) {
    const touch = n % 2 > 0, t = open(kit, pileOf(kit, dice, .75) || '2BA', { touch }), { bench } = t
    const { piece, at } = t.lift(bench.standing[dice() * bench.count | 0].place)
    t.glide(at, t.over(dice() * 8 | 0), .3)
    t.run(.7)
    const shown = bench.text, where = new Map(bench.standing.map(({ boulder }) => [boulder, [...boulder.at]])), low = new Map()
    const { poses } = kit.laid(bench.standing.reduce((all, { boulder, place }) => all.with(place, boulder), Array(8).fill(null)))
    for (const { boulder, place } of bench.standing) if (boulder !== piece) {
      assert.deepEqual([...boulder.at, ...boulder.by], [...poses[place].at, ...poses[place].by], 'the others are where the pile has them')
    }
    bench.up()
    assert.equal(bench.text, shown)
    t.run(1, () => {
      for (const { boulder: b } of bench.standing) low.set(b, Math.max(low.get(b) ?? 0, Math.hypot(b.at[0] - where.get(b)[0], b.at[1] - where.get(b)[1], b.at[2] - where.get(b)[2])))
    })
    for (const [b, moved] of low) assert.ok(moved < (b === piece ? .42 : .06), `${b === piece} moved ${moved}`)
    assert.ok(bench.resting, 'at rest a second later')
    assert.deepEqual(piece.at, poses[bench.place(piece)].at)
  }
})

both('a quick hand lands where it lets go, and a slip is a tap', (kit) => {
  const dice = roller(31)
  for (let n = 0; n < 24; n++) {
    const text = pileOf(kit, dice, .7) || '2BA', touch = n % 2 > 0, t = open(kit, text, { touch, screen: touch ? 'phone' : 'desktop' }), { bench } = t, was = bench.standing[dice() * bench.count | 0].place, to = (was + 1 + (dice() * 7 | 0)) % 8
    const { piece, at } = t.lift(was), end = t.over(to)
    // Any shorter and it is a tap.
    if (Math.hypot(end.x - at.x, end.y - at.y) < 21) continue
    t.glide(at, end, .05)
    bench.up()
    assert.equal(bench.place(piece), to, 'thrown there in three frames')
    assert.equal(t.sent.at(-1), bench.text)
  }
  for (const touch of [false, true]) {
    const t = open(kit, '2BACA', { touch }), { bench } = t, slip = (at, shape, by) => {
      t.down(at, shape)
      t.glide(at, { x: at.x + by, y: at.y + by }, .1)
      const kind = bench.up()
      if (kind) bench.add(kind)
      t.run(1)
    }
    slip(t.shelf('Block'), 'Block', touch ? 11 : 7)
    assert.equal(bench.count, 3, 'from the shelf')
    const spot = bench.aim(0)
    slip(spot, undefined, 6)
    assert.equal(bench.chosen.turn, 0, 'the first one chooses')
    slip(spot, undefined, 6)
    assert.equal(bench.chosen.turn, 1, 'the next one turns')
    assert.equal(bench.count, 3)
    slip(t.shelf('Tooth'), 'Tooth', 40)
    assert.equal(bench.count, 3, 'a real drag to nowhere is not a tap')
  }
})

both('arrows move a boulder the way they point, everywhere, and back', (kit) => {
  const dice = roller(41), ways = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  for (let n = 0; n < 5; n++) {
    const start = pileOf(kit, dice, .2 + .8 * dice()) || '2BA', from = open(kit, start).bench.standing.at(dice() * 8 | 0)?.place ?? open(kit, start).bench.standing[0].place
    const been = new Set([from]), queue = [[start, from]], seen = new Set([start + from])
    while (queue.length && been.size < 8 && seen.size < 300) {
      const [text, at] = queue.shift()
      for (const [dx, dy] of ways) {
        const { bench } = open(kit, text), piece = bench.standing.find((q) => q.place === at).boulder, a = kit.laid(bench.pile.at).sights[at]
        bench.nudge(piece, dx, dy)
        const to = bench.place(piece), now = bench.text, b = kit.laid(bench.pile.at).sights[to]
        if (to === at) continue
        assert.ok((b.x - a.x) * dx - (b.y - a.y) * dy > 0, `${text} ${at} to ${to}`)
        been.add(to)
        if (!seen.has(now + to)) queue.push([now, to])
        seen.add(now + to)
        bench.nudge(piece, -dx, -dy)
        assert.equal(bench.text, text, 'the opposite arrow goes back')
      }
    }
    assert.equal(been.size, 8, `${start} from ${from}`)
  }
})

both('a window that changes or a scene that loads in the middle of a drag', (kit) => {
  const text = '2BACADAEAFA', t = open(kit, text), { bench } = t, { piece } = t.lift(1), to = t.over(6)
  t.glide(to, to, .3)
  assert.equal(bench.place(piece), 6)
  const held = bench.text
  bench.fit(kit.boulderLayout(...screens.phone))
  t.run(.5)
  assert.deepEqual([bench.text, bench.holding], [held, true], 'the hand stays over its place')
  bench.fit(kit.boulderLayout(...screens.desktop))
  // Nothing else may touch the pile while the hand has a boulder.
  bench.putBack(bench.standing[0].boulder)
  bench.clear()
  bench.turn()
  bench.recut('Jade')
  bench.bringBack(text)
  bench.nudge(piece, 1, 0)
  assert.equal(bench.add('Dome'), true)
  assert.equal(bench.text, held)
  const sent = t.sent.length
  bench.load('2EA')
  bench.move({ x: 100, y: 200 })
  t.run(.3)
  assert.equal(bench.up(), undefined)
  assert.deepEqual([bench.text, bench.holding, t.sent.length], ['2EA', false, sent])
  assert.ok(bench.resting)
})

both('boulders have weight, and stop dead', (kit) => {
  // The time a boulder needs to make room for another one, and how far it swings past.
  const { bench, run } = open(kit, '2BABA'), [big, small] = bench.standing.map((q) => q.boulder), time = (b, mass) => {
    b.by[0] = .8 * mass
    b.at[0] -= .5
    const to = bench.seated(bench.place(b)).at[0]
    let n = 0, past = -Infinity
    run(1, () => {
      if (b.at[0] !== to) n++
      past = Math.max(past, b.at[0] - to)
    })
    return [n / 60, past]
  }
  const [slow, over] = time(big, 1.4), [quick, under] = time(small, .7)
  assert.ok(slow > quick * 1.1 && slow < .5, `${slow} and ${quick} seconds`)
  assert.ok(over <= 0 && under <= 0, 'neither swings past')
})

both('an off-target release cancels a drag, even after a replacement was previewed', (kit) => {
  const full = kit.writeRocks(Array.from({ length: 8 }, (_, i) => ({ shape: 'Block', material: i === 1 ? 'Jade' : i === 3 ? 'Copper' : 'Slate', turn: 0 })))
  for (const screen of ['phone', 'side', 'desktop']) {
    const t = open(kit, full, { screen, touch: screen !== 'desktop', calm: true })
    const { bench, layout } = t
    if (screen === 'desktop') bench.fit(kit.boulderLayout(488, 1024, 720))
    const prior = bench.standing[3].boulder
    bench.choose(prior)
    const bottoms = { x: bench.view.across, y: layout.h - 5 }
    for (const outside of [{ x: 2 * bench.view.across + 30, y: 100 }, { x: -12, y: 120 }, { x: 60, y: -10 }, bottoms]) {
      for (const fresh of [true, false]) {
        const from = fresh ? t.shelf('Tooth') : bench.aim(1)
        t.down(from, fresh ? 'Tooth' : undefined)
        const pickup = { x: from.x, y: from.y - 25 }
        t.glide(from, pickup, .08)
        t.glide(pickup, t.over(0), .3)
        t.run(.2)
        if (fresh) assert.equal(bench.replacing, 'Block', screen)
        assert.notEqual(bench.text, full)
        bench.move(outside)
        bench.frame(1 / 60)
        assert.equal(bench.cancelling, true)
        bench.up()
        t.run(.3)
        assert.deepEqual([bench.text, t.sent.at(-1), bench.holding], [full, full, false])
        assert.equal(bench.chosen, prior)
      }
    }
  }
})

both('a slip over the ledge is a tap too, and the scene keeps the boulder', (kit) => {
  const { bench, sent, layout: { falls } } = open(kit, '2BA', { screen: 'side', touch: true })
  let { x, y } = bench.aim(0)
  while (bench.hit({ x, y: y + 1 }, 12)) y++
  assert.ok(y + 18 > falls.floor + 12, 'near enough to the ledge')
  bench.down({ x, y }, true)
  for (const to of [y + 18, y + 18]) {
    bench.move({ x, y: to })
    bench.frame(1 / 60)
  }
  bench.up()
  assert.deepEqual([bench.text, sent.at(-1)], ['2BA', '2BA'])
})

both('a boulder that leans stands straight when motion is turned off', (kit) => {
  const t = open(kit, '2BACA'), { bench } = t, { piece, at } = t.lift(0)
  t.glide(at, t.over(3), .2)
  assert.ok(piece.lean, 'it leans on the way')
  bench.calm = true
  bench.up()
  bench.frame(1 / 60)
  assert.equal(piece.lean, 0)
  assert.ok(piece.rests(bench.seat(piece, 3)), 'it stands in its place')
  // Foam from a boulder it passed on the way still fades.
  t.run(.4)
  assert.ok(bench.resting)
})

both('without motion everything is there at once', (kit) => {
  const dice = roller(51), t = open(kit, pileOf(kit, dice, 1), { calm: true }), { bench } = t
  const { at } = t.lift(0)
  t.glide(at, t.over(5), .2)
  bench.up()
  bench.frame(1 / 60)
  assert.ok(bench.resting)
  assert.deepEqual([bench.shake, bench.picture().rings.length], [0, 0])
  bench.putBack(bench.standing[2].boulder)
  bench.frame(1 / 60)
  assert.ok(bench.resting)
})

both('hundreds of moves lose nothing, double nothing and come to rest', (kit) => {
  const dice = roller(77)
  let moves = 0
  for (let round = 0; round < 12; round++) {
    const touch = dice() < .4, screen = Object.keys(screens)[round % 3], t = open(kit, pileOf(kit, dice, dice()), { touch, screen, rate: [60, 30, 144][round % 5 % 3], calm: round === 11 }), { bench, layout: { w, falls, ground } } = t
    const point = () => ({ x: dice() * w, y: dice() < .15 ? ground - 60 * dice() : falls.brink + dice() * (falls.floor - falls.brink) }), check = (what) => {
      const pieces = bench.standing.map((q) => q.boulder), { rocks } = bench.picture(true)
      assert.equal(new Set(pieces).size, pieces.length, what)
      assert.equal(new Set(rocks.map((r) => r.at)).size, rocks.length, what)
      assert.ok(pieces.every((b) => rocks.some((r) => r.at === b.at)), what)
      assert.equal(bench.text, kit.writeRocks(Array.from({ length: 8 }, (_, i) => bench.standing.find((q) => q.place === i)?.boulder ?? null)), what)
      assert.equal(t.sent.at(-1), bench.text, `${what}: what was sent is what is shown`)
      for (const r of rocks) assert.ok([...r.at, ...r.by, r.yaw, r.cut, r.lean, r.fade].every(Number.isFinite), what)
      assert.ok(bench.standing.every(({ boulder: b }) => Math.abs(b.at[0]) < 12 && Math.abs(b.at[1]) < 9), what)
    }
    for (let n = 0; n < (kit === app ? 24 : 12); n++) {
      const kind = dice(), count = bench.count, any = bench.standing[dice() * count | 0]?.boulder
      moves++
      if (kind < .72) {
        const shape = dice() < .3 || !count ? kit.boulderShapes[dice() * 5 | 0] : undefined, from = shape ? t.shelf(shape) : dice() < .9 ? bench.aim(bench.place(any)) : point()
        t.down(from, shape)
        let hand = from
        for (let k = dice() * 5 | 0; k-- > 0;) {
          const to = point()
          t.glide(hand, to, .4 * dice() ** 2, dice() < .3 ? 12 : 0, dice)
          hand = to
          check('in the hand')
          if (dice() < .2) t.run(dice() * .3)
        }
        const now = bench.count
        if (dice() < .12) {
          bench.cancel()
          assert.equal(bench.count, count)
        } else {
          const tapped = bench.up()
          if (tapped) assert.equal(bench.add(tapped), count < 8)
          assert.ok(Math.abs(bench.count - now) <= 1)
        }
        assert.ok(!bench.holding)
      } else if (kind < .80) bench.nudge(any ?? {}, ...[[-1, 0], [1, 0], [0, -1], [0, 1]][dice() * 4 | 0])
      else if (kind < .86) bench.turn(any)
      else if (kind < .92) bench.add(kit.boulderShapes[dice() * 5 | 0])
      else if (kind < .97) bench.putBack(any)
      else if (kind < .98) bench.recut('Jade')
      else {
        const all = bench.text
        bench.clear()
        assert.equal(bench.text, '')
        if (dice() < .5) t.run(.1)
        bench.bringBack(all)
        assert.equal(bench.text, all)
      }
      check('afterwards')
      // Often the next one comes before the last one has landed.
      if (dice() < .5) {
        t.run(1.1)
        assert.ok(bench.resting, `at rest after ${moves}`)
        check('at rest')
        for (const { boulder: b, place } of bench.standing) assert.ok(b.at.every((v, i) => v === bench.seated(place).at[i]))
      } else t.run(dice() * .3)
    }
  }
  assert.ok(moves > 140)
})

test('a pile is laid once, and a drag stays inside its frames', () => {
  const kit = kits[1][1], dice = roller(61), t = open(kit, pileOf(kit, dice, 1)), { bench } = t, { at } = t.lift(0)
  t.run(.2)
  const laid = globalThis.layings, goals = Array.from({ length: 8 }, (_, i) => t.over(i))
  let hand = at, longest = 0
  for (let n = 0; n < 40; n++) {
    const to = goals[dice() * 8 | 0], start = performance.now()
    t.glide(hand, to, .25)
    longest = Math.max(longest, (performance.now() - start) / 15)
    hand = to
  }
  assert.equal(globalThis.layings, laid, 'nothing new to lay after the first look')
  assert.ok(longest < 6, `${longest.toFixed(1)} ms a frame`)
})
