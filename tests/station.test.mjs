import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/station'
      export { station } from './packages/waterfall-core/src/gpu/station'
      export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { Simulation, STEP } from './packages/waterfall-core/src/sim/dynamics'
      export { roofWorker, roofAccess } from './packages/waterfall-core/src/gpu/roof-shift'
      export { sceneProps, PropPass } from './packages/waterfall-core/src/gpu/props'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { stationBank, stationControlsFor } from './packages/waterfall-core/src/ui/station'
      export { searchSettings } from './packages/waterfall-core/src/ui/catalog'
      export { settingTags } from './packages/waterfall-core/src/sim/scene-search'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  defaults, preset, presets, roofWorker, roofAccess, stationRoof, stationControlsFor,
  Simulation, STEP, sceneProps, PropPass,
  validateSettings,
  assignable,
  station,
  stationBank,
  searchSettings,
  settingTags,
  stationControls,
  stationAdvice,
  stationUniforms,
  stationHalls,
  stationX,
  wingOffset,
  stackBase,
  stackRise,
  gateLamps,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('station dials are exposed, independently mappable and optional in older scenes', () => {
  const legacy = { ...defaults }
  const slots = new Set()
  const fields = [...stationBank.fields, ...stationBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), [...Object.keys(stationControls), 'windows', 'stackHeight'].sort())
  const results = searchSettings('substation')
  assert.ok(fields.every((field) => results.includes(field)))
  for (const [key, [label, lo, hi, step]] of Object.entries(stationControls)) {
    assert.ok(label && stationAdvice[key] && assignable(key), key)
    delete legacy[key]
    assert.throws(() => validateSettings({ ...defaults, [key]: hi + step }))
    const low = stationUniforms(validateSettings({ ...defaults, [key]: lo }))
    const high = stationUniforms(validateSettings({ ...defaults, [key]: hi }))
    const changes = low.flatMap((n, i) => (n === high[i] ? [] : [i]))
    assert.equal(changes.length, 1, key)
    slots.add(changes[0])
    assert.ok([...low, ...high].every(Number.isFinite), key)
  }
  assert.equal(slots.size, 14)
  assert.deepEqual(validateSettings(legacy), defaults)
})

test('station recipes leave the camera, liquid, stack height and modulation routes alone', () => {
  const source = { ...defaults, frameRadius: 17, stackHeight: 0.77, routes: { windows: 1 } }
  for (const { name, patch } of stationBank.recipes) {
    const s = validateSettings({ ...source, ...stationBank.base, ...patch })
    assert.equal(s.region, 'Power station', name)
    const tags = settingTags(s)
    assert.ok(tags.includes('substation'))
    assert.equal(tags.includes('lit windows'), !!(s.windows && s.windowCoverage))
    assert.equal(tags.includes('sluice lamps'), !!s.gateLights)
    for (const key of ['frameRadius', 'liquid', 'stackHeight', 'routes', 'sky'])
      assert.deepEqual(s[key], source[key], key)
    if (name === 'Blackout') assert.equal(s.windows + s.gateLights + s.stackBeacons, 0)
    else assert.ok(s.windows * s.windowCoverage > 0)
  }
})

