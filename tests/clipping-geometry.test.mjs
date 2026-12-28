import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile, unlink } from 'node:fs/promises'
import { test } from 'node:test'
import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { concerns, geometry, lens, Stone, traceWater, placeSolids } from './clipping-geometry.mjs'

// Three adjacent wet lanes pass a slab bounded by z = 0 and z = -0.6.
// Leave padding at the end of each row, as in a GPU readback.
function section(path, kind = 'bank', level = 0, levels) {
  const cols = 3, stride = 5, rows = path.length
  const data = new Float32Array(rows * stride * 4)
  for (const [row, z] of path.entries()) {
    if (z == null) continue
    for (let lane = 0; lane < cols; lane++)
      data.set([lane / 8, 6 - row / 2, z, 1], 4 * (row * stride + lane))
  }
  const rock = new Stone(data)
  for (const z of [0, -0.6]) {
    const a = [-1, 0, z], b = [2, 0, z], c = [2, 8, z], d = [-1, 8, z]
    for (const tri of [[a, b, c], [a, c, d]]) {
      if (z < 0) tri.reverse()
      rock.add(...tri.flat(), kind)
    }
  }
  return traceWater(rock, { data, levels, cols, rows, stride, streams: 1 }, level, false)[0]
}

test('shallow rock contact, a spring starting inside the bank and a hidden stream stay clear', () => {
  const graze = section([0.5, 0.5, -0.03, -0.06, -0.06, -0.02])
  assert.equal(graze.contacts, 12)
  assert.equal(graze.buried, 0)
  assert.deepEqual(concerns(graze), [])
  assert.equal(section([-0.4, -0.4, -0.4, 0.5, 0.5]).buried, 0)
  assert.equal(section([0.4, 0.4, -0.7, -0.7, 0.3, 0.3]).buried, 0)
})

test('sustained crossings count each lane once and distinguish a return from a landing', () => {
  const crossing = section([0.4, 0.4, -0.5, -0.3, 0.5, 0.5, -0.4, -0.4, 0.5, 0.5])
  assert.equal(crossing.samples, 30)
  assert.equal(crossing.buried, 12)
  assert.equal(crossing.lanes, 3)
  assert.equal(crossing.reappear, 3)
  assert.equal(crossing.depth, 0.5)
  assert.deepEqual(crossing.where, [0, 5, -0.5])
  assert.deepEqual(concerns(crossing), ['reappears'])
  // A single deep rope can occupy less than 2% of a wide curtain.
  assert.deepEqual(concerns({ ...crossing, samples: 1000 }), ['reappears'])
  assert.deepEqual(concerns({ ...crossing, samples: 1000, depth: .2 }), [])
  const landing = [0.4, 0.4, -0.3, -0.3, -0.3]
  assert.deepEqual(concerns(section(landing)), ['buried'])
  assert.deepEqual(concerns(section(landing, 'boulder')), [])
  assert.deepEqual(concerns(section([...landing, 0.3, 0.3], 'boulder')), ['reappears'])
})

test('one displaced row, a dry interval and the pool surface cannot complete a crossing', () => {
  assert.equal(section([0.5, 0.5, -0.4, 0.2, 0.3]).buried, 0)
  assert.equal(section([0.5, 0.5, null, -0.4, -0.4, 0.2, 0.3]).buried, 0)
  assert.equal(section([0.5, 0.5, -0.4, -0.4, null, 0.2, 0.3]).reappear, 0)
  assert.equal(section([0.5, 0.5, -0.4, -0.4, 0.2, 0.3], 'bank', 3.5).reappear, 0)
})

test('the wet rows above a folded pool use their local waterline', () => {
  const path = [0.5, 0.5, -0.4, -0.4, 0.2, 0.3]
  const levels = new Float32Array(path.length * 5).fill(3)
  assert.equal(section(path, 'bank', 3.5, levels).reappear, 3)
  levels.fill(3.5, 5 * 5)
  assert.equal(section(path, 'bank', 3, levels).reappear, 0)
})

