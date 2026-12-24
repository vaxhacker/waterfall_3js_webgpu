import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

// Beads of liquid metal can be slower than the falls. What the shaders draw of
// them must then count from the beads' own clock everywhere: in the sheet, in
// its reflections, in the drops it sheds and in the pool. One place left on the
// clock of the water slides through all the others.
const files = Object.fromEntries(await Promise.all(['common', 'falls', 'cataract', 'pool', 'silver', 'neon'].map(async (name) =>
  [name, (await readFile(`src/gpu/${name}.wgsl`, 'utf8')).replace(/\/\/[^\n]*/g, '').replace(/\b(\d+)u\b/g, '$1')])))

/** The text between two brackets, from the first one. */
const inside = (text, open) => {
  let depth = 0, end = open
  do { depth += { '(': 1, ')': -1, '{': 1, '}': -1 }[text[end++]] ?? 0 } while (depth)
  return text.slice(open + 1, end - 1)
}
/** A call, with the names given a value before it in the same function. */
const calls = (text, name) => Array.from(text.matchAll(new RegExp(`(?<!fn )\\b${name}\\(`, 'g')), ({ 0: call, index }) => {
  const before = text.slice(text.lastIndexOf('\nfn ', index) < 0 ? 0 : Math.max(text.lastIndexOf('\nfn ', index), text.lastIndexOf('@fragment fn ', index)), index)
  return { args: inside(text, index + call.length - 1), before }
})

// Stands for everything the clocks have no part in: any number, vector or function.
const other = new Proxy(() => {}, {
  get: (_, key) => key === Symbol.toPrimitive ? () => .37 : other,
  apply: () => other,
})
const maths = {
  mix: (a, b, u) => +a + (b - a) * u, min: (a, b) => Math.min(+a, +b), max: (a, b) => Math.max(+a, +b), sin: (x) => Math.sin(+x),
  select: (no, yes, when) => (when === true ? yes : no), vec2f: (...v) => v.map(Number).join(),
}
/** What some text of a shader comes to with these clocks. No scene has syrup and metal at once. */
const value = (text, before, clocks) => {
  const g = new Proxy({}, { get: (_, name) => clocks[name] ?? (name === 'sugar' ? { w: 0 } : other) })
  const read = (code, depth) => new Function('scope', `with (scope) return [${code}]`)(new Proxy({}, {
    has: (_, name) => name !== 'scope' && typeof name === 'string',
    get: (_, name) => {
      if (name === Symbol.unscopables) return
      if (name === 'g') return g
      if (maths[name]) return maths[name]
      const given = depth < 9 && Array.from(before.matchAll(new RegExp(`(?:let|var) ${name}=([^;]*);`, 'g'))).at(-1)
      return given ? read(given[1], depth + 1)[0] : other
    },
  }))
  return read(text, 0).map((x) => typeof x === 'string' ? x : String(+x))
}
const stand = { cascadePhase: { x: 31.4, y: 27.1, z: 1, w: 0 }, fallPace: { x: 29.3, y: 28.2, z: 1.3, w: .8 }, metalClock: { x: 12.6, y: .55, z: 14.7, w: 0 }, physics: { x: 9.81, y: 0, z: 1.08, w: 0 } }
const moved = (field, ...axes) => ({ ...stand, [field]: { ...stand[field], ...Object.fromEntries(axes.map((axis) => [axis, stand[field][axis] + .19])) } })
/** Whether this text follows the beads and never the water. */
const follows = (text, before, beads = 'x') => {
  const at = (clocks) => value(text, before, clocks).join(' ')
  const now = at(stand)
  return { water: [moved('cascadePhase', 'y'), moved('fallPace', 'x')].some((clocks) => at(clocks) !== now), beads: at(moved('metalClock', beads)) !== now }
}

// The sheet gets the threads, the streaks and the neon light of its pixels as numbers.
const silver = ['fallingSheet', 'silverSection', 'silverAt', 'silverCord', 'silverFoot', 'silverDrift', 'silverWidth', 'neonFalls']
const strays = (texts) => Object.entries(texts).flatMap(([file, text]) => silver.flatMap((name) => calls(text, name)
  .filter(({ args, before }) => follows(args, before).water).map(({ args }) => `${file}: ${name}(${args})`)))

test('no bead, foot or wake of liquid metal counts from the clock of the water', () => {
  assert.deepEqual(strays(files), [])
  const own = Object.values(files).flatMap((text) => silver.flatMap((name) => calls(text, name))).filter(({ args, before }) => follows(args, before).beads)
  // The mesh, the pixels and the drops of the falls, their neon light, and three in the pool.
  assert.ok(own.length >= 6, `${own.length} places found`)
})

test('the curtain sways with the beads in it', () => {
  const sheet = files.falls.slice(files.falls.indexOf('fn sheetPoint(')), body = inside(sheet, sheet.indexOf('{'))
  for (const name of ['u', 'wave']) {
    const [text] = body.match(new RegExp(`let ${name}=[^;]*;`))
    assert.deepEqual(follows(text.slice(text.indexOf('=') + 1, -1), body.slice(0, body.indexOf(text)), 'z'), { water: false, beads: true }, name)
  }
  // The reflections in it.
  const fold = files.common.slice(files.common.indexOf('fn foldClock(')), [, result] = inside(fold, fold.indexOf('{')).match(/return ([^;]*);/)
  assert.deepEqual(follows(result, inside(fold, fold.indexOf('{')), 'z'), { water: false, beads: true })
})

test('that check finds a place on the clock of the water', () => {
  for (const file of ['falls', 'cataract', 'pool']) {
    const places = files[file].match(/g\.metalClock\.x/g).length
    for (let k = 0; k < places; k++) {
      let i = 0
      const wrong = files[file].replace(/g\.metalClock\.x/g, (own) => i++ === k ? 'g.cascadePhase.y' : own)
      assert.ok(strays({ [file]: wrong }).length > 0, `${file}, place ${k + 1}`)
    }
  }
})
