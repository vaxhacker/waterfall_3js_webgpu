import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, Vector3, Vector4 } from 'three'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'

function dispose({ renderer, maps, output, device }) {
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
}

test('tilted scans keep their orientation, waterline clipping and safe projection fallback', () => {
  const device = deviceForAudit()
  const scans = m.uploadScans(device)
  const field = new m.Field(device, scans)
  const mesh = m.fieldScans().meshes[0]
  const s = { ...m.preset(0), space: 'Gorge', pattern: 'None', look: 'Photorealistic' }
  const vp = new Matrix4().makeRotationY(Math.PI / 4)
  // In clip space these slabs are very long along Z and very narrow
  // along X. An axis-aligned world box would intersect the right edge.
  const placement = (x, y) => {
    const local = new Matrix4().makeScale(0.01, 0.1, 0.32).setPosition(x, y, 0.5)
    const rows = vp.clone().invert().multiply(local).transpose().elements
    return [...rows.slice(0, 12), 3, 0, 1, 0]
  }
  // The first is further out than the 10 cm that a list has to spare.
  const values = new Float32Array([1.2, 1, 0].flatMap((x) => placement(x, 0)))
  const draws = [{ ...mesh, first: 0, instances: 3, plant: false }]
  const count = (settings, matrix, mirror) => field.project(settings, matrix, mirror).draws[0].instances
  try {
    field.update(s, undefined, { draws, values })
    assert.equal(count(s, vp, false), 2)
    assert.equal(count(s, vp, true), 2)
    // At this angle only submerged points of the slabs reach the mirror.
    const submerged = new Matrix4().makeTranslation(0, -1.12, 0).multiply(vp)
    assert.equal(count(s, submerged, false), 2)
    assert.equal(count(s, submerged, true), 0)
    assert.equal(count({ ...s, look: 'PlayStation' }, submerged, true), 3)
    assert.equal(count({ ...s, pattern: 'Helix' }, vp, false), 3)
    assert.equal(count(s, vp, false), 2)
  } finally {
    field.destroy()
    scans.indices.destroy()
    scans.vertices.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('all rejected placements lie outside a clip plane after cutting the box at the waterline', () => {
  const state = setup({ foliage: true, shrubs: 100, foreground: 1, fanPower: 0, sway: 0 })
  const { renderer, rig, s } = state
  const { values, draws } = m.landscapes.read(s).field
  const field = renderer.field
  const projected = (vp, mirror, face) => {
    const { draws: visible } = field.project(s, vp, mirror, face)
    const view = field.views[face === undefined ? Number(mirror) : 2 + face]
    const count = visible.reduce((n, batch) => n + batch.instances, 0)
    const ids = new Set(view.selected.slice(0, count))
    const clip = new Matrix4().fromArray(Float32Array.from(vp.elements))
    for (const d of draws) {
      const local = field.meshes.boxes.get(d.start).clone()
      if (d.plant) {
        local.min.multiplyScalar(1.26)
        local.max.multiplyScalar(1.26)
        local.expandByPoint(new Vector3())
      }
      for (let i = d.first; i < d.first + d.instances; i++) {
        if (ids.has(i + 1)) continue
        const transform = new Matrix4().fromArray(values, i * 16).transpose()
        // Use eight corners and their actual edge intersections in place
        // of the renderer's center and projected half-axis radius.
        const points = Array.from({ length: 8 }, (_, id) => new Vector4(
          (id & 1 ? local.max : local.min).x,
          (id & 2 ? local.max : local.min).y,
          (id & 4 ? local.max : local.min).z, 1,
        ).applyMatrix4(transform))
        let shared = 63
        const check = (p) => {
          const v = new Vector4(p.x, mirror ? -p.y : p.y, p.z, 1).applyMatrix4(clip)
          shared &= (v.x < -v.w) | ((v.x > v.w) << 1) | ((v.y < -v.w) << 2) |
            ((v.y > v.w) << 3) | ((v.z < 0) << 4) | ((v.z > v.w) << 5)
        }
        for (const [j, point] of points.entries()) {
          if (mirror && point.y < 0) continue
          check(point)
          if (mirror) for (const step of [1, 2, 4]) {
            const other = points[j ^ step]
            if (other.y < 0) check(point.clone().lerp(other, point.y / (point.y - other.y)))
          }
        }
        assert.ok(shared, `rejected a potentially visible scan ${i}`)
      }
    }
  }
  try {
    rig.arrival = s.settle
    for (const aspect of [16 / 9, 1, 9 / 16]) {
      rig.yaw += 0.24
      rig.update(aspect, s.fov, 0, s, renderer.terrain)
      projected(rig.vp, false)
      projected(rig.vp, true)
    }
    for (let face = 0; face < 6; face++) projected(m.faceProjection(face, m.curtainEye(s)), true, face)
    // A camera that breathes, turns and jumps meets lists that were made for earlier views.
    for (let i = 0; i < 36; i++) {
      rig.yaw += [.0003, .0011, .009, .15][i % 4]
      rig.update(16 / 9, s.fov, 0, s, renderer.terrain)
      projected(rig.vp, i % 2 > 0)
    }
  } finally {
    dispose(state)
  }
})

test('gusts in Bamboo Downpour share visibility lists without hiding newly visible fronds', () => {
  const scene = m.presets.findIndex((p) => p.name === 'Bamboo Downpour')
  assert.ok(scene >= 0)
  const state = setup(m.preset(scene))
  const { s, sim, rig, renderer } = state
  try {
    const { field } = renderer
    const dt = 1 / 60
    const winds = []
    for (let i = 0; i < 120; i++) {
      const live = m.liveSettings(s, sim)
      winds.push(live.wind)
      m.advanceLive(sim, dt, s, live)
    }
    assert.ok(new Set(winds).size > 100)
    for (const mirror of [false, true]) {
      const view = field.views[Number(mirror)]
      const selected = (v) => v.selected.slice(0, v.draws.reduce((n, d) => n + d.instances, 0))
      let rebuilt = 0
      for (const wind of [...winds, ...winds.slice().reverse(), 4, -6]) {
        const live = { ...s, wind }
        const before = view.previous
        view.update(live, rig.vp, mirror)
        if (view.previous !== before) rebuilt++
        // A fresh list uses the exact wind. A cached list must contain
        // everything the fresh view would show, in the same order.
        const exact = view.fork()
        exact.update(live, rig.vp, mirror)
        const needed = new Set(selected(exact))
        assert.ok(needed.size > 0)
        assert.deepEqual(selected(view).filter((id) => needed.has(id)), selected(exact))
        assert.ok(view.previous.margin >= exact.previous.margin)
        assert.ok(view.previous.margin - exact.previous.margin < 0.0251)
      }
      assert.ok(rebuilt > 1 && rebuilt < 24, `rebuilt ${rebuilt} lists`)
      const before = view.previous
      view.update({ ...s, wind: -6 }, new Matrix4().makeRotationY(0.5).multiply(rig.vp), mirror)
      assert.notEqual(view.previous, before)
    }
  } finally {
    dispose(state)
  }
})

test('a list of hidden rock serves a breathing camera and never hides a block in view', () => {
  const state = setup({ ...m.preset(0) })
  const { renderer, rig, s } = state
  const { bounds } = m.landscapes.read(s).architecture
  const corner = new Vector4()
  const outside = (vp, k, mirror) => {
    let shared = 63
    for (let id = 0; id < 8; id++) {
      const y = bounds[k + (id & 2 ? 4 : 1)]
      const p = corner.set(bounds[k + (id & 1 ? 3 : 0)], mirror ? -y : y, bounds[k + (id & 4 ? 5 : 2)], 1).applyMatrix4(vp)
      shared &= (p.x < -p.w) | ((p.x > p.w) << 1) | ((p.y < -p.w) << 2) | ((p.y > p.w) << 3) | ((p.z < 0) << 4) | ((p.z > p.w) << 5)
    }
    return !!shared
  }
  try {
    rig.arrival = s.settle
    for (const mirror of [false, true]) {
      const view = new m.BankView(mirror)
      let made = 0, checked = 0
      const { kept } = view, copy = kept.copy
      kept.copy = (frustum) => { made++; return copy.call(kept, frustum) }
      const follow = (step, frames) => {
        made = 0
        for (let i = 0; i < frames; i++) {
          rig.yaw += step
          rig.update(16 / 9, s.fov, 0, s, renderer.terrain)
          const hidden = view.project(bounds, s, rig.vp)
          for (let j = 0; j < hidden.length; j += 2) for (let v = hidden[j]; v < hidden[j + 1]; v += 384) {
            const k = v / 384 * 6
            checked++
            assert.ok(outside(rig.vp, k, mirror) || (mirror && bounds[k + 4] < 0), `hides block ${v / 384}`)
          }
        }
        return made
      }
      assert.ok(follow(.0002, 60) < 20)
      assert.equal(follow(.3, 12), 12)
      assert.ok(checked > 1000)
    }
  } finally {
    dispose(state)
  }
})

test('a six-face local capture keeps independent visible lists and reuses one face per refresh', () => {
  const state = setup({
    ...m.preset(m.sceneIndex('The Two Operators')), orbCount: 0, sheetLocal: 1,
    quality: 'Low', shadows: false, model: 'Physical', reflection: 100,
  })
  const { device, renderer, output, rig, sim, s } = state
  const faces = []
  const create = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = create()
    const begin = cmd.beginRenderPass
    cmd.beginRenderPass = (spec) => {
      const pass = begin(spec)
      if (spec.label !== 'Local surroundings') return pass
      const first = device.log.draws.length
      const bind = pass.setVertexBuffer
      let slot
      pass.setVertexBuffer = (index, buffer, offset, size) => {
        if (index === 1) slot = { buffer, offset, size }
        bind(index, buffer, offset, size)
      }
      const end = pass.end
      pass.end = () => {
        const list = device.log.draws.slice(first).filter(([vs]) => vs === 'scanVS')
        faces.push({ ...slot, list })
        end()
      }
      return pass
    }
    return cmd
  }
  const write = device.queue.writeBuffer
  let uploads = 0
  device.queue.writeBuffer = (buffer, ...args) => {
    if (buffer.label === 'Local reflection placements') uploads++
    write(buffer, ...args)
  }
  const render = (sheetLocal) => {
    faces.length = 0
    renderer.render(output, rig, sim, { ...s, sheetLocal }, 0)
    return device.log.live
  }
  try {
    const idle = render(0)
    assert.equal(faces.length, 0)
    const active = render(1)
    const original = m.landscapes.read(s).field.draws
    const full = original.reduce((n, d) => n + d.length * d.instances, 0)
    const submitted = faces.flatMap((face) => face.list)
      .reduce((n, [, , count, instances]) => n + count * instances, 0)
    assert.equal(faces.length, 6)
    assert.ok(submitted > 0 && submitted < 3 * full, 'fewer than half of the unculled indices')
    const first = faces.slice()
    const { buffer, size } = faces[0]
    assert.notEqual(buffer, renderer.field.instances, 'keep the main, light and mirror placements intact')
    assert.equal(buffer.size, 6 * size)
    for (const [i, face] of faces.entries()) {
      assert.equal(face.buffer, buffer)
      assert.equal(face.offset, i * size)
      assert.equal(face.size, size)
    }
    assert.ok(uploads > 0)
    uploads = 0
    for (const expected of first) {
      sim.time += 1 / 30
      assert.equal(render(1), active)
      assert.deepEqual(faces, [expected])
    }
    assert.equal(uploads, 0, 'stationary cube projections should reuse all six lists')
    assert.equal(render(0), idle)
    assert.ok(buffer.disposed)
    assert.equal(render(1), active)
    assert.notEqual(faces[0].buffer, buffer)
    assert.ok(uploads > 0)
  } finally {
    dispose(state)
  }
})

test('the light keeps every off-camera caster and follows both plant density controls while paused', () => {
  const state = setup({
    ...m.preset(m.sceneIndex('Rain on the Desktop')), quality: 'Low', shadows: true,
    foliage: true, sheetLocal: 0, orbCount: 0,
  })
  const { device, renderer, output, rig, sim, s } = state
  const { draws, values } = m.landscapes.read(s).field
  const slot = values.slice()
  const write = device.queue.writeBuffer
  let uploads = 0
  device.queue.writeBuffer = (buffer, offset, data, ...args) => {
    if (buffer === renderer.field.instances && offset === 0) {
      slot.set(data)
      uploads++
    }
    write(buffer, offset, data, ...args)
  }
  const render = (shrubs, foreground) => {
    device.log.draws.length = 0
    renderer.shadows.invalidate()
    renderer.render(output, rig, sim, { ...s, shrubs, foreground }, 0)
    const actual = device.log.draws.filter(([vs]) => vs === 'scanSun').map((row) => row.slice(2))
    const expected = []
    let cursor = 0, count = 0
    for (const d of draws) {
      const start = cursor
      for (let i = d.first; i < d.first + d.instances; i++) {
        const threshold = values[i * 16 + 13]
        const density = Math.fround(threshold < 0 ? foreground : shrubs / 100)
        if (d.plant && Math.abs(threshold) > density) continue
        assert.deepEqual(slot.subarray(cursor * 16, cursor * 16 + 16), values.subarray(i * 16, i * 16 + 16))
        cursor++
        count += d.length
      }
      if (cursor > start) expected.push([d.length, cursor - start, d.start, 0, start])
    }
    assert.deepEqual(actual, expected)
    return count
  }
  try {
    const full = render(100, 1)
    const sparse = render(14, 0)
    assert.ok(full > sparse + 1_000_000)
    const before = uploads
    rig.rotate(42, 0)
    rig.update(16 / 9, s.fov, 0, s)
    assert.equal(render(14, 0), sparse)
    assert.equal(uploads, before)
    const bare = render(0, 0)
    assert.ok(bare > 0 && bare < sparse)
    assert.ok(render(0, 1) > bare)
    assert.equal(render(100, 1), full)
    assert.equal(render(14, 0), sparse)
  } finally {
    dispose(state)
  }
})
