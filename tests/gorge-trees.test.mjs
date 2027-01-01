import { compactShader } from '../build/shader-text.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { sprayCode } from './packages/waterfall-core/src/gpu/gorge-trees'
      export { pipelinePlan } from './packages/waterfall-core/src/gpu/pipelines'
      export { ownSites } from './packages/waterfall-core/src/gpu/planting'
      export { findGround } from './packages/waterfall-core/src/gpu/palm-sites'
      export { poppyRoots } from './packages/waterfall-core/src/gpu/poppy-bed'
      export { gorgeForm, gorgeSlab, leaning } from './packages/waterfall-core/src/sim/basalt-gorge'
      export { coursePoint } from './packages/waterfall-core/src/sim/gorge-flow'
      export { gorgeBridgePlace, gorgeShoots, gorgeSites, gorgeTreePlaces, gorgeWoods } from './packages/waterfall-core/src/sim/gorge-places'
      export { presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { detailGate } from './packages/waterfall-core/src/ui/growroom-settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'dataurl' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = m.preset(m.presets.findIndex(({ name }) => name === 'Multnomah Falls')), form = m.gorgeForm(scene)

/** Every triangle that grows: its corners, whether it is wood, and what the shader reads in it. */
function growth(settings, preview = false, compact = false) {
  const { vertices, solidCount } = m.landscape(settings, preview, undefined, compact), found = []
  for (let i = solidCount * 8; i < vertices.length; i += 24) {
    const corners = [0, 8, 16].map((k) => [vertices[i + k], vertices[i + k + 1], vertices[i + k + 2]]), kind = Math.floor(vertices[i + 6]), shade = vertices[i + 7]
    const code = Math.round((shade * 32 % 1) * 1024)
    found.push({ corners, kind, shade, cut: code & 7, tone: (code >> 3) & 7, pattern: code >> 6, sway: [6, 14, 22].map((k) => vertices[i + k] - kind) })
  }
  return found
}
const full = growth(scene), light = growth(scene, false, true), small = growth(scene, true, true)

test('the shader reads back what a spray is', () => {
  for (const [i, cut] of ['bough', 'maple', 'frond', 'shrub', 'grass', 'half', 'twig'].entries()) for (const tone of [0, 3, 7]) for (const pattern of [0, 9, 15]) for (const shade of [0.1, 0.77, 1.9]) {
    const [code] = new Float32Array([m.sprayCode(shade, cut, tone, pattern)]), bits = Math.round((code * 32 % 1) * 1024)
    assert.deepEqual([bits & 7, (bits >> 3) & 7, bits >> 6], [i, tone, pattern])
    assert.ok(Math.abs(code - shade) < 0.05)
  }
})

test('only leaves and wood grow here, with a sway the shader can read', () => {
  assert.deepEqual([...new Set(full.map(({ kind }) => kind))].sort(), [1, 2])
  for (const { kind, cut, shade, sway, corners } of full) {
    assert.ok(corners.flat().every(Number.isFinite))
    assert.ok(shade >= 0.09 && shade < 1.95 && cut < (kind === 1 ? 7 : 2))
    assert.ok(sway.every((v) => v >= 0 && v < 0.96))
  }
})

test('phones and small pictures get fewer triangles, and Foliage off none', () => {
  const names = ['bough', 'maple', 'frond', 'shrub', 'grass', 'half', 'twig'], share = (all) => names.map((name, i) => `${name} ${all.filter(({ kind, cut }) => kind === 1 && cut === i).length}`).join(', ')
  for (const [form, all] of Object.entries({ computer: full, phone: light, small })) console.log(`${form}: ${all.length} triangles, ${share(all)}, wood ${all.filter(({ kind }) => kind === 2).length}`)
  assert.ok(full.length > 60_000 && full.length < 190_000, `${full.length}`)
  assert.ok(light.length < 0.5 * full.length && small.length < 0.55 * light.length)
  const bare = m.landscape({ ...scene, foliage: false }), whole = m.landscape(scene)
  assert.equal(bare.vertices.length / 8, bare.solidCount)
  assert.equal(whole.solidCount, bare.solidCount, 'plants are no stone')
})

test('the crowns keep the height and the width of the photographs', () => {
  const near = m.gorgeTreePlaces(scene).shoulders
  assert.ok(near.filter(({ kind }) => kind === 'maple').length >= 3)
  assert.ok(near.some(({ kind, toward }) => kind === 'maple' && toward > 0) && near.some(({ kind, toward }) => kind === 'maple' && toward < 0), 'both sides lean in')
  for (const tree of near) {
    const cut = tree.kind === 'maple' ? 1 : 0, reach = 0.5 * tree.spread
    const own = full.filter((t) => t.kind === 1 && t.cut === cut && t.corners.every(([x, y, z]) => Math.hypot(x - tree.x, z - tree.z) < reach && y > tree.y - 0.1 && y < tree.y + 1.1 * tree.height))
    assert.ok(own.length > 700, `${own.length} sprays at ${tree.x.toFixed(1)}`)
    const top = Math.max(...own.map(({ corners }) => corners[0][1])) - tree.y
    assert.ok(top > 0.85 * tree.height && top < 1.08 * tree.height, `${top.toFixed(2)} of ${tree.height}`)
  }
})

test('no fir is a cone: its outline goes in and out', () => {
  for (const tree of m.gorgeTreePlaces(scene).shoulders.filter(({ kind }) => kind === 'fir')) {
    // Its two edges as the viewer sees them. Those of a cone only draw in toward the top.
    const edges = [-1, 1].map(() => Array(40).fill(0))
    for (const { kind, cut, corners } of full) if (kind === 1 && cut === 0) for (const [x, y, z] of corners) {
      const far = x - tree.x, at = Math.floor((40 * (y - tree.y)) / tree.height), edge = edges[+(far > 0)]
      if (Math.hypot(far, z - tree.z) < 0.6 * tree.spread && edge[at] !== undefined) edge[at] = Math.max(edge[at], Math.abs(far))
    }
    const outs = edges.map((edge) => edge.slice(8, 38).filter((v, i, all) => i && v - all[i - 1] > 0.03 * tree.spread).length)
    console.log(`fir at ${tree.x.toFixed(1)}: its edges come out again ${outs.join(' and ')} times`)
    assert.ok(Math.min(...outs) >= 4, `too even at ${tree.x.toFixed(1)}: ${outs}`)
  }
})

test('nothing grows in the water, over the stream or in front of the bridge', () => {
  const flow = Math.sqrt(scene.flow / 10.5), bridge = m.gorgeBridgePlace(scene)
  const upper = Array.from({ length: 40 }, (_, i) => m.coursePoint(scene, 0, 0, i / 40, flow)), lower = Array.from({ length: 30 }, (_, i) => m.coursePoint(scene, 1, 0, i / 30, flow))
  let across = 0
  for (const { corners } of full) for (const [x, y, z] of corners) {
    for (const way of [upper, lower]) for (const p of way) if (Math.abs(y - p.y) < 0.04 && Math.abs(z - p.z) < 0.3) assert.ok(Math.abs(x - p.x) > 0.5 * p.half, `in the water at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`)
    if (Math.abs(x - bridge.middle.x) < bridge.open - 0.06 && y > bridge.spring && y < bridge.middle.y + 0.08 && z > bridge.middle.z - bridge.depth / 2) across++
  }
  assert.ok(across < 40, `${across} corners in front of the bridge`)
})

test('the pool stays in sight over the shoots at the near shore', () => {
  for (const { x, y, z, height } of m.gorgeShoots(scene)) {
    assert.ok(Math.abs(y - form.top(x, z)) < 1e-6)
    if (Math.abs(x + 0.2) < 0.25) assert.ok(y + height < 0.2 + 0.15 * (z - 9) + 0.22, `${(y + height).toFixed(2)} high at ${x.toFixed(2)}, ${z.toFixed(2)}`)
  }
})

test('the forest behind the rim stands on its hill and leaves the stream open', () => {
  const woods = m.gorgeWoods(scene)
  assert.ok(woods.length > 80 && woods.length < 420, `${woods.length}`)
  for (const { x, y, z } of woods) {
    assert.ok(Math.abs(y - form.top(x, z)) < 0.12)
    assert.ok(Math.abs(x - m.leaning(z) + 0.72) > 0.4)
  }
})

test('palms, poppies and mushrooms find the ground of the gorge', () => {
  const { terrain } = m.prepare(scene), at = m.ownSites(scene)
  for (const along of [-10, -4, -2.6, 2.6, 5, 9]) for (const d of [0.1, 1, 3]) {
    const site = at(along, d)
    assert.ok(Math.abs(site.y - form.top(site.x, site.z)) < 1e-6 && site.y > 1.5 && Math.hypot(site.dx, site.dz) < 3)
  }
  const palms = m.findGround({ ...scene, palms: 6, palmPlace: 'In groves' }, terrain, new Float32Array(128))
  assert.equal(palms.length, 6)
  for (const palm of palms) if (palm) assert.ok(Math.abs(palm.y - form.top(palm.x, palm.z)) < 0.25)
  assert.ok(m.poppyRoots(scene, terrain).every((bank) => bank.length > 20))
})

test('plants that need a bank rest, and say so', () => {
  assert.match(m.detailGate('hemp', scene).hint, /Basalt gorge/)
  assert.equal(m.detailGate('foreground', scene), undefined)
  for (const key of ['grass', 'shrubs']) assert.equal(m.detailGate(key, scene), undefined)
})

test('the shader of the trees stays in its room, and only the gorge asks for it', async () => {
  const [trees, land] = await Promise.all(['packages/waterfall-core/src/gpu/gorge-trees.wgsl', 'packages/waterfall-core/src/gpu/scene.wgsl'].map((file) => readFile(file, 'utf8')))
  const length = trees.replace(/\/\/[^\n]*/g, '').replace(/\s/g, '').length
  assert.ok(length < 4600, `${length}`)
  const code = compactShader(land)
  assert.equal([...code.matchAll(/gorge(?:Gap|Plant)\(/g)].length, 2)
  assert.match(code, /if\(inGorge\(\)&&gorgeGap\(/)
  assert.match(code, /if\(inGorge\(\)&&[^{}]+\{[^{}]*gorgePlant\(/)
})

test('no other scene compiles the trees, and the sun and the water see them move alike', () => {
  globalThis.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }
  const audit = deviceForAudit(), made = [], create = audit.createRenderPipeline
  audit.createShaderModule = (spec) => spec
  audit.createRenderPipeline = (spec) => {
    made.push(spec)
    return create.call(audit, spec)
  }
  const library = m.pipelinePlan(audit, 'bgra8unorm').now(), before = made.length
  assert.ok(made.every(({ vertex, fragment }) => !/fn gorge(?:Cut|Leaf|Spray|Season|Gap|Plant)\(/.test(vertex.module.code + (fragment?.module.code ?? ''))))
  library.bank('rocks', [])
  const plain = made.slice(before).filter(({ fragment }) => fragment?.entryPoint === 'rockFS')
  library.bank('rocks', ['gorge'])
  const own = made.slice(before + plain.length).filter(({ fragment }) => fragment?.entryPoint === 'rockFS')
  assert.ok(own.length)
  for (const { fragment } of plain) assert.doesNotMatch(fragment.module.code, /gorge(?:Cut|Leaf|Spray|Season|Gap|Plant)\(/)
  for (const { vertex, fragment } of own) {
    for (const name of ['Cut', 'Leaf', 'Spray', 'Season', 'Gap', 'Plant']) assert.match(fragment.module.code, new RegExp(`fn gorge${name}\\(`))
    assert.match(vertex.module.code, /windSample\(p,fract\(v\.kind\.x\),0\.\)/)
    console.log(`the stone of the gorge with its trees: ${fragment.module.code.length} characters`)
  }
})
