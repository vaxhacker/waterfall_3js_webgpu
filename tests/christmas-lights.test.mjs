import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { lampColors, lampCount, lampsOf, lights, showLevel, treeLampUniforms } from './src/renderer/plants/christmas/lights'
      export { growTree } from './src/renderer/plants/christmas/sites'
      export { skinAt } from './src/renderer/plants/christmas/shape'
      export { xmasKinds, xmasLightShows } from './src/simulation/plants/christmas/christmas'
      export { preset } from './src/simulation/settings/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { growTree, lampColors, lampCount, lampsOf, lights, preset, showLevel, skinAt, treeLampUniforms, xmasKinds, xmasLightShows } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = preset(0), treeOf = (s, height = 4.2, slot = 0) => growTree(s, slot, { height, turn: 0 }, 0, 0, 0, () => 0)

/** The functions of one lamp, straight from the shader. */
const shader = readFileSync('src/renderer/plants/christmas/lights.wgsl', 'utf8')
function shaderFunctions(rows) {
  const part = ['xmasLampShow', 'xmasLampStray'].map((name) => shader.slice(shader.indexOf(`fn ${name}`)).split('\n}')[0] + '\n}').join('\n')
  const code = part.replace(/fn (\w+)\(order:f32\)->\w+/g, 'function $1(order)').replaceAll('let ', 'const ').replace(/\b(\d+)u\b/g, '$1')
  const fract = (x) => x - Math.floor(x)
  const hash = (x) => {
    const p = [.1031, .103, .0973].map((k) => fract(x * k)), d = p[0] * (p[1] + 33.33) + p[1] * (p[2] + 33.33) + p[2] * (p[0] + 33.33)
    return fract((p[0] + p[1] + 2 * d) * (p[2] + d))
  }
  return Function('sin', 'pow', 'round', 'hash', 'vec2f', 'XMAS_LIGHTS', 'xmasOwn', `${code}; return { show: xmasLampShow, stray: xmasLampStray }`)(
    Math.sin, Math.pow, Math.round, hash, (...v) => v, 1, (_, row) => ({ x: rows[4 * row], y: rows[4 * row + 1], z: rows[4 * row + 2], w: rows[4 * row + 3] }))
}

test('the string has every lamp, on the skin or inside it, and leaves no bare place', () => {
  for (const xmasKind of xmasKinds) for (const [xmasLights, height] of [[60, 1.6], [380, 1.2], [380, 4.2], [900, 7]]) {
    const s = { ...base, xmasKind, xmasLights }, tree = treeOf(s, height), lamps = lampsOf(tree, s), name = `${xmasKind}, ${xmasLights}`
    // A tree below 3 m has fewer.
    const many = lampCount(s, height), spacing = lights.look(s, 0, 0)[31] * height * Math.sqrt(xmasLights / many)
    assert.equal(lamps.length, many, name)
    assert.ok(height < 3 ? many < xmasLights && many > .3 * xmasLights : many === xmasLights, name)
    let outside = 0
    for (const { at: [x, y, z], along } of lamps) {
      assert.ok(Math.abs(Math.hypot(...along) - 1) < 1e-6)
      assert.ok(y > 0 && y < .99 * height, name)
      // Needles reach 3 cm over the skin, and a lamp may lie on their tips.
      if (Math.hypot(x, z) > 1.12 * skinAt(tree, y, Math.atan2(z, x)) + .02) outside++
    }
    assert.ok(outside <= .05 * many, `${name}: ${outside} lamps stand off the tree`)
    // Places all over the skin, and how far the nearest lamp is from each.
    const far = []
    for (let i = 0; i < 300; i++) {
      const h = .13 + .8 * (1 - Math.sqrt(1 - (i + .5) / 300)), a = 2.39996 * i, r = .85 * skinAt(tree, h * height, a)
      far.push(Math.min(...lamps.map(({ at }) => Math.hypot(at[0] - r * Math.cos(a), at[1] - h * height, at[2] - r * Math.sin(a)))))
    }
    far.sort((a, b) => a - b)
    assert.ok(far[270] < 1.5 * spacing + .08, `${name}: nine tenths of the skin within ${(far[270] / spacing).toFixed(2)} spacings`)
    assert.ok(far[299] < 3 * spacing + .12, `${name}: barest place ${(far[299] / spacing).toFixed(2)} spacings`)
  }
})

