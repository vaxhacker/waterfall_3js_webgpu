import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const sources = [
  'settings',
  'camera',
  'dynamics',
  'terrain',
  'environment',
  'channel',
  'config',
  'share',
  'sidechain',
  'sidechain-presets',
  'environmental-acoustics',
  'echo',
  'environmental-design',
  'environmental-water',
  'audio-nodes',
  'audio-design',
  'reverb',
  'modulation',
]
const { outputFiles } = await build({
  stdin: {
    contents: sources.map((file) => `export * from './src/sim/${file}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  write: false,
})
const {
  defaults,
  controls,
  CameraRig,
  Simulation,
  Terrain,
  Sidechain,
  ChainFollower,
  impactPresets,
  STEP,
  riverPoint,
  areaResponse,
  echoProjection, echoKeys, echoClick, echoPlayer,
  sensors,
  waterfallInput,
  waterfallPresets,
  areaReverb,
  areaPresets,
  sceneJSON,
  restoreScene,
  shareURL,
  readShare,
  validateSettings,
  assignable,
  modulate,
  advanceLive,
  liveSettings,
  waterfallMotion,
  waterfallSound,
  addChainRoutes,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

const settings = { ...defaults, senseFalls: 100, fallDelay: 1, fallSmoothing: 0, pulse: 0 }
const close = (actual, expected, tolerance = 1e-10) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)

async function connect(s) {
  const sim = new Simulation()
  const chain = new Sidechain(() => assert.fail('Water must never consult the playback graph'))
  await chain.connect('Water')
  chain.area = areaResponse(s)
  sim.waterInput = chain
  return { sim, chain }
}

test('environment controls are opt-in, validated, mappable and compatible with older scenes', async () => {
  assert.equal(defaults.senseFalls, 0)
  assert.equal(defaults.audioArea, 0)
  const keys = [...Object.keys(waterfallInput.defaults), ...Object.keys(areaReverb.defaults)]
  const legacy = JSON.parse(sceneJSON(defaults, new CameraRig(), new Simulation(), 0))
  for (const k of keys) {
    assert.ok(assignable(k))
    assert.throws(() => validateSettings({ ...defaults, [k]: controls[k][2] + 1 }))
    delete legacy.settings[k]
  }
  const loaded = restoreScene(JSON.stringify(legacy), new CameraRig(), new Simulation()).settings
  for (const k of keys) assert.equal(loaded[k], defaults[k])
  const s = {
    ...settings,
    ...waterfallPresets['Deep pool'],
    ...areaPresets['Below the pool'],
    audioListen: 37.125, audioSourceX:-1.52, audioSourceY:.5, audioSourceZ:-.8, audioEchoRight:22.5,
    sensePool: 12.375,
    routes: { audioAbsorb: 17, senseRiver: 16 },
    routeAmounts: { audioAbsorb: { 1: 0.23, 16: -0.54 }, senseRiver: { 16: 0.38 } },
  }
  const sim = new Simulation()
  sim.tick(s)
  const url = new URL(await shareURL(sceneJSON(s, new CameraRig(), sim, 0), 'https://example.test/'))
  const copy = new Simulation()
  const saved = restoreScene(await readShare(url.hash), new CameraRig(), copy)
  assert.deepEqual(saved.settings, s)
  assert.deepEqual(copy.transit.snapshot(), sim.transit.snapshot())
  assert.equal(copy.waterInput, undefined)
})

test('echo map is the same bounded set of paths and delays that feed the audio heads',()=>{
  const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  const camera=new CameraRig()
  camera.update(1,42,0)
  for(const patch of Object.values(areaPresets)){
    for(const wet of [0,38,86,100])for(const sign of [-1,1]){
      const s={...defaults,...patch,region:'Cavern',audioImmersion:wet,audioSourceX:12*sign,audioSourceY:sign*8,audioSourceZ:12*sign}
      const a=areaResponse(s,undefined,camera.camera)
      const [lo,hi]=a.bounds
      close(a.distance,d(a.source,a.listener))
      assert.ok(a.speed>250&&a.speed<1500)
      for(const [i,t] of a.taps.entries()){
        close(t.path,d(a.source,t.point)+d(t.point,a.listener))
        close(t.delay,Math.max(.0005,Math.min(.48,(t.path-a.distance)/a.speed*s.audioSize/100)))
        for(let j=0;j<3;j++)assert.ok(t.point[j]>=lo[j] && t.point[j]<=hi[j])
        const trim=areaResponse({...s,[echoKeys[i]]:50},undefined,camera.camera)
        const open=areaResponse({...s,[echoKeys[i]]:100},undefined,camera.camera)
        close(trim.taps[i].gain,.5*open.taps[i].gain)
        assert.ok(trim.decay<=open.decay && trim.taps[i].path===t.path)
      }
      for(const view of ['Plan','Height']){
        const map=echoProjection(a,view)
        assert.equal(map.hits.length,6)
        for(const [x,y] of [map.source,map.listener,...map.hits]){
          assert.ok(x>=13.999 && y>=13.999 && x<=294.001 && y<=138.001)
        }
      }
    }
  }
})
test('ping audio follows position, delay and gain, stays bounded and keeps the first sound dry',()=>{
  const peak=a=>a.reduce((p,v)=>Math.max(p,Math.abs(v)),0)
  const area=areaResponse({...defaults,...areaPresets['Stone chamber'],region:'Cavern',audioPredelay:96})
  for(const rate of [32000,44100,48000,96000]){
    for(const mode of [0,1,2,3,4,5,'early','mix']){
      const [l,r]=echoClick({area,mode},rate)
      if (mode === 'mix') assert.deepEqual(echoClick({ mode, track: 'TapeA' }, rate), [l, r])
      assert.ok(l.length===r.length&&peak(l)>0&&Math.max(peak(l),peak(r))<.16)
      assert.deepEqual(l.slice(0,.03*rate), r.slice(0,.03*rate))
      if(typeof mode!=='number')continue
      const t=area.taps[mode]
      const start=Math.round((area.predelay+t.delay)*rate)
      assert.equal(peak(l.slice(.045*rate,start)),0)
      assert.ok(peak(l.slice(start))+peak(r.slice(start))>0)
      close(peak(l.slice(start)) / Math.max(1e-15,peak(r.slice(start))),1/Math.tan((t.pan+1)*Math.PI/4),1e-4)
    }
  }
  const dry=areaResponse({...defaults,...Object.fromEntries(echoKeys.map(k=>[k,0]))})
  assert.ok(Number.isFinite(dry.decay) && dry.taps.every(t=>t.gain===0))
  assert.equal(echoClick({area:dry,mode:'early'},48000)[0].length,Math.ceil(.042*48000))
})

test('a pending return strike cannot leak onto the dry bus or replace a newer ping', () => {
  const targets = [], starts = []
  const ctx = {
    sampleRate: 48000,
    currentTime: 1,
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => ({
      connect: (target) => targets.push(target),
      start: (time) => starts.push(time),
      stop() {},
    }),
  }
  const nodes = { ctx, track: (source) => source }
  const request = { mode: 'mix', track: 'TapeA', previewTaps: true }
  const plain = echoPlayer(nodes, 'master', 'dry', 'room', () => 'strip')
  assert.equal(plain.play(request), false)
  let pending
  const player = echoPlayer(nodes, 'master', 'dry', 'room', () => 'strip', (strike) => {
    pending = strike
    return true
  })
  assert.equal(player.play({ ...request, track: 'TapeB' }), false)
  assert.equal(player.play(request), true)
  player.stop()
  assert.equal(pending('late bank'), false)
  assert.deepEqual(targets, [])
  assert.equal(player.play(request), true)
  assert.equal(player.play({ mode: 'mix' }), true)
  assert.equal(pending('older bank'), false)
  assert.deepEqual(targets, ['dry', 'room'])
  assert.equal(player.play(request), false)
  ctx.currentTime += 0.2
  assert.equal(player.play(request), true)
  assert.equal(pending('wet bank'), true)
  assert.equal(pending('duplicate'), false)
  assert.deepEqual(targets, ['dry', 'room', 'wet bank'])
  assert.deepEqual(starts, [1, 1.2])
})

test('zero waterfall blend exactly preserves contacts, signed depth and threshold response', async () => {
  const s = {
    ...settings,
    senseFalls: 0,
    senseContacts: 0,
    senseReflections: 100,
    senseRadius: 2,
    senseX: 0,
    senseZ: 2,
    chainDepth: -60,
    chainAdsr: 51,
    chainPeak: 38,
    chainHold: 39,
  }
  const { sim, chain } = await connect(s)
  const original = new ChainFollower()
  for (let i = 0; i < 240; i++) {
    const hit = i % 63 === 0 ? 0.8 : 0
    chain.impact(s, 'senseDrops', hit, 1, 2)
    sim.tick(s)
    const amplitude = hit * 0.75
    original.sample(s, amplitude * 0.58, amplitude, STEP)
    close(chain.level, original.level)
    close(chain.value, original.level * -0.6)
    assert.equal(chain.stage, original.envelope.stage)
    assert.equal(chain.pickup, undefined)
  }
})

test('travel delay reaches the lip, sheet and impact in order and reverses with the cascade', async () => {
  for (const direction of [1, -1]) {
    const s = { ...settings, fallDirection: direction }
    const { sim, chain } = await connect(s)
    sim.tick({ ...s, flow: 0 })
    const first = {}
    for (let tick = 1; tick <= 480; tick++) {
      sim.tick(s)
      for (const key of sensors) if (chain.pickup.levels[key] > s[key] * 0.0008) first[key] ??= tick
    }
    const front = direction > 0 ? first.senseLip : first.sensePlunge
    const back = direction > 0 ? first.sensePlunge : first.senseLip
    assert.equal(front, 1)
    assert.ok(front < first.senseSheet && first.senseSheet < back, JSON.stringify(first))
    assert.ok(
      first.sensePlunge < first.sensePool && first.sensePool < first.senseSubmerged,
      JSON.stringify(first),
    )
  }
  const { sim, chain } = await connect(settings)
  sim.tick({ ...settings, flow: 0 })
  sim.tick({ ...settings, fallDelay: 0 })
  assert.ok(chain.pickup.levels.sensePlunge > 0)
})

test('frozen, suspended or dry falls do not manufacture a signal, even at maximum trim', async () => {
  for (const patch of [{ flow: 0 }, { freeze: 100 }, { fallDirection: 0 }]) {
    const s = {
      ...settings,
      ...patch,
      riverEnabled: true,
      riverLinked: true,
      chainGain: 48,
      chainPeak: 100,
      chainGate: -90,
      chainAdsr: 92,
    }
    const { sim, chain } = await connect(s)
    sim.advance(0.1, s)
    assert.equal(chain.input, 0)
    assert.equal(chain.level, 0)
    assert.equal(chain.stage, 'Idle')
    for (const key of sensors) assert.equal(chain.pickup.levels[key], 0, key)
  }
})

test('an independent river responds to channel speed, circulation and localized wakes', async () => {
  const s = {
    ...settings,
    ...waterfallPresets['River bend'],
    flow: 0,
    riverEnabled: true,
    riverLinked: false,
    riverVelocity: 2,
    senseRadius: 1,
  }
  const station = riverPoint(s, 7)
  s.senseX = station.x
  s.senseZ = station.z
  const { sim, chain } = await connect(s)
  sim.tick(s)
  const slow = chain.input
  assert.ok(slow > 0)
  sim.tick({ ...s, riverVelocity: 4 })
  assert.ok(chain.input > 2 * slow)
  const edge = riverPoint(s, 7, 0.47)
  sim.tick({ ...s, riverShear: 1, senseX: edge.x, senseZ: edge.z })
  assert.ok(chain.input > 0 && chain.input < slow)
  sim.tick({ ...s, senseX: 11 })
  assert.equal(chain.input, 0)
  sim.tick({ ...s, riverVelocity: 0 })
  assert.equal(chain.input, 0)
  sim.riverWakes.hit(station, sim.time, 0.62)
  sim.tick({ ...s, riverVelocity: 0 })
  assert.ok(chain.input > 0)
  sim.tick({ ...s, riverEnabled: false })
  assert.equal(chain.input, 0)
})

test('the sheet follows jet aeration, launch speed and the selected part of its flight', async () => {
  const s = {
    ...settings,
    ...waterfallPresets['Inside the sheet'],
    flow: 10.5,
    jetAir: 0,
    jetLaunch: 0,
    reach: 1,
    wind: 0,
    lip: 0.56,
    chainGain: 0,
  }
  const { sim, chain } = await connect(s)
  sim.tick(s)
  const clear = chain.input
  assert.ok(clear > 0)
  sim.tick({ ...s, jetAir: 90 })
  assert.ok(chain.input > clear)
  sim.tick({ ...s, jetLaunch: 100 })
  assert.ok(chain.input > clear)
  const u = 8 / 15
  const local = { ...s, senseX: -0.72 + 0.19 * u * u, senseZ: -3.26 + u * 2.23, senseRadius: 0.08 }
  sim.tick(local)
  assert.ok(chain.input > 0 && chain.input < clear)
  sim.tick({ ...local, senseX: local.senseX + 0.5 })
  assert.ok(chain.input > 0)
  sim.tick({ ...local, senseX: 5 })
  assert.equal(chain.input, 0)
})

test('the spatial pickup tracks wind and throw at the real plunge line', async () => {
  const s = {
    ...settings,
    ...waterfallPresets['First impact'],
    flow: 10.5,
    wind: 0,
    lip: 0.4,
    reach: 1,
    senseX: -0.53,
    senseZ: -0.91,
    senseRadius: 0.24,
  }
  const { sim, chain } = await connect(s)
  sim.tick(s)
  assert.ok(chain.input > 0)
  sim.tick({ ...s, wind: 4 })
  assert.equal(chain.input, 0)
  sim.tick({ ...s, senseX: -0.27, senseRadius: 0.04 })
  assert.ok(chain.input > 0)
  sim.tick({ ...s, senseZ: s.senseZ + 0.45, senseRadius: 0.04, impactWidth: 0.2 })
  assert.equal(chain.input, 0)
  sim.tick({ ...s, senseZ: s.senseZ + 0.45, senseRadius: 0.04, impactWidth: 1.7 })
  assert.ok(chain.input > 0)
  sim.tick({ ...s, reach: 2 })
  assert.equal(chain.input, 0)
  sim.tick({ ...s, reach: 2, senseZ: 1.32 })
  assert.ok(chain.input > 0)
})

test('pool wave impulses are consumed once per hit, with a slower response at depth', async () => {
  const s = { ...settings, flow: 0, spray: 0, senseContacts: 0, senseReflections: 0 }
  const a = await connect(s),
    b = await connect(s)
  const point = new CameraRig().target.set(0, 0, 2)
  for (const { sim } of [a, b]) sim.splash(point, s)
  let last = 0,
    firstDeep = 0
  for (let tick = 0; tick < 120; tick++) {
    a.sim.tick(s)
    b.sim.tick(s)
    b.sim.impacts.length = 0
    close(a.chain.level, b.chain.level)
    const { sensePool, senseSubmerged } = a.chain.pickup.levels
    if (tick) assert.ok(sensePool < last)
    else {
      firstDeep = senseSubmerged
      assert.ok(sensePool > senseSubmerged && firstDeep > 0)
    }
    last = sensePool
    if (tick === 30) assert.ok(senseSubmerged > firstDeep)
  }
  a.sim.impacts.length = 0
  a.sim.splash(point, s)
  a.sim.tick(s)
  assert.ok(a.chain.pickup.levels.sensePool > last)
  const idle = await connect(s)
  idle.sim.tick({ ...s, whirlSpeed: 4 })
  assert.ok(idle.chain.pickup.levels.sensePool > 0)
})

test('pouring real droplets can drive routes from their echoes alone amid steady flow', async () => {
  const s = {
    ...settings,
    ...waterfallPresets['Contact echoes'],
    ...impactPresets['Droplet taps'],
    ...areaPresets['Stone chamber'],
    flow: 16,
    audioArea: 0,
    audioTapeBLevel: -60,
    audioPredelay: 128,
    pourHeight: 0.45,
    pourSpeed: 2.4,
    pourWobble: 0,
    pourSpread: 0,
  }
  Object.assign(s, addChainRoutes(s, waterfallMotion))
  const { sim, chain } = await connect(s)
  sim.advance(0.1, s)
  assert.equal(chain.value, 0)
  sim.beginPour(new CameraRig().target.set(0, 0, 2), s)
  sim.pourAt = null
  assert.equal(sim.bodies.length, 16)
  let contact, echo
  for (let tick = 0; tick < 120; tick++) {
    sim.tick(s)
    if (chain.pickup.contacts > 0) contact ??= tick
    if (chain.value > 0) {
      echo = tick
      assert.ok(modulate(s, sim.signalTime, chain.value).mist > s.mist)
      break
    }
    assert.equal(chain.value, 0)
  }
  assert.ok(contact > 0 && echo > contact)
  const expected =
    chain.area.predelay + Math.min(...chain.area.taps.filter((tap) => tap.gain).map((tap) => tap.delay))
  close((echo - contact) * STEP, expected, STEP)
  assert.equal(chain.mode, 'Water')
})

test('room-only contacts obey pre-delay, decay in silence, pause and clear on disconnect', async () => {
  const s = {
    ...settings,
    ...waterfallPresets['Echoes only'],
    ...areaPresets['Stone chamber'],
    audioPredelay: 113,
    flow: 0,
    chainGain: 0,
  }
  const { sim, chain } = await connect(s)
  const first = Math.min(...chain.area.taps.filter((t) => t.gain > 0).map((t) => t.delay))
  const onset = Math.floor((first + chain.area.predelay) / STEP)
  chain.impact(s, 'senseDrops', 1, 0, 0)
  for (let i = 0; i < onset; i++) {
    sim.tick(s)
    assert.equal(chain.input, 0)
  }
  sim.tick(s)
  assert.ok(chain.input > 0)
  const before = chain.value
  sim.paused = true
  sim.advance(0.1, s)
  close(chain.value, before)
  sim.paused = false
  for (let i = 0; i < 720; i++) sim.tick(s)
  assert.ok(chain.input < 1e-6)
  chain.disconnect()
  assert.equal(chain.pickup, undefined)
  assert.equal(chain.value, 0)
  await chain.connect('Water')
  sim.tick(s)
  assert.equal(chain.input, 0)
})

test('sidechain suggestions respect signed amounts, existing routes and independent playback', async () => {
  const s = {
    ...settings,
    routes: { audioDamping: 17, spray: 1 },
    routeAmounts: { audioDamping: { 1: 0.35, 16: 0.3 }, spray: { 1: 0.23 } },
  }
  Object.assign(s, addChainRoutes(s, waterfallMotion))
  Object.assign(s, addChainRoutes(s, waterfallSound))
  assert.equal(s.routes.spray, 17)
  assert.equal(s.routeAmounts.spray[1], 0.23)
  assert.deepEqual(s.routeAmounts.audioDamping, { 1: 0.35, 16: 0.3 })
  assert.equal(s.routes.audioLevel, undefined)
  const { sim, chain } = await connect(s)
  sim.advance(0.1, s)
  assert.ok(modulate(s, 0, chain.value).audioTapeBLevel > s.audioTapeBLevel)
  assert.ok(modulate(s, 0, -chain.value).audioTapeBLevel < s.audioTapeBLevel)
})

test('sensor output is invariant across fixed-step frame partitions and remains bounded', async () => {
  const s = { ...settings, riverEnabled: true, pulse: 100, whirlSpeed: 3, chainDepth: -59 }
  const levels = []
  for (const fps of [120, 60, 30, 15, 10]) {
    const { sim, chain } = await connect(s)
    for (let i = 0; i < fps * 2; i++) sim.advance(1 / fps, s)
    levels.push(chain.value)
  }
  assert.ok(levels[0] < 0)
  for (const level of levels) close(level, levels[0])
  for (const patch of Object.values(waterfallPresets)) {
    const extreme = {
      ...s,
      ...patch,
      density: 15000,
      gravity: 25,
      fluidity: 2,
      fallDirection: -2,
      audioPredelay: 1000,
      audioDelayBeats: 8,
      audioTempo: 40,
      audioWander: 12,
      audioStereoOffset: 120,
      audioSize: 200,
      audioTail: 60,
      audioImmersion: 100,
      audioArea: 100,
      chainGain: 48,
      chainAttack: 1,
    }
    validateSettings(extreme)
    const { sim, chain } = await connect(extreme)
    for (let i = 0; i < 440; i++) {
      if (i % 19 === 0) chain.impact(extreme, 'senseStone', 8, 0, 1)
      sim.tick(extreme)
      assert.ok(
        chain.pickup.rms >= 0 && chain.pickup.rms <= chain.pickup.peak && chain.pickup.peak <= 1,
        `tick ${i} · rms ${chain.pickup.rms} · peak ${chain.pickup.peak} · ${JSON.stringify(patch)}`,
      )
      assert.ok(chain.value >= -0.59 && chain.value <= 0)
    }
  }
})

test('automated room geometry follows the 120 Hz clock under sidechain feedback', async () => {
  const s = {
    ...settings,
    ...waterfallPresets['Echoes only'],
    ...areaPresets['Stone chamber'],
    chainGain: 1,
    chainDepth: 80,
    pulse: 80,
    rateA: 1.18,
    depthA: 80,
    routes: { audioAbsorb: 1, audioSize: 16, audioPredelay: 1, sensePlunge: 1 },
    routeAmounts: {
      audioAbsorb: { 1: 0.72 },
      audioSize: { 16: -0.7 },
      audioPredelay: { 1: 0.12 },
      sensePlunge: { 1: 0.27 },
    },
  }
  const camera = new CameraRig()
  camera.update(1, 50, 0)
  const readings = []
  for (const fps of [120, 60, 30, 15, 10, 144]) {
    const { sim, chain } = await connect(s)
    for (let i = 0; i < fps * 2; i++) {
      const live = liveSettings(s, sim, chain.value)
      chain.observeArea(live, sim, camera.camera)
      advanceLive(sim, 1 / fps, s, live, chain)
    }
    readings.push(chain.value)
  }
  assert.ok(readings[0] > 0.001)
  for (const value of readings) close(value, readings[0], 1e-8)
})

test('a terrain survey locates asymmetric banks and is reused during camera and size automation', () => {
  // Two exposed shelves in the real 256² collision raster.
  const vertices = []
  function face(lo, hi) {
    for (const [x, z] of [
      [lo, -5],
      [lo, 6],
      [hi, 6],
      [lo, -5],
      [hi, 6],
      [hi, -5],
    ])
      vertices.push(x, 8, z, 0, 0, 0, 0, 0)
  }
  face(-11, -4.4)
  face(7.1, 11)
  const terrain = new Terrain(new Float32Array(vertices), vertices.length / 8)
  let scans = 0
  const bed = {
    at(x, z) {
      scans++
      return terrain.at(x, z)
    },
  }
  const s = { ...settings, ...areaPresets['At the falls'], wind: 0 }
  const room = areaResponse(s, bed)
  assert.ok(room.width >= 11.2 && room.width <= 12.2)
  const [left, right] = room.taps
  assert.ok(left.pan < 0 && right.pan > 0)
  assert.ok(left.delay < right.delay && left.gain > right.gain)
  const count = scans
  assert.ok(count > 0)
  const camera = new CameraRig()
  camera.update(1, 50, 0)
  for (let i = 0; i < 250; i++) {
    const response = areaResponse(
      { ...s, audioListen: i % 101, audioSize: 30 + (i % 170) },
      bed,
      camera.camera,
    )
    for (const tap of response.taps) {
      assert.ok(Number.isFinite(tap.path) && tap.path >= response.distance - 1e-9)
      assert.ok(tap.delay > 0 && tap.delay < 0.5)
      assert.ok(tap.gain >= 0 && tap.gain <= 1 && Math.abs(tap.pan) <= 1)
    }
  }
  assert.equal(scans, count)
})

test('open sky, a vaulted cave, a tiled gallery and a submerged listener produce different returns', () => {
  const s = { ...settings, ...areaPresets['At the falls'], region: 'Cavern' }
  const open = areaResponse({ ...s, region: 'Open highlands' })
  const cave = areaResponse(s)
  assert.equal(open.taps[4].gain, 0)
  assert.ok(cave.taps[4].gain > 0)
  assert.ok(cave.decay > open.decay)
  const gallery = areaResponse({ ...s, hallBays: 5, hallWidth: 3.1, hallHeight: 12, hallBeam: 0.4 })
  close(gallery.width, 6.6)
  close(gallery.height, 12)
  const pool = { ...s, resortEnabled: true, hallBays: 0 }
  const outside = areaResponse(pool)
  assert.deepEqual(outside.taps, areaResponse({ ...pool, region: 'Open highlands', cityWorks: 1 }).taps)
  assert.notDeepEqual(outside.taps, areaResponse({ ...pool, resortReplace: 0 }).taps)
  const roof = areaResponse({ ...s, caveHeight: 1.45 })
  assert.ok(roof.taps[4].delay > cave.taps[4].delay)
  const larger = areaResponse({ ...s, audioSize: 150 })
  close(larger.decay, 1.5 * cave.decay)
  close(larger.taps[0].delay, 1.5 * cave.taps[0].delay)
  const soft = areaResponse({ ...s, audioAbsorb: 98 })
  assert.ok(soft.cutoff < cave.cutoff && soft.decay < cave.decay)
  assert.ok(soft.taps[0].gain < cave.taps[0].gain)
  const deep = areaResponse({ ...s, audioImmersion: 100 })
  assert.ok(deep.taps[0].delay < cave.taps[0].delay * 0.4)
  assert.ok(deep.cutoff < cave.cutoff * 0.3)
  const view = { position: { x: 2, y: 2, z: 6 }, matrixWorld: { elements: [1, 0, 0] } }
  const far = areaResponse({ ...s, audioListen: 100 }, undefined, view)
  assert.ok(far.distance > cave.distance)
  view.matrixWorld.elements[0] = -1
  const turned = areaResponse({ ...s, audioListen: 100 }, undefined, view)
  close(far.taps[0].pan, -turned.taps[0].pan)
  close(far.taps[0].delay, turned.taps[0].delay)
})

test('each preset affects only its own controls, leaving routing, instruments and level alone', () => {
  for (const patch of Object.values(waterfallPresets)) {
    assert.deepEqual(Object.keys(patch).sort(), Object.keys(waterfallInput.defaults).sort())
    assert.equal(patch.senseFalls, 100)
    validateSettings({ ...defaults, ...patch })
  }
  for (const patch of Object.values(areaPresets)) {
    assert.equal(patch.audioArea, 100)
    for (const key of Object.keys(patch)) assert.ok(key.startsWith('audio'))
    for (const key of ['audioLevel', 'audioRoom', 'audioTempo', 'audioField', 'audioRoar'])
      assert.equal(patch[key], undefined)
    validateSettings({ ...defaults, ...patch })
  }
})

if (process.env.CASCADE_AUDIO_BROWSER) {
  test('Chrome renders geometric returns and edits silent waterfall routes', async () => {
    const { checkEnvironment } = await import('./environmental-browser.mjs')
    await checkEnvironment()
  })
}

test('a stand in a scene gets six reflection paths independent of the camera', () => {
  const area = areaResponse({ ...defaults, region: 'Cavern' })
  const bank = area.atMic(.1, .1, 1)
  assert.equal(bank.length, 6)
  for (const taps of [area.atMic(.9, .1, 1), area.atMic(.1, .9, 1), area.atMic(.1, .1, 3)]) {
    assert.notDeepEqual(taps, bank)
    for (const tap of taps) {
      assert.ok(Number.isFinite(tap.delay) && tap.delay >= 0)
      assert.ok(Number.isFinite(tap.gain) && Math.abs(tap.pan) <= 1)
    }
  }
})
