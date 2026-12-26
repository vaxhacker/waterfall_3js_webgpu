import assert from 'node:assert/strict'
import {test} from 'node:test'
import {build} from 'esbuild'

const sources = ['settings/settings','scenes/sharing/config','instruments/infinity/infinity-design','instruments/infinity/infinity-cut','instruments/infinity/infinity','tours/tours','scenes/scene-search','tours/tour-search',
  'modulation/modulation','sound/mixer/strip-catalog','camera/camera','scenes/crossfader/crossfader','core/dynamics','scenes/sharing/share','sound/sequencer','sound/pulse-clock']
const { outputFiles } = await build({
  stdin:{resolveDir:process.cwd(),contents:[
    ...sources.map(name => `export * from './src/simulation/${name}'`),
    "export * from './src/interface/apps/app-directory'","export * from './src/interface/apps/instrument-catalog'",
  ].join('\n')},
  bundle:true,write:false,format:'esm',platform:'node',
})
const m=await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

test('Infinity has a dedicated mixer strip and persistent, assignable controls', async () => {
  assert.equal(m.instruments.infinity.title,'∞')
  assert.equal(m.loops.length,2)
  for(const q of ['∞','infinity','big bud','atmospheric drum and bass','downtempo']) {
    assert.ok(m.findApps(q).ids.includes('infinity'),q)
  }
  assert.equal(m.instrumentOn('Drums'),'drums')
  assert.equal(m.instrumentOn('Infinity'),'infinity')
  assert.equal(m.instruments.infinity.bus,'Infinity')
  assert.deepEqual(m.mixerBuses.find(b=>b.id==='Infinity').sources,['audioInfinity'])
  assert.ok(!m.mixerBuses.find(b=>b.id==='Drums').sources.includes('audioInfinity'))
  assert.equal(m.instrumentFor('audioBeat'),'drums')
  const old={...m.preset(0)}
  for(const key of Object.keys(m.infinity.defaults)){
    delete old[key]
    assert.equal(m.instrumentFor(key),'infinity')
    assert.ok(m.assignable(key))
  }
  const plain=m.validateSettings(old)
  assert.equal(plain.audioInfinity,0)
  assert.equal(plain.audioInfinitySpeed,1)
  assert.equal(plain.audioInfinityStart,0)
  assert.equal(plain.audioInfinitySoften,0)
  let selected={...plain,audioInfinity:64,audioInfinityLoop:1,audioInfinitySpeed:2,
    audioInfinityStart:31,audioInfinitySoften:80,audioBeat:17}
  selected={...selected,...m.editMapping(selected,{key:'audioInfinity',bit:4,amount:.37})}
  selected={...selected,...m.editMapping(selected,{key:'audioInfinityStart',bit:16,amount:.54})}
  const rig=new m.CameraRig(),sim=new m.Simulation()
  const saved=m.sceneJSON(selected,rig,sim,0)
  const share=await m.shareURL(saved,'https://example.org/')
  const slots=new m.Crossfader({index:0,settings:selected})
  slots.seek(1)
  slots.edit({...slots.active.settings,audioInfinity:36,audioInfinityStart:12,audioInfinitySoften:21})
  const pair=m.Crossfader.restore(slots.serialize())
  assert.equal(pair.frame().settings.audioInfinityStart,12)
  assert.equal(pair.frame().settings.audioInfinitySoften,21)
  pair.seek(.4)
  pair.stop()
  const hold=pair.frame().settings.audioInfinityStart
  pair.advance(3)
  assert.equal(pair.frame().settings.audioInfinityStart,hold)
  pair.seek(0)
  for(const copy of [m.restoreScene(saved,rig,sim).settings,
    m.restoreScene(await m.readShare(new URL(share).hash),rig,sim).settings,
    pair.frame().settings]){
    for(const key of ['audioBeat',...Object.keys(m.infinity.defaults)]) assert.equal(copy[key],selected[key])
    assert.equal(copy.routes.audioInfinity,4)
    assert.equal(copy.routes.audioInfinityStart,16)
  }
  assert.throws(()=>m.validateSettings({...plain,audioInfinityLoop:2}))
  assert.throws(()=>m.validateSettings({...plain,audioInfinityStart:32}))
  assert.throws(()=>m.validateSettings({...plain,audioInfinitySoften:101}))
})

