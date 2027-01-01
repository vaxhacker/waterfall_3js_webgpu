import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { tours, cueSettings } from './packages/waterfall-core/src/sim/tours'
      export { ShotPath } from './packages/waterfall-core/src/sim/shot'
      export { SuspendedField, sphereStride, headerLength } from './packages/waterfall-core/src/sim/suspended'
      export { OpticalClock } from './packages/waterfall-core/src/sim/optics'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { presets, preset, defaults, controls } from './packages/waterfall-core/src/sim/settings'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { sceneRecipe, exactValue, applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { webTour } from './packages/waterfall-core/src/sim/web-tour'
      export { webWorldUniforms, webWorld } from './packages/waterfall-core/src/sim/vr-world'
      export { webBank } from './packages/waterfall-core/src/ui/vr-world'
      export { mill, pavilion, tower, study, saucer } from './packages/waterfall-core/src/gpu/web-worlds'
      export { copiesOf } from './packages/waterfall-core/src/ui/world-gl'
    `,
  },
  bundle: true,
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  loader: { '.bin': 'binary' },
  write: false,
})
const {
  presets,
  preset,
  defaults,
  controls,
  CameraRig,
  OpticalClock,
  tours, cueSettings, ShotPath, SuspendedField, sphereStride, headerLength,
  validateSettings,
  assignable,
  sceneRecipe,
  exactValue,
  applyPatch,
  webTour,
  webWorld,
  webWorldUniforms,
  webBank,
  mill,
  pavilion,
  tower,
  study,
  saucer,
  copiesOf,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const settings = (name) => preset(presets.findIndex((scene) => scene.name === name))

test('Worlds on a Wire uses live model controls and reproducible scene recipes', () => {
  const dials = [...webBank.fields, ...webBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(dials.sort(), Object.keys(webWorld.controls).sort())
  const channels = new Set()
  for (const key of dials) {
    assert.ok(assignable(key), key)
    const [, min, max] = controls[key]
    // Geometry selectors change the cached mesh instead of shader uniforms.
    if (key === 'vrMillForm') continue
    const a = webWorldUniforms({ ...defaults, [key]: min })
    const b = webWorldUniforms({ ...defaults, [key]: max })
    const changed = a.findIndex((value, i) => value !== b[i])
    assert.ok(changed >= 0 && !channels.has(changed), key)
    assert.deepEqual(a.with(changed, b[changed]), b, key)
    channels.add(changed)
  }
  for (const [name, recipe] of Object.entries(webBank.recipes)) {
    for (const [key, value] of Object.entries(recipe)) {
      assert.ok(dials.includes(key), name)
      assert.equal(exactValue(key, String(value)), value, `${name} ${key}`)
    }
    const s = { ...webBank.base, ...recipe }
    const models = webBank.fields.filter((key) => s[key] > 0)
    assert.equal(models.length, name === 'Clear' ? 0 : 1, name)
  }
  assert.equal(webTour.length, 5)
  for (const { name } of webTour) {
    const s = settings(name)
    assert.equal(s.look, 'SGI VRML', name)
    assert.deepEqual(validateSettings(JSON.parse(JSON.stringify(s))), s, name)
    let built = { ...defaults, routes: s.routes }
    for (const key of sceneRecipe(s)) {
      if (typeof s[key] === 'number') assert.equal(exactValue(key, String(s[key])), s[key], `${name} ${key}`)
      built = applyPatch(built, { [key]: s[key] })
    }
    assert.deepEqual(built, s, name)
  }
})

function vertices(mesh, group) {
  const points = []
  for (let i = 0; i < mesh.length; i += 8)
    if (mesh[i + 7] === group) points.push(new Vector3().fromArray(mesh, i))
  assert.ok(points.length, `missing assembly ${group}`)
  return points
}
const span = (p) => Math.hypot(p.x, p.z)

test('all four sails clear the quay, gallery and cap for a full revolution', () => {
  const mesh = mill()
  const fixed = vertices(mesh, 10)
  const rotor = vertices(mesh, 11)
  const cap = vertices(mesh, 13)
  const stones = vertices(mesh, 14)
  const dock = vertices(mesh, 12)
  const dockTop = Math.max(...dock.map((p) => p.y))
  assert.ok(dock.some((p) => p.y < 0) && dockTop > 0.275)
  const landing = dock.filter((p) => p.y > 0.1 && p.y < 0.27)
  assert.ok(Math.min(...landing.map(span)) < 1.36 && Math.max(...landing.map(span)) > 3.4)
  // At both ends of the length control the first plank still lands on
  // the quay, with a continuous solid foundation down to the water.
  assert.ok(stones.some((p) => p.y < 0) && stones.some((p) => p.y > 0.22))
  const limits = controls.vrMillReach.slice(1, 3)
  for (const scale of limits) {
    const along = landing.map((p) => 1.4 + (((p.x + p.z) * Math.SQRT1_2 - 1.4) * scale) / 100)
    assert.ok(Math.min(...along) < 1.4)
    assert.ok(Math.max(...along) > 1.4 + (2 * scale) / 100)
  }
  const rail = Math.max(...fixed.filter((p) => p.y > 0.3 && p.y <= 1.46).map(span))
  const drum = Math.max(...fixed.filter((p) => p.y > 1.46).map(span))
  const roof = Math.max(...fixed.map((p) => p.y))
  assert.ok(fixed.some((p) => p.y < 0) && rail > drum)
  for (const axis of ['x', 'y'])
    for (const sign of [-1, 1]) assert.ok(rotor.some((p) => sign * p[axis] > 2.9))
  // In the shaft frame, sweeping a point preserves its Z and radial distance.
  // Bound the full sweep analytically, including between sampled frames.
  const inclination = 0.13,
    hubY = 3.58,
    hubZ = 1.1
  const cosine = Math.cos(inclination)
  const stoneTop = Math.max(...stones.map((p) => p.y))
  const forward = Math.max(...cap.map((p) => (p.z - hubZ) * cosine + (p.y - hubY) * Math.sin(inclination)))
  assert.ok(forward < -0.11)
  for (const p of rotor) {
    const radius = Math.hypot(p.x, p.y)
    if (radius < 0.23) continue // The axle enters the bearing.
    const bottom = hubY - radius * cosine + p.z * Math.sin(inclination)
    assert.ok(bottom > dockTop)
    const depthAt = (y) => hubZ + (hubY - y) * Math.tan(inclination) + p.z / cosine
    assert.ok(bottom > stoneTop && p.z > forward)
    if (bottom <= 1.46) assert.ok(depthAt(1.46) > rail)
    assert.ok(depthAt(roof) > drum)
  }
})

test('the Beacon roof and rim clear the back of the sail stock throughout a turn', () => {
  const mesh = mill(1)
  // In the tilted shaft frame the sails turn around Z. Their closest Z
  // stays constant for the entire rotation, even between frames.
  const building = [...vertices(mesh, 10), ...vertices(mesh, 13)]
  const depth = p => (p.z - 1.1) * Math.cos(.13) + (p.y - 3.58) * Math.sin(.13)
  const eaves = building.filter(p => p.y >= 3)
  const forward = Math.max(...eaves.map(depth))
  const blades = vertices(mesh, 11).filter(p => Math.hypot(p.x, p.y) > .23)
  const rear = Math.min(...blades.map(p => p.z))
  assert.ok(rear > Math.max(...building.map(depth)), 'Every blade clears the tower and quay')
  assert.ok(Number.isFinite(rear - forward) && rear - forward > .02, `Eave clearance ${rear - forward}`)
})

test('windshaft integrates rate changes without a phase jump during automation or a shutter fork', () => {
  const clock = new OpticalClock()
  const turn = (t, hz, device = clock) => {
    device.tick(t, { ...defaults, vrSails: hz })
    return device.sailTurns
  }
  assert.equal(turn(1024.5, 0.125), 0.0625)
  assert.equal(turn(1024.5, -1), 0.0625)
  assert.equal(turn(1024.625, -1), 0.9375)
  const shutter = clock.fork()
  assert.equal(turn(1024.75, 0.5, shutter), 0)
  assert.equal(turn(1031, 0), 0.9375)
  assert.equal(turn(1031.5, 0.125), 0)
  assert.equal(turn(0.25, 0.5), 0.125)
  clock.reset()
  assert.equal(turn(11, 0.5), 0.5)
})

test('counter-rotating rings clear one another and the orb clears the pedestal at full size', () => {
  const mesh = pavilion()
  const stone = vertices(mesh, 0)
  const inner = vertices(mesh, 1)
  const outer = vertices(mesh, 2)
  assert.ok(Math.max(...inner.map((p) => p.length())) < Math.min(...outer.map((p) => p.length())))
  const columns = stone.filter((p) => p.y >= 1.1 && p.y <= 2.4)
  assert.ok(Math.max(...outer.map(span)) < Math.min(...columns.map(span)))
  const center = 1.94 + 0.46 * (controls.vrOrb[2] - 0.47)
  const pedestal = Math.max(...stone.filter((p) => span(p) < 1 && p.y < 2).map((p) => p.y))
  const canopy = Math.min(...stone.filter((p) => span(p) < 1 && p.y > 2).map((p) => p.y))
  for (const p of [...inner, ...outer]) {
    assert.ok(center + p.y - 0.062 > pedestal)
    assert.ok(center + p.y + 0.062 < canopy)
  }
})

test('the ring can turn at full size inside each of the sourcebook vaults', () => {
  for (const form of [1, 2, 3]) {
    const mesh = pavilion(form)
    const ring = Math.max(...vertices(mesh, 2).map(span))
    // Each long column triangle crosses the orb's equator. There may be
    // no vertices at all between the base and the capital.
    const stone = vertices(mesh, 0)
    let nearest = Infinity
    for (let i = 0; i < stone.length; i += 3) {
      const triangle = stone.slice(i, i + 3)
      if (triangle.some(p => p.y < 2) && triangle.some(p => p.y > 2)) {
        nearest = Math.min(nearest, ...triangle.map(span))
      }
    }
    assert.ok(Number.isFinite(nearest) && nearest > ring, `Vault ${form} ring clearance ${nearest - ring}`)
  }
})

test('stacked levels meet at every tower height and the two colored solids stay separate', () => {
  for (const form of [0, 1]) {
    const mesh = tower(form)
    let previous = vertices(mesh, 30)
    for (let i = 1; i <= controls.vrFloors[2]; i++) {
      const next = vertices(mesh, 30 + i)
      assert.ok(Math.min(...next.map((p) => p.y)) <= Math.max(...previous.map((p) => p.y)))
      assert.ok(Math.max(...next.map(span)) < Math.max(...previous.map(span)))
      previous = next
    }
  }
  const solids = vertices(study(), 50)
  assert.ok(solids.some((p) => p.x < 0) && solids.some((p) => p.x > 0))
  assert.ok(solids.every((p) => Math.abs(p.x) > 0.02))
})

test('the crest, falling water and plunge stay in frame as each camera drifts', () => {
  for (const { name, exit } of webTour) {
    const s = settings(name)
    const rig = new CameraRig()
    rig.frame(s)
    for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
      rig.arrival = fraction * exit.hold
      rig.clock = rig.arrival * s.drift
      for (const aspect of [16 / 9, 4 / 3, 9 / 16]) {
        rig.update(aspect, s.fov, 0, s)
        const project = (x, y, z) => new Vector3(x, y, z).applyMatrix4(rig.vp)
        const lip = project(-0.72, 6.48, -3.26)
        const fall = project(-0.72, 3.2, -1.88)
        const plunge = project(-0.72, 0.06, -1.08)
        for (const p of [lip, fall, plunge])
          assert.ok(
            p.z > 0 && p.z < 1 && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.93,
            `${name} ${aspect} ${fraction} ${p.toArray()}`,
          )
        assert.ok(lip.y > fall.y && fall.y > plunge.y && lip.y - plunge.y > 0.48, name)
      }
    }
  }
})

test('moving models stay to the sides or above the waterfall for each opening shot', () => {
  const turns = Math.PI * 2
  const up = new Vector3(0, 1, 0)
  for (const { name, exit } of webTour) {
    const s = settings(name)
    const rig = new CameraRig()
    rig.frame(s)
    const yaw = (s.vrMachYaw * turns) / 360
    const studyRadius = s.vrShapes && Math.max(...vertices(study(s.vrStudyForm), 50).map(span)) * s.vrShapes
    for (let step = 0; step <= 24; step++) {
      rig.arrival = (step * exit.hold) / 24
      rig.clock = rig.arrival * s.drift
      rig.update(16 / 9, s.fov, 0, s)
      const xz = (x, z, y = 2) => new Vector3(x, y, z).applyMatrix4(rig.vp).x
      const left = xz(-1.44, -1.2),
        right = xz(0, -1.2)
      // Enclose the solids' entire turn, independent of the entry phase.
      for (let i = 0; i < 36; i++) {
        const a = (i * turns) / 36,
          x = Math.cos(a),
          z = Math.sin(a)
        if (s.vrShapes) {
          const radius = studyRadius
          assert.ok(xz(-0.72 + radius * x, s.vrShapesZ + radius * z, s.vrShapesY) < left, name)
        }
        if (s.vrTemple) {
          const radius = s.vrTemple * 2.1
          assert.ok(xz(s.vrShrineX + radius * x, s.vrShrineZ + radius * z) < left, name)
        }
        if (s.vrMill) {
          const tip = new Vector3(3 * x, 3 * z, 0)
            .applyAxisAngle(new Vector3(1, 0, 0), -0.13)
            .add(new Vector3(0, 3.58, 1.1))
            .applyAxisAngle(up, -yaw)
            .multiplyScalar(s.vrMill)
            .add(new Vector3(s.vrMillX, 0, s.vrMillZ))
            .applyMatrix4(rig.vp)
          assert.ok(tip.x > right && tip.y < 1 && tip.y > -1, name)
        }
      }
      for (let i = 0; i < s.vrTowers; i++) {
        const inside = s.vrSetback - 1.2 * s.vrDeck
        const z = s.vrRowZ + i * s.vrRepeat
        assert.ok(xz(-0.52 - inside, z) < left && xz(-0.52 + inside, z) > right, name)
      }
      if (s.vrShips) {
        const lip = new Vector3(-0.72, 6.48, -3.26).applyMatrix4(rig.vp)
        for (let i = 0; i < s.vrShips; i++) {
          const phase = (turns * (i + 0.09)) / s.vrShips
          const a = phase + turns * s.vrSpeed * rig.arrival
          const low = s.vrAltitude + 0.73 * Math.sin(2 * phase + a) - 0.5 * s.vrShipSize
          const bottom = new Vector3(
            s.vrOrbit * Math.cos(a) - 0.72,
            low,
            -1 + 0.74 * s.vrOrbit * Math.sin(a),
          ).applyMatrix4(rig.vp)
          assert.ok(bottom.y > lip.y, name)
        }
      }
    }
  }
})

test('Jupiter stays inside a 4:3 view throughout a complete camera drift', () => {
  const s = settings('Space Two')
  const rig = new CameraRig()
  rig.frame(s)
  const deg = Math.PI / 180
  for (let step = 0; step < 48; step++) {
    rig.clock = (step * Math.PI) / 24
    rig.arrival = rig.clock / s.drift
    rig.update(4 / 3, s.fov, 0, s)
    const az = (s.longitude + rig.arrival * s.orbitSpeed) * deg
    const el = s.latitude * deg
    const center = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
    const right = new Vector3(Math.cos(az), 0, Math.sin(az))
    const up = new Vector3().crossVectors(right, center)
    const radius = Math.tan(s.planet * deg)
    for (let edge = 0; edge < 360; edge += 15) {
      const p = center
        .clone()
        .addScaledVector(right, radius * Math.cos(edge * deg))
        .addScaledVector(up, radius * Math.sin(edge * deg))
        .multiplyScalar(100)
        .add(rig.camera.position)
        .applyMatrix4(rig.vp)
      assert.ok(Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98)
    }
  }
})

test('Space Two keeps the wings clear of Jupiter for a full orbit', () => {
  const s = settings('Space Two')
  assert.equal(s.vrShipForm, 1)
  assert.equal(s.vrShips, 3)
  assert.ok(s.vrSpeed > 0)
  const rig = new CameraRig()
  rig.frame(s)
  // Bound the entire spacecraft, including its tail, for any roll or heading.
  const radius = Math.max(...vertices(saucer(s.vrShipForm), 20).map(v => v.length()))
  const deg = Math.PI / 180, el = s.latitude * deg
  let clearance = Infinity
  for (let step = 0; step <= 180; step++) {
    rig.arrival = step / (180 * s.vrSpeed)
    rig.clock = rig.arrival * s.drift
    rig.update(4 / 3, s.fov, 0, s)
    const az = (s.longitude + rig.arrival * s.orbitSpeed) * deg
    const planet = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
    for (const { origin, scale } of copiesOf('ships', s, rig.arrival)) {
      const ray = new Vector3(...origin).sub(rig.camera.position)
      const edge = Math.asin(scale * radius / ray.length())
      clearance = Math.min(clearance, ray.angleTo(planet) - edge - s.planet * deg)
    }
  }
  assert.ok(clearance > deg, `Closest wing clears the planet by ${clearance / deg} degrees`)
})

test('Nine Hours per Frame keeps the chrome clear of the pavilion in both moving shots', () => {
  // Tangent of the angle to the outer edge of a sphere. The same
  // construction works horizontally and vertically in camera space.
  const edge = (x, depth, r) => Math.tan(Math.atan2(x, depth) + Math.asin(r / Math.hypot(x, depth)))
  const cues = tours.find(tour => tour.name === 'Please Stand By').cues.filter(c => c.scene === 'Nine Hours per Frame')
  assert.deepEqual(cues.map(c => cueSettings(c, defaults).orbCount), [1, 10])
  const up = new Vector3(0, 1, 0)
  for (const cue of cues) {
    const s = cueSettings(cue, defaults)
    const rig = new CameraRig(), path = new ShotPath(), field = new SuspendedField()
    const origin = new Vector3(s.vrShrineX, 0, s.vrShrineZ)
    const structure = vertices(pavilion(s.vrTempleForm), 0).filter(v => v.y >= 0)
      .map(v => v.applyAxisAngle(up, -s.vrMachYaw * Math.PI / 180).multiplyScalar(s.vrTemple).add(origin))
    rig.frame(s)
    const point = new Vector3()
    // Sample the tighter 4:3 gate including the underlying Drift motion.
    // A 16:9 window widens the same frustum on both sides.
    let gap = Infinity, extent = 0
    for (let i = 0; i <= 180; i++) {
      const t = i / 180
      if (i) path.advance(rig, s, cue.shot, (i - 1) / 180, t)
      rig.arrival = cue.hold * t
      rig.clock = rig.arrival * s.drift
      rig.update(4 / 3, s.fov, 0, s)
      let right = -Infinity
      for (const v of structure) {
        const x = point.copy(v).applyMatrix4(rig.vp).x
        right = Math.max(right, x)
        extent = Math.max(extent, Math.abs(x))
      }
      field.update(s, rig.arrival)
      for (let j = 0; j < s.orbCount; j++) {
        const offset = headerLength + j * sphereStride
        const center = point.fromArray(field.data, offset).applyMatrix4(rig.camera.matrixWorldInverse)
        const r = Math.max(field.data[offset + 3], field.data[offset + 4])
        // Bound the whole sphere, including its pulse, in camera space.
        const left = -edge(-center.x, -center.z, r)
        const scale = rig.camera.projectionMatrix.elements[0]
        gap = Math.min(gap, left * scale - right)
        extent = Math.max(extent,
          edge(Math.abs(center.x), -center.z, r) * scale,
          edge(Math.abs(center.y), -center.z, r) * rig.camera.projectionMatrix.elements[5],
        )
      }
    }
    assert.ok(gap > 0.1, `${s.orbCount} spheres, pavilion clearance ${gap / 2} of frame`)
    assert.ok(extent < 0.98, `${s.orbCount} spheres, image extent ${extent}`)
  }
})
