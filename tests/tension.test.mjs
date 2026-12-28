import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

const water = m.defaults
const near = (x, target, tolerance = 1e-10) => assert.ok(Math.abs(x - target) <= tolerance, `${x} ≉ ${target}`)

test('TENSION scales the meniscus and wave packet in metres and seconds', () => {
  const s = m.tensionSample(water)
  near(s.length, .00271321, 1e-8)
  near(s.speed, .230723, 1e-6)
  near(s.rise, .00140446, 1e-8)
  near(s.bend, Math.tan(Math.PI / 24))
  near(s.volume * 1e9, 34.69, .01)
  const dip = m.capillarySurface({ ...water, contactAngle: 120 })
  near(dip.rise, -s.rise)
  near(dip.bend, -s.bend)
  const flat = m.capillarySurface({ ...water, contactAngle: 90 })
  assert.equal(flat.rise, 0)
  assert.equal(flat.bend, 0)
  for (const patch of [{ tension: 288 }, { density: water.density / 4 }, { gravity: water.gravity / 4 }]) {
    const other = m.tensionSample({ ...water, ...patch })
    near(other.length, s.length * 2)
    near(other.rise, s.rise * 2)
    near(other.volume, s.volume * 4)
    near(other.speed, s.speed * Math.sqrt(patch.gravity ? .5 : 2))
  }
})

test('the wave packet travels at the readout speed and loses amplitude to viscosity', () => {
  const s = m.tensionSample(water), age = .085
  const centre = age * s.speed, distance = centre + Math.PI / 2 * s.length
  near(m.rippleHeight(s, centre, age), 0)
  const crest = m.rippleHeight(s, distance, age)
  assert.ok(crest > 0)
  const thick = m.tensionSample({ ...water, viscosity: 20 * water.viscosity })
  near(thick.speed, s.speed)
  near(m.rippleHeight(thick, distance, age) / crest,
    Math.exp(-2 * (thick.viscosity - s.viscosity) * age / s.length ** 2))
  near(m.rippleHeight({ ...s, waves: 2 }, distance, age), crest * 2)
  assert.equal(m.rippleHeight({ ...s, waves: 0 }, distance, age), 0)
  assert.equal(m.rippleHeight(s, distance, -age), 0)
})

test('the wall curve meets the selected angle, then levels off over the capillary length', () => {
  for (const contactAngle of [5, 30, 60, 89, 90, 91, 143, 175]) {
    const s = m.tensionSample({ ...water, contactAngle })
    const curve = m.wallCurve(s), step = 1e-6 * s.length
    const start = curve.at(0), next = curve.at(step)
    near(start.distance, 0)
    near(start.fraction, 1)
    // A unit tangent points away from the wall and toward the far waterline.
    const angle = contactAngle * Math.PI / 180
    near(next.distance / step, Math.sin(angle), 1e-6)
    near(s.rise * (next.fraction - 1) / step, -Math.cos(angle), 1e-6)
    let prior = start
    for (let j = 1; j <= 100; j++) {
      const p = curve.at(s.length * j / 10)
      assert.ok(p.distance > prior.distance && p.fraction < prior.fraction && p.fraction > 0)
      prior = p
    }
    near(prior.distance + curve.extra, s.length * 10, 1e-10)
    assert.ok(prior.fraction < .00006)
  }
})

test('the pendant conserves its ideal release volume as its neck closes, even at the dial limits', () => {
  for (const patch of [{}, { density: 15000, gravity: 25, tension: 1 }, { density: 100, gravity: .5, tension: 500 }]) {
    const sample = m.tensionSample({ ...water, ...patch })
    for (const neck of [1, .73, .5, .14, 0]) {
      const { height, profile } = m.pendant(sample.radius, neck)
      near(profile(-1).radius, neck * m.tip)
      assert.equal(profile(1).radius, 0)
      if (!neck) {
        near(profile(0).radius, sample.radius)
        near(height, 2 * sample.radius)
      }
      const steps = 4096
      let sum = 0
      for (let i = 0; i < steps; i++) sum += profile((2 * i + 1) / steps - 1).radius ** 2
      near(Math.PI * height * sum / steps / sample.volume, 1, .000001)
    }
  }
})

test('after pinch-off the drop rounds about its falling centre of mass and touches the bath on cue', () => {
  const s = m.tensionSample(water), gap = .008
  const first = m.releaseFrame(s, .14, gap), last = m.releaseFrame(s, .6, gap)
  near(first.top, 0)
  near(last.top + last.drop.height, gap)
  const centre = frame => frame.top + frame.drop.centre
  for (let i = 0; i <= 100; i++) {
    const t = i / 100, frame = m.releaseFrame(s, .14 + .46 * t, gap)
    near(centre(frame), centre(first) + t * t * (centre(last) - centre(first)))
    assert.ok(frame.top >= 0)
  }
})