test('a sustained sideways turn near the landing can clear the rock entirely', () => {
  function curtain(path, { slide = false, height = 2, drop = .04, cols = 3 } = {}) {
    const rows = path.length, stride = 5, streams = 2
    const data = new Float32Array(4 * rows * stride * streams)
    for (let y = 0; y < rows * streams; y++) {
      const row = y % rows, offset = path[row]
      if (offset === null) continue
      for (let x = 0; x < cols; x++)
        data.set([x + offset, height - row * drop, 0, 1], 4 * (y * stride + x))
    }
    return traceWater(new Stone(data), { data, cols, rows, stride, streams }, 0, slide)
  }
  const hook = [0, 0, 0, .4, .8, .8]
  const [main, jet] = curtain(hook)
  assert.equal(main.buried, 0)
  assert.equal(main.bentLanes, 3)
  assert.equal(main.sideways, .8)
  assert.deepEqual(concerns(main), ['runs sideways'])
  assert.deepEqual(concerns(jet), [])
  assert.deepEqual(concerns({ ...main, bentLanes: 2, cols: 44 }), ['runs sideways'])
  assert.deepEqual(concerns({ ...main, bentLanes: 2, cols: 88 }), [])
  for (const options of [{ slide: true }, { height: 6 }, { height: .35 }, { drop: .3 }, { cols: 1 }])
    assert.deepEqual(concerns(curtain(hook, options)[0]), [])
  for (const path of [[0, 0, 0, null, .8, .8], [0, 0, 0, .8, 0, 0, 0, 0]])
    assert.equal(curtain(path)[0].bentLanes, 0)
})

function camera() {
  const eye = new PerspectiveCamera(80, 16 / 9, 0.25, 60)
  eye.coordinateSystem = WebGPUCoordinateSystem
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
  return eye
}

test('the near rectangle catches a cut at the corner without flagging foreground occlusion', () => {
  const eye = lens(camera())
  for (const [z, name] of [[-0.5, 'occluder'], [-0.09, 'too near'], [-0.25, 'corner'], [-0.26, 'beyond']])
    eye.check([0.32, 0.19, z, 0.42, 0.19, z, 0.32, 0.22, z], 0, 3, 6, name)
  assert.deepEqual([...eye.findings], ['corner'])
})

test('the near check respects dry gaps and separate side streams', () => {
  const view = camera()
  const land = { solidCount: 0, field: { draws: [] } }
  const rows = 2, cols = 2, streams = 2
  const data = new Float32Array(rows * cols * streams * 4)
  const check = () => geometry({}, land, {}, view, { data, cols, rows, stride: cols, streams }).near
  for (let row = 0; row < rows * streams; row++)
    for (let x = 0; x < cols; x++)
      data.set([x * 0.1, row * 0.03, row < rows ? -0.4 : -0.1, 1], 4 * (cols * row + x))
  assert.deepEqual(check(), [])
  const left = rows * cols * 4
  data[left + 2] = -0.4
  assert.deepEqual(check(), ['left'])
  data[left + 3] = 0
  assert.deepEqual(check(), [])
})

function triangle(part, z) {
  return [[0, 0], [0.1, 0], [0, 0.1]].flatMap(([x, y]) => [x, y, z, 0, 1, 0, part, 0])
}

test('the lens checks displaced triangles without altering the cache', async () => {
  const vertices = new Float32Array([
    ...triangle(5.9375, -0.25), ...triangle(4, -2), ...triangle(5.25, -3),
  ])
  const land = { vertices, solidCount: 9, field: { draws: [] } }
  const placed = await placeSolids({}, land, {}, v => v)
  const near = () => geometry({}, land, {}, camera(), undefined, placed).near
  assert.equal(placed.vertices.length, 72)
  assert.equal(placed.vertices[6], 5.9375)
  assert.equal(placed.vertices[54], 5.25)
  assert.deepEqual(near(), ['structure'])
  for (const i of [2, 10, 18]) placed.vertices[i] = -2
  assert.deepEqual(near(), [])
  for (const i of [50, 58, 66]) placed.vertices[i] = -0.25
  assert.deepEqual(near(), ['structure'])
  assert.equal(vertices[2], -0.25)
  assert.equal(vertices[50], -3)
  await assert.rejects(placeSolids({}, land, {}, v => v.slice(0, 12)), /placed vertices/)
})

