import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/deer'
      export * from './src/sim/placed-deer'
      export { presetPatch, restorePatch, validateSettings } from './src/sim/config'
      export { preset, presets } from './src/sim/settings'
      export { deerMotion } from './src/gpu/deer-motion'
      export { strideOf, walk } from './src/gpu/deer-gait'
      export { feetOf, poseFloats, solvePose } from './src/gpu/deer-pose'
      export { jointIndex, rigOf } from './src/gpu/deer-rig'
      export { bodyForms } from './src/gpu/deer-body'
      export { deerStride, Form } from './src/gpu/deer-form'
      export { makeSkin } from './src/gpu/deer-mesh'
      export { groundUnder, herdOf } from './src/gpu/deer-sites'
      export { openFalls } from './src/sim/rock-seat'
      export { deerBank } from './src/ui/deer'
      export { settingLocations } from './src/ui/setting-locations'
      export { displayValue } from './src/ui/parameter-help'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const at = r.presets.findIndex(({ name }) => name === 'Hidden Sanctuary')
const doe = { role: 'female', stance: 'Standing', x: 3.1, z: 2.6, heading: 90 }
const flat = (stance = 'Standing', route = []) => ({ animal: { kind: 'White-tailed deer', role: 'female' }, stance, seed: .5, size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route })

test('scenes start without deer, and links carry them only when they are there', () => {
  assert.ok(r.presets.every((_, i) => r.preset(i).deer === ''))
  assert.ok(!Object.keys(r.presetPatch(at, r.preset(at))).some((key) => key.startsWith('deer')))
  const settings = { ...r.preset(at), deer: r.writeDeer([doe, null, { ...doe, stance: 'Walking' }]) }
  const patch = JSON.parse(JSON.stringify(r.presetPatch(at, settings)))
  assert.equal(patch.deer, settings.deer)
  assert.equal(r.restorePatch(at, patch, () => Error('invalid')).deer, settings.deer)
  for (const deer of ['rubbish', settings.deer + 'A', 3, null]) assert.throws(() => r.validateSettings({ ...settings, deer }))
})

test('nine deer come back from their text as they were put, and a gap stays a gap', () => {
  const herd = r.deerRoles.flatMap((role, i) => r.deerStances.slice(0, 3).map((stance, j) => ({ role, stance, x: 4 * i - 7.25, z: j - 3.5, heading: 45 * j })))
  assert.equal(herd.length, r.deerLimit)
  assert.deepEqual(r.readDeer(r.writeDeer(herd)), herd)
  assert.deepEqual(r.readDeer(r.writeDeer([null, doe])).slice(0, 3), [null, doe, null])
  assert.throws(() => r.writeDeer([...herd, doe]), /Too many deer/)
  assert.equal(r.displayValue('deer', r.writeDeer([doe, null, doe])), '2 deer')
})

test('every deer setting has its place and its help', () => {
  const placed = Object.entries(r.settingLocations).filter(([path]) => path.startsWith('World › Deer')).flatMap(([, keys]) => keys.split(' ')).sort()
  const banked = [...r.deerBank.fields, ...r.deerBank.groups.flatMap(({ fields }) => fields)].sort()
  assert.deepEqual(banked, ['deer', ...Object.keys(r.deer.defaults), ...Object.keys(r.deerChoices)].sort())
  assert.deepEqual(placed, banked)
})

test('ready arrangements find ground that carries them in very different scenes', () => {
  for (const name of ['Hidden Sanctuary', 'Milkweed at Noon']) for (const [group, herd] of Object.entries(r.deerGroups)) {
    const s = { ...m.preset(m.presets.findIndex((p) => p.name === name)), deer: r.writeDeer(herd) }, { terrain } = m.landscapes.read(s)
    const found = r.herdOf(s, terrain), ground = r.groundUnder(terrain)
    assert.equal(found.length, herd.length, `${group} in ${name}`)
    for (const { x, z, size } of found) assert.ok(ground(x, z) > -.3 * size, `${group} in ${name} stands in deep water`)
    for (const [i, a] of found.entries()) for (const b of found.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .5, 'two deer share a place')
    assert.deepEqual(r.herdOf(s, terrain).map(({ x, z }) => [x, z]), found.map(({ x, z }) => [x, z]))
  }
})

