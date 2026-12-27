import assert from 'node:assert/strict'

// Compare the silent menu plot with a Fourier transform of actual stereo
// impulses. Check the post-rack dry and send levels independently.
export async function checkAnalogRender(page, source) {
  const report = await page.evaluate(async (source) => {
    const { audioDefaults, audioNodes, analogStage, analogBands, analogKeys, analogModels,
      toneCurve, mixerBuses, createMixer, tapeRack, SoundMixer } =
      await import('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(source))))
    const tracks = [...mixerBuses.map(s=>s.id),'TapeA','TapeB','Master']
    const empty = Object.fromEntries(tracks.map(id=>[id,[]]))
    const defaults = {...audioDefaults,effectChains:empty}
    const frequencies = [30,60,100,200,280,600,1000,2000,5000,10000,14500]
    const db = value => 20*Math.log10(value)
    const peak = samples => samples.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
    function read(x,rate,hz) {
      let re = 0, im = 0
      const step = 2*Math.PI*hz/rate
      for(let i=0;i<x.length;i++) {
        re += x[i]*Math.cos(step*i)
        im += x[i]*Math.sin(step*i)
      }
      return db(Math.hypot(re,im))
    }
    let error = 0, flat = 0, silence = 0, level = 0
    async function impulse(id,rate,model,bypass=false) {
      const aux = id==='TapeA'||id==='TapeB'
      const entry = aux ? 'Falls' : id
      const ctx = new OfflineAudioContext(4,Math.round(rate*.2),rate)
      const nodes = audioNodes(ctx)
      const merge = ctx.createChannelMerger(4)
      merge.connect(ctx.destination)
      const [dry,send] = [0,2].map(c=>{
        const split = ctx.createChannelSplitter(2)
        split.connect(merge,0,c)
        split.connect(merge,1,c+1)
        return split
      })
      const rack = aux ? tapeRack(nodes,dry) : undefined
      const mixer = createMixer(nodes,dry,rack?.b.input??send,dry,rack)
      const voice = ctx.createBufferSource()
      voice.buffer=ctx.createBuffer(2,ctx.length,rate)
      for(const ear of [0,1]) voice.buffer.getChannelData(ear)[0]=ear?-.0625:.125
      voice.connect(mixer.inputs[entry])
      const k = analogKeys(id)
      const low = 6, mid = -4, center = 1000, high = 3.5
      mixer.update({
        ...defaults, [k.Model]:model, [k.Bypass]:+bypass, [k.Low]:low, [k.Mid]:mid, [k.Hz]:center, [k.High]:high,
        [`audioMix${entry}Solo`]:1, [`audioMix${entry}Dry`]:aux?-60:0,
        // Feed the same binary-exact impulse into every EQ. At 96 kHz the
        // 100 Hz bell is sensitive to rounding an attenuated impulse. Put
        // the 6 dB cut after that filter, on the return or the strip send.
        [`audioMix${entry}TapeA`]:id==='TapeA'?0:-60, [`audioMix${entry}TapeB`]:id==='TapeA'?-60:aux?0:-6,
        audioTapeALevel:0, audioTapeBLevel:id==='TapeB'?-6:0, audioReturnEchoBypass:1,audioReturnReverbBypass:1,
      })
      voice.start()
      const out=await ctx.startRendering()
      const expected = toneCurve(analogBands(analogModels[model],low,mid,center,high),frequencies,rate,bypass)
      for(let c=0;c<(aux?2:4);c++) {
        const pcm=out.getChannelData(c)
        const ref=c%2?-.0625:.125
        level=Math.max(level,peak(pcm))
        if (aux && bypass) silence=Math.max(silence,peak(pcm))
        else if (bypass && c<2) flat=Math.max(flat,Math.abs(pcm[0]-ref),peak(pcm.subarray(1)))
        else for (const [i,f] of frequencies.entries()) {
          const observed=read(pcm,rate,f)-db(Math.abs(ref))+(c>=2||id==='TapeB'?6:0)
          error=Math.max(error,Math.abs(observed-expected[i]))
        }
      }
      mixer.close()
      rack?.close()
    }
    const rates=[32000,44100,48000,96000]
    for (let i=0;i<tracks.length-1;i++) {
      const model = i % analogModels.length
      await impulse(tracks[i], rates[Math.floor(i / analogModels.length) % rates.length], model)
      await impulse(tracks[i], 48000, model, true)
    }
    const curves=analogModels.map(model=>toneCurve(analogBands(model,0,0,1000,0),[40,200,1000,5000,10000]))
    // Low-level tone through the actual final bus. A second Master pass
    // downstream of the cue fader would double this change in dB.
    async function master(gain) {
      const ctx=new OfflineAudioContext(2,24000,48000)
      const engine=new SoundMixer(ctx)
      engine.update(1,1,{...defaults,audioMixCarrierSolo:1,audioMixCarrierTapeB:-60,
        audioCarrier:8,audioCarrierHz:1000,audioResponse:0,audioToneMasterMid:gain},0)
      await engine.ready
      const x=(await ctx.startRendering()).getChannelData(0)
      engine.close()
      return read(x.subarray(18000),48000,1000)
    }
    const masterGain=await master(6)-await master(0)

    // Change model under sustained audio, including cancellation of a
    // pending bypass. The final flat section must match the source again.
    async function switchLive() {
      const ctx=new OfflineAudioContext(2,48000,48000)
      const voice=ctx.createBufferSource()
      voice.buffer=ctx.createBuffer(2,ctx.length,ctx.sampleRate)
      const pcm=voice.buffer.getChannelData(0)
      for(let i=0;i<pcm.length;i++) pcm[i]=.04*Math.sin(i*Math.PI/64)
      const original=pcm.slice()
      const tone=analogStage(audioNodes(ctx),'Falls',voice)
      tone.output.connect(ctx.destination)
      tone.update(defaults)
      voice.start()
      const changes=[[.1,1,0],[.2,2,0],[.3,2,1],[.35,3,0],[.55,3,1]]
      const updates=changes.map(([time,m,b])=>ctx.suspend(time).then(()=>{
        tone.update({audioToneFallsModel:m,audioToneFallsMid:5,audioToneFallsHz:375,audioToneFallsBypass:b})
        return ctx.resume()
      }))
      const [out]=await Promise.all([ctx.startRendering(),...updates])
      const data=out.getChannelData(0)
      const values={
        error:peak(data.map((x,i)=>x-original[i]).subarray(40000)),
        step:peak(data.subarray(1).map((x,i)=>x-data[i])),
        boost:db(peak(data.subarray(23000,25000))/.04),
        silent:peak(out.getChannelData(1)),
      }
      tone.close()
      return values
    }
    const live=await switchLive()

    // Wall time for equivalent channel banks, with setup excluded.
    async function cost(mode) {
      const duration=2, ctx=new OfflineAudioContext(2,48000*duration,48000)
      const nodes=audioNodes(ctx)
      const wave=ctx.createBufferSource()
      wave.buffer=ctx.createBuffer(2,48000,48000)
      for(const c of [0,1]) {
        const samples=wave.buffer.getChannelData(c)
        for(let i=0;i<samples.length;i++) samples[i]=.01*Math.sin(i*.13+c)
      }
      wave.loop=true
      wave.start()
      let filters=0
      const create=nodes.filter
      nodes.filter=(...args)=>{ filters++; return create(...args) }
      const channels=tracks.map(id=>{
        const feed=wave.connect(nodes.gain(1))
        if(mode==='wire') { feed.connect(ctx.destination); return undefined }
        const tone=analogStage(nodes,id,feed)
        const k=analogKeys(id)
        tone.update(mode==='active'?{[k.Model]:1,[k.Low]:6,[k.Mid]:3,[k.High]:5}:defaults)
        tone.output.connect(ctx.destination)
        return tone
      })
      const start=performance.now()
      const out=await ctx.startRendering()
      const ms=(performance.now()-start)/duration
      for(const channel of channels) channel?.close()
      return {ms,filters,peak:peak(out.getChannelData(0))}
    }
    const timings={}
    for(const mode of ['wire','neutral','active']){
      const runs=[]
      for(let i=0;i<5;i++) runs.push(await cost(mode))
      timings[mode]=runs.sort((a,b)=>a.ms-b.ms)[2]
    }
    // Watch native resources through real clock changes, including a
    // quick zero crossing, a channel mute and a longer rest. No speaker.
    const ctx = new OfflineAudioContext(2, 3 * 32000, 32000)
    let started = 0, stopped = 0
    const oscillator = ctx.createOscillator.bind(ctx)
    ctx.createOscillator = () => {
      const node = oscillator()
      started++
      node.addEventListener('ended', () => stopped++, { once: true })
      return node
    }
    const studio = new SoundMixer(ctx)
    const off = { ...defaults, audioResponse: 0, audioTapeALevel: -60, audioTapeBLevel: -60 }
    for (const bus of mixerBuses) for (const key of bus.sources) off[key] = 0
    const on = { ...off, audioPad: 45, audioNoise: 35 }
    const update = s => studio.update(1, 1, s, ctx.currentTime)
    update(off)
    await studio.ready
    const cold = started
    function monitor(context, engine) {
      const split = context.createChannelSplitter.bind(context)
      const connected = new Set()
      context.createChannelSplitter = (...args) => {
        const node = split(...args)
        const disconnect = node.disconnect.bind(node)
        connected.add(node)
        node.disconnect = (...ports) => {
          connected.delete(node)
          disconnect(...ports)
        }
        return node
      }
      try {
        for (const track of tracks) {
          engine.meterLevels(track)
          engine.meterLevels(track)
        }
      } finally {
        context.createChannelSplitter = split
      }
      return () => connected.size
    }
    const offlineTaps = monitor(ctx, studio)
    const visible = offlineTaps()
    const actions = [.1, .4, .52, .73, .98, 1.2, 2.2].map(time => ctx.suspend(time))
    const output = ctx.startRendering()
    const counts = []
    for (const patch of [on, off, on, { ...on, audioMixDroneMute: 1, audioMixMetalMute: 1 }, on, off, on]) {
      await actions.shift()
      update(patch)
      counts.push(started - cold)
      await ctx.resume()
    }
    const pcm = (await output).getChannelData(0)
    const quiet = peak(pcm.subarray(0, 3100))
    const sounding = peak(pcm.subarray(80000, 90000))
    // The offline graph has to retain the final block for readers like
    // APOLLO, even when rendering took more than the live meter deadline.
    const retained = offlineTaps()
    studio.close()
    const released = offlineTaps()

    // Exercise the actual live lifetime on a real clock with no destination
    // connection. If all windows close, no further update drives cleanup.
    const realtime = new AudioContext()
    const desk = new SoundMixer(realtime)
    let online, hidden
    try {
      await realtime.resume()
      desk.update(1, 1, off, realtime.currentTime)
      await desk.ready
      const realtimeTaps = monitor(realtime, desk)
      online = realtimeTaps()
      await new Promise((resolve, reject) => {
        const end = realtime.createConstantSource()
        const timeout = setTimeout(() => reject(Error('Live meter clock did not advance')), 10000)
        end.onended = () => {
          clearTimeout(timeout)
          resolve()
        }
        end.start()
        end.stop(realtime.currentTime + 1.6)
      })
      hidden = realtimeTaps()
    } finally {
      desk.close()
      await realtime.close()
    }
    const lifetime = { cold, counts, stopped, visible, retained, released, online, hidden, quiet, sounding }
    return {error,flat,silence,level,curves,masterGain,timings,live,lifetime,tracks:tracks.length}
  },source)
  const { counts, stopped, visible, retained, released, online, hidden, quiet, sounding } = report.lifetime
  assert.ok(counts[0] > 0 && counts.slice(0, 6).every(n => n === counts[0]))
  assert.equal(counts[6], counts[0] * 2)
  assert.ok(stopped >= counts[0])
  assert.equal(visible, report.tracks)
  assert.equal(retained, report.tracks)
  assert.equal(released, 0)
  assert.equal(online, report.tracks)
  assert.equal(hidden, 0)
  assert.equal(quiet, 0)
  assert.ok(sounding > 0.01)
  assert.ok(report.error<.01,JSON.stringify(report))
  assert.equal(report.flat,0)
  assert.ok(report.live.error<1e-6&&report.live.step<.005&&report.live.boost>4.5,JSON.stringify(report.live))
  assert.equal(report.live.silent,0)
  assert.equal(report.silence,0)
  assert.ok(report.level>.08&&report.level<.4)
  assert.ok(Math.abs(report.masterGain-6)<.08,JSON.stringify(report))
  assert.equal(report.curves.length, 8)
  assert.equal(new Set(report.curves.map(row => row.map(x => x.toFixed(3)).join(','))).size, 8)
  const [clean,passive,iron,discrete]=report.curves
  assert.ok(clean.every(v=>Math.abs(v)<1e-6))
  assert.ok(passive[0]>1.4&&passive[1]<-.3&&passive[4]>.9)
  assert.ok(iron[0]>.9&&iron[4]<0)
  assert.ok(discrete[3]>1)
  assert.equal(report.timings.neutral.filters,0)
  assert.equal(report.timings.neutral.peak,report.timings.wire.peak)
  assert.ok(report.timings.active.filters>0)
  console.log('Analog strips · all sources, both returns, Master and four rates',report)
}
