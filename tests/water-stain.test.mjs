import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { topLevelShaders } from './wgsl-parts.mjs'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { liquidTint, stainOf, stainUniforms, waterStain } from './packages/waterfall-core/src/sim/water-stain'
      export { liquids } from './packages/waterfall-core/src/sim/liquids'
      export { sheetPages, sprayBank } from './packages/waterfall-core/src/ui/whitewater'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { liquids, liquidTint, settingLocations, sheetPages, sprayBank, stainOf, stainUniforms, waterStain } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(waterStain.defaults)
const saved = (settings, index) => {
  const rig = new m.CameraRig()
  rig.frame(settings)
  return m.sceneJSON(settings, rig, new m.Simulation(), index)
}
const site = 'https://example.org/'
const tea = { stainTannin: .7 }, clay = { stainSilt: .8, stainClay: .5 }

// Scenes that were made with the stain. Every other one keeps the color it had.
const steeped = new Set(['Cream, No Sugar', 'Munising Falls · Winter', 'Miners Falls', 'Tahquamenon Falls', 'Mosquito Falls', 'Sable Falls', 'Chapel Falls',
  'The Swifts Sleep Behind It'])

test('water keeps its color in every other scene', () => {
  m.presets.forEach((p, i) => {
    if (steeped.has(p.name)) return
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], waterStain.defaults[key], p.name + ' ' + key)
    // The walls darken the pool even without silt or tannin. Keep the stain
    // checks above and below for both seasonal views.
    if (p.name === 'Multnomah Falls' || p.name === 'Closed Until the Thaw') {
      assert.equal(s.region, 'Basalt gorge')
      assert.equal(s.liquid, 'Water')
      assert.deepEqual(liquidTint(s, s.liquid), [.012, .02, .016], p.name)
      assert.deepEqual(liquidTint({ ...s, region: 'Cedar ravine' }, s.liquid), liquids.Water.tint, p.name)
    } else assert.deepEqual(liquidTint(s, s.liquid), liquids[s.liquid].tint, p.name)
    assert.deepEqual([0, 1, 2, 3, 4, 6].map((i) => stainUniforms(s)[i]), [0, 0, 0, 0, 0, 0], p.name)
  })
})

