import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { mossDials, mossDefaults, mossGrows, mossSpreadAt, lichenGrows } from './src/sim/moss'
      export { growthUniforms } from './src/sim/growth'
      export { mossUniforms, strandsGrow } from './src/gpu/moss-coat'
      export { siteRoom, strandLists } from './src/gpu/moss-strands'
      export { default as strandShader } from './src/gpu/moss-strands.wgsl'
      export { assignable } from './src/sim/destinations'
      export { shuffleDefaults } from './src/sim/random'
      export { randomScene } from './src/sim/config'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { siteRoom, strandLists, strandShader, mossDials, mossDefaults, mossGrows, mossSpreadAt, lichenGrows, growthUniforms, mossUniforms, strandsGrow,
  assignable, shuffleDefaults, randomScene } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(mossDefaults)

test('every scene keeps the flat moss and lichen it had', () => {
  for (let i = 0; i < m.presets.length; i++) {
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], mossDefaults[key], m.presets[i].name + ' ' + key)
    assert.ok(!mossGrows(s) && !lichenGrows(s) && !strandsGrow(s))
  }
})

test('the new settings come last, so older links keep their places', () => {
  assert.deepEqual(Object.keys(m.defaults).slice(-keys.length).sort(), [...keys].sort())
  assert.ok(Object.keys(mossDials.controls).every(assignable))
})

test('saved scenes keep their bytes, and a scene with new moss comes back', () => {
  const s = m.preset(45), rig = new m.CameraRig()
  rig.frame(s)
  const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), 45)
  for (const key of keys) assert.ok(!save(s).includes(`"${key}"`), key)
  const grown = { ...s, mossKind: 'Peat', lichenKind: 'Map', lichen: .5, mossSpread: 40, mossSpeed: 2 }
  assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
  assert.throws(() => m.validateSettings({ ...s, mossKind: 'Plastic' }))
  const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild: true })
  for (const key of keys) assert.equal(settings[key], mossDefaults[key], key)
})

test('growth spreads with the clock, stops at full cover and dies back', () => {
  assert.equal(mossSpreadAt({ mossSpread: 20, mossSpeed: 2 }, 10), .4)
  assert.equal(mossSpreadAt({ mossSpread: 20, mossSpeed: 2 }, 100), 1)
  assert.equal(mossSpreadAt({ mossSpread: 20, mossSpeed: -2 }, 100), 0)
  assert.equal(mossSpreadAt({ mossSpread: 70, mossSpeed: 0 }, 1e4), .7)
})

test('a new kind takes the place of the flat growth, and leaves the other alone', () => {
  const s = { ...m.preset(0), mossCover: 1, lichen: .6 }
  const [cover, stain] = [4, 8]
  const plain = growthUniforms(s, 0)
  assert.equal(plain[cover], 1)
  const mossy = growthUniforms({ ...s, mossKind: 'Cushion', mossSpread: 0 }, 0)
  assert.equal(mossy[cover], 0)
  assert.equal(mossy[stain], plain[stain])
  const crusted = growthUniforms({ ...s, lichenKind: 'Map' }, 0)
  assert.equal(crusted[stain], 0)
  assert.equal(crusted[cover], plain[cover])
  const waiting = growthUniforms({ ...s, mossKind: 'Cushion', lichenKind: 'Map' }, 0, { moss: false, lichen: false })
  assert.deepEqual(waiting, plain, 'the flat growth stays until the new kinds are ready')
  assert.equal(mossUniforms({ ...s, lichenKind: 'Map' }, 0, 1).length, 24)
})

test('the buffers of what hangs are as long as the shader takes them to be', () => {
  const lengths = (name) => strandShader.match(new RegExp(`const ${name}=array<u32,3>\\(([^)]*)\\)`))[1].split(',').map(parseFloat)
  assert.deepEqual(lengths('siteRoom'), [...siteRoom])
  assert.deepEqual(lengths('itemRoom'), strandLists.map(([, room]) => room))
})

test('nothing is stored, computed or drawn for the flat kinds, and leaving a new one frees it all', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const frame = (patch) => {
    device.log.draws.length = device.log.dispatches.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return {
      draws: new Set(device.log.draws.map(([vertex]) => vertex).filter((name) => /^(moss|lichen|strand)/.test(name))),
      steps: new Set(device.log.dispatches.map(([step]) => step).filter((name) => name.startsWith('moss'))),
    }
  }
  const none = { draws: new Set(), steps: new Set() }
  assert.deepEqual(frame({ mossDepth: 3, mossStalks: 1 }), none)
  assert.equal(renderer.moss, undefined)
  const before = device.log.live
  const wild = { mossKind: 'Wild mix', lichenKind: 'Wild mix', mossCover: 1, lichen: .5 }
  assert.deepEqual(frame(wild), none, 'nothing is drawn while its passes compile')
  await renderer.looks.pending
  const grown = frame(wild)
  assert.ok(['mossBankVS', 'lichenBankVS', 'strandVS'].every((name) => grown.draws.has(name)), [...grown.draws].join())
  assert.deepEqual([...grown.steps].sort(), ['mossPick', 'mossSurvey'])
  assert.deepEqual([...frame(wild).steps], ['mossPick'], 'the stone is searched once')
  assert.equal(frame({ ...wild, mossStalks: 0, mossHang: 0, lichenKind: 'Map' }).steps.size, 0)
  assert.deepEqual(frame({}), none)
  assert.equal(renderer.moss, undefined)
  assert.equal(device.log.live, before)
  renderer.destroy()
})

test('a second plant waits for its passes while the first stays', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const drawn = (patch) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, mossCover: 1, lichen: .5, mossHang: 0, mossStalks: 0, ...patch }, 0)
    return [...new Set(device.log.draws.map(([vertex]) => vertex).filter((name) => /^(moss|lichen|strand)/.test(name)))].sort()
  }
  drawn({})
  drawn({ mossKind: 'Cushion' })
  await renderer.looks.pending
  const moss = drawn({ mossKind: 'Cushion' })
  assert.ok(moss.length && moss.every((name) => name.startsWith('moss')))
  assert.deepEqual(drawn({ mossKind: 'Cushion', lichenKind: 'Map' }), moss)
  assert.ok(renderer.looks.pending)
  await renderer.looks.pending
  assert.ok(drawn({ mossKind: 'Cushion', lichenKind: 'Map' }).includes('lichenBankVS'))
  assert.ok(!drawn({ mossKind: 'Peat', lichenKind: 'Map', mossHang: .3 }).includes('strandVS'))
  await renderer.looks.pending
  assert.ok(drawn({ mossKind: 'Peat', lichenKind: 'Map', mossHang: .3 }).includes('strandVS'))
  renderer.destroy()
})
