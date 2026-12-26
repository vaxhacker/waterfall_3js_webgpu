import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { globalsLength, m, setup } from './gpu-commands.mjs'

const candy = m.preset(m.presets.findIndex((p) => p.name === 'Ribbon Candy, Still Warm'))
const run = (s, seconds) => {
  const sim = new m.Simulation()
  for (let i = 0; i < seconds / m.STEP; i++) sim.tick(s)
  return sim
}
const list = (data, from) => {
  const eddies = [], n = m.dyeEddyStride
  for (let i = from + n; i < from + m.dyeEddyList && data[i + 2]; i += n) eddies.push([...data.subarray(i, i + 6)])
  return { box: data.subarray(from, from + 4), eddies }
}
const read = (s, sim, active) => {
  const data = m.dyeEddies(s, sim.dye, sim.transit, sim.time, active)
  return { pool: list(data, 0), splash: list(data, m.dyeEddyList), data }
}

test('landing eddies are off unless a scene asks for them', () => {
  const s = { ...candy, dyeCurls: 0 }
  const sim = run(s, 4)
  assert.equal(m.defaults.dyeCurls, 0)
  assert.ok(read(s, sim).data.every((x) => x === 0))
  assert.ok(read(candy, sim, false).data.every((x) => x === 0))
  assert.ok(read({ ...candy, dyeEnabled: false }, sim).data.every((x) => x === 0))
})

test('Candy keeps the three moving feeds in separate bands through the fall', () => {
  const sim = new m.Simulation()
  const tracks = [[], [], []]
  for (let i = 0; i < 4 * candy.dyePeriod / m.STEP; i++) {
    sim.tick(m.modulate(candy, i * m.STEP))
    if (i % 5) continue
    for (const row of sim.dye.rows) {
      for (const [lane, point] of row.points.entries()) {
        if (point.stage !== 0 || point.z <= .9) continue
        tracks[lane].push(point.x)
        if (lane !== 1) {
          const side = lane === 0 ? -.405 : .401
          const distance = Math.abs(point.x - side) * m.stationWidth(candy, 0)
          assert.ok(distance < row.radius, 'the outside cord stays dyed through the turn')
        }
      }
    }
  }
  for (const band of tracks) {
    assert.ok(band.length > 0)
    assert.ok(Math.max(...band) - Math.min(...band) > .01, 'the feed still swings')
  }
  assert.ok(Math.max(...tracks[0]) < Math.min(...tracks[1]), 'pink stays left of white')
  assert.ok(Math.max(...tracks[1]) < Math.min(...tracks[2]), 'blue stays right of white')
})

test('the candy pool and its splash hold many eddies that turn both ways inside their bounds', () => {
  const { pool, splash } = read(candy, run(candy, 8))
  assert.ok(pool.eddies.length > 80, `${pool.eddies.length} in the pool`)
  assert.ok(splash.eddies.length > 120, `${splash.eddies.length} at the splash`)
  assert.ok(pool.eddies.some((e) => e[4] > 1.3), 'some are folds')
  for (const { box, eddies } of [pool, splash]) {
    assert.ok(eddies.length <= m.dyeEddyLimit)
    assert.ok(eddies.some((e) => e[3] > 1) && eddies.some((e) => e[3] < -1))
    for (const [x, z, round, turn, stretch] of eddies) {
      const radius = round * stretch
      assert.ok(radius >= 0.005 && radius < 0.65, `radius ${radius}`)
      assert.ok(Math.abs(turn) < 9)
      assert.ok(x - radius > box[0] - 1e-3 && x + radius < box[2] + 1e-3)
      assert.ok(z - radius > box[1] - 1e-3 && z + radius < box[3] + 1e-3)
    }
  }
})

