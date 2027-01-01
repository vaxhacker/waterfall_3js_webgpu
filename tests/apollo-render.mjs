// Use the same image-free voice rack as both scene decks. Run genuine
// decoded archives in OfflineAudioContext without turning on Master audio.
import assert from 'node:assert/strict'
import { checkSharedStrips } from './shared-strip-render.mjs'

export async function renderApollo(page,host,loaded) {
  const water = route => route.fulfill({path:'packages/waterfall-core/public/audio/water.wav',contentType:'audio/wav'})
  await page.route('**/audio/water.wav',water)
  try {
    const chain = await host.evaluate(async el => {
      const {createStudio,defaults} = window.model
      const rate = 32000
      async function render(level,mute=0) {
        const ctx = new OfflineAudioContext(2,rate*4,rate)
        const studio = createStudio(ctx)
        try {
          studio.update(16,0,{...defaults,audioField:0,audioMixApolloSolo:1,audioMixApolloMute:mute,
            audioApollo:level,audioResponse:0,audioDrops:0,audioMixApolloTapeA:-60,audioMixApolloTapeB:-60},0)
          const initial = studio.readVoice('Apollo')?.status
          await studio.ready
          studio.meterLevels('Apollo')
          const output = await ctx.startRendering()
          const reading = studio.readVoice('Apollo')
          if (level && !mute) el.frame = reading
          const meters = [...studio.meterLevels('Apollo')]
          const samples = output.getChannelData(0)
          let peak = 0,energy = 0
          for (const x of samples) {
            peak = Math.max(peak, Math.abs(x))
            energy += x*x
          }
          studio.silence()
          return {initial,status:reading?.status,position:reading?.position,peak,rms:Math.sqrt(energy/samples.length),
            silent:!studio.readVoice('Apollo'),meters}
        } finally { studio.close() }
      }
      return [await render(0),await render(100),await render(100,1)]
    })
    console.log('APOLLO strip · off, full, mute',chain)
    const [off,full,muted] = chain
    assert.equal(off.peak,0)
    assert.equal(muted.peak,0)
    assert.equal(full.initial,'loading')
    assert.equal(full.status,'receiving')
    assert.equal(muted.status, 'receiving', 'muting the strip preserves the APOLLO transport')
    assert.deepEqual(muted.meters, [0, 0])
    assert.ok(full.rms>.004 && full.peak<.7 && full.silent)
    assert.ok(full.meters.every(ear=>ear>.001))
    assert.deepEqual(loaded,['monitor.mp3','monitor.mp3'])
    const results = await page.evaluate(async () => {
      const {voiceBuilders,audioNodes,defaults} = window.model
      const rate = 32000
      const patches = [
        {}, {audioApollo:50}, {audioApolloBass:780}, {audioApolloTreble:1200}, {audioApolloTones:-18},
        {audioApolloFade:100}, {audioApolloNoise:100}, {audioApolloTones:3,audioApolloNoise:100,audioApolloFade:100},
      ]
      const ctx = new OfflineAudioContext(patches.length,rate * 7,rate)
      const start = performance.now()
      const nodes = audioNodes(ctx)
      const factory = voiceBuilders().Apollo
      const merge = ctx.createChannelMerger(patches.length)
      merge.connect(ctx.destination)
      const voices = patches.map((settings,i)=>{
        const bus = ctx.createGain()
        bus.connect(merge,0,i)
        const voice = factory(nodes,bus)
        voice.update({...defaults,audioApollo:100,audioApolloNoise:0,audioApolloFade:0,...settings},0)
        return voice
      })
      await Promise.all(voices.map(voice=>voice.ready))
      const read = performance.now()
      const output = await ctx.startRendering()
      const elapsed = performance.now()
      const reference = output.getChannelData(0)
      const channels = patches.map((_,index)=>{
        const samples = output.getChannelData(index)
        let peak = 0, energy = 0, difference = 0
        for (let i=0;i<samples.length;i++) {
          peak=Math.max(peak,Math.abs(samples[i]))
          energy+=samples[i]**2
          difference+=(samples[i]-reference[i])**2
        }
        return [peak,Math.sqrt(energy/samples.length),Math.sqrt(difference/samples.length)]
      })
      for (const voice of voices) voice.close()
      nodes.stop()
      return {channels,decode:read-start,render:elapsed-read}
    })
    console.log('APOLLO per-control peak, RMS and change from reference',results)
    assert.equal(loaded.filter(name=>name==='monitor.mp3').length,3,'one decode shared across parallel voices')
    const [reference,half,...others] = results.channels
    assert.ok(Math.abs(reference[1]-2*half[1])<1e-5)
    for (const [peak,rms,difference] of others) assert.ok(peak<.8 && rms>.001 && difference>.0005)
    const navigation = await page.evaluate(async () => {
      const {voiceBuilders,audioNodes,defaults} = window.model
      const rate=24000
      const ctx=new OfflineAudioContext(2,rate*14,rate)
      const nodes=audioNodes(ctx)
      const factory=voiceBuilders().Apollo
      const merger=ctx.createChannelMerger(2)
      merger.connect(ctx.destination)
      const bus=i=>{const input=ctx.createGain(); input.connect(merger,0,i); return input}
      const scene={...defaults,audioApollo:80,audioApolloReel:5,audioApolloCall:5,audioApolloScan:1,
        audioApolloGap:1,audioApolloNoise:0,audioApolloFade:0}
      const voice=factory(nodes,bus(0))
      voice.update(scene,0)
      await voice.ready
      const frames=[]
      function take(source) {
        const {reel,call,position,status}=source.read()
        frames.push({reel,call,position,status,time:ctx.currentTime})
      }
      const times = [1,2.6,3.2,4.7,6,9.3,9.92,11.4,12,12.5,13]
      const waits=times.map(time=>ctx.suspend(time))
      const rendering=ctx.startRendering()
      let b
      for (const [i,time] of times.entries()) {
        await waits[i]
        if (time===1) {
          b=factory(nodes,bus(1))
          b.update({...scene,audioApollo:80},time)
          await b.ready
        }
        if (time===2.6) { take(voice); take(b); b.silence() }
        if (time===3.2) { b.update(scene,time); await b.ready }
        if (time===4.7) { take(b); b.close() }
        if (time===6 || time===9.92) {
          voice.schedule(scene,ctx.currentTime+.008,ctx.currentTime+.148)
          await voice.ready
        }
        if (time===9.3 || time===11.4) take(voice)
        if (time===12) {
          voice.update({...scene,audioApolloReel:6,audioApolloCall:1},time)
          await voice.ready
        }
        if (time===12.5) take(voice)
        if (time===13) voice.close()
        await ctx.resume()
      }
      const output=await rendering
      const a=output.getChannelData(0)
      const second=output.getChannelData(1)
      const peak=(samples,from,to)=>samples.slice(rate*from,rate*to).reduce((m,x)=>Math.max(m,Math.abs(x)),0)
      return {frames,delta:peak(second.map((x,i)=>x-a[i]),1.8,2.5),
        paused:peak(second,2.8,3.15),gap:peak(a,9.2,9.99),next:peak(a,11,11.8),retired:peak(a,13.1,14)}
    })
    console.log('APOLLO deck join, pause, resume, scan rollover and seek',navigation)
    const [a,b,resumed,gap,after,seek]=navigation.frames
    assert.ok(Math.abs(a.position-b.position)<1/24000)
    assert.ok(navigation.delta<.0001)
    assert.ok(Math.abs(resumed.position-b.position-1.5)<.02)
    assert.equal(navigation.paused,0)
    assert.equal(gap.status,'gap')
    assert.ok(navigation.gap<1e-6)
    assert.equal(after.reel,6)
    assert.equal(after.call,0)
    assert.ok(navigation.next>.005)
    assert.equal(seek.call,1)
    assert.ok(Math.abs(seek.position-19.5)<.03)
    assert.equal(navigation.retired,0)
    assert.deepEqual(loaded.slice(-2),['check.mp3','descent.mp3'])
    await verifyApolloReverb(page)
    await checkSharedStrips(page)
    await checkApolloExit(page)
  } finally { await page.unroute('**/audio/water.wav',water) }
}