test('a deer stands where it was put, with every hoof on the ground, and moves only off water, walls and the falls', () => {
  for (const name of ['Hidden Sanctuary', 'Milkweed at Noon', 'Golden Hour']) {
    const s = m.preset(m.presets.findIndex((p) => p.name === name)), { terrain } = m.landscapes.read(s), ground = r.groundUnder(terrain), strands = r.openFalls(s)(0)
    const left = Math.min(...strands.map(({ x }) => x)), right = Math.max(...strands.map(({ x }) => x)), front = Math.max(...strands.map(({ z }) => z))
    let fair = 0, stays = 0
    for (let x = -7.5; x <= 7.5; x += 1.5) for (let z = -3; z <= 8; z += .75) {
      const [deer] = r.herdOf({ ...s, deer: r.writeDeer([{ role: 'female', stance: 'Standing', x, z, heading: 60 }]) }, terrain)
      assert.ok(deer, `${name}: no place near ${x}, ${z}`)
      const pose = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), rig = r.rigOf(deer.animal), { spot } = r.solvePose(rig, pose, new Float32Array(r.poseFloats), 0, deer.size)
      for (const [i, joint] of ['pasternL', 'pasternR', 'fetlockL', 'fetlockR'].entries()) {
        // Above a hoof that lies on the ground the pastern stands at its own height.
        const foot = pose.feet[i], up = pose.y + deer.size * spot[joint].y - foot.y
        assert.ok(Math.abs(foot.y - ground(foot.x, foot.z)) < 1e-9 && up > .03 && up < 1.3 * deer.size * rig.at[joint][1], `${name}: ${joint} ${up.toFixed(3)} m over its hoof near ${x}, ${z}`)
      }
      // Ground a deer could stand on: dry, less steep than 35 degrees, and out of the falls.
      const around = Array.from({ length: 12 }, (_, i) => ground(x + .35 * Math.cos(i * Math.PI / 6), z + .35 * Math.sin(i * Math.PI / 6)))
      if (ground(x, z) < -.3 || Math.max(...around) - Math.min(...around) > .5 || (x > left - .5 && x < right + .5 && z < front + .6)) continue
      const moved = Math.hypot(deer.x - x, deer.z - z)
      fair++
      if (moved < 1e-6) stays++
      assert.ok(moved < .3, `${name}: ${moved.toFixed(2)} m from ${x}, ${z}`)
    }
    assert.ok(fair > 10 && stays > .75 * fair, `${name}: ${stays} of ${fair} stay`)
  }
})

test('a walking hoof on the ground stays where it is and never hurries, and every walk ends square', () => {
  // In a steady walk a hoof is in the air for .37 of a stride and covers one, so at its quickest it goes 2 / .37 times
  // as fast as the body: 5.4 cm while that moves one. More would be a jump.
  const names = ['hoofL', 'hoofR', 'clawL', 'clawR'], out = new Float32Array(r.poseFloats)
  for (const kind of r.deerKinds) for (const role of r.deerRoles) for (const strides of [1.15, 1.7, 2.35, 3.39, 4.65]) {
    const deer = { ...flat('Walking'), animal: { kind, role } }, rig = r.rigOf(deer.animal), length = strides * r.strideOf(deer), name = `${kind}, ${role}, ${strides} strides, hoof`
    const path = { length, at: (gone) => ({ x: 0, z: gone, heading: 0 }) }, rest = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0)
    const steps = Array.from({ length: Math.ceil(100 * length) + 1 }, (_, i) => r.walk(deer, path, Math.min(length, i / 100)))
    steps.forEach(({ nod: _, ...pose }, i) => {
      const { spot } = r.solvePose(rig, { ...rest, ...pose }, out), down = pose.feet.filter(({ y }) => y === 0)
      assert.ok(down.length >= 2, `${kind}, ${role}: ${down.length} hooves on the ground at step ${i}`)
      pose.feet.forEach((foot, k) => {
        const before = steps[Math.max(0, i - 1)].feet[k], moved = Math.hypot(foot.x - before.x, foot.z - before.z)
        if (foot.y === 0 && before.y === 0) assert.ok(moved < 1e-9, `${name} ${k} slides ${moved} m at step ${i}`)
        assert.ok(moved < .06, `${name} ${k} jumps ${moved} m at step ${i}`)
        if (foot.y > 0 || foot.tip) return
        const { x, y, z } = spot[names[k]], [, sole] = rig.at[names[k]], miss = Math.hypot(x - foot.x, y - sole, z + pose.z - foot.z + .4 * sole)
        assert.ok(miss < .02, `${name} ${k} is drawn ${miss} m from where it stands at step ${i}`)
      })
    })
    for (const [k, foot] of steps[0].feet.entries()) assert.ok(Math.abs(steps.at(-1).feet[k].z - foot.z - length) < 1e-9, `${name} ${k} does not end square`)
  }
})

