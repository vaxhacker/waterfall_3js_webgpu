import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { globalsLength, m, setup } from './gpu-commands.mjs'

const samples = 4096
const row = (values, index) => values.subarray(index * samples * 4, (index + 1) * samples * 4)
const dark = (data) =>
  assert.ok(
    data.every((v) => v === 0),
    'expected no light',
  )
const near = (v, expected, tolerance = 0.00001) =>
  assert.ok(Math.abs(v - expected) <= tolerance, `${v} ≉ ${expected} ± ${tolerance}`)

// Read back actual shader results at known angular coordinates. Use the
// command audit only to supply the app's actual pipeline sources and uniforms.
async function sweep(passName, body, rows, examine, { grain = false, time = 0 } = {}) {
  const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
  const { GPUBufferUsage: B, GPUMapMode: MapMode } = globals
  const gpu = create([])
  const device = await (await gpu.requestAdapter()).requestDevice()
  const { renderer, device: audit, rig, sim, maps, output } = setup(m.defaults)
  try {
    sim.time = time
    const module = device.createShaderModule({
      code: `${renderer.p[passName].vertex.module.code}
        @group(0) @binding(22) var<storage, read_write> result:array<vec4f>;
        @compute @workgroup_size(64) fn inspectOptics(@builtin(global_invocation_id) id:vec3u) {
          let index = id.x + id.y * ${samples}u;
          ${body}
        }
      `,
    })
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module, entryPoint: 'inspectOptics' },
    })
    const size = samples * 16 * rows
    const uniform = device.createBuffer({ size: globalsLength * 4, usage: B.UNIFORM | B.COPY_DST })
    const storage = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
    const entries = [
      { binding: 0, resource: { buffer: uniform } },
      { binding: 22, resource: { buffer: storage } },
    ]
    if (grain) {
      // A constant grain map makes the ring transmission deterministic.
      const textured = grain === 'film'
      const tex = device.createTexture({
        size: textured ? [512, 512] : [1, 1],
        format: 'rgba8unorm',
        usage: globals.GPUTextureUsage.TEXTURE_BINDING | globals.GPUTextureUsage.COPY_DST,
      })
      if (textured) device.queue.writeTexture({ texture: tex }, m.filmGrain(), { bytesPerRow: 2048 }, [512, 512])
      const sampler = textured ? {
        minFilter: 'linear', magFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat',
      } : {}
      entries.push(
        { binding: 1, resource: tex.createView() },
        { binding: 2, resource: device.createSampler(sampler) },
      )
    }
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries,
    })
    await examine(async (patch) => {
      audit.log.uniforms.length = 0
      renderer.render(output, rig, sim, { ...m.defaults, ...patch }, 0)
      const globals = audit.log.uniforms.find((data) => data.length === globalsLength)
      device.queue.writeBuffer(uniform, 0, globals)
      const command = device.createCommandEncoder()
      const pass = command.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(samples / 64, rows)
      pass.end()
      command.copyBufferToBuffer(storage, 0, read, 0, size)
      device.queue.submit([command.finish()])
      await read.mapAsync(MapMode.READ)
      const data = new Float32Array(read.getMappedRange().slice(0))
      read.unmap()
      assert.ok(data.every(Number.isFinite))
      return data
    })
  } finally {
    device.destroy()
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(audit.log.live, 0)
}

function peaks(data, step, origin, lo, hi, cutoff = 0.03) {
  const start = Math.round((lo - origin) / step),
    end = Math.round((hi - origin) / step)
  assert.ok(start >= 0 && start < end && end < samples)
  return [0, 1, 2].map((channel) => {
    let best = start
    for (let i = start + 1; i <= end; i++) if (data[4 * i + channel] > data[4 * best + channel]) best = i
    assert.ok(data[4 * best + channel] > cutoff, `missing band ${channel} in [${lo}, ${hi}]`)
    return origin + best * step
  })
}

const iceScan = `
  let axis = array<vec3f,3>(g.sun.xyz, g.stars[0].xyz, g.stars[3].xyz)[id.y % 3u];
  let elevation = asin(clamp(axis.y, -1., 1.));
  let az = (.05 * f32(id.x) - 102.4) * PI / 180.;
  let dir = vec3f(sin(az)*cos(elevation), sin(elevation), -cos(az)*cos(elevation));
  result[index] = vec4f(iceOptics(dir, select(0., .32, id.y>=3u)), 0.);
`

