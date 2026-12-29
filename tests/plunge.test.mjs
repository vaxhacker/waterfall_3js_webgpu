import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from './src/sim/dive-course'
    export * from './src/sim/diver'
    export * from './src/sim/diving-party'
    export * from './src/sim/swimmer-mesh'
    export * from './src/ui/diver-view'
    export { measure } from './src/ui/plunge-picture'
  `,
  },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  specimen,
  readDivers,
  diveTiming,
  diverPose,
  diveCourses,
  siteAt,
  disturbance,
  swimmers,
  SwimmerMesh,
  DiverView,
  viewAt,
  measure,
  bones,
  launch,
  path,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('Old scenes are empty and invalid route or suit codes are rejected', () => {
  assert.equal(m.defaults.divers, '')
  assert.equal(m.validateSettings({ ...m.defaults, divers: '140002' }).divers, '140002')
  for (const bad of ['1', '000000', '0100000', '00005g', 123456, '990000', null, '002200\n'])
    assert.throws(() => readDivers(bad))
})

test('A paused crossing resumes at the same point from a file or a share link', async () => {
  const camera = new m.CameraRig()
  const sim = new m.Simulation()
  const before = m.preset(0)
  const legacy = m.sceneJSON(before, camera, sim, 0)
  assert.equal(Object.hasOwn(JSON.parse(legacy).physics, 'swimAge'), false)
  assert.equal(Object.hasOwn(JSON.parse(legacy).settings, 'divers'), false)
  const s = { ...before, divers: '301020' }
  sim.time = 21
  sim.tick(s)
  sim.time += 3.125
  sim.paused = true
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = new URL(await m.shareURL(saved, 'https://cascade.test/'))
  for (const text of [saved, await m.readShare(url.hash)]) {
    const copy = new m.Simulation()
    const { settings } = m.restoreScene(text, new m.CameraRig(), copy)
    assert.equal(settings.divers, s.divers)
    assert.equal(copy.paused, true)
    assert.equal(copy.diveAge(settings), 3.125)
    assert.equal(copy.diveAge({ ...settings, divers: '030000' }), 0)
    copy.paused = false
    copy.advance(0.05, settings, 1)
    assert.ok(Math.abs(copy.diveAge(settings) - 3.175) < 1e-8)
  }
  for (const age of [-1, '3', sim.time + 1]) {
    const invalid = JSON.parse(saved)
    invalid.physics.swimAge = age
    assert.throws(() => m.restoreScene(JSON.stringify(invalid), camera, sim))
    assert.equal(sim.diveAge(s), 3.125)
  }
  assert.equal(m.restoreScene(legacy, camera, sim).settings.divers, '')
})

test('A path requires continuous footing, deep entry and an exit', () => {
  const t = new m.Terrain(new Float32Array(), 0, 33, 2.9)
  assert.ok(diveCourses(t).every(c => c === null))
  const s = m.preset(0)
  const mesh = m.landscape(s)
  const land = new m.Terrain(mesh.vertices, mesh.solidCount, s.basin, s.depth)
  const paths = diveCourses(land)
  assert.ok(paths.some(Boolean))
  assert.equal(diveCourses(land), paths)
  for (const c of paths.filter(Boolean)) {
    assert.equal(c.approach.length, 23)
    const entry = siteAt(c, 4.07),
      shore = siteAt(c, c.distance + 0.52)
    assert.ok(land.at(entry.x, entry.z) < -1.55)
    assert.equal(land.at(shore.x, shore.z), c.shore)
  }
  const blocked = land.copy()
  blocked.solid = new Uint8Array(65536).fill(1)
  assert.ok(diveCourses(blocked).every(c => c === null))
})

test('Ballistic centre, limb lengths, planted feet, entry, arm strokes and standing recovery', () => {
  for (const g of [5.5, 9.81, 14]) {
    const c = specimen,
      timing = diveTiming(c, g)
    let impacts = 0,
      wakes = 0
    const previous = {}
    for (let i = 0; i < timing.end * 120; i++) {
      const time = i / 120
      const p = diverPose(c, time, timing)
      const touch = disturbance({ course: c, time, timing, suit: 0 }, 1 / 120)
      if (touch?.entry) impacts++
      else if (touch) wakes++
      if (time > launch && time < timing.impact) {
        const dt = time - launch
        assert.ok(Math.abs(p.pelvis.y - (c.height + 1.027 + 1.54 * dt - (g * dt * dt) / 2)) < 1e-7)
      }
      for (const key of ['near', 'far']) {
        const leg = p[key]
        for (const [a, b, name] of [
          ['hip', 'knee', 'thigh'],
          ['knee', 'ankle', 'shin'],
          ['shoulder', 'elbow', 'arm'],
          ['elbow', 'wrist', 'forearm'],
        ]) {
          assert.ok(Math.abs(leg[a].distanceTo(leg[b]) - bones[name]) < 1e-6, key + ' ' + name + ' ' + time)
        }
        // Reaching the surface must not fold the elbow against the upper arm.
        const upper = leg.shoulder.clone().sub(leg.elbow)
        const fore = leg.wrist.clone().sub(leg.elbow)
        assert.ok(upper.angleTo(fore) > Math.PI / 3, key + ' elbow ' + time)
        for (const [name, v] of Object.entries(leg)) {
          const id = key + name
          if (previous[id]) assert.ok(v.distanceTo(previous[id]) < 0.16, id + ' discontinuity ' + time)
          previous[id] = v
        }
        if (time > 1.96 && time < 2.3) assert.ok(Math.abs(leg.ankle.y - c.height - 0.074) < 1e-6)
        if (time > timing.end - 0.3) assert.ok(Math.abs(leg.ankle.y - c.shore - 0.074) < 1e-6)
      }
    }
    assert.equal(impacts, 1)
    assert.ok(wakes >= 3)
    assert.ok(Math.abs(path(c, timing.impact, timing).y) < 1e-8)
  }
})

test('All four looks render in the shared inspection camera with finite, unit normals', () => {
  const mesh = new SwimmerMesh(),
    picture = new DiverView(250, 220)
  for (const t of [0, 1.35, 2.21, 2.83, 3.47, 3.88, 4.5, 5.95, 6.3, 8.7, 9.12, 10.56]) {
    const p = diverPose(specimen, t)
    for (const detail of [false, true]) {
      mesh.build(p, Math.floor(t) % 4, detail)
      assert.equal(mesh.count % 3, 0)
      for (let i = 0; i < mesh.count * 8; i += 8) {
        const d = mesh.data
        assert.ok(Number.isFinite(d[i] + d[i + 1] + d[i + 2]))
        assert.ok(Math.abs(Math.hypot(d[i + 3], d[i + 4], d[i + 5]) - 1) < 0.0001)
      }
      const v = viewAt(p.pelvis.x, p.pelvis.y, 80, 125, 110, -16)
      assert.ok(picture.draw(mesh, v).some(x => x > 0))
    }
  }
})

test('Live renderer uploads the party, wakes the pool, then releases its buffer', async () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ ...m.preset(0), quality: 'Low' })
  const created = []
  const create = device.createBuffer
  device.createBuffer = options => {
    const buf = create(options)
    if (options.label?.includes('PLUNGE')) created.push(buf)
    return buf
  }
  try {
    await renderer.prefetch(s, 'cut')
    renderer.syncTerrain(s, sim, m.landscapes.read(s))
    const routes = diveCourses(sim.terrain)
    assert.ok(routes.some(Boolean))
    const draw = () => {
      const steps = sim.advance(1 / 30, s, 1)
      rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
      renderer.render(output, rig, sim, s, steps)
    }
    draw()
    assert.equal(created.length, 0)
    s.divers = routes.map(c => (c ? 1 : 0)).join('')
    draw()
    assert.equal(created.length, 1)
    assert.ok(renderer.party.count > 0)
    const start = sim.time
    let entries = 0
    const splash = sim.splash.bind(sim)
    sim.splash = (...args) => {
      entries++
      splash(...args)
    }
    while (sim.time - start < 8) sim.tick(s)
    assert.ok(entries > 0)
    draw()
    s.divers = ''
    draw()
    assert.equal(renderer.party, undefined)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('A turn preserves arc length, a continuous heading and the selected bank', () => {
  for (const bend of [-1, -0.26, 0, 0.78, 1]) {
    const c = { ...specimen, bend }
    let prev = siteAt(c, 4)
    for (let i = 1; i <= 740; i++) {
      const d = 4 + i / 100
      const next = siteAt(c, d)
      const flank = siteAt(c, d, 0.2)
      assert.ok(Math.abs(Math.hypot(next.x - prev.x, next.z - prev.z) - 0.01) < 1e-6)
      assert.ok(Math.hypot(next.dx - prev.dx, next.dz - prev.dz) < 0.008)
      assert.ok(Math.abs(Math.hypot(next.x - flank.x, next.z - flank.z) - 0.2) < 1e-7)
      prev = next
    }
    assert.ok(Math.abs(prev.dx - Math.cos(bend)) < 1e-6)
    assert.ok(Math.abs(prev.dz + Math.sin(bend)) < 1e-6)
  }
})

test('Occupied routes start in order, skip missing sites and respect a hard floor', () => {
  const s = { ...m.defaults, divers: '123412' }
  const land = m.landscapes.read(s).terrain
  const courses = diveCourses(land)
  const valid = courses.flatMap((c, i) => (c ? [i] : []))
  assert.ok(valid.length >= 2)
  const people = age => {
    const list = []
    swimmers(s, land, age, age, who => list.push(who))
    return list
  }
  assert.equal(people(1).length, 1)
  assert.equal(people(1.25).length, 2)
  const party = people(6.16)
  assert.deepEqual(
    party.map(x => x.suit),
    valid.map(i => Number(s.divers[i]) - 1),
  )
  assert.deepEqual(
    party.map(x => x.course),
    courses.filter(Boolean),
  )
  s.hardFloor = true
  assert.equal(people(1).length, 0)
  s.hardFloor = false
  s.divers = ''
  assert.equal(people(1).length, 0)
})

test('The entry, glide and strokes stay clear of the ground round bends', () => {
  const land = m.landscapes.read(m.defaults).terrain
  for (const c of diveCourses(land).filter(Boolean)) {
    const timing = diveTiming(c)
    for (let t = timing.impact - 0.1; t < timing.haul - 0.32; t += 1 / 60) {
      const pose = diverPose(c, t, timing)
      const origin = siteAt(c, pose.pelvis.x)
      for (const limb of [pose.near, pose.far]) {
        for (const mark of [pose.head, limb.hand, limb.toe, limb.knee, limb.elbow]) {
          const along = mark.x - pose.pelvis.x
          const x = origin.x + along * origin.dx - mark.z * origin.dz
          const z = origin.z + along * origin.dz + mark.z * origin.dx
          assert.ok(land.at(x, z) < mark.y, 'underwater contact at ' + t)
        }
      }
    }
  }
})

function jointDegrees(a, vertex, b) {
  return (a.clone().sub(vertex).angleTo(b.clone().sub(vertex)) * 180) / Math.PI
}

test('The pike folds at the waist and hips, opens and enters with both hands ahead of the head', () => {
  for (const gravity of [5.5, 9.81, 14]) {
    const d = diveTiming(specimen, gravity)
    const at = fraction => diverPose(specimen, launch + fraction * (d.entry - launch), d)
    const crouch = diverPose(specimen, 2.23, d).near
    assert.ok(jointDegrees(crouch.hip, crouch.knee, crouch.ankle) < 85)
    const takeoff = at(0).near
    assert.ok(jointDegrees(takeoff.hip, takeoff.knee, takeoff.ankle) > 155)
    const folded = at(0.25)
    assert.ok(jointDegrees(folded.pelvis, folded.waist, folded.chest) < 155)
    assert.ok(jointDegrees(folded.chest, folded.near.hip, folded.near.knee) < 35)
    const wide = at(0.16)
    assert.ok(wide.near.hand.distanceTo(wide.far.hand) > 1.35)
    const contact = at(1)
    assert.ok(contact.head.y > 0.4)
    assert.ok(contact.near.hand.distanceTo(contact.far.hand) < 0.12)
    assert.ok(d.impact > d.entry)
    for (const side of ['near', 'far']) {
      const arm = contact[side]
      assert.ok(Math.abs(arm.hand.y) < 0.04)
      assert.ok(jointDegrees(contact.chest, arm.hip, arm.knee) > 150)
      assert.ok(arm.ankle.y > contact.pelvis.y)
    }
  }
})

test('Each stroke has a single recovery per hand, a six-beat kick, torso twist and a breath', () => {
  const course = { ...specimen, distance: 16 }
  const periods = new Set()
  for (let suit = 0; suit < 4; suit++) {
    const d = diveTiming(course, 9.81, 0, suit)
    periods.add(d.period)
    const frames = Array.from({ length: 241 }, (_, i) =>
      diverPose(course, d.surface + d.period * (1 + i / 240), d),
    )
    const range = values => Math.max(...values) - Math.min(...values)
    for (const side of ['near', 'far']) {
      const limbs = frames.map(p => p[side])
      const knee = limbs.map(q => jointDegrees(q.hip, q.knee, q.ankle))
      const elbow = limbs.map(q => jointDegrees(q.shoulder, q.elbow, q.wrist))
      const hand = limbs.map(q => q.hand.y)
      const toe = limbs.map(q => q.toe.y)
      assert.ok(range(knee) > 22 && range(elbow) > 40)
      assert.ok(Math.max(...hand) > 0.23 && Math.min(...hand) < -0.5)
      assert.equal(hand.filter((y, i) => y > 0 && hand[i - 1] <= 0).length, 1)
      assert.equal(hand.filter((y, i) => y <= 0 && hand[i - 1] > 0).length, 1)
      assert.equal(toe.filter((y, i) => y > 0 && toe[i - 1] <= 0).length, 3)
    }
    assert.ok(frames.some(p => Math.abs(p.shoulders.y - p.hips.y) > 0.28))
    assert.ok(frames.some(p => p.face.z > 0.9 && p.head.y + 0.1 * p.face.y - 0.035 * p.axis.y > 0))
    assert.ok(frames.some(p => p.head.y + 0.1 * p.face.y - 0.035 * p.axis.y < -0.16))
    for (const p of frames) {
      assert.ok(Math.abs(p.waist.distanceTo(p.pelvis) - 0.261) < 1e-6)
      assert.ok(Math.abs(p.waist.distanceTo(p.chest) - 0.261) < 1e-6)
    }
  }
  assert.equal(periods.size, 4)
})

test('Hands wake the pool when crossing its surface, never while reaching a raised bank', () => {
  const step = 1 / 120
  for (const suit of [0, 1, 2, 3]) {
    const course = { ...specimen, distance: 16, shore: 0.83 }
    const timing = diveTiming(course, 9.81, -0.39, suit)
    let count = 0
    for (let i = Math.floor(timing.surface / step); i * step < timing.haul; i++) {
      const time = i * step
      const event = disturbance({ course, suit, time, timing }, step)
      if (!event) continue
      const arm = count++ % 2 ? 'near' : 'far'
      const above = diverPose(course, time - step, timing)[arm].hand
      const below = diverPose(course, time, timing)[arm].hand
      assert.ok(above.y > timing.level && below.y <= timing.level)
      const at = above.lerp(below, (above.y - timing.level) / (above.y - below.y))
      const contact = siteAt(course, at.x, at.z)
      assert.ok(Math.hypot(contact.x - event.x, contact.z - event.z) < 1e-6)
    }
    assert.ok(count >= timing.pulls - 1 && count <= timing.pulls)
  }
})

test('The last pull and the step onto shore do not flip an arm or a leg', () => {
  for (const suit of [0, 1, 2, 3]) {
    for (const distance of [7.4, 8.6, 13.9, 16.4, 16.7]) {
      const c = { ...specimen, distance, shore: distance === 16.7 ? 0.065 : 0.83 }
      const d = diveTiming(c, 9.81, -0.39, suit)
      let prev
      for (let j = -110; j < 260; j++) {
        const p = diverPose(c, d.haul + j / 120, d)
        for (const k of ['near', 'far']) {
          if (prev) {
            assert.ok(prev[k].hand.distanceTo(p[k].hand) < 0.14)
            assert.ok(prev[k].toe.distanceTo(p[k].toe) < 0.065)
          }
          if (j >= 95 && j < 216) {
            const { hand, wrist, knee } = p[k]
            assert.ok(hand.distanceTo(knee) > 0.11 && wrist.distanceTo(knee) > 0.11)
          }
        }
        prev = p
      }
    }
  }
})

test('The ruler and protractor follow the current scale and the arc passes through the middle mark', () => {
  const p = [
    [0, 0],
    [50, 0],
    [50, 50],
  ]
  assert.equal(measure('Ruler', p, 100), '50.0 cm')
  assert.equal(measure('Ruler', p, 200), '25.0 cm')
  assert.equal(measure('Angle', p, 100), '90.0°')
  assert.equal(
    measure(
      'Angle',
      [
        [1, 2],
        [1, 2],
        [4, 0],
      ],
      100,
    ),
    'Marks overlap',
  )
  assert.equal(
    measure(
      'Arc',
      [
        [0, 0],
        [1, 1],
        [2, 2],
      ],
      100,
    ),
    'No circle',
  )
  const upper = [
    [0, 50],
    [50, 0],
    [100, 50],
  ]
  assert.equal(measure('Arc', upper, 100), 'Arc 157.1 cm')
  assert.equal(measure('Arc', upper.reverse(), 100), 'Arc 157.1 cm')
  assert.equal(
    measure(
      'Arc',
      [
        [0, 50],
        [50, 100],
        [50, 0],
      ],
      100,
    ),
    'Arc 235.6 cm',
  )
})

test('The palm rotates continuously through the broadside recovery', () => {
  const c = { ...specimen, distance: 16 }
  for (const suit of [0, 1, 2, 3]) {
    const d = diveTiming(c, 9.81, 0, suit)
    const previous = {}
    for (let i = 1; i < d.end * 120; i++) {
      const p = diverPose(c, i / 120, d)
      for (const side of ['near', 'far']) {
        const { wrist, hand, thumb } = p[side]
        const across = wrist.clone().lerp(hand, 0.36).sub(thumb)
        assert.ok(Math.abs(across.length() - 0.04) < 1e-6)
        assert.ok(Math.abs(across.dot(hand.clone().sub(wrist))) < 1e-6)
        if (previous[side]) assert.ok(previous[side].angleTo(across) < Math.PI / 9)
        previous[side] = across
      }
    }
  }
})