test('four tapered ladders register with the filtered rungs and recess fully inside the shafts', () => {
  for (const stackHeight of [0.55, 0.95, 1.55]) {
    const s = { ...defaults, region: 'Power station', stackHeight }
    const y0 = stackBase + 0.4
    const run = stackRise(s) - 1.5
    const count = Math.round(run / 0.31)
    const ladders = new Map()
    station(s, (a, b, c, kind, finish) => {
      if (finish !== 10) return
      assert.equal(kind, 6, 'steel must stay out of the water raster')
      const rear = a[2] < -14
      const x = stationX + Math.sign(a[0] - stationX) * (rear ? 5.61 : 7.54)
      const z = rear ? -17.32 : -10.24
      const pts = [a, b, c]
      for (const [u, y, v] of pts) {
        const t = (y - y0) / run
        const inside = (0.925 - 0.4 * t) * Math.cos(Math.PI / 64)
        assert.ok(Math.hypot(u - x, v - z - 0.19) < inside, 'subpixel steel still breaking the silhouette')
      }
      // Only the rungs cross the axis. Check both edges, not the
      // brackets and tubes alongside them.
      if (!pts.some((p) => p[0] < x) || !pts.some((p) => p[0] > x)) return
      const heights = ladders.get(x) ?? new Set()
      ladders.set(x, heights)
      for (const [u, y, v] of pts) {
        assert.ok(Math.abs(Math.abs(u - x) - 0.16) < 1e-8)
        assert.ok(v - z > 0.98 - 0.4 * (y - y0) / run, 'rung buried in close view')
        heights.add(y)
      }
    })
    assert.equal(ladders.size, 4)
    for (const heights of ladders.values()) {
      assert.equal(heights.size, count * 2)
      const edges = [...heights].sort((a, b) => a - b)
      for (let i = 0; i < count; i++) {
        const center = y0 + (run * (i + 0.5)) / count
        assert.ok(Math.abs(edges[2 * i] - center + 0.014) < 1e-8)
        assert.ok(Math.abs(edges[2 * i + 1] - center - 0.014) < 1e-8)
      }
    }
  }
})

test('the gallery and outdoor light sources coincide with the glazing and lamp meshes', () => {
  for (const riverEnabled of [false, true]) {
    const s = { ...defaults, region: 'Power station', riverEnabled, stackHeight: riverEnabled ? 0.55 : 1.55 }
    const u = stationUniforms(s)
    assert.equal(u.length, 44)
    assert.deepEqual(u.slice(28,40), gateLamps(riverEnabled).flat())
    const lamps = [],
      glass = [],
      beacons = []
    let top = -Infinity
    station(s, (a, b, c, kind, finish) => {
      assert.ok([4, 6].includes(kind))
      assert.ok([...a, ...b, ...c].every(Number.isFinite))
      const [x, y, z] = b.map((v, i) => v - a[i])
      const [dx, dy, dz] = c.map((v, i) => v - a[i])
      assert.ok(Math.hypot(y * dz - z * dy, z * dx - x * dz, x * dy - y * dx) > 1e-9, 'finite face normal')
      top = Math.max(top, a[1], b[1], c[1])
      if (finish === 7 || finish === 4 || finish === 8) {
        assert.equal(kind, 6, 'glass and light fixtures must never enter the collision raster')
        const points = finish === 7 ? lamps : finish === 8 ? beacons : glass
        points.push(a, b, c)
      }
    })
    assert.equal(top, u[14], 'actual chimney rim')
    assert.ok(beacons.length && beacons.every(([, y]) => y < top && y > top - 0.44))
    for (const side of [-1, 1])
      for (const [d, y, z] of gateLamps(riverEnabled)) {
        assert.ok(lamps.some(([lx, ly, lz]) => Math.hypot(lx - stationX - side * d, ly - y, lz - z) < 0.11))
      }
    for (const [row, hall] of stationHalls(riverEnabled).entries()) {
      const i = 16 + 4 * row
      const front = glass.filter(
        ([, y, z]) => Math.abs(hall.z - 0.42 - z) < 0.01 && y >= hall.bottom && y < hall.top,
      )
      assert.ok(front.length)
      assert.equal(Math.min(...front.map((p) => p[1])), u[i + 1], 'sill')
      assert.equal(Math.max(...front.map((p) => p[1])), u[i + 2], 'crown')
    }
  }
})

