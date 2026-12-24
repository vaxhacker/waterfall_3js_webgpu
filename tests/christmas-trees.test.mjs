import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/placed-trees'
      export * from './src/sim/christmas'
      export { presetPatch, restorePatch, validateSettings } from './src/sim/config'
      export { controls, preset, presets } from './src/sim/settings'
      export { morph } from './src/sim/slides'
      export { treeSpot, treesOf } from './src/gpu/christmas/sites'
      export { landOf } from './src/gpu/deer-sites'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const at = r.presets.findIndex(({ name }) => name === 'Hidden Sanctuary')
const tree = { x: 3.4, z: 3.2, height: r.treeHeight(4), turn: 45 }

test('no scene starts with a Christmas tree, and a link carries one only when it is there', () => {
  r.presets.forEach(({ name }, i) => { assert.equal(r.preset(i).xmasTrees, '', name) })
  const bare = r.preset(at), dressed = { ...bare, xmasTrees: r.writeTrees([tree]) }
  assert.ok(!Object.keys(r.presetPatch(at, bare)).some((key) => key.startsWith('xmas')))
  assert.equal(r.restorePatch(at, r.presetPatch(at, dressed), () => Error('refused')).xmasTrees, dressed.xmasTrees)
})

test('trees come back from their text as they were put', () => {
  const full = Array.from({ length: r.treeLimit }, (_, i) => ({ x: -20 + 5 * i, z: 18 - 4 * i, height: r.treeHeight(1.2 + 1.2 * i), turn: 45 * i }))
  for (const trees of [[], [tree], [null, tree], [tree, null, tree], full]) {
    const text = r.writeTrees(trees), back = r.readTrees(text)
    assert.equal(back.length, r.treeLimit)
    back.forEach((one, i) => {
      const put = trees[i]
      if (!put) { assert.equal(one, null); return }
      for (const key of ['x', 'z', 'height', 'turn']) assert.ok(Math.abs(one[key] - put[key]) < 1e-9, `${key} of tree ${i}`)
    })
    assert.equal(r.writeTrees(back), text)
  }
  for (const height of r.treeHeights) assert.equal(r.treeHeight(height), height)
})

test('a text this app would not write is refused', () => {
  const good = r.writeTrees([tree])
  for (const bad of [null, 7, '1', '1A', good + 'A', good.slice(0, -1), '2' + good.slice(1), good + 'A'.repeat(6), '<b>'])
    assert.throws(() => r.readTrees(bad), undefined, String(bad))
  assert.throws(() => r.writeTrees(Array(r.treeLimit + 1).fill(tree)))
  assert.throws(() => r.validateSettings({ ...r.preset(at), xmasTrees: 'x' }))
})

test('every setting of the trees has a name, help and a safe default', () => {
  const keys = Object.keys(r.xmas.defaults)
  assert.ok(keys.length > 15)
  for (const key of keys) {
    const [label, least, most] = r.controls[key], own = r.xmas.defaults[key]
    assert.ok(label && own >= least && own <= most, key)
  }
})

test('trees stand on dry, firm ground, apart from each other, and stay where they were put when they can', () => {
  const s = { ...m.preset(at), xmasTrees: r.writeTrees([tree, tree, { ...tree, x: 0, z: 1 }]) }
  const { terrain } = m.landscapes.read(s), land = r.landOf(s, terrain), trees = r.treesOf(s, terrain)
  assert.ok(trees.length >= 2)
  for (const one of trees) {
    assert.ok(land.ground(one.x, one.z) >= .03, 'dry')
    assert.ok(Math.abs(one.ground(0, 0)) < 1e-9)
    for (const other of trees) if (other !== one) assert.ok(Math.hypot(one.x - other.x, one.z - other.z) > .25)
  }
  const [first] = trees, again = r.treeSpot(land, { ...tree, x: first.x, z: first.z }, [])
  assert.ok(Math.hypot(again.x - first.x, again.z - first.z) < .02)
})

test('no two parts of the tree use the same name in their shaders', () => {
  const dir = 'src/gpu/christmas', owner = new Map()
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.wgsl')))
    for (const [, name] of readFileSync(`${dir}/${file}`, 'utf8').matchAll(/^(?:@\w+(?:\([^)]*\))?\s*)*(?:fn|struct|const|override|alias)\s+(\w+)/gm)) {
      assert.equal(owner.get(name), undefined, `${name} in ${file} and ${owner.get(name)}`)
      owner.set(name, file)
    }
  assert.ok(owner.size > 100)
})