test('Infinity gallery side is searchable, editable and four phrases long per cue',()=>{
  const tour=m.tours.find(t=>t.name==='∞')
  assert.ok(tour.loop)
  assert.equal(tour.cues.length,4)
  const scenes=tour.cues.map(c=>m.preset(m.sceneIndex(c.scene)))
  for(const query of ['∞','infinity','big bud','downtempo','atmospheric drum and bass']){
    const cards=m.sceneCatalog().filter(m.sceneFilter(query)).filter(item=>item.group==='∞')
    assert.deepEqual(cards.map(item=>item.name),tour.cues.map(c=>c.scene),query)
    assert.ok(m.searchTours(m.tours,query).includes(tour),query)
  }
  assert.deepEqual(scenes.map(s=>s.audioTempo*m.loopRate(s.audioInfinitySpeed)),[82,164,164,82])
  assert.deepEqual(scenes.map(s=>s.audioInfinityLoop),[1,0,1,0])
  assert.equal(new Set(scenes.map(s=>s.audioSynthPattern)).size,4)
  for(const [i,cue] of tour.cues.entries()){
    const s=scenes[i]
    assert.deepEqual(m.validateSettings(s),s)
    assert.ok(!s.audioBeat && !s.audioPulse && s.audioInfinity && s.audioSynth)
    assert.ok(m.synthPatterns[s.audioSynthPattern].upper.some(hit=>hit.length>=7))
    assert.ok(Math.abs((cue.hold+cue.in+cue.out)*s.tempo/240-8)<1e-6)
    assert.equal(m.cueSettings(cue,{...m.defaults,audioLevel:21}).audioLevel,21)
  }
})

test('Infinity playback and display agree through clock jumps, tempo changes and swing',()=>{
  assert.notEqual(m.loopWave(0),m.loopWave(1))
  for(const speed of [0,1,2]){
    const rate=m.loopRate(speed)
    const clock=new m.PulseClock()
    const check=p=>{
      if(rate===.5&&p.step%2) return
      const tick=clock.at(p.swung)
      for (const start of [0, 1, 13.7, 31]) {
        const difference=Math.abs(m.loopPosition(tick,p.swing,speed,start)-(Math.round(start)+p.step*rate)%32)
        assert.ok(Math.min(difference,32-difference)<1e-6)
      }
    }
    clock.resume(0,.008)
    for(const [time,tempo,swing] of [[0,82,30],[.22,174,5],[.4,123,25],[100.76,195,15]])
      clock.schedule(time,time+.228,15/tempo,swing,check)
    assert.ok(clock.points.length<=6)
  }
})