test('the sample uses the same blend as the scene, exactly once, without changing inlet A', () => {
  for (const patch of [
    { liquidB: 'Honey', liquidMix: 50, mixSurface: .2 },
    { liquidB: 'Oil', liquidMix: 100 },
    { liquidB: 'Liquid metal', liquidMix: 17, mixDoseC: 14, mixDoseD: 50, mixDrag: 1.5, metalTension: 290 },
  ]) {
    const authored = Object.freeze({ ...water, tension: 110, ...patch })
    const sample = m.tensionSample(authored), mixed = m.liquidState(authored)
    near(sample.tension, mixed.tension)
    near(sample.length, m.capillaryLength(mixed))
    near(sample.viscosity, m.filmCoefficients(mixed).diffusivity)
    if (patch.liquidMix === 100) {
      assert.equal(sample.name, 'Oil')
      assert.equal(sample.water, 0)
      assert.equal(sample.tension, 32)
    }
    assert.equal(authored.tension, 110)
  }
})

test('edits survive a scene patch and old files receive the contact and ripple defaults', () => {
  const patch = { tension: 123, contactAngle: 144, capillaryWaves: .57 }
  const s = m.applyPatch(m.preset(0), patch)
  const saved = m.presetPatch(0, s)
  const restored = m.validateSettings(m.restorePatch(0, saved, () => Error('invalid patch')))
  for (const key of m.tensionKeys) assert.equal(restored[key], patch[key])
  const old = { ...s }
  delete old.contactAngle
  delete old.capillaryWaves
  const upgraded = m.validateSettings(old)
  assert.equal(upgraded.contactAngle, 60)
  assert.equal(upgraded.capillaryWaves, 1)
  assert.equal(upgraded.tension, 123)
})