test('a needle beside a lamp is lit by that lamp', () => {
  for (const xmasKind of xmasKinds) {
    const s = { ...base, xmasKind, xmasLights: 380 }, tree = treeOf(s), lamps = lampsOf(tree, s), rows = lights.look(s, 0, 0), { stray } = shaderFunctions(rows)
    const [, turns, belly] = rows.slice(28), low = tree.skirt / tree.height, power = 1 + belly, whole = (1 - low) ** power, span = whole - .045 ** power
    const off = lamps.map(({ at: [x, y, z] }, order) => {
      const [deep, up] = stray(order), h = 1 - (whole - span * (order + .5) / lamps.length) ** (1 / power), r = Math.hypot(x, z)
      const a = 2 * Math.PI * (turns * (h - low) + tree.seed), mine = tree.radius * (1 - h) ** belly * Math.min(1, .72 + 2.4 * h) * (1 - deep)
      const far = .8 * Math.min(1.25 * mine, Math.max(.65 * mine, r)) + .2 * .92 * mine
      return Math.hypot(x - far * Math.cos(a), y - (h + up / turns) * tree.height, z - far * Math.sin(a))
    }).sort((a, b) => a - b)
    // The light of a lamp reaches about as far as the next one hangs, and has a
    // soft middle of 7 cm.
    const spacing = rows[31] * tree.height
    assert.ok(off[190] < .07 && off[342] < .75 * spacing, `${xmasKind}: half within ${off[190].toFixed(3)} m, nine tenths within ${off[342].toFixed(3)} m of ${spacing.toFixed(3)}`)
  }
})

test('every lamp has one halo, and the wire passes them all, in no more than 1,500 instances', () => {
  for (const [xmasLights, height] of [[381, 4.2], [900, 4.2], [380, 1.2]]) {
    const s = { ...base, xmasLights }, tree = treeOf(s, height), part = lights.create(), drawn = { bulb: [], halo: [], wire: [] }
    part.grow([tree], s)
    part.aim(tree, 0, { view: 'camera', pixels: 2000, level: 2 }, (pass, _, row) => { assert.equal(row.length, 4 * lights.passes[pass].rows); drawn[pass].push(row) })
    const many = lampCount(s, height), halos = drawn.halo.flat().filter((_, i, all) => i % 8 === 7 && all[i - 4] >= 0)
    assert.deepEqual(halos, Array.from({ length: many }, (_, i) => i))
    assert.equal(drawn.bulb.length, many)
    assert.ok(3 * drawn.wire.length >= many - 1 && drawn.bulb.length + drawn.halo.length + drawn.wire.length <= 1500)
  }
})

test('no lamp and no tree changes fast, at any tempo', () => {
  for (const xmasLightShow of xmasLightShows) for (const xmasTempo of [0, .5, 1]) {
    const s = { ...base, xmasLightShow, xmasTempo, xmasLights: 380, xmasGlow: 1 }, rate = lights.rate(s), step = 1 / 60, seconds = 20
    const levels = Array.from({ length: 76 }, () => []), sums = new Array(seconds * 60).fill(0)
    for (let k = 0; k < seconds * 60; k++) {
      const { show } = shaderFunctions(lights.look(s, 0, 300 + k * step * rate))
      for (let order = 0; order < 380; order += 5) { const level = show(order); levels[order / 5].push(level); sums[k] += level / 76 }
    }
    const name = `${xmasLightShow} at ${xmasTempo}`
    for (const level of levels) {
      let turns = 0
      for (let k = 1; k < level.length; k++) {
        assert.ok(level[k] > .15 && level[k] <= 1.0001, name)
        assert.ok(Math.abs(level[k] - level[k - 1]) / step < 3, `${name}: a lamp jumps`)
        if (k > 1 && (level[k] - level[k - 1]) * (level[k - 1] - level[k - 2]) < 0) turns++
      }
      assert.ok(turns / 2 / seconds < 1.5, `${name}: ${(turns / 2 / seconds).toFixed(2)} changes a second`)
    }
    assert.ok(Math.min(...sums) > .42, `${name}: the tree never goes dark`)
    for (let k = 0; k < sums.length; k += 60) assert.ok(Math.abs(sums[k] - showLevel(xmasLightShow, 300 + k * step * rate)) < .13, `${name}: the ground follows the lamps`)
    if (xmasTempo === 0) for (const level of levels) assert.ok(Math.abs(level[60] - level[0]) < .2, `${name}: nearly still`)
  }
})

test('every string has strong colors, and the light on the ground is theirs', () => {
  for (const [name, colors] of Object.entries(lampColors)) {
    assert.ok(colors.length <= 5 && colors.every((color) => Math.max(...color) <= 1 && Math.min(...color) >= 0), name)
    const s = { ...base, xmasLightColor: name, xmasLightShow: 'Steady', xmasLights: 380, xmasGlow: 1 }, row = treeLampUniforms(s, [treeOf(s)], 0)
    assert.equal(row.length, 8)
    assert.ok(row.slice(4, 7).every((value) => value > 0), name)
  }
  const dark = { ...base, xmasLights: 0 }
  assert.deepEqual(treeLampUniforms(dark, [treeOf(dark)], 0).slice(4, 7), [0, 0, 0], 'a dark tree gives no light')
  assert.equal(lampsOf(treeOf(dark), dark).length, 0)
})