test('the station mesh is sound and keeps to its plot with or without the river', () => {
  for (const riverEnabled of [false, true]) {
    station({ ...defaults, region: 'Power station', riverEnabled }, (a, b, c) => {
      const u = b.map((v, i) => v - a[i])
      const v = c.map((v, i) => v - a[i])
      const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
      assert.ok(area > 1e-7, `triangle at ${a}`)
      for (const [x, y, z] of [a, b, c]) {
        assert.ok(Math.abs(x - stationX) < 12.8 && z > -19.2 && z < -1.6, `${x} ${z}`)
        assert.ok(y > -3.4 && y <= stackBase + stackRise(defaults) + 0.01, `${y}`)
      }
    })
  }
})

test('each pane sits back in a solid brick wall with nothing in front of it', () => {
  const triangles = []
  station({ ...defaults, region: 'Power station' }, (a, b, c, kind, finish) => triangles.push([a, b, c, finish]))
  // The first surface met when looking straight in from half a metre outside.
  const first = (x, y, z) => {
    let hit = { z: -Infinity }
    for (const [a, b, c, finish] of triangles) {
      const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
      if (Math.abs(det) < 1e-9) continue
      const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / det
      const v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det
      const depth = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])
      if (u >= 0 && v >= 0 && u + v <= 1 && depth < z && depth > hit.z) hit = { z: depth, finish }
    }
    return hit
  }
  for (const [row, { bays, pitch, bottom, top, z }] of stationHalls(false).entries()) {
    for (const x of row === 2 ? [stationX - wingOffset, stationX + wingOffset] : [stationX]) {
      for (let bay = 0; bay < bays; bay++) {
        // The stepped headwall takes the place of the monitor's middle bays.
        if (row === 1 && bay > 0 && bay < bays - 1) continue
        const u = x + (bay + 0.5 - bays / 2) * pitch + 0.1
        const y = (bottom + top) / 2
        const pane = first(u, y, z + 0.5)
        const wall = first(u - 0.1 + pitch * 0.47, y, z + 0.5)
        assert.equal(pane.finish, 4)
        assert.equal(wall.finish, 1)
        assert.ok(wall.z - pane.z > 0.15, 'depth of the reveal')
      }
    }
  }
})

test('the six conductors span their actual mounts and share one mesh in both views', () => {
  const scene = { ...defaults, region: 'Power station' }
  const item = sceneProps.find(({ id }) => id === 'switchgear')
  assert.ok(item.transparent)
  const { vertices, indices } = item.geometry.generate()
  assert.ok(vertices.every(Number.isFinite))
  assert.equal(vertices.length, 6 * 13 * 2 * 8)
  assert.equal(indices.length, 6 * 12 * 6)
  assert.ok(indices.every(i => i < vertices.length / 8))
  for (const riverEnabled of [false, true]) {
    const terminals = []
    station({ ...scene, riverEnabled }, (a, b, c, kind, finish) => {
      if (kind === 6 && (finish === 3 || finish === 9)) terminals.push(a, b, c)
    })
    for (let lead = 0; lead < 6; lead++) {
      const start = lead * 13 * 16
      const end = start + 12 * 16
      const midpoint = start + 6 * 16
      assert.ok(vertices[midpoint + 1] < (vertices[start + 1] + vertices[end + 1]) / 2 - 0.32)
      for (const offset of [start, end]) {
        const [x, y, z] = vertices.slice(offset, offset + 3)
        const mount = offset === start ? 0.31 : 0.14
        assert.ok(terminals.some(p => Math.hypot(x-p[0], y-p[1], z-p[2]) < mount))
      }
    }
  }
  let uploads = 0, draws = 0
  const props = new PropPass(() => item.id, data => {
    uploads++
    return { size: data.byteLength, destroy() {} }
  }, [item])
  const pass = {
    setPipeline() {}, setVertexBuffer() {}, setIndexBuffer() {},
    drawIndexed(n, count) {
      draws++
      assert.equal(n, indices.length)
      assert.equal(count, 1)
    },
  }
  props.draw(pass, defaults, 0)
  props.draw(pass, { ...scene, citySluice: 1 }, 0)
  assert.equal(uploads, 0)
  props.draw(pass, scene, 0)
  props.draw(pass, scene, 0, true)
  assert.deepEqual([uploads, draws], [2, 2])
  props.destroy()
})