test('the clipping probe reads ordinary, gorge and slide shaders with either struct spacing', async () => {
  const { deviceForAudit, m } = await import('./gpu-commands.mjs')
  const { clippingShader } = await import('./clipping-water.mjs')
  const { compactShader } = await import('../build/shader-text.mjs')
  const p = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  for (const pass of [p.curtain, p.falls('Curtain', 'courses', 'Real'), p.slideSheet(false)]) {
    const source = pass.vertex.module.code
    const slide = pass.vertex.entryPoint === 'slideVS'
    const read = text => compactShader(clippingShader(text, slide))
    const code = read(source)
    if (!slide) {
      assert.match(code, /fn courseSheet\(/)
      assert.match(code, /Ribbon\(localPool\(surface\),clip\(water\)/)
      assert.match(code, /Ribbon\(localPool\(sheet.p\),clip\(p\)/)
      if (pass !== p.curtain) assert.match(code, /courseSheet\(id,sheet%3u\)/)
    }
    assert.match(code, /@vertex fn auditVS\(/)
    assert.match(code, /@fragment fn auditFS\(/)
    assert.doesNotMatch(code, /@fragment fn (?:slide|falls)FS\(/)
    const spaced = source.replace(/struct (Ribbon|SlideWater)\s*\{/, 'struct $1  {')
    assert.equal(read(spaced) === code, true, pass.label)
  }
})

test('the Cinematic falls clear the Sanctuary bank, the First Snow ledge and the copper well', {
  skip: !process.env.CASCADE_DAWN,
}, async () => {
  const { m } = await import('./gpu-commands.mjs')
  const scenes = ['Hidden Sanctuary', 'First Snow', 'Where the Pennies Went']
  const indices = scenes.map(name => m.presets.findIndex(p => p.name === name))
  const tag = 'landings-' + process.pid
  const file = `.cache/clipping-${tag}.json`
  const run = spawnSync(process.execPath, [
    'tests/scene-clipping.mjs', '--indices=' + indices.join(','), '--frames=1,46,121',
    '--quality=Ultra', '--cinematic', '--strict', '--tag=' + tag,
  ], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.error?.message ?? run.stdout + run.stderr)
  const report = JSON.parse(await readFile(file, 'utf8'))
  assert.deepEqual(report.scenes.map(s => s.name), scenes)
  for (const { name, index, checks } of report.scenes) {
    const grid = m.sheetGrid({ ...m.preset(index), quality: 'Ultra' }, false, true)
    assert.equal(checks.length, 3)
    const source = name === 'Hidden Sanctuary' ? 'left' : 'curtain'
    for (const { frame, water } of checks) {
      const stream = water.find(w => w.source === source)
      const label = `${name} ${source} frame ${frame}`
      assert.ok(stream?.samples, label)
      assert.equal(stream.cols, grid, label)
      assert.equal(stream.buried, 0, label)
      assert.equal(stream.bentLanes, 0, label)
    }
  }
  await unlink(file)
})

test('the moving hull and wheel use their rendered position and scale', {
  skip: !process.env.CASCADE_DAWN,
}, async () => {
  const { deviceForAudit, globalsLength, m, readGlobal } = await import('./gpu-commands.mjs')
  const { waterProbe } = await import('./clipping-water.mjs')
  const probe = await waterProbe()
  let source
  const device = deviceForAudit(spec => {
    if (spec.vertex.entryPoint === 'rockVS') source = spec.vertex.module.code
  })
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const output = device.createTexture({ size: [1024, 576], format: 'rgba8unorm' })
  const s = {
    ...m.preset(0), skiff: 1.2, jetty: 11, jettyX: 2.6, jettyZ: 4.9, jettyYaw: 16,
    tideWheel: 1.3, tideX: -3.1, tideZ: 3.8, tideYaw: 90,
  }
  const renderer = new m.Renderer(device, output.format, maps, s)
  try {
    const stage = new m.Stage()
    stage.attach(renderer)
    stage.camera.frame(s)
    stage.camera.update(16/9, s.fov, 0, s, stage.sim.terrain, stage.sim)
    stage.draw(output, s, 0, 0, 0)
    const frame = device.log.uniforms.find(u => u.length === globalsLength)
    const [x, z, scale] = readGlobal(frame, 'isleSkiff')
    const land = {
      vertices: new Float32Array([...triangle(5.9375, 0), ...triangle(5.25, 0)]), solidCount: 6,
    }
    const points = await probe.place(land.vertices.slice(), frame, source)
    assert.ok(x > 4 && z > 6)
    assert.equal(points[0], x)
    assert.equal(points[2], z)
    const edge = Math.hypot(points[8] - x, points[9] - points[1], points[10] - z)
    assert.ok(Math.abs(edge - 0.1 * scale) < 1e-5)
    const hub = readGlobal(frame, 'wheelHub')
    assert.deepEqual([...points.slice(24, 27)], [...hub.slice(0, 3)])
    const spoke = Math.hypot(points[32] - hub[0], points[33] - hub[1], points[34] - hub[2])
    assert.ok(Math.abs(spoke - 0.1 * hub[3]) < 1e-5)
    device.log.uniforms.length = 0
    stage.draw(output, { ...s, tideX: 1.7 }, 0, 0, 0)
    const next = device.log.uniforms.find(u => u.length === globalsLength)
    const moved = await probe.place(land.vertices.slice(), next, source)
    assert.equal(moved[24], Math.fround(1.7))
    assert.equal(moved[0], x)
    assert.notEqual(moved[24], points[24])
    // A stationary vertex at x+z=0 rises by .48 times the fold amplitude.
    // The hub follows that same warp after its local motion is applied.
    device.log.uniforms.length = 0
    stage.draw(output, { ...s, pattern: 'Origami', amplitude: .5, tideX: -s.tideZ, rate: 0 }, 0, 0, 0)
    const folded = device.log.uniforms.find(u => u.length === globalsLength)
    const centre = readGlobal(folded, 'wheelHub')
    const warped = await probe.place(land.vertices.slice(), folded, source)
    assert.ok(warped[25] > centre[1] + .2, 'the wheel hub follows the fold')
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    await probe.close()
  }
})

test('a warped water curtain reaches into the trough without poking through a raised fold', {
  skip: !process.env.CASCADE_DAWN,
}, async () => {
  const { deviceForAudit, globalsLength, m } = await import('./gpu-commands.mjs')
  const { contactField, waterProbe } = await import('./clipping-water.mjs')
  const probe = await waterProbe()
  let sheet
  const device = deviceForAudit((spec, indexCount) => {
    if (spec.fragment?.entryPoint === 'fallsFS' && spec.depthStencil.depthWriteEnabled) sheet = { spec, indexCount }
  })
  const contact = contactField(device)
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const output = device.createTexture({ size: [1024, 576], format: 'rgba8unorm' })
  const s = { ...m.preset(0), quality: 'High', space: 'Gorge', pattern: 'Origami', amplitude: 1.1, frequency: .59, rate: 0 }
  const renderer = new m.Renderer(device, output.format, maps, s)
  try {
    const stage = new m.Stage()
    stage.attach(renderer)
    stage.camera.frame(s)
    stage.camera.update(16/9, s.fov, 0, s, stage.sim.terrain, stage.sim)
    stage.draw(output, s, 0, 0, 0)
    const frame = device.log.uniforms.find(u => u.length === globalsLength)
    const { data, levels, rows, stride } = await probe.read(sheet, frame, contact(renderer))
    let connected = 0, buried = 0
    for (let i = 0; i < rows * stride; i++) {
      if (data[4*i+3] < .08) continue
      const y = data[4*i+1]
      if (y < -.22 && y > levels[i]) connected++
      if (y < levels[i] - .23) buried++
    }
    assert.ok(connected > 0, 'water is visible below the old cutoff and above its local pool')
    assert.equal(buried, 0, 'the toe stops within 22 cm of the folded surface')
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    await probe.close()
  }
})