test('fast Start edits keep one future hit per cut and leave sounding tails alone', () => {
  const pending = new Map()
  let sources = 0, buffers = 0, heard = 0
  const clock = new m.PulseClock()
  const ctx = {
    currentTime: 0, sampleRate: 48000,
    createBuffer(_, n, rate) {
      buffers++
      const channels = []
      return { duration: n / rate, channels, getChannelData: ear => ({ set(data) { channels[ear] = data } }) }
    },
    createBufferSource() {
      sources++
      return {
        connect() {},
        start(time, offset) {
          assert.equal(offset, 0)
          assert.ok(!pending.has(time), 'a queued cut would play twice')
          this.time = time
          pending.set(time, this)
        },
        stop() {
          assert.ok(this.time > ctx.currentTime + 128 / ctx.sampleRate)
          assert.equal(pending.get(this.time), this)
          pending.delete(this.time)
        },
      }
    },
  }
  const deck = m.createInfinity({ctx, gain: () => ({ gain: {}, connect() {} }), track: n => n, set() {}}, {}, clock)
  const s = {...m.infinity.defaults, audioInfinity: 70, audioInfinitySpeed: 2}
  clock.resume(0, .008)
  for (let frame = 0; frame < 1800; frame++) {
    const now = frame / 60
    ctx.currentTime = now
    for (const [time] of pending) if (time <= now) {
      const expected = .008 + heard++ * .0375
      assert.ok(Math.abs(expected - time) < 1e-8)
      pending.delete(time)
    }
    s.audioInfinityStart = (frame * 7) % 32
    if (frame % 3 === 0) clock.schedule(now, now + .228, .075, 0, () => {})
    deck.update(s)
    deck.schedule()
    assert.ok(pending.size <= 8)
    for (const [time, hit] of pending) {
      if (time <= now + 128 / ctx.sampleRate) continue
      const step = Math.round((time - .008) / .0375)
      assert.equal(hit.buffer.channels[0], m.loopCut(0, (step + s.audioInfinityStart) % 32).left)
    }
    const count = sources
    deck.update(s)
    deck.schedule()
    assert.equal(sources, count)
  }
  assert.equal(heard, 800)
  assert.equal(buffers, 32)
  deck.silence()
  const count = sources
  for (let i = 0; i < 120; i++) {
    deck.update({ ...s, audioInfinity: 0, audioInfinityStart: i % 32 })
    deck.schedule()
  }
  assert.equal(sources, count)
})

test('a late Infinity deck catches the shared downbeat at the right sample of its first cut', () => {
  const tour = m.tours.find(t => t.name === '∞')
  const scenes = tour.cues.map(c => m.preset(m.sceneIndex(c.scene)))
  for (const [i, from] of scenes.entries()) {
    const to = scenes[(i + 1) % scenes.length]
    const tick = 15 / from.audioTempo
    const boundary = .008 + 96 * tick
    const active = new m.PulseClock()
    active.resume(0, .008)
    active.schedule(0, boundary + .21, tick, from.audioSwing, () => {})
    for (const late of [-.017, .011, .039, .071]) {
      const now = boundary + late
      const origin = m.infinityEntry(active, now, from, to)
      assert.ok(Math.abs(origin - boundary) < 1e-9)
      const starts = []
      const ctx = {
        currentTime: now, sampleRate: 48000,
        createBuffer: (_, n, rate) => ({ duration: n / rate, getChannelData: () => new Float32Array(n) }),
        createBufferSource: () => ({ connect() {}, start(at, offset) { starts.push({ at, offset }) } }),
      }
      const incoming = new m.PulseClock()
      const deck = m.createInfinity({
        ctx, gain: () => ({ gain: {}, connect() {} }), track: node => node, set() {},
      }, {}, incoming)
      deck.update(to)
      incoming.resume(now, origin)
      incoming.schedule(now, now + .22, tick, to.audioSwing, () => {})
      deck.schedule()
      const [head, next] = starts
      assert.ok(Math.abs(head.at - Math.max(now, boundary)) < 1e-9)
      assert.ok(Math.abs(head.offset - Math.max(late, 0)) < 1e-9)
      assert.ok(Math.abs(next.at - boundary - tick * (1 + to.audioSwing / 100) / m.loopRate(to.audioInfinitySpeed)) < 1e-9)
    }
    for (const edit of [{ audioInfinity: 0 }, { audioTempo: 97 }, { audioSwing: 2 }]) {
      assert.equal(m.infinityEntry(active, boundary, from, { ...to, ...edit }), undefined)
      assert.equal(m.infinityEntry(active, boundary, { ...from, ...edit }, to), undefined)
    }
    for (const at of [boundary - tick, boundary + tick, boundary + 32 * tick])
      assert.equal(m.infinityEntry(active, at, from, to), undefined)
    assert.equal(m.infinityEntry(new m.PulseClock(), boundary, from, to), undefined)
  }
})