test('eddies drift and wind up without a jump, and a held or restored print keeps them', () => {
  const sim = run(candy, 8)
  let before = read(candy, sim)
  for (let n = 0; n < 60; n++) {
    sim.tick(candy)
    const now = read(candy, sim)
    for (const key of ['pool', 'splash']) for (const e of now[key].eddies) {
      // An eddy is new when it lands. Everything wound up has to come from somewhere.
      // The farthest ones open and close by size, too small to see.
      if (Math.abs(e[3]) < 1.6 || e[2] < 0.03) continue
      const near = Math.min(...before[key].eddies.map((b) => Math.hypot(b[0] - e[0], b[1] - e[1]) + 0.05 * Math.abs(b[3] - e[3])))
      assert.ok(near < 0.09, `${key} jump of ${near}`)
    }
    before = now
  }
  const copy = new m.DyeFlow()
  copy.restore(sim.dye.snapshot())
  assert.deepEqual(m.dyeEddies(candy, copy, sim.transit, sim.time), read(candy, sim).data)
})

test('a held print keeps its eddies still while the water, the cords and the clock go on', () => {
  const sim = run(candy, 8), held = { ...candy, dyeHold: true }
  const before = read(candy, sim).data
  const cycles = sim.transit.cycles
  for (let n = 0; n < 1 / m.STEP; n++) sim.tick(held)
  assert.ok(sim.transit.cycles > cycles + 0.2, 'the cords kept swinging')
  assert.deepEqual(read(held, sim).data, before)
  // The cords themselves may change. Only new dye follows them.
  assert.deepEqual(read({ ...held, syrupFold: 0.4, syrupWidth: 3, dyeFoot: 20 }, sim).data, before)

  const opened = new m.Simulation()
  const json = m.sceneJSON(held, new m.CameraRig(), sim, 0)
  const { settings } = m.restoreScene(json, new m.CameraRig(), opened)
  for (let n = 0; n < 30; n++) opened.tick(settings)
  assert.deepEqual(read(settings, opened).data, before)
  const copy = new m.DyeFlow()
  copy.copy(sim.dye)
  copy.wash()
  copy.undoWash()
  assert.deepEqual(m.dyeEddies(held, copy, opened.transit, opened.time), before)

  const saved = sim.dye.snapshot()
  assert.throws(() => m.readDye({ ...saved, landing: 'AAAA' }))
  assert.throws(() => m.readDye({ ...saved, landing: btoa('\x00\x00\xc0\x7f'.repeat(9)) }), 'not a number')
  assert.equal(m.readDye({ ...saved, landing: undefined }).landing, undefined)
})