// Edit a running strip, then leave it mid-transmission. A muted destination
// makes any leaked speech, return or insert tail measurable in the stereo PCM.
async function checkApolloExit(page) {
  const rows = await page.evaluate(async () => {
    const { SoundMixer, defaults, editRack } = window.model
    const rows = []
    for (const mode of ['Dissolve', 'Cut', 'interrupt']) {
      const rate = 32000
      const ctx = new OfflineAudioContext(2, 3 * rate, rate)
      const mixer = new SoundMixer(ctx)
      try {
        let from = { ...defaults, audioApollo: 80, audioMixApolloSolo: 1, audioField: 0 }
        const to = { ...defaults, audioApollo: 0, audioField: 0, audioMixCarrierSolo: 1, audioCarrier: 0 }
        const tick = async i => {
          const time = i / 25
          if (i === 6 || i === 12) {
            from = { ...from, ...editRack(from, 'Apollo', { add: i === 6 ? 'BLKH0LE' : 'EQ' }) }
          }
          if (i === 20 && mode === 'Cut') mixer.jump(from, to)
          if (i >= 20 && i <= 45 && mode !== 'Cut') {
            if (mode === 'interrupt' && i === 30) mixer.cancelTransition()
            const progress = mode === 'interrupt' && i >= 30 ? (i - 30) / 15 : (i - 20) / 25
            mixer.transition(from, {
              mode: 'Dissolve', target: to, progress, complete: progress === 1, incoming: progress > .5,
            })
          }
          mixer.updateScene(i >= (mode === 'Cut' ? 20 : 45) ? to : from, time)
          mixer.schedule(time)
          await mixer.ready
        }
        await tick(0)
        let edited
        const steps = Array.from({ length: 72 }, (_, n) => ctx.suspend((n + 1) / 25).then(async () => {
          try {
            await tick(n + 1)
            if (n === 17) edited = mixer.debugState().decks[0].effects.Apollo
          } finally { await ctx.resume() }
        }))
        const [pcm] = await Promise.all([ctx.startRendering(), ...steps])
        const peak = (a, b) => Math.max(...[0, 1].map(ear =>
          pcm.getChannelData(ear).subarray(a * rate, b * rate).reduce((p, x) => Math.max(p, Math.abs(x)), 0)))
        const state = mixer.debugState()
        rows.push({ mode, edited, before: peak(.55, .8), after: peak(2.35, 3),
          decks: state.decks.filter(Boolean).length, voices: state.decks[state.active].loadedVoices,
          released: state.changes.some(c => c.action === 'released') })
      } finally { mixer.close() }
    }
    return rows
  })
  for (const row of rows) {
    assert.deepEqual(row.edited, ['BLKH0LE', 'EQ'])
    assert.ok(row.before > .001 && row.after < .00001, JSON.stringify(row))
    assert.ok(row.released && row.decks === 1 && !row.voices.includes('Apollo'), JSON.stringify(row))
  }
}

