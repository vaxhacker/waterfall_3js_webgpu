import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './src/sim/machines'
    export {machineTour} from './src/sim/machine-tour'
    export {machineBank} from './src/ui/machines'
    export {machineSculpture} from './src/gpu/machines'
    export {fieldKey} from './src/gpu/field'
    export {defaults,preset,presets} from './src/sim/settings'
    export {assignable} from './src/sim/modulation'
    export {validateSettings} from './src/sim/config'
    export {exactValue} from './src/sim/recipe'
    export {sceneCatalog,sceneFilter} from './src/sim/scene-search'
    export {Terrain} from './src/sim/terrain'
  `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  write: false,
})
const {
  machines,
  machineTerrain,
  machineRecipes,
  machineTour,
  machineBank,
  machineSculpture,
  machinesUniforms,
  machineExcavated,
  wristOffset,
  defaults,
  preset,
  presets,
  assignable,
  validateSettings,
  exactValue,
  sceneCatalog,
  sceneFilter,
  Terrain,
  fieldKey,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Machine garden stays dormant until a structure is added and every setting is editable', () => {
  const fields = [...machineBank.fields, ...machineBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(machines.controls).sort())
  const legacy = { ...defaults }
  for (const key of fields) {
    delete legacy[key]
    const [, min, max, step] = machines.controls[key]
    assert.equal(assignable(key), !machineTerrain.includes(key), key)
    assert.equal(
      fieldKey({ ...defaults, [key]: min }) !== fieldKey({ ...defaults, [key]: max }),
      machineTerrain.includes(key),
      key,
    )
    assert.ok(machines.advice[key].length > 0)
    assert.throws(() => validateSettings({ ...defaults, [key]: max + step }))
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  for (const patch of Object.values(machineRecipes)) validateSettings({ ...defaults, ...patch })
  for (const s of [defaults, { ...defaults, machineCut: 1, machineGlow: 5 }]) {
    assert.equal(machineExcavated(s), false)
    machineSculpture(s, () => assert.fail('Unrequested machine'))
    assert.equal(machinesUniforms(s)[9], 0)
  }
})

test('Machine Garden scenes resolve by artist and preserve the exact recipe values', () => {
  assert.equal(machineTour.length, 6)
  for (const [i, { name, options }] of machineTour.entries()) {
    const index = presets.findIndex((p) => p.name === name)
    assert.ok(index >= 0, name)
    const shot = preset(index)
    assert.deepEqual(validateSettings(shot), shot, name)
    for (const [key, value] of Object.entries(options)) {
      if (typeof value === 'number') assert.equal(exactValue(key, String(value)), value, `${name} ${key}`)
    }
    for (const query of i < 3 ? ['#giger', 'biomechanical'] : ['Luan Tie', 'Luaan Tie', 'workshop']) {
      assert.ok(sceneFilter(query)(sceneCatalog[index]), `${name} ${query}`)
    }
    assert.equal(machinesUniforms(shot).length, 12)
    assert.equal(machinesUniforms(shot)[9], shot.machineGlow)
    assert.ok(i < 3 ? shot.machineRibs + shot.machinePods + shot.machineIris > 0 : shot.machineArms > 0)
  }
})

function inspect(s, preview) {
  let faces = 0,
    smooth = 0
  const caps = []
  machineSculpture(
    s,
    (a, b, c, kind, finish, n0, n1, n2) => {
      if (![...a, ...b, ...c].every(Number.isFinite)) assert.fail('Non-finite machine geometry')
      if (kind === 4) {
        for (const p of [a, b, c]) caps.push(...p, 0, 1, 0, kind, finish)
      } else if (kind !== 5.125 || finish < 120 || finish >= 180) assert.fail('Invalid machine finish')
      if (n0) {
        for (const n of [n0, n1, n2])
          if (!(Math.abs(Math.hypot(...n) - 1) < 1e-6)) assert.fail('Invalid smooth normal')
        smooth++
      }
      faces++
    },
    preview,
  )
  return { faces, smooth, caps }
}

test('The open pool lies under the arches and arms, with matching preview and final footings', () => {
  const s = {
    ...defaults,
    machineArms: 2,
    machineWidth: 5.2,
    machineReach: 1,
    machineLift: 6.45,
    machineGrip: 1,
    machineRibs: 6,
    machineJoints: 22,
    machinePods: 6,
    machineCrew: 2,
    machineBays: 4,
    machineHoist: 11,
    machineIris: 5,
    machineZ: 1.1,
    machineCut: 1,
    machineSweep: 2,
  }
  const preview = inspect(s, true),
    full = inspect(s, false)
  assert.ok(preview.smooth > 0 && full.smooth > preview.smooth)
  assert.deepEqual(preview.caps, full.caps)
  const floor = new Terrain(new Float32Array(full.caps), full.caps.length / 8, s.basin, s.depth)
  for (const side of [-1, 1]) {
    assert.ok(floor.at(-0.72 + side * s.machineWidth, s.machineZ) > 0)
    assert.ok(floor.at(-0.72 + side * wristOffset(s), s.machineZ) < 0)
  }
  assert.ok(floor.at(-0.72, s.machineZ) < 0)
  assert.deepEqual(machinesUniforms(s).slice(0, 4), [wristOffset(s), s.machineLift - 0.74, s.machineZ, 1])
  const narrow = inspect(
    { ...s, machineWidth: 2.6, machineReach: 0.1, machineLift: 1.68, machineHoist: 0.05 },
    true,
  )
  assert.ok(narrow.faces > 0)
})

test('Moving either wrist keeps both links rigid and the lamp inside its own gripper', () => {
  for (const machineWidth of [2.6, 8])
    for (const machineReach of [0.1, 1])
      for (const machineLift of [1.68, 6.45]) {
        const s = { ...defaults, machineArms: 2, machineWidth, machineReach, machineLift }
        const [offset, height, z] = machinesUniforms(s)
        const elbows = new Set(),
          lamps = new Set()
        machineSculpture(s, ([x, y, depth], _b, _c, kind, finish, n) => {
          if (kind !== 5.125 || n) return
          const side = Math.sign(x + 0.72)
          const dx = Math.abs(x + 0.72)
          // The centre of each flat end cap shares X and Y with its pin.
          if (finish === 140) {
            const upper = Math.hypot(dx - machineWidth, y - 1.92)
            const lower = Math.hypot(dx - wristOffset(s), y - machineLift)
            if (Math.abs(upper - 3.75) < 1e-6 && Math.abs(lower - 3.75) < 1e-6) elbows.add(side)
          }
          if (finish === 145 && Math.hypot(dx - offset, y - height, depth - z) < 1e-6) lamps.add(side)
        })
        assert.equal(elbows.size, 2)
        assert.equal(lamps.size, 2)
      }
})