test('a drawn frame uploads both lists and their maps below the pigment, and clears them when they go off', () => {
  const { renderer, output, sim, device, rig, maps, s } = setup(candy)
  const uploads = [], copies = []
  const write = device.queue.writeBuffer, encode = device.createCommandEncoder
  device.queue.writeBuffer = (buffer, start, data, ...rest) => {
    if (buffer.label === 'Dye eddies') uploads.push(data.slice())
    write(buffer, start, data, ...rest)
  }
  device.createCommandEncoder = () => {
    const cmd = encode(), copy = cmd.copyBufferToTexture
    cmd.copyBufferToTexture = (from, to, size) => {
      if (from.buffer.label === 'Dye eddies') copies.push({ from, to, size })
      copy(from, to, size)
    }
    return cmd
  }
  try {
    for (let i = 0; i < 60; i++) sim.tick(s)
    renderer.render(output, rig, sim, s, 0)
    assert.equal(uploads.length, 1)
    const [{ from, to, size }] = copies, half = uploads[0]
    assert.equal(size[1] * from.bytesPerRow, half.byteLength)
    assert.equal(to.origin[1] + size[1], to.texture.height, 'the last rows of the atlas')
    const at = (row, texel, k) => m.halfToFloat(half[(from.bytesPerRow / 2) * row + 4 * texel + k])
    const { pool, splash } = read(s, sim)
    for (const [row, { box, eddies }] of [[0, pool], [size[1] / 2, splash]]) {
      assert.ok(eddies.length > 20)
      assert.ok(Math.abs(at(row, 0, 0) - box[0]) < 0.01 && Math.abs(at(row + 1, 0, 0) - s.dyeCrisp / 100) < 1e-3)
      assert.ok(Math.abs(at(row + 1, 0, 1) - s.dyeCurls / 100) < 1e-3)
      for (const [i, [x, z, radius, turn, stretch, axis]] of eddies.entries()) {
        const got = [at(row, i + 1, 0) + at(row + 1, i + 1, 2), at(row, i + 1, 1) + at(row + 1, i + 1, 3),
          at(row, i + 1, 2), at(row, i + 1, 3), at(row + 1, i + 1, 0), at(row + 1, i + 1, 1)]
        for (const [k, want] of [x, z, radius * stretch, turn, stretch, axis].entries())
          assert.ok(Math.abs(got[k] - want) < 0.005, `${k} of eddy ${i}: ${got[k]} for ${want}`)
      }
      let named = 0
      for (let cell = 0; cell < size[0]; cell++) named += at(row + 2, cell, 0) !== 0
      assert.ok(named > 20, 'the map names eddies')
    }
    renderer.render(output, rig, sim, { ...s, dyeCurls: 0, dyeCrisp: 0 }, 0)
    assert.equal(uploads.length, 2)
    assert.ok(uploads[1].every((x) => x === 0))
    renderer.render(output, rig, sim, { ...s, dyeCurls: 0, dyeCrisp: 0 }, 0)
    assert.equal(uploads.length, 2, 'nothing more to send while they are off')
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('each eddy slider does what it says', () => {
  const sim = run(candy, 8)
  // Compare against fixed values, so that the scene stays free to change.
  const base = { dyeSplash: 70, dyeSplashSize: 0.06, dyeThrow: 0.2, dyeSplashReach: 1.7, dyePairs: 60, dyeCurlCount: 44,
    dyeCurlSize: 1, dyeCurlReach: 12, dyeCurlTurns: 1, dyeCurlStart: 1, dyeFolds: 50 }
  const look = (patch) => read({ ...candy, ...base, ...patch }, sim)
  const mean = (list, k) => list.eddies.reduce((sum, e) => sum + Math.abs(e[k]), 0) / list.eddies.length
  const usual = look({})
  assert.equal(look({ dyeSplash: 0 }).splash.eddies.length, 0)
  assert.equal(look({ dyeCurlCount: 0 }).pool.eddies.length, 0)
  assert.ok(mean(look({ dyeSplashSize: 0.12 }).splash, 2) > 1.5 * mean(usual.splash, 2))
  assert.ok(mean(look({ dyeCurlSize: 2 }).pool, 2) > 1.5 * mean(usual.pool, 2))
  assert.ok(look({ dyeSplashReach: 0.6 }).splash.eddies.length < usual.splash.eddies.length)
  assert.ok(look({ dyeCurlReach: 3 }).pool.eddies.length < usual.pool.eddies.length)
  const wide = ({ box }) => box[2] - box[0]
  assert.ok(wide(look({ dyeThrow: 1 }).splash) > wide(look({ dyeThrow: 0 }).splash) + 0.3)
  assert.ok(Math.abs(mean(look({ dyeCurlTurns: 2 }).pool, 3) / mean(usual.pool, 3) - 2) < 0.1)
  assert.ok(mean(look({ dyeCurlStart: 4 }).splash, 3) < mean(usual.splash, 3))
  assert.ok(look({ dyeFolds: 0 }).pool.eddies.every((e) => e[4] < 1.2))
  assert.notDeepEqual(look({ dyePairs: 0 }).data, usual.data)
})

test('dye lands where the swinging cords touch, only when asked', () => {
  const sim = run(candy, 8)
  const at = (patch, u) => m.dyeCurrent({ ...candy, ...patch }, sim.transit, sim.time).touch(u)
  const still = at({ dyeFoot: 0 }, 0.2), swung = at({}, 0.2)
  assert.deepEqual(still, m.dyeCurrent(candy, sim.transit, sim.time).land(0.2))
  const away = Math.hypot(swung.x - still.x, swung.z - still.z)
  assert.ok(away > 0.02 && away < 0.5, `${away} m`)
  assert.deepEqual(at({ ...m.withLiquid('Water') }, 0.2), at({ ...m.withLiquid('Water'), dyeFoot: 0 }, 0.2))
})

test('the roll axes follow the landed ribbon and mixing relaxes both sizes of curl', () => {
  const sim = new m.Simulation()
  sim.dye.landing = Float32Array.of(-1, 0, 1, 0, 0, 0, 0, 0, 0)
  const points = [-.3, 0, .3].map(x => ({ x, z: .4, stage: 1 }))
  sim.dye.rows.push({ radius: .25, dose: 1, mark: .33, points, landed: true, joined: true })
  const s = { ...candy, dyeCurlCount: 100, dyeSplash: 100, dyeMix: 0 }
  const straight = read(s, sim)
  const mixed = read({ ...s, dyeMix: 100 }, sim)
  points[2].z = .7
  const bent = read(s, sim)
  for (const key of ['pool', 'splash']) {
    assert.ok(straight[key].eddies.length > 0)
    assert.ok(straight[key].eddies.some((e, i) => Math.abs(bent[key].eddies[i][5] - e[5]) > .1))
    for (const [i, e] of straight[key].eddies.entries()) {
      assert.ok(Math.abs(mixed[key].eddies[i][3]) < Math.abs(e[3]))
    }
  }
})

test('tight rolls start at zero travel and follow the outer jets only while connected', () => {
  const sim = new m.Simulation()
  const s = { ...candy, dyeCurlCount: 0, dyePairs: 100, dyeSplash: 90, dyeSplashSize: .09 }
  sim.dye.landing = Float32Array.of(-.7, 0, .7, 0, 0, 0, 0, 0, 0)
  for (const stage of [1, 0]) {
    const points = [-.4, 0, .4].map(u => ({ stage, x: stage ? u * 1.4 : u, z: stage ? 0 : .98 }))
    sim.dye.rows.push({ radius: .2, dose: 1, mark: .3, points, landed: !!stage, joined: true })
  }
  const { data, splash } = read(s, sim)
  const close = (x, z) => {
    const hits = splash.eddies.filter(e => Math.hypot(e[0] - x, e[1] - z) < .22 && e[2] < .16)
    assert.ok(hits.some(e => e[3] > 3) && hits.some(e => e[3] < -3))
  }
  for (const from of [0, m.dyeEddyList]) {
    const [x, z, lane, width] = data.subarray(from + 4, from + 8)
    assert.ok(Math.abs(x) > .7 && Math.abs(lane) > .39 && width > .2)
    close(x, z)
  }
  const main = read({ ...s, sideJets: 0 }, sim)
  assert.ok(main.splash.eddies.length >= 2 && main.splash.eddies.length < splash.eddies.length)
  assert.ok(main.splash.eddies.every(e => Math.abs(e[1]) < .12 && Math.abs(e[3]) > 3))
  sim.dye.rows[1].joined = false
  assert.ok(read(s, sim).data.every(x => !x))
})

test('the last piece of a folded cord shrinks into the pool without flashing a full dot', () => {
  const flow = new m.DyeFlow()
  for (const stage of [1, 0, 1]) {
    const points = [-.2, 0, .2].map(x => ({ x, z: stage ? 0 : .999, stage }))
    flow.rows.push({ radius: .5, dose: 1, mark: 0, points, landed: !!stage, joined: true })
  }
  const geometry = new m.DyeGeometry()
  const jet = () => {
    const n = geometry.fill(flow, candy, 384)
    return Array.from({ length: n }, (_, i) => geometry.data.slice(i * 16, i * 16 + 16)).filter(e => !e[11])
  }
  const tips = jet()
  assert.deepEqual(tips.map(e => e[10]), [0, 1, 2])
  assert.ok(tips.every(e => e[3] > e[1] && e[3] - e[1] < .01))
  for (const point of flow.rows[1].points) point.z = 1
  assert.equal(jet().length, 0, 'zero length would draw a large cap')
  flow.rows[1].joined = flow.rows[2].joined = false
  assert.equal(jet().length, 3, 'a real isolated pulse still has its dots')
})

test('the contact stroke only bridges a connected, nearby handoff in a stored print', () => {
  const flow = new m.DyeFlow()
  flow.landing = Float32Array.of(-1, 0, 1, 0, 0, 0, 0, 0, 0)
  for (const [stage, z] of [[1, .4], [1, .15], [0, .98], [0, .84]]) {
    const points = [-.2, 0, .2].map(x => ({ x: stage ? 2 * x : x, z, stage }))
    flow.rows.push({ radius: .3, dose: 1, mark: 0, points, landed: !!stage, joined: true })
  }
  const geometry = new m.DyeGeometry()
  const pool = (s = candy) => {
    const n = geometry.fill(flow, s, 384)
    return Array.from({ length: n }, (_, k) => geometry.data.slice(16 * k, 16 * k + 16)).filter(e => e[11])
  }
  assert.equal(pool({ ...candy, dyeCurls: 0 }).length, 3)
  const strokes = pool()
  assert.equal(strokes.length, 6)
  assert.ok(strokes.filter(e => e[3] < 0).every(e => Math.abs(e[3] + .12) < 1e-5))
  flow.rows[2].joined = false
  assert.equal(pool().length, 3)
  flow.rows[2].joined = true
  flow.landing[1] = flow.landing[3] = 2
  assert.equal(pool().length, 3)
})

test('the map of each list names every eddy that reaches a place, in order', () => {
  const { data } = read({ ...candy, dyeSplash: 100, dyeCurlCount: 100, dyeSplashSize: 0.15 }, run(candy, 8))
  const n = m.dyeGridSide, depth = m.dyeGridDepth
  let named = 0, all = 0
  for (const from of [0, m.dyeEddyList]) {
    const { box, eddies } = list(data, from)
    const map = m.dyeGrid(data, from, box, new Float32Array(depth * n * n))
    for (let k = 0; k < 4000; k++) {
      const x = box[0] + (box[2] - box[0]) * ((k * 0.754877) % 1), z = box[1] + (box[3] - box[1]) * ((k * 0.569840) % 1)
      const cell = Math.floor(n * (z - box[1]) / (box[3] - box[1])) * n + Math.floor(n * (x - box[0]) / (box[2] - box[0]))
      const names = [...map.subarray(depth * cell, depth * (cell + 1))].filter(Boolean)
      all += eddies.length
      named += names[0] < 0 ? eddies.length : names.length
      if (names[0] < 0) continue
      assert.deepEqual(names, names.toSorted((a, b) => a - b))
      for (const [i, e] of eddies.entries())
        if (Math.hypot(x - e[0], z - e[1]) < e[2] * e[4]) assert.ok(names.includes(i + 1))
    }
  }
  assert.ok(named < all / 8, `a pixel tries ${(named / 8000).toFixed(1)} of ${(all / 8000).toFixed(1)} eddies`)
})

test('the shader reads every eddy without growing the shared uniforms', () => {
  assert.ok(readFileSync('src/renderer/water/dye/dye.wgsl', 'utf8').includes(`i>${m.dyeEddyLimit}`))
  assert.ok(m.dyeEddyLimit + 4 < 256 && m.dyeGridSide ** 2 < 192 * 1.5, 'the rows fit the smallest atlas')
  assert.ok(globalsLength <= m.globalsRoom)
})