// Exercise the actual mono NASA speech, dedicated APOLLO bus and common
// Master insert. A healthy wet meter alone cannot catch excessive ducking.
export async function verifyApolloReverb(page) {
  const rows = await page.evaluate(async () => {
    const { SoundMixer, defaults } = window.model
    const samples = []
    for (const [id, mix, bypass = 0] of [
      ['Apollo', 0], ['Apollo', 34], ['Apollo', 50], ['Apollo', 75], ['Apollo', 100],
      ['Master', 100], ['Apollo', 100, 1],
    ]) {
      const rate = 32000
      const ctx = new OfflineAudioContext(2, rate * 6, rate)
      const studio = new SoundMixer(ctx)
      try {
        studio.update(16, 0, { ...defaults, audioApollo: 90, audioField: 0, audioMixApolloSolo: 1,
          audioResponse: 0, audioDrops: 0, audioMixApolloTapeA: -60, audioMixApolloTapeB: -60,
          effectChains: { [id]: ['BLKH0LE'] }, [`audioFx${id}HoleMix`]: mix,
          [`audioFx${id}HoleBypass`]: bypass }, 0)
        await studio.ready
        const state = (id === 'Master' ? studio.hole : studio.insert(id).hole).read().state
        const output = await ctx.startRendering()
        const left = output.getChannelData(0), right = output.getChannelData(1)
        let power = 0, stereo = 0, peak = 0
        for (let i = 0; i < left.length; i++) {
          power += (left[i] ** 2 + right[i] ** 2) / 2
          stereo += (left[i] - right[i]) ** 2
          peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
        }
        samples.push({ id, mix, bypass, state, peak,
          db: 10 * Math.log10(power / left.length), side: Math.sqrt(stereo / left.length) })
      } finally { studio.close() }
    }
    return samples
  })
  console.log('APOLLO through BLKH0LE to Master', rows)
  const dry = rows[0].db
  assert.ok(dry > -40 && dry < -20)
  for (const row of rows) {
    const report = JSON.stringify(row)
    const wet = row.mix && !row.bypass
    assert.equal(row.state, wet ? 'active' : 'idle', report)
    assert.ok(Math.abs(row.db - dry) < (wet ? 4 : .01), report)
    assert.ok(row.peak < .7 && (wet ? row.side > .01 : row.side < .0001), report)
  }
}

