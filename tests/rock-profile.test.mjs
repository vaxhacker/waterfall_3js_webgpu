import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: { contents: "export * from './packages/waterfall-core/src/sim/rock-profile'", resolveDir: process.cwd() },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const front = {
  x: -.72, top: 6.44, z: -3.26, foot: -2.4, half: 3.4, fade: 1.2, back: 1.4,
  run: 1.1, bulge: .2, notch: .4, beds: .05, bed: .24, lumps: .12, wander: .1, bow: .2, seed: 11,
}
const step = (y, nose, depth, curve, middle = 0, half = 1.8, cut = 0, flare = 1) => ({ y, nose, depth, curve, middle, half, cut, flare })
const fronts = {
  steps: { ...front, steps: [step(6.44, .18, 2.6, 4), step(4.6, .3, .9, 4, -.2, 1.4, .1), step(2.1, .4, 1.3, 5, .3, .6, .2)] },
  boss: { ...front, wander: .2, boss: { across: -.6, y: 3.9, size: .45 },
    steps: [step(6.44, .18, 2.6, 4), step(4.6, .3, .9, 4, -.2, 1.4, .1), step(2.1, .4, 1.3, 5, .3, .6, .2)] },
  slope: { ...front, run: 5, bulge: .9, notch: 0, beds: .02, steps: [step(6.44, .3, 2.6, 2, 0, .4, 0, 4)] },
  bowl: { ...front, half: 30, run: .4, bulge: -1.6, steps: [step(6.44, .12, 1.2, 3, 0, 40, .5)] },
  beds: { ...front, run: .3, beds: .22, bed: .4, wander: .3,
    steps: Array.from({ length: 8 }, (_, i) => step(6.44 - .78 * i, .1, .35, 3, .3 * (i % 3) - .3, 2.2, .06)) },
}
const plain = { beds: 0, lumps: 0, wander: 0, bow: 0, notch: 0 }

test('the front steps out from the lip to the pool, and only a cut steps back', () => {
  for (const [name, p] of Object.entries(fronts)) {
    const smooth = { ...p, ...plain, bulge: 0, steps: p.steps.map((s) => ({ ...s, cut: 0 })) }
    let z = -Infinity
    for (let y = 7; y > p.foot; y -= .01) {
      const out = m.rockOut(smooth, p.x, y)
      assert.ok(out >= z - 1e-9, `${name} at ${y}`)
      z = out
    }
    assert.ok(Math.abs(m.rockOut(smooth, p.x, p.steps[0].y - p.steps[0].nose) - p.z) < .03 + .2 * p.run, `${name} starts at its face`)
  }
  const cut = m.rockOut({ ...fronts.steps, ...plain }, -.72, 1.2), whole = m.rockOut({ ...fronts.steps, ...plain,
    steps: fronts.steps.steps.map((s) => ({ ...s, cut: 0 })) }, -.72, 1.2)
  assert.ok(whole - cut > .1 && whole - cut < .21)
})

test('a stone stands out of the front where it is set and nowhere else', () => {
  const { boss, ...bare } = fronts.boss, x = bare.x + boss.across
  assert.ok(m.rockOut(fronts.boss, x, boss.y) - m.rockOut(bare, x, boss.y) > .5 * boss.size)
  for (const [dx, dy] of [[1.6, 0], [-1.6, 0], [0, 1.2], [0, -1.9]])
    assert.equal(m.rockOut(fronts.boss, x + dx * boss.size, boss.y + dy * boss.size), m.rockOut(bare, x + dx * boss.size, boss.y + dy * boss.size))
})

test('a notch lies behind the stone beside it, and the sides fall back', () => {
  const p = { ...fronts.steps, beds: 0, lumps: 0, wander: 0, bow: 0 }
  const y = 1, inside = m.rockOut(p, p.x + .3, y), beside = m.rockOut(p, p.x + .3 + 1.8, y)
  assert.ok(beside - inside > .3 && beside - inside < .7)
  assert.ok(Math.abs(m.rockOut(p, p.x + 5, y) - (p.z - p.back)) < 1e-9)
})