test('roof crew is opt-in at the station and absent on excavated sites', () => {
  assert.equal(defaults.roofWorkers, 0)
  for (const [i, { name }] of presets.entries())
    assert.equal(preset(i, { ...defaults, roofWorkers: 2 }).roofWorkers, 0, name)
  assert.ok(searchSettings('factory workers').includes('roofWorkers'))
  const s = { ...defaults, region: 'Power station', roofWorkers: 2 }
  const fields = state => stationControlsFor(state).groups.flatMap(group => group.fields)
  assert.ok(fields(s).includes('roofInterval'))
  assert.ok(searchSettings('factory workers', s).includes('roofWorkers'))
  assert.ok(stationRoof({ ...s, riverEnabled: true, resortEnabled: true, resortReplace: 0 }))
  assert.ok(!stationRoof({ ...s, riverEnabled: true, resortEnabled: true }))
  for (const patch of [
    {region:'Open highlands'}, {citySluice:1}, {cityBasin:2}, {hallBays:1,hallCut:1,hallBypass:false},
    {resortEnabled:true,hallBays:1,hallBypass:false}, {machineCut:1,machineCrew:1},
  ]) {
    const scene = { ...s, ...patch }
    assert.equal(stationRoof(scene),false)
    assert.ok(!fields(scene).includes('roofWorkers'))
    assert.ok(!searchSettings('factory workers', scene).includes('roofWorkers'))
    assert.ok(sceneProps.filter(item=>item.id.startsWith('roof-')).every(item=>!item.instances(scene)))
  }
})

test('the roof landing and every indexed articulated joint have physical dimensions', () => {
  const [floor, upper] = stationHalls(false)
  const xEdge = .5*floor.pitch*floor.bays+.167
  const back = upper.z+.257
  const front = floor.z+.257
  for (const make of [roofAccess, roofWorker]) {
    const {vertices,indices} = make()
    assert.ok(vertices.length > 0 && vertices.length % 8 === 0 && vertices.every(Number.isFinite))
    const joints = new Set()
    for (let i = 0; i < vertices.length; i+=8) {
      const [x,y,z,nx,ny,nz,material,joint] = vertices.subarray(i,i+8)
      assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<1e-5)
      assert.ok(material>=0 && material<=12)
      joints.add(joint)
      if (make===roofAccess) {
        assert.ok(Math.abs(x)<xEdge && y>=-1e-5)
        assert.ok(floor.z-.8+z>back && floor.z-.8+z<front)
      }
    }
    if (make===roofWorker) for (const joint of [1,2,3,-3,4,-4,5,-5,6,-6,7,-7]) assert.ok(joints.has(joint))
    for (let i=0;i<indices.length;i+=3) {
      const [a,b,c]=indices.subarray(i,i+3).map(index=>index*8)
      assert.equal(vertices[a+7],vertices[b+7])
      assert.equal(vertices[a+7],vertices[c+7])
      const edge = j=>[0,1,2].map(k=>vertices[j+k]-vertices[a+k])
      const [x,y,z]=edge(b), [u,v,w]=edge(c)
      assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-8)
    }
  }
})

