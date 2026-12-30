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

test('synced video delay follows the music clock independently of LFO tempo and free spacing', () => {
  const s = { ...m.defaults, tempo: 60, audioTempo: 120, dubBeats: .5, dubSync: 1, dubMs: 375 }
  assert.equal(m.spacing(s), .25)
  assert.equal(m.spacing({ ...s, tempo: 100 }), .25)
  assert.equal(m.spacing({ ...s, audioTempo: 60 }), .5)
  assert.equal(m.spacing({ ...s, dubSync: 0 }), .375)
})

test('three taps follow real timestamps, independent colors, hold, reversal, rewind and wrap', () => {
  const tape = new m.VideoTape()
  const s = { ...m.defaults, dubMix: 65, tempo: 60, audioTempo: 120, dubBeats: .5 }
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

test('held reverse loops stay in motion when four seconds fill less than a tape', () => {
  const s = { ...m.defaults, dubSync: 0, dubMs: 250, dubA: 100, dubB: 0, dubC: 0 }
  const held = { ...s, dubFreeze: 1, dubReverse: 1 }
  for (const fps of [12, 24]) {
    const tape = new m.VideoTape()
    const end = m.tapeFrames - 1
    for (let i = 0; i <= end; i++) tape.frame(s, i / fps)
    for (let i = 0; i <= 8 * fps; i++) {
      const { taps, write } = tape.frame(held, (end + i) / fps)
      assert.equal(write, -1)
      assert.equal(taps[0], end - ((i + fps / 4) % (4 * fps)), `${fps} fps, frame ${i}`)
    }
  }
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

test('photo preparation, cancellation and printing preserve live video returns and a held tape', async () => {
  const { renderer, sim, device, output, rig, maps, s } = setup({
    ...m.defaults, dubMix: 100, dubFreeze: 0, glitch: .5, bashHold: .5, rackBypass: false,
    rackFreeze: true, vtFeedback: 35, vtStrobe: 1, routerEffects: 5,
  })
  const stage = Object.assign(new m.Stage(), { renderer, camera: rig, sim })
  const held = { ...s, dubFreeze: 1, dubReverse: 1 }
  const lab = Object.assign(Object.create(m.Lab.prototype), {
    device, stage, geometry: new m.GeometryBudget(), photoOpen: true, photoFrame: { settings: held, json: '{}', current: () => true },
    canvas: { width: 128, height: 72 },
  })
  Object.assign(device.limits, {
    maxTextureDimension2D: 8192, maxStorageBufferBindingSize: 1 << 27, maxBufferSize: 1 << 28,
  })
  device.createComputePipelineAsync = async spec => device.createComputePipeline(spec)
  device.pushErrorScope = () => {}
  device.popErrorScope = async () => null
  try {
    for (let i = 0; i < 9; i++) {
      sim.signalTime = i / 24
      stage.draw(output, s, 0, 0, 0)
    }
    stage.draw(output, held, 0, 0, 0)
    const { post } = renderer
    const tape = post.picturePasses.tape
    const returns = [
      tape.texture, post.packets.texture, post.returnLoop.texture, post.bus.plates.get(6),
      post.effects.images.still, ...post.effects.images.copies,
    ]
    for (const cancel of ['Preparing', 'Rendering', undefined]) {
      const live = renderer.images
      const result = lab.expose({ edge: 0, samples: 2, budget: 'Normal' }, 'Current', event => {
        if (event.phase === cancel) lab.cancelPhoto()
      })
      if (cancel) await assert.rejects(result, { name: 'AbortError' })
      else assert.equal((await result).type, 'image/png')
      if (cancel === 'Preparing') assert.equal(renderer.images, live)
      else {
        assert.equal(renderer.images, undefined)
        assert.equal(post.effects.picture, undefined)
      }
      stage.draw(output, held, 0, 0, 0)
      assert.equal(post.picturePasses.tape, tape)
      assert.equal(tape.clock.used, 9)
      for (const texture of returns) assert.equal(texture.disposed, false, texture.label)
    }
  } finally {
    stage.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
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

test('the two buses swap and the matrix independently feeds FX, tape and record', () => {
  const a = { ...m.defaults, routerProgram:5, routerPreview:2, routerLever:38, routerEffects:3, routerRecord:0, routerSource:4 }
  assert.deepEqual(m.videoRoute(a),{program:5, preview:2, mix:.38, fx:3, record:0, tape:4})
  const b = { ...a, ...m.takePreview(a) }
  assert.deepEqual(m.videoRoute(b),{program:2, preview:5, mix:0, fx:3, record:0, tape:4})
  assert.deepEqual(m.videoRoute({ ...b,routerBypass:1 }),{program:5,preview:5,mix:0,fx:4,record:0,tape:4})
  for (let i=0;i<6;i++) assert.equal(m.tapeStage({routerSource:m.tapeCodes[i]}),i)
})

test('eight routing memories survive scenes, skip empty keys, reject unrelated values and follow PX24', () => {
  const s = { ...m.defaults, audioTempo:120, audioSwing:0, routerPreview:3, dubMix:63, filter:'CRT', filterMix:.6 }
  assert.equal(m.onPanel({ ...s,routerRecall:8 }).routerProgram,5)
  for (let n=1;n<=8;n++) {
    s.routerBank = m.storeSetup({...s,routerProgram:n%6,routerRecord:n%7,dubMix:10*n,routerEffects:(n+1)%6},n)
  }
  const stored = m.validateSettings(s)
  const saved = m.sceneJSON(stored,new m.CameraRig(),new m.Simulation(),0)
  const roundTrip = m.restoreScene(saved,new m.CameraRig(),new m.Simulation()).settings
  assert.equal(roundTrip.routerBank,s.routerBank)
  const patch = m.presetPatch(0, {...m.preset(0),routerBank:s.routerBank})
  assert.equal(m.validateSettings(m.restorePatch(0,patch,()=>Error('invalid'))).routerBank,s.routerBank)
  for(let n=1;n<=8;n++) {
    const live = m.onPanel({ ...roundTrip, routerRecall:n, flow:17 })
    assert.equal(live.routerProgram,n%6)
    assert.equal(live.routerRecord,n%7)
    assert.equal(live.routerEffects,(n+1)%6)
    assert.equal(live.dubMix,10*n)
    assert.equal(live.flow,17)
  }
  for (const bad of ['[]','x',...['{"flow":1}','{"routerBank":""}','{"routerProgram":6}'].map(value=>
    '['+value+',null,null,null,null,null,null,null]')]) assert.throws(()=>m.validateSettings({...s,routerBank:bad}))
  assert.ok(m.sequencerTarget('routerRecall'))
  assert.ok(m.assignable('routerRecall'))
  const px24=m.videoPattern()
  px24.on=true
  Object.assign(px24.lanes[0],{key:'routerRecall',length:2,low:1,high:8,glide:0})
  px24.lanes[0].values.splice(0,2,0,100)
  const driven=m.validateSettings({...s,px24})
  assert.equal(m.routedPicture(m.modulate(driven,0)).dubMix,10)
  assert.equal(m.routedPicture(m.modulate(driven,.125)).dubMix,80)
  const quarterSwing={...driven,audioSwing:25}
  assert.equal(m.routedPicture(m.modulate(quarterSwing,.125)).dubMix,10)
  assert.equal(m.routedPicture(m.modulate(quarterSwing,.15625)).dubMix,80)
  // At 50% swing the second sixteenth starts at 187.5 ms, still within a 250 ms pair.
  const swung=m.validateSettings({...driven,audioSwing:50})
  assert.equal(m.routedPicture(m.modulate(swung,.125)).dubMix,10)
  assert.equal(m.routedPicture(m.modulate(swung,.1875)).dubMix,80)
  assert.equal(m.routedPicture(m.modulate(swung,.25)).dubMix,10)
  assert.equal(driven.dubMix,63)
  assert.equal(driven.routerRecall,0)
  const detector = { ...s,routes:{ routerRecall:16 } }
  assert.equal(m.routedPicture(m.modulate(detector,0,0)).dubMix,63)
  assert.equal(m.routedPicture(m.modulate(detector,0,.5)).dubMix,40)
  assert.equal(m.routedPicture(m.modulate(detector,0,1)).dubMix,80)
  const lfo = { ...s,routes:{ routerRecall:1 },shapeA:'Square',depthA:100,phaseA:0,
    routeRanges:{routerRecall:{1:{min:1,max:8,scale:1,curve:1}}} }
  assert.equal(m.routedPicture(m.modulate(lfo,0)).dubMix,80)
  assert.equal(m.routedPicture(m.modulate({...lfo,phaseA:180},0)).dubMix,10)
})

test('monitoring a 4K picture uses a small preview without a full-size switch or a tape overwrite', () => {
  const { renderer,rig,sim,device,s,output,maps }=setup(m.defaults)
  const plates = []
  const create = device.createTexture
  device.createTexture = spec => {
    const image = create(spec)
    if (spec.label?.startsWith('VR-85 tap')) plates.push(image)
    return image
  }
  try {
    renderer.previewMonitor=true
    const draw = patch => {
      device.log.draws.length=0
      renderer.render(output,rig,sim,{...s,routerPreview:0,...patch},0)
      return device.log.draws.map(([,name])=>name)
    }
    assert.ok(!draw({}).includes('dissolve'))
    assert.equal(plates.length,0)
    const image=renderer.previewTexture
    assert.equal(image.format,'rgba8unorm')
    assert.ok(image.width*image.height<=57600)
    assert.ok(draw({dubMix:50,routerSource:1}).includes('record'))
    assert.equal(renderer.previewTexture,image)
    for (const routerPreview of [1,2,3]) {
      assert.ok(draw({routerPreview,glitch:.5,bashSort:20,bashBypass:false}).includes('pickup'))
      assert.equal(renderer.previewTexture,image)
    }
    assert.ok(draw({routerLever:50}).includes('dissolve'))
    assert.equal(renderer.previewTexture.width,output.width)
    renderer.recordingMonitor=true
    draw({routerRecord:2})
    assert.equal(renderer.recordingTexture.width,output.width)
    assert.ok(renderer.previewTexture.width < output.width)
    const last=renderer.previewTexture
    renderer.previewMonitor=renderer.recordingMonitor=false
    draw({})
    assert.equal(renderer.previewTexture,undefined)
    assert.ok(last.disposed)
    assert.ok(plates.every(plate=>plate.disposed))
  } finally { renderer.destroy(); output.destroy(); maps.destroy() }
  assert.equal(device.log.live,0)
})

test('capture routes a print through Program without reusing live feedback', () => {
  const { renderer, rig, sim, device, s, output, maps } = setup({
    ...m.defaults, routerProgram: 4, routerPreview: 5, vtVideo: 0, vtSetup: 0,
  })
  const plan = m.photoPlan(output.width, output.height, { edge: 0, samples: 1, budget: 'Normal' })
  const print = rig.exposure(plan, m.photoSample(plan, 0, 0))
  const create = device.createBindGroup
  const inputs = []
  device.createBindGroup = spec => {
    const from = spec.entries.find(e => e.binding === 1)?.resource.texture
    const to = spec.entries.find(e => e.binding === 4)?.resource.texture
    if (from?.label?.startsWith('VR-85 tap') && to) inputs.push([from.label, to.label])
    return create(spec)
  }
  try {
    sim.paused = true
    renderer.render(output, rig, sim, { ...s, routerEffects: 5 }, 0)
    const live = renderer.post.bus.plates.get(6)
    renderer.render(output, print, sim, s, 0)
    renderer.render(output, print, sim, { ...s, routerEffects: 5, routerLever: 50 }, 0)
    assert.deepEqual(inputs, [
      ['VR-85 tap 4', 'VR-85 tap 4'],
      ['VR-85 tap 4', 'VR-85 tap 4'],
      ['VR-85 tap 4', 'VR-85 tap 5'],
    ])
    const tile = renderer.post.activeBus
    assert.notEqual(tile, renderer.post.bus)
    assert.equal(tile.plates.has(6), false)
    renderer.releaseTargets()
    assert.equal(tile.plates.size, 0)
    assert.equal(live.disposed, false)
  } finally { renderer.destroy(); output.destroy(); maps.destroy() }
  assert.equal(device.log.live, 0)
})

test('live mixer routes survive swaps, delayed FX feedback and teardown', () => {
  const { renderer,rig,sim,device,s,output,maps }=setup({...m.defaults,dubMix:70,vtFeedback:35})
  try {
    renderer.previewMonitor=renderer.recordingMonitor=true
    for (let i=0;i<6;i++) {
      sim.signalTime += .1
      device.log.draws.length=0
      renderer.render(output,rig,sim,{...s,routerPreview:i,routerProgram:5-i,
        routerSource:i,routerEffects:i,routerRecord:(i+1)%6,routerLever:50},0)
      const passes=device.log.draws.map(([,name])=>name)
      assert.equal(passes.filter(n=>n==='dissolve').length,1)
      assert.equal(passes.filter(n=>n==='record').length,1)
      assert.ok(renderer.previewTexture)
      assert.ok(renderer.recordingTexture)
      assert.notEqual(renderer.previewTexture,renderer.recordingTexture)
      if (i>=3) assert.ok(passes.indexOf('record')>passes.indexOf('dissolve'))
    }
    renderer.previewMonitor=renderer.recordingMonitor=false
    renderer.render(output,rig,sim,m.defaults,0)
    assert.equal(renderer.previewTexture,undefined)
    assert.equal(renderer.recordingTexture,undefined)
  } finally { renderer.destroy(); output.destroy(); maps.destroy() }
  assert.equal(device.log.live,0)
})