test('a column of the stone and water table matches individual samples exactly', () => {
  for (const p of Object.values(fronts)) {
    const rows = m.rockRows(p, .08)
    for (const x of [p.x - p.half - .1, p.x, p.x + (p.boss?.across ?? .7), p.x + p.half]) {
      const column = rows.column(x)
      for (let r = 0; r < rows.count; r++) {
        const y = rows.height(r, x)
        assert.equal(column.height(r), y)
        assert.equal(column.out(y), m.rockOut(p, x, y))
        assert.equal(column.out(Math.fround(y)), m.rockOut(p, x, Math.fround(y)))
      }
    }
  }
})

test('ledges and the rows of a mesh lie on the surface', () => {
  for (const p of Object.values(fronts)) {
    const rows = m.rockRows(p, .08), levels = m.rockLedges(p, p.x + .5)
    for (const x of [-2, 0, 1.3]) {
      let last = Infinity
      for (let row = 0; row < rows.count; row++) {
        const y = rows.height(row, x)
        assert.ok(y <= last + 1e-9)
        last = y
      }
      assert.ok(Math.abs(last - p.foot) < 1e-9)
    }
    assert.equal(levels.length, p.steps.length)
    levels.forEach(({ y, back, nose, brink }, i) => {
      assert.ok(nose < y && brink > back, `ledge ${i}`)
      const [nx, ny, nz] = m.rockFacing(p, p.x + .5, y - .1 * (y - nose))
      assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-9 && ny > .5, 'a ledge faces up')
    })
  }
})

if (process.env.CASCADE_DAWN) test('the shader finds the same stone', async () => {
  const { gpu, globals } = nativeGpu(), { GPUBufferUsage: B, GPUMapMode: M } = globals
  const device = await (await gpu.requestAdapter()).requestDevice()
  const n = 256, size = n * n * 16
  const module = device.createShaderModule({ code: `
    @group(0) @binding(0) var<storage,read> parts:array<vec4f>;
    @group(0) @binding(1) var<storage,read_write> found:array<vec4f>;
    fn rockPart(i:u32)->vec4f {return parts[i];}
    ${await readFile('packages/waterfall-core/src/gpu/rock-profile.wgsl', 'utf8')}
    @compute @workgroup_size(8,8) fn find(@builtin(global_invocation_id) id:vec3u) {
      let x=-6.+f32(id.x)*${10 / n};
      let y=-2.7+f32(id.y)*${9.6 / n};
      found[id.y*${n}u+id.x]=vec4f(rockOut(x,y),rockFacing(x,y,.05));
    }` })
  assert.deepEqual((await module.getCompilationInfo()).messages.filter((v) => v.type === 'error').map((v) => v.message), [])
  const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'find' } })
  const parts = device.createBuffer({ size: 16 * m.rockVectors, usage: B.STORAGE | B.COPY_DST })
  const found = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
  const back = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
  const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: parts } }, { binding: 1, resource: { buffer: found } }] })
  for (const [name, p] of Object.entries(fronts)) {
    device.queue.writeBuffer(parts, 0, m.packRock(p))
    const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(n / 8, n / 8)
    pass.end()
    cmd.copyBufferToBuffer(found, 0, back, 0, size)
    device.queue.submit([cmd.finish()])
    await back.mapAsync(M.READ)
    const values = new Float32Array(back.getMappedRange())
    let worst = 0, turned = 0
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -6 + i * 10 / n, y = -2.7 + j * 9.6 / n, k = 4 * (j * n + i)
      worst = Math.max(worst, Math.abs(values[k] - m.rockOut(p, x, y)))
      const face = m.rockFacing(p, x, y, .05)
      turned = Math.max(turned, ...face.map((v, c) => Math.abs(v - values[k + 1 + c])))
    }
    back.unmap()
    assert.ok(worst < .0005, `${name}: ${worst} m apart`)
    assert.ok(turned < .003, `${name}: normals ${turned} apart`)
  }
  device.destroy()
})
