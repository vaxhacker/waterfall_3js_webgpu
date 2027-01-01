import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './packages/waterfall-core/src/ui/spheres-layout'
      export * from './packages/waterfall-core/src/ui/sphere-choices'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { openingShot, inPicture } from './packages/waterfall-core/src/ui/herd-view'
      export { SleeveForms } from './packages/waterfall-core/src/ui/sleeve-painter'
      export { sphereAnchor, headerLength, sphereStride, neckStart, neckStride } from './packages/waterfall-core/src/sim/suspended'
      export { StopSeats, cardAt } from './packages/waterfall-core/src/ui/stop-seats'
      export { sphereRecipes, suspension, SuspendedField } from './packages/waterfall-core/src/sim/suspended'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { instrumentFor, isOpaque } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { searchPaths } from './packages/waterfall-core/src/ui/paths'`,
    resolveDir: '.', loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'text', '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const sizes = [[640, 756], [640, 572], [600, 640], [505, 700], [390, 700], [374, 640], [344, 560], [304, 560], [570, 572]]

test('the index prints every sphere setting once, under its eleven real groups', () => {
  assert.equal(m.spherePages.length, 11)
  assert.deepEqual(m.spherePages.map(page => page.fields.length), [7, 8, 6, 7, 6, 10, 8, 5, 10, 9, 7])
  const keys = m.spherePages.flatMap(page => page.fields)
  assert.equal(keys.length, 83)
  assert.deepEqual([...keys].sort(), Object.keys(m.suspension.controls).sort())
  for (const key of keys) {
    assert.equal(m.instrumentFor(key), 'spheres')
    assert.deepEqual(m.searchPaths(key), ['Apps › Spheres'])
    assert.ok(m.spherePages[m.pageOf(key)].fields.includes(key))
  }
  assert.equal(m.pageOf('flow'), -1)
  for (const key of m.counted) assert.equal(m.controls[key][3], 1)
})

test('choose a landmark in one repeatable edit, leaving the camera, finish and motion alone', () => {
  const s = { ...m.defaults, riverEnabled: false, orbCount: 0, orbRide: .5 }
  const marks = new Map()
  for (const name of m.locations) {
    const point = m.placeSpheres(s, name)
    assert.equal(point.name, name)
    assert.deepEqual(point, m.placeSpheres(s, name))
    const { patch } = point
    assert.equal(patch.orbCount, 1)
    assert.equal(patch.orbRide, 0)
    assert.equal(!!patch.riverEnabled, m.upstream(name))
    assert.equal(patch.orbAnchor, m.upstream(name) ? 2 : name === 'Lip' ? 1 : 0)
    for (const key of Object.keys(patch)) assert.ok(m.positions.has(key) || ['orbRide', 'orbCount', 'riverEnabled'].includes(key))
    marks.set(name, m.sphereAnchor({ ...s, ...patch }))
  }
  assert.equal(new Set([...marks.values()].map(p => JSON.stringify([p.x, p.y, p.z]))).size, 9)
  assert.ok(marks.get('Left bank').x < marks.get('Pool').x && marks.get('Pool').x < marks.get('Right bank').x)
  assert.ok(marks.get('Skim').y < marks.get('Spray').y && marks.get('Spray').y < marks.get('High mist').y)
  assert.ok(marks.get('Bend').distance > 0 && marks.get('Bend').distance < marks.get('Source').distance)
  assert.equal(m.placeSpheres(s, 'Auto').patch.riverEnabled, undefined)
  assert.equal(s.orbCount, 0)
  assert.equal(s.orbRide, .5)
})

test('the search reroutes around walls, leaves room for a full orbit and fails safely without space', () => {
  const s = { ...m.defaults, orbCount: 1, ...m.motions.Orbit }
  const flat = new m.Terrain(new Float32Array(), 0)
  const { patch } = m.placeSpheres(s, 'Pool', flat)
  const rock = { left: patch.orbX - .1, right: patch.orbX + .1, z: patch.orbZ, deep: .1, top: 4 }
  flat.rocks = [rock]
  const around = m.placeSpheres(s, 'Pool', flat)
  assert.notDeepEqual(around.patch, patch)
  assert.ok(around.patch.orbY > rock.top || Math.abs(around.patch.orbZ - rock.z) > s.orbRadius)
  flat.rocks = []
  flat.solid = new Uint8Array(flat.heights.length)
  flat.solid[flat.cell(patch.orbX + .38, patch.orbZ + .16)] = 1
  assert.notDeepEqual(m.placeSpheres(s, 'Pool', flat)?.patch, patch)
  flat.solid.fill(1)
  assert.equal(m.placeSpheres(s, 'Auto', flat), undefined)
  flat.solid.fill(0)
  flat.heights.fill(20)
  assert.equal(m.placeSpheres(s, 'Pool', flat), undefined)
  flat.heights.fill(2)
  const field = new m.SuspendedField()
  const pool = { ...s, ...m.placeSpheres(s, 'Skim', flat).patch }
  for (let step = 0; step < 100; step++) {
    field.update(pool, step / 10)
    assert.ok(field.data[m.headerLength + 1] - field.data[m.headerLength + 4] > 2)
  }
})

test('Auto keeps the center on screen in both a close-up and a shot facing away from the pool', async () => {
  const { m: scenes } = await import('./gpu-commands.mjs')
  for (const name of ['Hidden Sanctuary', 'Inside the Plume', 'Cold Flow', 'Northern Lights in Bloom', 'The Five-Second Rule']) {
    const source = regressionScene(scenes, name), terrain = scenes.landscapes.read(source).terrain
    const s = { ...source, orbCount: 1, orbLead: 1, orbRadius: .82, orbStretch: 1, orbSatellites: 0, ...m.motions.Float }
    for (const aspect of [1.6, 390 / 844]) {
      const shot = m.openingShot(source, terrain, aspect), result = m.placeSpheres(s, 'Auto', terrain, shot)
      assert.ok(result, name)
      const a = m.sphereAnchor({ ...s, ...result.patch }), p = m.inPicture(shot, [a.x, a.y, a.z])
      assert.ok(p.ahead && Math.max(Math.abs(p.x), Math.abs(p.y)) < .98, name)
      assert.ok(a.y > terrain.at(a.x, a.z), name)
      assert.equal(result.patch.riverEnabled, undefined)
    }
  }
})

test('a first sphere can fit a macro shot without resizing an existing group', async () => {
  const { m: scenes } = await import('./gpu-commands.mjs')
  for (const name of ['Hemp Garden', 'A Pocket of Air', 'Liquid Negative', 'Soft Landing', 'One Thousandth of a Second']) {
    const source = scenes.preset(scenes.presets.findIndex(p => p.name === name))
    const terrain = scenes.landscapes.read(source).terrain, shot = m.openingShot(source, terrain, 390 / 844)
    const place = m.placeSpheres(source, 'Auto', terrain, shot)
    assert.ok(place, name)
    if (source.orbCount) {
      assert.equal(place.patch.orbRadius, undefined)
      assert.equal(place.patch.orbCount, undefined)
      assert.equal(place.patch.orbDrift, undefined)
    } else {
      assert.equal(place.patch.orbCount, 1)
      assert.ok(place.patch.orbRadius >= m.controls.orbRadius[1] && place.patch.orbRadius < source.orbRadius, name)
      assert.equal(place.cropped, false)
      const existing = m.placeSpheres({ ...source, orbCount: 1 }, 'Auto', terrain, shot)
      assert.equal(existing?.patch.orbRadius, undefined)
    }
  }
})

function checkMotionInShot(scene, shot, name, steps) {
  const field = new m.SuspendedField()
  for (let i = 0; i < steps; i++) {
    field.update(scene, i * .773, true)
    assert.ok(field.count > 0)
    for (let j = 0; j < field.count; j++) {
      const k = m.headerLength + j * m.sphereStride
      const [x, y, z, r, h] = field.data.subarray(k, k + 5)
      for (const [u, v, w] of [[r, 0, 0], [-r, 0, 0], [0, h, 0], [0, -h, 0], [0, 0, r], [0, 0, -r]]) {
        const p = m.inPicture(shot, [x + u, y + v, z + w])
        assert.ok(p.ahead && Math.max(Math.abs(p.x), Math.abs(p.y)) < 1, `${name} at sample ${i}`)
      }
    }
  }
}

test('a first sphere stays in the phone shot looking obliquely at the river as it drifts', async () => {
  const { m: scenes } = await import('./gpu-commands.mjs')
  const s = scenes.preset(scenes.presets.findIndex(p => p.name === 'The River Practices Its Loops'))
  const terrain = scenes.landscapes.read(s).terrain, shot = m.openingShot(s, terrain, 390 / 844)
  const auto = m.placeSpheres(s, 'Auto', terrain, shot)
  assert.ok(auto && !auto.cropped)
  checkMotionInShot({ ...s, ...auto.patch }, shot, 'River drift', 60)
})

test('switching to Tumble in a phone close-up can fit without losing its motion', async () => {
  const { m: scenes } = await import('./gpu-commands.mjs')
  const s = scenes.preset(scenes.presets.findIndex(p => p.name === 'A Pocket of Air'))
  const terrain = scenes.landscapes.read(s).terrain, shot = m.openingShot(s, terrain, 390 / 844)
  const start = m.placeSpheres(s, 'Auto', terrain, shot)
  const path = { ...s, ...start.patch, ...m.motions.Tumble }
  const fit = m.fitSpheres(path, terrain, shot)
  assert.ok(fit && !fit.cropped)
  const scene = { ...path, ...fit.patch }
  for (const key of ['orbWidth', 'orbHeight', 'orbDepth']) assert.ok(scene[key] > 0 && scene[key] < path[key])
  assert.equal(scene.orbDrift, 0)
  assert.equal(scene.orbOrbit, path.orbOrbit)
  checkMotionInShot(scene, shot, 'Fitted Tumble', 60)
})

test('Fit group keeps whole orbits and satellites in tight shots without editing the camera or finish', async () => {
  const { m: scenes } = await import('./gpu-commands.mjs')
  for (const name of ['Catchment', 'Nickel Orchard', 'Twelve Places at Midnight', 'One Thousandth of a Second', 'Five by Five']) {
    const s = scenes.preset(scenes.presets.findIndex(p => p.name === name))
    const terrain = scenes.landscapes.read(s).terrain
    for (const aspect of [1.6, 390 / 844]) {
      const shot = m.openingShot(s, terrain, aspect), before = shot.vp.toArray()
      const auto = m.placeSpheres(s, 'Auto', terrain, shot)
      assert.equal(auto.patch.orbRadius, undefined)
      const fit = m.fitSpheres({ ...s, ...auto.patch }, terrain, shot)
      assert.ok(fit && !fit.cropped && !fit.outside, name)
      assert.deepEqual(shot.vp.toArray(), before)
      const scene = { ...s, ...auto.patch, ...fit.patch }
      for (const key of ['orbRadius', 'orbWidth', 'orbHeight', 'orbDepth', 'orbDrift']) {
        assert.ok(scene[key] >= m.controls[key][1] && scene[key] <= s[key], key)
      }
      for (const key of ['orbCount', 'orbSatellites', 'orbRibbons', 'orbOrbit', 'orbMirror', 'orbHue', 'orbDrip', 'riverEnabled'])
        assert.equal(scene[key], s[key], key)
      checkMotionInShot(scene, shot, name, 24)
    }
  }
  const closed = new m.Terrain(new Float32Array(), 0)
  closed.solid = new Uint8Array(closed.heights.length).fill(1)
  assert.equal(m.fitSpheres({ ...m.defaults, orbCount: 2 }, closed), undefined)
  assert.equal(m.fitSpheres({ ...m.defaults, orbCount: 0 }), undefined)
})

test('each path moves one sphere, each program stays in range and Still stops every path', () => {
  const field = new m.SuspendedField()
  for (const [name, patch] of Object.entries({ ...m.motions, ...m.flows })) {
    for (const [key, value] of Object.entries(patch)) {
      assert.ok(!m.positions.has(key), key)
      const [, min, max, step] = m.controls[key]
      assert.ok(value >= min && value <= max && Math.abs(value / step - Math.round(value / step)) < 1e-5, key)
      assert.equal(key.startsWith('orbDrip'), name in m.flows)
    }
  }
  const paths = new Set()
  for (const [name, patch] of Object.entries(m.motions)) {
    const s = { ...m.defaults, orbCount: 1, ...m.motions.Tumble, ...patch }
    const at = time => {
      field.update(s, time)
      return [...field.data.slice(m.headerLength, m.headerLength + 5)]
    }
    const first = at(0), second = at(1)
    assert.equal(first.some((v, i) => Math.abs(v - second[i]) > .01), name !== 'Still', name)
    paths.add(JSON.stringify([first, second]))
    Object.assign(s, m.motions.Still)
    assert.deepEqual(at(0), at(2), name)
  }
  assert.equal(paths.size, 9)
})

test('the sleeve uses each real attachment, thread profile and small bead, including on ribbons', () => {
  const field = new m.SuspendedField(), sleeve = new m.SleeveForms(), frame = { x: 320, y: 240, scale: 100 }
  const close = (x, y) => assert.ok(Math.abs(x - y) < .0001, x + ' vs ' + y)
  for (const [name, patch] of Object.entries(m.flows)) for (const orbRibbons of [0, 1]) {
    const s = { ...m.defaults, ...patch, orbRibbons, orbCount: 1 }
    let seen = 0
    for (let i = 0; i < 32; i++) {
      field.update(s, i / 8)
      field.appendBeads(s, s.orbDrip * i / 8, [], 0)
      const rows = sleeve.arrange(field, s, 0, frame)
      assert.equal(rows.forms, 1)
      assert.equal(rows.drops, field.count)
      assert.equal(sleeve.forms[6], orbRibbons ? 2 : field.hung ? 1 : 0)
      for (let j = 0; j < field.hung; j++) {
        const d = field.data, neck = m.neckStart + j * m.neckStride
        const b = m.headerLength + (j + 1) * m.sphereStride, row = (j + 1) * 20
        assert.equal(sleeve.drops[row + 14], 1)
        close(sleeve.drops[row + 8], (d[neck + 1] - d[b + 1]) * frame.scale)
        for (let k = 0; k < 4; k++) {
          close(sleeve.drops[row + 9 + k], d[neck + 3 + k] * frame.scale)
          close(sleeve.drops[row + 16 + k], d[neck + 8 + k] * (k % 2 ? frame.scale : 1))
        }
        seen++
      }
    }
    assert.equal(seen > 0, name !== 'Off')
  }
})

test('a thread stays with its own host when a closer sphere or a flying bead passes', () => {
  const s = { ...m.defaults, orbCount: 3, orbRibbons: 1, ...m.flows.Threads, orbMerge: 0 }
  const field = new m.SuspendedField(), sleeve = new m.SleeveForms()
  field.update(s, 0)
  field.appendBeads(s, 2.5, [], 0)
  const d = field.data, k = m.headerLength, step = m.sphereStride
  assert.equal(field.hung, 3)
  for (let j = 0; j < field.hung; j++) {
    const n = m.neckStart + j * m.neckStride
    // Put each bead exactly under a different host. The simulated tag wins.
    const i = d[n + 7], q = k + ((i + 1) % 3) * step, b = k + (3 + j) * step
    d[b] = d[q]
    d[b + 2] = d[q + 2]
    d[n + 3] = .01 * (i + 1)
  }
  d.set([s.orbX, s.orbY - 3, s.orbZ, .06, .07, 0, 0, .06], k + field.count++ * step)
  const count = sleeve.arrange(field, s, 0, { x: 0, y: 0, scale: 100 })
  assert.equal(count.forms, 4)
  let attached = 0
  for (let i = 0; i < count.forms; i++) {
    const group = i * 8, start = sleeve.forms[group + 4] * 20
    if (sleeve.forms[group + 5] === 1) {
      assert.equal(sleeve.drops[start + 14], 0)
      continue
    }
    const host = Math.round(sleeve.drops[start + 20 + 9]) - 1
    assert.ok(Math.abs(sleeve.drops[start] - (d[k + host * step] - s.orbX) * 100) < .001)
    attached++
  }
  assert.equal(attached, 3)
})

test('the sleeve leaves room for its controls', () => {
  for (const [width, height] of sizes) {
    const at = m.sleeve(width, height)
    assert.ok(at.spine + at.side < width - 20, `${width}`)
    if (at.phone) {
      const left = at.gridLeft - at.spine, right = width - at.gridLeft - at.side
      assert.ok(Math.abs(left - right) <= 1 && Math.min(left, right) >= 11)
    }
    assert.ok(height - at.side >= (at.phone ? 240 : 256), `${width} ${height}`)
  }
})

test('every orb is in full on the sleeve, wherever the group is and whatever its shape', () => {
  const field = new m.SuspendedField()
  const groups = [
    {}, { orbCount: 1 }, { orbCount: 1, orbRadius: 3.6 }, { orbCount: 12, orbSatellites: 24 }, { orbX: -12, orbY: 12 },
    { orbCount: 4, orbStretch: 2.5, orbSpread: .1 }, { orbCount: 7, orbLead: 0, orbSeed: 88, orbDrift: 1, orbPulse: .3 },
    { orbAnchor: 1 }, { orbAnchor: 2, riverEnabled: true, orbAlong: 7 }, { orbCount: 5, orbOrbit: .2 },
  ]
  for (const patch of groups) for (const [width, height] of sizes) for (const time of [0, 9.3, 41]) {
    const s = { ...m.defaults, orbCount: 5, orbElastic: 0, ...patch }, at = m.sleeve(width, height), frame = m.frameOf(s, at, time)
    field.update(s, time, true)
    for (let i = 0; i < s.orbCount; i++) {
      const { x, y, r, h } = m.spotOf(field, i, s, 0, frame), say = `${JSON.stringify(patch)} ${width} at ${time}: ${[x, y, r, h].map(Math.round)}`
      assert.ok(x - r > at.spine && x + r < width && y - h > 0 && y + h < at.side, say)
    }
  }
})

test('the frame rests while the orbs drift, and eases to a new group without overshoot', () => {
  const at = m.sleeve(640, 756), s = { ...m.defaults, orbCount: 5, orbOrbit: 0, orbDrift: 1, orbPulse: .3, orbElastic: .5 }
  assert.deepEqual(m.frameOf(s, at, 0), m.frameOf(s, at, 17))
  const to = m.frameOf({ ...s, orbCount: 1 }, at)
  let frame = m.frameOf(s, at), looks = 0
  for (; frame !== to && looks < 200; looks++) {
    const next = m.ease(frame, to, -Math.expm1(-.033 / .28))
    for (const key of ['x', 'y', 'scale']) assert.ok(Math.abs(to[key] - next[key]) <= Math.abs(to[key] - frame[key]))
    frame = next
  }
  assert.ok(looks > 20 && looks < 90, `${looks} looks`)
})

test('long drops stay on the sleeve until release across every arrangement and drip program', () => {
  const field = new m.SuspendedField()
  for (const [width, height] of [[640, 756], [640, 572], [374, 640], [304, 560]]) {
    const at = m.sleeve(width, height)
    for (const [name, recipe] of Object.entries(m.sphereRecipes)) {
      for (const [flow, patch] of Object.entries(m.flows)) {
        if (!patch.orbDrip || !recipe.orbCount) continue
        const s = { ...m.defaults, ...recipe, ...patch }
        let seen = 0
        for (let i = 0; i < 36; i++) {
          const time = i * .83, frame = m.frameOf(s, at, time)
          field.update(s, time)
          field.appendBeads(s, i * .171 + .239, [], 0)
          for (let j = 0; j < field.hung; j++) {
            const { x, y, r, h } = m.spotOf(field, field.forms + j, s, 0, frame)
            assert.ok(x - r > at.spine && x + r < width && y + h < at.side, `${name} · ${flow} on ${width}×${height} at ${time}`)
            seen++
          }
        }
        assert.ok(seen > 0, `${name} · ${flow}`)
      }
    }
  }
})

test('the sleeve reflects the selected bank and recenters after another shot', () => {
  for (const [width, height] of sizes) {
    const at = m.sleeve(width, height), s = { ...m.defaults, orbCount: 1, orbRadius: .5 }
    const frame = name => m.frameOf({ ...s, ...m.placeSpheres(s, name).patch }, at)
    assert.ok(frame('Left bank').x < frame('Right bank').x)
    assert.deepEqual(frame('Pool'), frame('Auto'))
  }
})

test('stops keep off the orbs where there is room, and stay put while the orbs drift', () => {
  const seats = new m.StopSeats(), room = { left: 58, right: 640, bottom: 484, inset: 18, gap: 15 }, card = { width: 173, height: 46 }
  const orb = { x: 340, y: 230, r: 90, h: 90 }, neighbour = { x: 240, y: 330, r: 60, h: 60 }
  const seat = shift => seats.seat('centre', { ...orb, x: orb.x + shift }, [{ ...orb, x: orb.x + shift }, neighbour], [], room, card, {})
  const first = seat(0), box = m.cardAt(first.x, first.y, first.lean, card)
  for (const { x, y, r } of [orb, neighbour]) {
    assert.ok(Math.hypot(first.x - x, first.y - y) > r)
    assert.ok(Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y) > r)
  }
  for (let shift = 1; shift < 8; shift++) {
    const next = seat(shift)
    assert.equal(next.lean, first.lean)
    assert.ok(Math.abs(next.x - first.x - shift) < 1e-9)
  }
})

test('size readings measure actual spans in metres and include thin spike tips', () => {
  const field = new m.SuspendedField()
  const s = { ...m.defaults, orbCount: 1, orbRadius: 1, orbX: 2, orbY: 5, orbZ: -1,
    orbStretch: 1, orbBandWidth: .3, orbBandTilt: 0, orbBandYaw: 0, orbBandTurn: 0,
    orbDrift: 0, orbElastic: 0, orbPulse: 0, orbLead: 1, orbOrbit: 0 }
  field.update(s, 0)
  assert.deepEqual(m.measureForm(field, 0).centre, [2, 5, -1])
  assert.deepEqual(m.measureForm(field, 0).size, [2, 2, 2])
  field.update({ ...s, ...m.shapes(s).Torus }, 0)
  const [width, height] = m.measureForm(field, 0).size
  assert.ok(Math.abs(width - 2) < .01)
  assert.ok(Math.abs(height - .6) < .01)
  field.update({ ...s, ...m.shapes(s).Spikes, orbSpikeCount: 14 }, 0)
  const spikes = m.measureForm(field, 0)
  assert.ok(Math.abs(spikes.size[0] - 4) < .001)
  assert.ok(Math.abs(spikes.size[1] - 2 * Math.sqrt(3)) < .001)
})