test('seen from far away every leg still has its skin all around, down to the hoof', () => {
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => a.map((v, i) => v - b[i])
  const meets = (from, way, [p, q, s]) => {
    const u = minus(q, p), v = minus(s, p), h = cross(way, v), size = dot(u, h), o = minus(from, p), a = dot(o, h) / size, k = cross(o, u), b = dot(way, k) / size
    return a > -1e-6 && b > -1e-6 && a + b < 1 + 1e-6 && dot(v, k) / size > 0
  }
  for (const kind of Object.keys(r.roleNames)) for (const role of r.deerRoles) for (const level of [2, 3]) {
    const animal = { kind, role }, { at } = r.rigOf(animal), form = new r.Form(r.bodyForms(animal)), { vertices, indices } = r.makeSkin({ part: 'body', animal, level }), view = new DataView(vertices)
    const points = Array.from({ length: vertices.byteLength / r.deerStride }, (_, i) => [0, 4, 8].map((o) => view.getFloat32(i * r.deerStride + o, true)))
    const skin = Array.from({ length: indices.length / 3 }, (_, i) => [0, 1, 2].map((k) => points[indices[3 * i + k]])).filter((t) => t[0][0] > 0)
    for (const [joint, next] of [['cannonL', 'pasternL'], ['pasternL', 'hoofL'], ['shankL', 'fetlockL'], ['fetlockL', 'clawL']]) for (const share of [.2, .5, .8]) {
      // From the heart of the bone out to eight sides.
      let heart = at[joint].map((v, i) => v + share * (at[next][i] - v)), deep = 1
      for (let x = -8; x <= 8; x++) for (let z = -16; z <= 16; z++) {
        const p = [at[joint][0] + share * (at[next][0] - at[joint][0]) + .001 * x, heart[1], at[joint][2] + share * (at[next][2] - at[joint][2]) + .001 * z], d = form.distance(...p, form.near(...p, .05))
        if (d < deep) [heart, deep] = [p, d]
      }
      for (let k = 0; k < 8; k++) {
        const way = [Math.cos(k * Math.PI / 4), 0, Math.sin(k * Math.PI / 4)]
        assert.ok(skin.some((t) => meets(heart, way, t)), `${kind} ${role} at level ${level} has a hole ${share} of the way from ${joint} to ${next}`)
      }
    }
  }
})

test('hooves reach the place the pose gives them', () => {
  const deer = flat(), rig = r.rigOf(deer.animal), pose = r.walk(deer, { length: 0, at: () => ({ x: 0, z: 0, heading: 0 }) }, 0), out = new Float32Array(r.poseFloats)
  const { spot } = r.solvePose(rig, { ...r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), ...pose }, out)
  assert.ok(out.every(Number.isFinite))
  for (const [i, name] of ['hoofL', 'hoofR', 'clawL', 'clawR'].entries()) {
    const sole = rig.at[name][1], rest = r.feetOf(rig)[i]
    assert.ok(Math.abs(spot[name].y - sole) < 1e-6, `${name} stands ${spot[name].y - sole} m off the ground`)
    assert.ok(Math.abs(pose.feet[i].z - rest[2]) < .05)
  }
})

test('whoever eats or drinks brings the mouth to the grass or the water', () => {
  for (const kind of r.deerKinds) for (const role of r.deerRoles) for (const stance of ['Grazing', 'Drinking']) for (const slope of [-.12, 0, .12]) {
    const deer = { ...flat(stance), animal: { kind, role }, ground: (x, z) => slope * z }, rig = r.rigOf(deer.animal)
    const pose = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), { spot, spin } = r.solvePose(rig, pose, new Float32Array(r.poseFloats))
    const mouth = spot.head.clone().set(0, -.16 * rig.skull, .86 * rig.skull).applyQuaternion(spin.head).add(spot.head)
    const over = mouth.y - (stance === 'Drinking' ? Math.max(0, slope * mouth.z) : slope * mouth.z)
    assert.ok(over > -.03 && over < .07, `${kind}, ${role}, ${stance}: the mouth is ${over.toFixed(3)} m over the ground`)
  }
})

test('a resting deer lies on its folded legs, and none of them goes through the ground', () => {
  for (const kind of r.deerKinds) for (const role of r.deerRoles) {
    const deer = { ...flat('Lying down'), animal: { kind, role } }, { spot } = r.solvePose(r.rigOf(deer.animal), r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0), new Float32Array(r.poseFloats))
    for (const [name, { y }] of Object.entries(spot)) assert.ok(y > -.04, `${kind}, ${role}: ${name} is ${y.toFixed(3)} m deep`)
    assert.ok(spot.cannonL.z > spot.forearmL.z && spot.hoofL.z < spot.cannonL.z, 'the forelegs are not folded')
  }
})

test('at Movement 0 a deer holds still, and Watchfulness lifts its head only above it', () => {
  const at = (deerMovement, deerAlert) => Array.from({ length: 240 }, (_, i) => r.deerMotion(flat('Grazing'), { deerMovement, deerAlert }, i / 4))
  const still = at(0, 1)
  for (const pose of still) assert.deepEqual(pose, still[0])
  const highest = (poses) => Math.max(...poses.map(({ neck }) => neck[0]))
  assert.ok(highest(at(.6, 1)) > -.2, 'a watchful deer never looks up')
  assert.ok(highest(at(.6, 0)) < -1.3, 'an easy one stops grazing')
  const one = r.deerMotion(flat('Grazing'), { deerMovement: .6, deerAlert: 1 }, 12)
  assert.deepEqual(r.deerMotion(flat('Grazing'), { deerMovement: .6, deerAlert: 1 }, 12), one)
})