test('the sheet drives its own ripples and the pool samples only fresh impacts', () => {
  const { device, maps, output, renderer, rig, sim, s } =
    setup({ ...water, contactAngle: 136, tension: 128, capillaryWaves: 1.45 })
  try {
    const nu = m.filmCoefficients(s).diffusivity
    const frame = (patch = {}, time = 1) => m.capillaryUniforms({ ...s, ...patch }, sim.rings, time, nu)
    assert.deepEqual(frame().slice(3, 5), [0, 1.45])
    near(frame({}, 604801)[5], frame()[5])
    sim.rings.set([2, -1, .9, .75], 28)
    assert.deepEqual(frame().slice(3, 5), [1.45, 1.45])
    for (const off of [{ hardFloor: true }, { rippleSize: 0 }, { ripple: 0 }, { capillaryWaves: 0 }])
      assert.deepEqual(frame(off).slice(3, 5), [0, 0])
    assert.equal(frame({}, .5)[3], 0)
    assert.equal(frame({}, 2.2)[3], 0)
    sim.time = 1
    renderer.render(output, rig, sim, s, 0)
    const frames = device.log.uniforms.filter(frame => frame.length === globalsLength)
    assert.ok(frames.length > 0)
    const { length, bend, speed } = m.capillarySurface(s)
    for (const data of frames) {
      assert.deepEqual(readGlobal(data, 'capillary'), [...new Float32Array([length, bend, speed, 1.45])])
      assert.deepEqual(readGlobal(data, 'capillaryTrain'), [...new Float32Array([1.45, 1 / 1.2, 1 / length, 2 * nu / length ** 2])])
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('pool normals match the sample wave and fade beyond pixel resolution', { skip: !process.env.CASCADE_DAWN }, async () => {
  const sample = m.tensionSample(water)
  const code = await withParts(`
    struct TestPool {
      capillary:vec4f, capillaryTrain:vec4f, waves:vec4f, wakeWave:vec4f, wakeSize:vec4f,
      eye:vec4f, rings:array<vec4f,8>, impactAxis:vec4f, cascadePhase:vec4f
    }
    var<private> g:TestPool;
    @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
    @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
      let film=vec4f(${sample.length},${sample.bend},${sample.speed},1.);
      let d=film.x*(1.+f32(id.x)*.5);
      g.capillary=film;g.waves.x=1.;g.wakeSize.x=1.;g.eye.w=.08;
      g.capillaryTrain=vec4f(1.,.15,1./film.x,2.*${sample.viscosity}/(film.x*film.x));
      if(id.y==2u){
        // Measure the driver's sin and cos at the expected phase, without
        // calling the wake function or using its result to set the reference.
        let phase=1.+.5*f32(id.x)-${sample.speed * .08 / sample.length};
        result[id.x+64u]=vec4f(sin(phase),cos(phase),0.,0.);
        return;
      }
      if(id.y==1u){
        g.impactAxis=vec4f(1.,0.,1.,0.);
        g.cascadePhase.z=1.;
        let lane=vec2f(.32+d,1.);
        let current=landingRipples(0.,lane,1.,1.,.1*film.x,1.);
        let dry=landingRipples(0.,lane,1.,0.,0.,1.);
        let gap=landingRipples(0.,vec2f(lane.x,0.),1.,1.,0.,1.);
        g.cascadePhase.z=0.;
        let still=landingRipples(0.,lane,1.,1.,0.,1.);
        result[id.x+32u]=vec4f(current.y,length(dry),length(gap),length(still));
        return;
      }
      g.rings[7].w=1.;
      let p=vec2f(d,0.);
      let slope=fineWakes(p,.1*film.x,1.);
      result[id.x]=vec4f(wallFilm(d,12.*film.x,film),slope.x,length(fineWakes(p,3.*film.x,1.)),length(fineWakes(p,0.,0.)));
    }
  `, 'pool')
  const rows = await shaderProof(process.env.CASCADE_DAWN, code, 32, 3)
  const normal = slope => slope / Math.sqrt(1 + slope * slope)
  let moving = 0
  for (let i = 0; i < 32; i++) {
    const d = sample.length * (1 + .5 * i), h = sample.length / 1000000
    const slope = (m.rippleHeight(sample, d + h, .08) - m.rippleHeight(sample, d - h, .08)) / (2 * h)
    assert.equal(rows[4 * i], 0)
    // The CPU finite difference remains independent of the shader. Limit
    // total error to one signed 16-bit step, then check the derivative much
    // more closely with just the measured sin and cos errors accounted for.
    const actual = rows[4 * i + 1]
    near(actual, normal(slope), 1 / 32768)
    const x = d / sample.length, phase = x - sample.speed * .08 / sample.length
    const ds = rows[4 * (64 + i)] - Math.sin(phase)
    const dc = rows[4 * (64 + i) + 1] - Math.cos(phase)
    near(ds, 0, 1 / 4096)
    near(dc, 0, 1 / 4096)
    // For A(x) sin(phase), the slope error is A' ds + A dc.
    const loss = Math.exp(-.014 * phase ** 2 - 2 * sample.viscosity * .08 / sample.length ** 2)
    const amplitude = .26 * sample.waves * loss / Math.sqrt(1 + x)
    const bias = amplitude * (dc - (.028 * phase + .5 / (1 + x)) * ds)
    near(actual, normal(slope + bias), 1e-6)
    assert.equal(rows[4 * i + 2], 0)
    assert.equal(rows[4 * i + 3], 0)
    const stream = rows.slice(4 * (32 + i), 4 * (33 + i))
    moving += Math.abs(stream[0])
    assert.deepEqual([...stream.slice(1)], [0, 0, 0])
  }
  assert.ok(moving > .1, 'an incoming sheet excites waves without using the splash slots')
})

test('the pool resolves the same contact angle and averages over a pixel of wet glass', { skip: !process.env.CASCADE_DAWN }, async () => {
  const angles = [5, 30, 60, 90, 120, 150, 175]
  const samples = angles.map(contactAngle => m.tensionSample({ ...water, contactAngle }))
  const code = await withParts(`
    @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
    @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
      let bends=array<f32,${angles.length}>(${samples.map(s => s.bend.toFixed(10)).join(',')});
      let film=vec4f(${samples[0].length},bends[id.y],0.,0.);
      let x=f32(id.x)*.07;
      let d=x*film.x;
      result[id.y*32u+id.x]=vec4f(wallHeight(x,film.y),wallFilm(d,0.,film),
        wallFilm(d,.4*film.x,film),wallFilm(d,13.*film.x,film));
    }
  `, 'pool')
  const rows = await shaderProof(process.env.CASCADE_DAWN, code, 32, angles.length)
  for (const [j, sample] of samples.entries()) {
    const curve = m.wallCurve(sample)
    // Independent inversion of the glass by bisection, in capillary lengths.
    const height = x => {
      let lo = 0, hi = x + 1
      for (let step = 0; step < 50; step++) {
        const mid = (lo + hi) / 2
        if (curve.at(mid * sample.length).distance < x * sample.length) lo = mid
        else hi = mid
      }
      return sample.rise / sample.length * curve.at(hi * sample.length).fraction
    }
    for (let i = 0; i < 32; i++) {
      const k = (j * 32 + i) * 4, x = i * .07, lo = Math.max(0, x - .2), hi = x + .2
      const step = .0000001
      const slope = i ? (height(x - step) - height(x + step)) / (2 * step) : 1 / Math.tan(angles[j] * Math.PI / 180)
      near(rows[k], height(x), .0001)
      near(rows[k + 1], slope, .0005)
      near(rows[k + 2], (height(lo) - height(hi)) / (hi - lo), .0005)
      assert.equal(rows[k + 3], 0)
    }
  }
})