// Render the actual preset from the instrument, including the complete
// reading, the quiet gap and the restart on this same mission.
export async function renderGenesis(page,patch,loaded) {
  const before = loaded.length
  const result = await page.evaluate(async patch => {
    const {voiceBuilders,audioNodes,defaults} = window.model
    const rate = 16000
    const ctx = new OfflineAudioContext(2,rate*148,rate)
    const nodes = audioNodes(ctx)
    const factory = voiceBuilders().Apollo
    const merge = ctx.createChannelMerger(2)
    merge.connect(ctx.destination)
    const voices = [0,1].map(i=>{
      const input = ctx.createGain()
      input.connect(merge,0,i)
      const voice = factory(nodes,input)
      voice.update({...defaults,...patch,audioApollo:100,audioApolloScan:i,audioApolloCall:i*5},0)
      return voice
    })
    try {
      await Promise.all(voices.map(voice=>voice.ready))
      const times = [1,16,47,56,84,103,116,145.54,147]
      const waits = times.map(time=>ctx.suspend(time))
      const promise = ctx.startRendering()
      const calls = []
      for (const [i,time] of times.entries()) {
        await waits[i]
        const voice = voices[0]
        const frame = voice.read()
        calls.push([frame.reel,frame.call,frame.status])
        if (time === 1) voice.play(0)
        if (time === 145.54) voice.schedule(patch,ctx.currentTime+.008,ctx.currentTime+.148)
        await ctx.resume()
      }
      const output = await promise
      const peak = (i,from,to) => output.getChannelData(i).subarray(rate*from,rate*to)
        .reduce((m,x)=>Math.max(m,Math.abs(x)),0)
      const speech = output.getChannelData(0).subarray(0,rate*115.6)
      return {calls,peak:peak(0,0,115.6),rms:Math.sqrt(speech.reduce((sum,x)=>sum+x*x,0)/speech.length),
        paused:peak(0,116,145.5),repeat:peak(0,146,148),signOff:peak(1,0,13),scanGap:peak(1,14,43)}
    } finally {
      for (const voice of voices) voice.close()
      nodes.stop()
    }
  },patch)
  console.log('APOLLO Christmas Eve · Flight, Scan sign-off, quiet and repeat',result)
  assert.deepEqual(loaded.slice(before),['genesis.mp3'])
  assert.deepEqual(result.calls.map(([reel])=>reel),Array(9).fill(12))
  assert.deepEqual(result.calls.map(([,call])=>call),[0,1,2,3,4,5,5,5,0])
  assert.equal(result.calls[6][2],'gap')
  assert.equal(result.calls[8][2],'receiving')
  assert.ok(result.peak<.75 && result.rms>.01 && result.repeat>.02 && result.signOff>.02)
  assert.equal(result.paused,0)
  assert.equal(result.scanGap,0)
}