if (process.env.CASCADE_DAWN)
  test('GPU locates six separate parhelia at the elevation of each star, fades at grazing and respects eclipses', () =>
    sweep('output', iceScan, 6, async (measure) => {
      const clear = {
        sun: -22,
        elevation: 18,
        sunRadius: 0.2,
        sunlight: 1,
        sunBAlt: 32,
        sunBAzimuth: 12,
        sunBSize: 0.2,
        sunBPower: 1,
        sunBTint: 0,
        sunCAlt: 8,
        sunCAzimuth: 43,
        sunCSize: 0.2,
        sunCPower: 1,
        sunCTint: 0,
        sundogs: 1,
        parhelion: 0.9,
        haloWidth: 0.55,
      }
      const scan = (patch) => measure({ ...clear, ...patch })
      const sky = await scan({})
      const stars = [
        [-22, 18],
        [12, 32],
        [43, 8],
      ]
      for (const [j, [bearing, height]] of stars.entries()) {
        const sharp = row(sky, j),
          blurred = row(sky, j + 3)
        for (const side of [-1, 1]) {
          const a = bearing + side * m.parhelionAzimuth(height)
          const rgb = peaks(sharp, 0.05, -102.4, a - 1.5, a + 1.5)
          for (const [channel, shift] of [-0.004, 0, 0.006].entries())
            near(rgb[channel], bearing + side * m.parhelionAzimuth(height, 22, shift), 0.08)
          const i = 4 * Math.round((a + 102.4) / 0.05) + 1
          assert.ok(blurred[i] > 0 && blurred[i] < sharp[i] * 0.04)
        }
      }
      const quiet = { sunlight: 0, sunCPower: 0 }
      dark(await scan({ sundogs: 0 }))
      for (const patch of [
        { sunBSpill: 0 },
        { sunBPower: 0 },
        { sunBAlt: -2 },
        { sunBAlt: 63 },
        { sunBAlt: 90 },
      ])
        dark(await scan({ ...quiet, ...patch }))
      const totality = m.orreryPrograms.find((program) => program.name === 'Totality').patch
      const eclipse = { ...totality, sunCPower: 0, sunBAzimuth: 0, sunBAlt: 17 }
      dark(await scan(eclipse))
      const clearB = await scan({ ...eclipse, sunBAzimuth: 32 })
      assert.ok(row(clearB, 1).some((x) => x > 0.5))
      const halo = await scan({ ...quiet, sundogs: 0, halo: 1 })
      const angle =
        (Math.acos(
          (Math.cos((22 * Math.PI) / 180) - Math.sin((32 * Math.PI) / 180) ** 2) /
            Math.cos((32 * Math.PI) / 180) ** 2,
        ) *
          180) /
        Math.PI
      const circle = peaks(row(halo, 1), 0.05, -102.4, 12 + angle - 2, 12 + angle + 2)
      near(circle[1], 12 + angle, 0.08)
      assert.ok(circle[0] < circle[1] && circle[1] < circle[2])
    }))

// Independent of the shader's packed axis. This traces 24–64.95° from
// a source due north at 15° altitude. The second row is 7° higher.
const cone = `
  let theta = (.01*f32(id.x)+24.)*PI/180.;
  let h = (15.+7.*f32(id.y))*PI/180.;
  let view = vec3f(0.,sin(h),-cos(h))*cos(theta) + vec3f(sin(theta),0.,0.);
`
const clear = {
  sunlight: 0,
  sunBPower: 1,
  sunBAzimuth: 0,
  sunBAlt: 15,
  sunBTint: 0,
  sunBSpill: 1,
  bowGain: 1,
  bowMoon: 0,
  bowEcho: 0.6,
  bowEchoWidth: 1,
  bowWidth: 0.22,
  bowDark: 0.51,
  bowFill: 0,
  bowDiameter: 0.29,
  bowPolar: 0,
  bowIridescence: 0,
  bowSaturation: 1,
  bowHue: 0,
}
const methane = { ...clear, liquid: 'Methane', ior: 1.29, temperature: -179 }
const water = { ...clear, liquid: 'Water', ior: 1.333 }
const single = { sunBPower: 0, sunCPower: 1, sunCAzimuth: 0, sunCAlt: 15, sunCTint: 0 }