test('the shift follows simulation time, leaves long gaps and reuses both meshes in reflections', () => {
  const s = { ...defaults, region:'Power station', roofWorkers:2, roofInterval:48 }
  const sim = new Simulation()
  sim.time=213
  sim.tick(s)
  assert.equal(sim.roofAge,STEP)
  const issued=[]
  let uploads=0, released=0
  const props = new PropPass(item=>item.id, data=>{
    uploads++
    return {size:data.byteLength, destroy(){released++}}
  }, sceneProps.filter(item=>item.id.startsWith('roof-')))
  const pass = {
    setPipeline(id){issued.push(id)}, setVertexBuffer(){}, setIndexBuffer(){},
    drawIndexed(n,count){issued.push(count);assert.ok(n>0)},
  }
  const draw = (scene,mirror=false) => props.draw(pass,scene,0,mirror,undefined,sim)
  draw(defaults)
  assert.equal(uploads,0)
  draw(s)
  draw(s,true)
  assert.equal(uploads,4)
  assert.deepEqual(issued.splice(0),['roof-access',1,'roof-workers',2,'roof-access',1,'roof-workers',2])
  sim.roofAge=35
  draw(s)
  assert.deepEqual(issued.splice(0),['roof-access',1])
  sim.tick({...s,roofInterval:30})
  assert.equal(sim.roofAge,0)
  assert.equal(sim.roofShift,1)
  sim.tick(s)
  const photo=sim.forkForPhoto()
  assert.deepEqual([photo.roofAge,photo.roofShift],[sim.roofAge,sim.roofShift])
  sim.tick({...s,roofWorkers:0})
  assert.equal(sim.roofAge+sim.roofShift,0)
  sim.tick(s)
  sim.clear()
  assert.equal(sim.roofAge+sim.roofShift,0)
  props.destroy()
  assert.equal(released,uploads)
})

if (process.env.CASCADE_DAWN)
  test('both sizes keep a boot planted through heel strike, flat support and toe-off', async () => {
    const { gpu, globals } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    const B = globals.GPUBufferUsage
    const size = 2 * 1001 * 16
    const output = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.COPY_DST | B.MAP_READ })
    try {
      // Move the boot by the same distance as the hips, and measure the two
      // extreme sole vertices in metres along the roof and above the roof.
      const module = device.createShaderModule({ code: await withParts(`
        const PI=3.14159265;
        fn sat(x:f32)->f32 { return clamp(x,0.,1.); }
        @group(0) @binding(0) var<storage,read_write> contact:array<vec4f>;
        @compute @workgroup_size(64) fn measure(@builtin(global_invocation_id) gid:vec3u){
          let i=gid.x;
          if(i>=2002u){return;}
          let u=f32(i%1001u)*.001;
          let id=f32(i/1001u);
          let stride=1.282-.062*id;
          let k=1.-.04*id;
          let boot=bootStep(u,stride);
          let ankle=boot.ankle+vec2f(stride*u,0.);
          let r=shiftTurn(boot.pitch);
          contact[i]=k*vec4f(ankle+r*vec2f(-.093,-.105),ankle+r*vec2f(.195,-.105));
        }`, 'roof-shift') })
      const pipe = await device.createComputePipelineAsync({
        layout: 'auto', compute: { module, entryPoint: 'measure' },
      })
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipe)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: output } }],
      }))
      pass.dispatchWorkgroups(32)
      pass.end()
      cmd.copyBufferToBuffer(output, 0, read, 0, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(globals.GPUMapMode.READ)
      const contact = new Float32Array(read.getMappedRange())
      for (const id of [0, 1]) {
        const start = id * 1001 * 4
        for (let i = 0; i <= 1000; i++) {
          const [heel, rear, toe, front] = contact.subarray(start + i * 4, start + i * 4 + 4)
          const floor = Math.min(front, rear)
          assert.ok(floor >= -1e-5, 'sole below roof')
          if (i <= 594) {
            assert.ok(floor < 1e-5, 'loss of support')
            if (i <= 452) assert.ok(Math.abs(heel - contact[start]) < 1e-5, 'heel slid')
            if (i >= 96) assert.ok(Math.abs(toe - contact[start + 594 * 4 + 2]) < 1e-5, 'toe slid')
          }
          if (i >= 680 && i <= 860) assert.ok(floor > .015, 'swing caught the roof')
        }
      }
    } finally {
      if (read.mapState === 'mapped') read.unmap()
      read.destroy()
      output.destroy()
      device.destroy()
    }
  })
