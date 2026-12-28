import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setup, m, globalsLength, readGlobal } from './gpu-commands.mjs'

test('picture apps have unique owners and persist only their controls and mappings', () => {
  const sim = new m.Simulation(), camera = new m.CameraRig()
  const scene = { ...m.defaults, ...m.penLooks['Molten comet'], ...m.dubLooks['Mirror pool'],
    emitCount: 54, emitShape: 4, rigKick: 2, lensMotion: .7, routerSource: 2,
    routes: { penLight: 17, dubMix: 2 }, routeAmounts: { penLight: { 1: -.2 } } }
  const { settings } = m.restoreScene(m.sceneJSON(scene, camera, sim, 0), camera, sim)
  for (const [id, dials] of Object.entries({
    videodub: m.dub, lightwriter: m.writer, router: m.router, lens: m.motion, grip: m.shake, dryft: m.emitter,
  })) for (const key of m.keysOf(dials)) {
    assert.equal(m.instrumentFor(key), id, key)
    assert.equal(settings[key], scene[key], key)
  }
  assert.deepEqual(settings.routes, scene.routes)
  assert.deepEqual(settings.routeAmounts, scene.routeAmounts)
})

test('router feeds independent stages, cuts them, and restores each programmed level', () => {
  const source = { ...m.defaults }
  for (const strip of m.strips) {
    Object.assign(source, m.patchStrip(source, strip, true))
    assert.equal(m.inCircuit(source, strip), true, strip)
    const cut = { ...source, ...m.patchStrip(source, strip, false) }
    assert.equal(m.inCircuit(m.routedPicture(cut), strip), false, strip)
    assert.deepEqual({ ...cut, ...m.patchStrip(cut, strip, true) }, source)
  }
  const before = { ...source, routerBypass: 1 }
  const preview = m.routedPicture(before)
  for (const strip of m.strips) {
    assert.equal(m.inCircuit(preview, strip), false, strip)
    assert.equal(m.inCircuit(before, strip), true, strip)
  }
  assert.equal(m.routedPicture(source), source)
})

test('three taps follow real timestamps, independent colors, hold, reversal, rewind and wrap', () => {
  const tape = new m.VideoTape()
  const s = { ...m.defaults, dubMix: 65, tempo: 120, dubBeats: .5 }
  for (let i = 0; i < 48; i++) tape.frame(s,i/24)
  const sample = tape.frame(s,2)
  assert.deepEqual([sample.taps[0],sample.taps[4],sample.taps[8]], [42,36,30])
  assert.equal(tape.frame(s,2).write,-1)
  const held = { ...s, dubFreeze:1 }
  assert.deepEqual(tape.frame(held,3).taps,sample.taps)
  assert.equal(tape.frame(held,4).write,-1)
  const back = { ...held,dubReverse:1 }
  const first = tape.frame(back,4).taps[0]
  assert.equal(tape.frame(back,4.25).taps[0],first-6)
  const colors = { ...s, dubA:0, dubB:0, dubC:0, dubRed:250, dubBlue:500 }
  assert.deepEqual(tape.frame(colors,4.25).taps.slice(0,4), [42,-1,36,1])
  assert.equal(tape.frame(s,0).write,0)
  for (let i = 1; i < 200; i++) tape.frame(s,i/24)
  const wrapped = tape.frame({ ...s, dubSync:0, dubMs:500 },200/24)
  assert.equal(wrapped.write,200 % m.tapeFrames)
  assert.equal(wrapped.taps[0],188 % m.tapeFrames)
  assert.equal(new m.VideoTape().frame(s,0).taps[0],-1)
})

test('new render passes order camera, Bash and Rack sends before PHiLTER and free their histories', () => {
  const { device, renderer, rig, sim, output, maps, s } = setup({ ...m.defaults, ...m.rackProgram(0),
    glitch:.5, bashSort:.6, dubMix:50, penLight:1, emitCount:110, lensMotion:.8, filter:'CRT' })
  const run = patch => {
    device.log.draws.length = device.log.uniforms.length = 0
    renderer.render(output,rig,sim,{ ...s,...patch },0)
    return device.log.draws.map(([,name])=>name).filter(name =>
      ['glow','streak','camera','pickup','dataBusFS','videoRackFS','echo','record','display'].includes(name))
  }
  try {
    const start = ['glow','glow','streak']
    const tail = ['videoRackFS','echo','record','display']
    assert.deepEqual(run({ routerSource:2 }),[...start,'camera','dataBusFS',...tail])
    sim.signalTime += .1
    assert.deepEqual(run({ routerSource:1 }),[...start,'dataBusFS','pickup',...tail])
    sim.signalTime += .1
    assert.deepEqual(run({}),[...start,'dataBusFS',...tail])
    assert.deepEqual(run({ dubFreeze:1 }),[...start,'dataBusFS','videoRackFS','echo','display'])
    const live = device.log.live
    assert.deepEqual(run({routerBypass:1}),start)
    assert.ok(device.log.live < live)
    assert.deepEqual(run(m.defaults),[])
    assert.deepEqual(run({...m.defaults,dubMix:35}),['echo','record','display'])
    const bits = readGlobal(device.log.uniforms.find(u=>u.length===globalsLength),'videoPass')
    assert.equal(bits[1],1,'defer composite exactly once when only the delay runs')
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live,0)
})

test('handheld motion is deterministic, axis-selective and respects reduced motion', () => {
  const rig = new m.CameraRig()
  const s = { ...m.defaults, intro:0, breath:0 }
  const shot = settings => {
    rig.update(1.6,55,0,settings)
    return rig.vp.elements.slice()
  }
  const still = shot(s), shaking = { ...s,rigShake:1,rigKick:.6,rigBuzz:.5 }
  assert.notDeepEqual(shot(shaking),still)
  assert.deepEqual(shot(shaking),shot(shaking))
  assert.deepEqual(shot({...shaking,rigYaw:0,rigPitch:0,rigRoll:0}),still)
  rig.reducedMotion = true
  assert.deepEqual(shot(shaking),still)
})

test('replay flow moves a textured patch halfway and holds hard cuts', () => {
  const w = 48, h = 32
  const frame = dx => {
    const image = new Uint8ClampedArray(w*h*4)
    for (let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const k = (x+y*w)*4
      const gray = x < dx ? 0 : ((x-dx)*37+y*27+(x-dx)*y*3)%127
      image.fill(gray,k,k+3)
      image[k+3] = 255
    }
    return image
  }
  const a = frame(0), b = frame(4), mid = frame(2), pixels = new Uint8ClampedArray(a.length)
  const field = m.flowField(a,b,w,h)
  m.betweenFrames(field,a,b,pixels,.5)
  for (let y=9;y<22;y++) for (let x=12;x<32;x++) {
    const i = 4*(y*w+x)
    assert.equal(pixels[i],mid[i])
  }
  const white = new Uint8ClampedArray(a.length).fill(255)
  const cut = m.flowField(a,white,w,h)
  assert.equal(cut.cut,true)
  m.betweenFrames(cut,a,white,pixels,.75)
  assert.deepEqual(pixels,white)
})

if (process.env.CASCADE_DAWN) test('WebGPU routes actual delayed colors and depth-tests ribbons and jets', async () => {
  const { checkPicturePixels } = await import('./picture-pixels.mjs')
  await checkPicturePixels()
})
