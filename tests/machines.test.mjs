import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './src/simulation/buildings/machines/machines'
    export {machineTour} from './src/simulation/tours/built-in/machine-tour'
    export {machineBank} from './src/interface/buildings/machines/machines'
    export {machineSculpture} from './src/renderer/buildings/machines/machines'
    export {fieldKey} from './src/renderer/land/terrain/field'
    export {defaults,preset,presets} from './src/simulation/settings/settings'
    export {assignable} from './src/simulation/modulation/modulation'
    export {validateSettings} from './src/simulation/scenes/sharing/config'
    export {exactValue} from './src/simulation/settings/recipe'
    export {sceneCatalog,sceneFilter} from './src/simulation/scenes/scene-search'
    export {Terrain} from './src/simulation/land/terrain/terrain'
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
  robotMount,
  weldMount,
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
      assert.ok(sceneFilter(query)(sceneCatalog()[index]), `${name} ${query}`)
    }
    assert.equal(machinesUniforms(shot).length, 16)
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

test('Machine Garden additions are opt-in, keep the channel open and share preview support geometry', () => {
  for (const key of [
    'machineNerves',
    'machineArmor',
    'machineBreach',
    'machineRibStep',
    'machineRobotZ',
    'machineCycle',
  ]) {
    const patch = { ...defaults, machineCut: 1, [key]: machines.controls[key][2] }
    machineSculpture(patch, () => assert.fail(`${key} created a machine without its parent`))
    assert.equal(machineExcavated(patch), false)
  }
  for (const [name, patch] of Object.entries(machineRecipes)) {
    if (name === 'Remove machinery') continue
    const s = { ...defaults, ...patch }
    const full = inspect(s, false),
      preview = inspect(s, true)
    assert.ok(full.faces > 0, name)
    assert.ok(preview.faces < full.faces, name)
    assert.deepEqual(preview.caps, full.caps, name)
    const floor = new Terrain(new Float32Array(full.caps), full.caps.length / 8, s.basin, s.depth)
    for (const z of [-0.75, 0, 1, 3, 5]) assert.ok(floor.at(-0.72, z) < 0, name)
  }
  for (const key of [
    'machinePylons',
    'machineLab',
    'machineCables',
    'machineRobot',
    'machineWeld',
    'machineHull',
    'machineCranes',
  ]) {
    const s = { ...defaults, [key]: machines.controls[key][2], machineCut: 1 }
    assert.ok(machineExcavated(s), key)
    assert.ok(inspect(s, true).faces > 0, key)
  }
})

test('Each weld has its own reflected light and full spark count at every tool position', () => {
  for (const machineArms of [0, 1, 2])
    for (const machineLift of [1.68, 6.45]) {
      const s = { ...defaults, machineArms, machineLift, machineWeld: 96, machineReach: 1, machineWidth: 5.5 }
      const { y, z } = weldMount(s)
      const offset = wristOffset(s)
      assert.deepEqual(machinesUniforms(s).slice(0, 4), [offset, y, z, machineArms === 2 ? 3 : 2])
      const phases = new Set()
      machineSculpture(s, ([x, height, depth], _b, _c, kind, finish, n) => {
        if (kind !== 5.125 || n || Math.round(finish) !== 170) return
        const side = Math.sign(x + 0.72)
        assert.ok(Math.abs(x + 0.72 - side * offset) < 1e-6)
        assert.ok(Math.abs(height - y) < 0.06)
        assert.ok(Math.abs(depth - z) < 1e-6)
        phases.add(`${side}/${finish}`)
      })
      assert.equal(phases.size, Math.max(1, machineArms) * s.machineWeld)
    }
})

test('Moving the salvage pier keeps the shader pivot and rigid forearm on the same elbow pin', () => {
  for (const machineRobot of [0.05, 3.2, 4.5])
    for (const machineRobotZ of [-4, 9]) {
      const s = { ...defaults, machineRobot, machineRobotZ, machineCycle: 0.36 }
      const { elbow } = robotMount(s)
      const u = machinesUniforms(s)
      assert.deepEqual(u.slice(12), [...elbow, s.machineCycle])
      const fixed = { ...s, machineCycle: 0 }
      assert.equal(fieldKey(s), fieldKey(fixed))
      assert.deepEqual(machinesUniforms(fixed).slice(12), [...elbow, 0])
      let moving = 0,
        pin = false
      machineSculpture(s, (p, _b, _c, kind, finish, n) => {
        if (kind !== 5.125) return
        const near = Math.hypot(p[0] - elbow[0], p[1] - elbow[1]) < 1e-6
        if (finish === 140 && near && !n) pin = true
        if (finish >= 164 && finish < 170 && near) moving++
      })
      assert.ok(pin && moving > 0)
    }
})

test('Every Machine Garden shot retains a flowing cascade, open landing and its own machinery', () => {
  const identifiers = [
    'machineNerves',
    'machineArmor',
    'machineLab',
    'machineRobot',
    'machineWeld',
    'machineHull',
  ]
  for (const [i, { name }] of machineTour.entries()) {
    const s = preset(presets.findIndex((p) => p.name === name))
    assert.ok(s[identifiers[i]] > 0, name)
    assert.ok(s.flow > 0, name)
    const full = inspect(s, false)
    const preview = inspect(s, true)
    assert.deepEqual(full.caps, preview.caps, name)
    const floor = new Terrain(new Float32Array(full.caps), full.caps.length / 8, s.basin, s.depth)
    for (const x of [-1.14, -0.72, -0.3])
      for (const z of [-1.53, 0, 2.35, 4.5]) {
        assert.ok(floor.at(x, z) < 0, name)
      }
  }
})

test('Changing hull damage only removes exposed plating, even at maximum height', () => {
  const s = { ...defaults, machineHull: 11, machineBreach: 0 }
  const intact = inspect(s, false)
  const torn = inspect({ ...s, machineBreach: 1 }, false)
  assert.deepEqual(intact.caps, torn.caps)
  assert.ok(torn.faces < intact.faces)
  const narrow = { ...defaults, machineWidth: 2.6, machineRobot: 4.5, machineRobotZ: 3 }
  const support = inspect(narrow, false).caps
  const floor = new Terrain(new Float32Array(support), support.length / 8, narrow.basin, narrow.depth)
  assert.ok(floor.at(-0.72, robotMount(narrow).z) < 0)
})