// Trace a diameter across a circular body due north. Alternate between
// the planet and its moon to isolate the host's shadow on the latter.
const transit = `
  let local = mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,-1.));
  let x = f32(id.x)/2048.-1.;
  let n = vec3f(x,0.,sqrt(max(0.,1.-x*x)));
  let light = companionExposure(n,n,id.y==0u,local,.105,.001);
  result[index] = vec4f(light,g.stars[2].y);
`
if (process.env.CASCADE_DAWN)
  test('GPU separates the local horizon from light on a planet and scans a lunar eclipse by the host', () =>
    sweep(
      'output',
      transit,
      2,
      async (measure) => {
        const scan = (patch) =>
          measure({
            orreryEnabled: true,
            orreryShadow: 0,
            orreryMoonEcc: 0,
            rings: 0,
            moonClearance: 0,
            sunBPower: 1,
            sunBSpill: 1,
            sunBSize: 0.2,
            sunBTint: 0,
            sunBAzimuth: 180,
            sunBAlt: 0,
            ...patch,
          })
        const mid = 2048 * 4,
          left = 1024 * 4,
          right = 3072 * 4
        const below = await scan({ sunBAlt: -25 })
        near(below[mid + 3], 0)
        near(below[mid], 0.76 * 1.26 * Math.cos((25 * Math.PI) / 180))
        const west = await scan({ sunBAzimuth: -90 })
        near(west[left], 0.76 * 1.26 * 0.5)
        near(west[right], 0)
        const east = await scan({ sunBAzimuth: 90 })
        near(east[right], west[left])
        near(east[left], 0)
        const full = await scan({})
        const eclipse = await scan({ orreryShadow: 1.2 })
        near(row(eclipse, 0)[mid], row(full, 0)[mid])
        near(row(eclipse, 1)[mid], row(full, 1)[mid] * 0.118)
        near(row(eclipse, 1)[mid + 2], row(full, 1)[mid + 2] * 0.009)
        near(row(eclipse, 1)[left], row(full, 1)[left])
        const rings = { sunBAlt: -43, rings: 1, ringShade: 1, ringPitch: 20, ringSpan: 1 }
        const shadow = await scan(rings)
        const bare = await scan({ ...rings, ringShade: 0 })
        assert.ok(shadow[mid] < bare[mid] * 0.7)
        near(row(shadow, 1)[mid], row(bare, 1)[mid])
        const twin = await scan({ ...rings, sunCPower: 1, sunCAzimuth: 180, sunCAlt: 0, sunCTint: 0 })
        near(twin[mid] - shadow[mid], full[mid])
        dark(await scan({ sunBSpill: 0 }))
        dark((await scan({ orreryEnabled: false })).filter((_, i) => i % 4 !== 3))
      },
      { grain: true },
    ))

if (process.env.CASCADE_DAWN)
  for (const mist of [true, false])
    test(`GPU ${mist ? 'mist' : 'droplet'} bows respond to methane, a second sun, two coincident suns, arc trim and darkness`, () =>
      sweep(
        mist ? 'output' : 'curtain',
        cone +
          (mist
            ? 'result[index] = companionPrisms(view,.0001);'
            : 'result[index] = vec4f(spraySpectrum(view,0.),bowFluid());'),
        2,
        async (measure) => {
          for (const [s, first, second] of [
            [methane, 48.771, 38.932],
            [water, 42.078, 50.891],
          ]) {
            const scan = (patch) => measure({ ...s, ...patch })
            const colors = await scan({})
            const primary = peaks(colors, 0.01, 24, first - 2, first + 2)
            const echo = peaks(colors, 0.01, 24, second - 3, second + 3)
            assert.ok(primary[0] > primary[1] && primary[1] > primary[2])
            assert.ok(echo[0] < echo[1] && echo[1] < echo[2])
            near(primary[1], first, mist ? 0.23 : 0.035)
            near(echo[1], second, mist ? 0.23 : 0.035)
            const gap = 4 * 2200 + 3 // 46°
            near(colors[gap], mist ? (s === methane ? 0 : 0.51) : 1)
            if (mist && s === methane) dark(colors.filter((_, i) => i % 4 === 3))
            const shifted = await scan({ bowTilt: -7 })
            const added = await scan({ ...single, sunBPower: 1 })
            const third = await scan(single)
            for (let i = 0; i < samples * 4; i++) {
              near(shifted[samples * 4 + i], colors[i], 0.002)
              near(third[i], colors[i])
              if (i % 4 !== 3) near(added[i], 2 * colors[i])
            }
            for (const patch of [{ sunBPower: 0 }, { sunBSpill: 0 }, { sunBAlt: -10 }]) {
              const hidden = await scan(patch)
              dark(mist ? hidden : hidden.filter((_, i) => i % 4 !== 3))
            }
          }
          if (!mist) {
            dark(await measure({ ...methane, freeze: 100 }))
            dark(await measure({ ...water, liquid: 'Liquid metal' }))
            dark((await measure({ ...methane, bowGain: 0 })).filter((_, i) => i % 4 !== 3))
          }
        },
      ))