test('files and links made earlier open and save with the same bytes', async () => {
  for (const name of ['Hidden Sanctuary', 'Skógafoss', 'Niagara · Horseshoe Falls']) {
    const index = m.presets.findIndex((p) => p.name === name)
    assert.ok(index >= 0, name)
    const data = JSON.parse(saved({ ...m.preset(index), flow: 7.25 }, index))
    for (const key of keys) delete data.settings[key]
    const old = JSON.stringify(data)
    const restored = m.restoreScene(old, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(restored[key], waterStain.defaults[key], name + ' ' + key)
    assert.equal(saved(restored, index), old, name)
    const link = await m.shareURL(old, site)
    assert.equal(await m.shareURL(await m.readShare(new URL(link).hash), site), link, name)
  }
})

test('a file and a link keep the stain they were saved with', async () => {
  const changed = { ...m.preset(0), stainTannin: .62, stainSilt: .35, stainClay: .8, stainStreaks: .9 }
  const text = saved(changed, 0)
  const shared = await m.readShare(new URL(await m.shareURL(text, site)).hash)
  for (const file of [text, shared]) {
    const s = m.restoreScene(file, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(s[key], changed[key], key)
  }
})

test('tannin takes blue first and red last, and more of it takes more', () => {
  let last = [0, 0, 0]
  for (const stainTannin of [.2, .5, 1]) {
    const { absorb: [red, green, blue], scatter } = stainOf({ ...m.preset(0), stainTannin })
    assert.ok(blue > 3 * green && green > 3 * red && red > 0)
    assert.equal(scatter, 0, 'tea is clear')
    assert.ok([red, green, blue].every((value, i) => value > last[i]))
    last = [red, green, blue]
  }
})

test('the first touch of a stain changes little, so that scenes can fade into it', () => {
  for (const key of ['stainTannin', 'stainSilt']) {
    const clean = { ...m.preset(0), liquid: 'Water', liquidMix: 0 }, touched = { ...clean, [key]: .001 }
    liquidTint(touched, 'Water').forEach((value, i) => { assert.ok(Math.abs(value - liquids.Water.tint[i]) < .01, key) })
    const [red, green, blue, scatter, water, , share] = stainUniforms(touched)
    assert.ok(water === 1 && share > 0 && share < .02 && Math.max(red, green, blue, scatter) < .001, key)
    assert.equal(stainUniforms({ ...clean, [key]: .1 })[6], 1, key)
  }
})

test('deep, muddy water has the color of its clay however much there is', () => {
  // Light returned by an endless layer that takes out k and turns back s.
  const deep = (k, s) => 1 + k / s - Math.sqrt((k / s) ** 2 + 2 * k / s)
  const color = (patch) => { const { absorb, scatter } = stainOf({ ...m.preset(0), ...patch }); return absorb.map((k) => deep(k, scatter)) }
  const yellow = color(clay)
  assert.ok(yellow[0] > yellow[1] && yellow[1] > 2 * yellow[2])
  color({ ...clay, stainSilt: .3 }).forEach((value, i) => { assert.ok(Math.abs(value - yellow[i]) < 1e-9) })
  const [gray, red] = [0, 1].map((stainClay) => color({ ...clay, stainClay }))
  assert.ok(gray[2] / gray[0] > .8 && red[2] / red[0] < .3)
  // With tannin in it the same mud is darker and warmer.
  color({ ...clay, ...tea }).forEach((value, i) => { assert.ok(value < yellow[i]) })
})

test('only water takes the stain, and other liquids thin it', () => {
  const s = { ...m.preset(0), ...tea, ...clay }
  for (const liquid of Object.keys(liquids)) {
    const poured = { ...s, liquid, liquidB: liquid }
    assert.equal(stainOf(poured).water, liquid === 'Water' ? 1 : 0, liquid)
    if (liquid !== 'Water') {
      assert.deepEqual(stainUniforms(poured).slice(0, 5).map(Math.abs), [0, 0, 0, 0, 0], liquid)
      assert.deepEqual(liquidTint(poured, liquid), liquids[liquid].tint, liquid)
    }
  }
  const half = stainOf({ ...s, liquid: 'Water', liquidB: 'Honey', liquidMix: 50 }), whole = stainOf({ ...s, liquid: 'Water', liquidMix: 0 })
  assert.ok(half.water > 0 && half.water < 1)
  half.absorb.forEach((value, i) => { assert.ok(Math.abs(value - half.water * whole.absorb[i]) < 1e-9) })
})

test('Random takes the water of the scene it draws, and only Remix and a lock keep the stain', () => {
  const roll = (stainTannin, options) => {
    let q = 7
    const random = () => {
      q = q * 48271 % 2147483647
      return q / 2147483647
    }
    return m.randomScene({ ...m.preset(3), stainTannin }, { ...m.shuffleDefaults, seed: 7, ...options }, random).settings
  }
  for (const wild of [false, true]) {
    const plain = roll(0, { wild }), stained = roll(.7, { wild })
    for (const key of keys) assert.equal(stained[key], waterStain.defaults[key], `${key} ${wild}`)
    assert.deepEqual(stained, plain, 'a seed gives the same scene from either river')
    assert.equal(roll(.7, { wild, locks: ['Falls & river'] }).stainTannin, .7)
  }
  assert.equal(roll(.7, { remix: true, currentIndex: 3 }).stainTannin, .7)
})

test('the shaders get the stain, and nothing else changes but the pigment of water', async () => {
  const text = (await readFile('packages/waterfall-core/src/gpu/common.wgsl', 'utf8')).split('struct Globals {')[1].split('\n}')[0].replace(/\/\/[^\n]*/g, '')
  const fields = Array.from(text.matchAll(/(\w+):\s*(?:mat4x4f|vec4f|array)/g), ([, name]) => name)
  assert.equal(fields[fields.indexOf('stain') + 1], 'stainForm')
  const frame = (patch) => {
    const { renderer, device, output, maps, rig, sim, s } = setup(patch)
    renderer.render(output, rig, sim, s, 0)
    const data = device.log.uniforms.find((u) => u.length === globalsLength)
    renderer.destroy(); maps.destroy(); output.destroy()
    return data
  }
  const plain = frame({}), idle = frame({ stainClay: .9, stainStreaks: 1 }), brown = frame(tea)
  const changed = (data) => fields.filter((name) => String(readGlobal(plain, name)) !== String(readGlobal(data, name)))
  assert.deepEqual(readGlobal(plain, 'stain'), [0, 0, 0, 0])
  assert.equal(readGlobal(plain, 'stainForm')[0], 0)
  assert.deepEqual(changed(idle), ['stainForm'])
  assert.deepEqual(changed(brown), ['tint', 'stain', 'stainForm'])
})

test('a cove keeps the stain of its stream and an open lake does not', () => {
  const kept = (patch) => stainUniforms({ ...m.preset(0), ...tea, ...patch })[7]
  assert.equal(kept({}), 1)
  assert.equal(kept({ cliffShore: -62 }), 1, 'only a lake cliff has a shore')
  const cove = (cliffShore) => kept({ region: 'Lake cliff', cliffShore })
  assert.deepEqual([-100, 0, 20, 60, 100].map(cove), [0, 0, 0, 1, 1])
  for (let shore = 21; shore <= 60; shore++) assert.ok(cove(shore) > cove(shore - 1) && cove(shore) - cove(shore - 1) < .04)
  assert.equal(stainUniforms({ ...m.preset(0), region: 'Lake cliff', cliffShore: 80 })[7], 0, 'clean water has nothing to keep')
})

test('every shader asks for the stain before it uses one', async () => {
  let uses = 0
  for (const [file, code] of Object.entries(topLevelShaders())) {
    if (file === 'stain.wgsl') continue
    // Cut out what stands behind the question, braces and all.
    let rest = code
    // stainedPool() is the same question for a pool, and no on an open lake.
    const asked = /if\(stained(Pool)?\(\)\)/
    for (let at = rest.search(asked); at >= 0; at = rest.search(asked)) {
      const open = rest.indexOf('{', at)
      let depth = 0, end = open
      do { if (rest[end] === '{') depth++; else if (rest[end] === '}') depth-- } while (depth && ++end)
      uses++
      rest = rest.slice(0, at) + rest.slice(end + 1)
    }
    if (file === 'common.wgsl') continue
    assert.doesNotMatch(rest, /\bstain[A-Z]\w*\(|g\.stain/, file)
  }
  assert.ok(uses >= 10)
})

test('WHITEWATER and Explorer show every stain setting', () => {
  for (const fields of [sheetPages.flatMap((page) => page.fields), sprayBank.groups.flatMap((group) => group.fields)])
    for (const key of keys) assert.ok(fields.includes(key), key)
  assert.deepEqual(settingLocations['Fluid › Whitewater › Water color'].split(' ').sort(), [...keys].sort())
})