if (process.env.CASCADE_DAWN) {
  test('GPU lens samples agree with picking to a quarter pixel at 16K and the ND gradient follows the film', () =>
    sweep('output', `
      let p=vec2f(vec2u(id.x%64u,id.x/64u))/63.;
      result[index]=vec4f(sampleObjective(magnifiedUV(p)),1.);
    `, 1, async (measure) => {
      const rig = new m.CameraRig()
      for (const lensProfile of m.lensProfiles) {
        const s = { ...m.defaults, lensProfile, lensCharacter: 200, opticalFilter: 'Graduated ND',
          gradStops: 3, gradSoftness: 20, bubbleRadius: 31, bubbleScale: 3, bubbleEdge: 27 }
        rig.update(16 / 9, s.fov, 0, s)
        const data = await measure(s)
        for (let i = 0; i < samples; i++) {
          const p = { x: (i % 64) / 63, y: Math.floor(i / 64) / 63 }
          const source = rig.scenePoint(p)
          near(data[4 * i], source.x, .25 / 16384)
          near(data[4 * i + 1], source.y, .25 / 16384)
        }
        const { falloff } = m.lensCharacter(s)
        near(data[2], 3 + falloff)
        near(data.at(-2), falloff)
      }
    }))

  test('GPU heat refraction between magnifier and profile agrees with the last displayed frame', () =>
    sweep('output', `
      let p=vec2f(vec2u(id.x%64u,id.x/64u))/63.;
      result[index]=vec4f(sampleObjective(airSource(magnifiedUV(p))),1.);
    `, 1, async (measure) => {
      const rig = new m.CameraRig()
      const s = { ...m.defaults, lensProfile: '17 mm Ultra wide', lensCharacter: 200,
        bubbleRadius: 31, bubbleScale: 3, shimmerAir: 8, shimmerRate: -1.5, shimmerSize: .3 }
      rig.update(16 / 9, s.fov, 0, s)
      rig.pictureTime = 17.2
      const data = await measure(s)
      for (let i = 0; i < samples; i++) {
        const p = { x: (i % 64) / 63, y: Math.floor(i / 64) / 63 }
        const source = rig.scenePoint(p)
        near(data[4 * i], source.x, .5 / 3840)
        near(data[4 * i + 1], source.y, .5 / 2160)
      }
    }, { grain: 'film', time: 17.2 }))

  test('GPU polarizer resolves both Fresnel components at Brewster’s angle and leaves normal incidence alone', () =>
    sweep('pool', `
      let axis=normalize(g.filterAxis.xyz);
      let view=normalize(cross(axis,vec3f(.6,.4,.8)));
      let theta=atan(g.fluid.w);
      let a=view*cos(theta)+axis*sin(theta);
      let b=view*cos(theta)+cross(view,axis)*sin(theta);
      result[index]=vec4f(poolAnalyzer(view,a,cos(theta),1.,0.),poolAnalyzer(view,b,cos(theta),1.,0.),
         poolAnalyzer(view,view,1.,1.,0.),poolAnalyzer(view,a,cos(theta),0.,0.));
    `, 1, async (measure) => {
      for (const filterStrength of [25, 100]) {
        const data = await measure({ opticalFilter: 'Circular polarizer', filterStrength, filterAngle: 42 })
        near(data[0], 1 - filterStrength / 100)
        near(data[1], 1 + filterStrength / 100)
        near(data[2], 1)
        near(data[3], 1)
      }
    }))
}
