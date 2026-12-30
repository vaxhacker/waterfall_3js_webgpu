import assert from 'node:assert/strict'

export async function checkAudioTiming(page) {
  const measured = await page.evaluate(async () => {
    const { glueInsert, defaults, audioNodes, createMixer, tapeRack } = window.glue
    const frame = {
      ...defaults, audioGlueRatio: 12, audioGlueHPF: 0, audioGlueKnee: 0,
      audioGlueAttack: 4, audioGlueThreshold: -32, audioGlueRange: 36, audioGlueRelease: 800,
    }
    const hit = (ctx, input, value) => {
      const signal = ctx.createBuffer(2, ctx.length, ctx.sampleRate)
      for (let ear=0;ear<2;ear++) signal.getChannelData(ear)[Math.round(ctx.sampleRate*.08)] = ear ? -value : value
      const emitter = ctx.createBufferSource()
      emitter.buffer = signal
      emitter.connect(input)
      emitter.start()
    }
    const renders = []
    for (const rate of [32000,44100,48000,96000]) {
      for (const option of [0,1,2]) {
        const ctx = new OfflineAudioContext(2,Math.floor(rate*.14),rate)
        const source = ctx.createGain()
        hit(ctx,source,.8)
        const stage = glueInsert(source,ctx.destination)
        stage.update({...frame,audioGlueMix:100,audioGlueLookahead:option})
        await stage.ready
        if (stage.meter?.state !== 'active') throw Error('Compressor not available')
        const pcm = await ctx.startRendering()
        const l = pcm.getChannelData(0), r=pcm.getChannelData(1)
        const peak = l.findIndex(v=>Math.abs(v)>.001)
        renders.push({rate,option,frames:peak-Math.round(rate*.08),
          level:l[peak], leak:l.reduce((acc,v,i)=>acc+Math.abs(v+r[i])+(i===peak?0:Math.abs(v)),0)})
        stage.close()
      }
    }
    const rate = 48000
    const align = async (mute=false) => {
      const ctx=new OfflineAudioContext(2,rate*.2,rate)
      const nodes = audioNodes(ctx)
      const muted = nodes.gain(0)
      const main = nodes.gain(1)
      main.connect(ctx.destination)
      const tape = tapeRack(nodes,main,muted)
      const desk = createMixer(nodes,main,tape.b.input,main,tape)
      hit(ctx,desk.inputs.Falls,.6)
      hit(ctx,desk.inputs.Drone,-.6)
      desk.update({...frame,
        audioFxFallsGlueMix:100,audioFxFallsGlueRatio:1,audioFxFallsGlueLookahead:2,
        audioFxDroneGlueMix:100,audioFxDroneGlueRatio:1,audioFxDroneGlueLookahead:1,
        audioFxTapeAGlueMix:100,audioFxTapeAGlueRatio:1,audioFxTapeAGlueLookahead:1,
        audioMixDroneMute:+mute,
      })
      await Promise.all([desk.ready,tape.ready])
      const pcm = await ctx.startRendering()
      const left = pcm.getChannelData(0)
      const timing = desk.timing
      const observed = {timing, peak:left.reduce((a,x)=>Math.max(a,Math.abs(x)),0),
        offset:left.findIndex(x=>Math.abs(x)>.001)-.08*rate}
      desk.close()
      tape.close()
      return observed
    }
    const ctx=new OfflineAudioContext(2,rate*.6,rate)
    const bus=ctx.createGain()
    const value=ctx.createConstantSource()
    value.offset.value=.25
    value.connect(bus)
    value.start()
    const stage = glueInsert(bus,ctx.destination)
    const s = {...frame,audioGlueMix:100,audioGlueRatio:1}
    stage.update(s)
    await stage.ready
    const edits = [2,0,1,2,1,0,2,0].map((amount,i) => [.06+i*.05, amount])
    // Reverse once while the long tap fills and again halfway through
    // the short tap's fade. Reusing the silent tap must preserve unity.
    edits.push([.45,2], [.458,1], [.474,0], [.482,2], [.49,0])
    const changes=edits.map(([at,amount])=>ctx.suspend(at).then(()=>{
      stage.update({...s,audioGlueLookahead:amount})
      return ctx.resume()
    }))
    const [pcm]=await Promise.all([ctx.startRendering(),...changes])
    const switching=pcm.getChannelData(0).subarray(.04*rate).reduce((m,x)=>Math.max(m,Math.abs(x-.25)),0)
    stage.close()
    return {renders, both:await align(), one:await align(true), switching}
  })
  for (const {option,rate,frames,level,leak} of measured.renders) {
    const tap = [0,1,10][option]
    assert.equal(frames,Math.round(tap*rate/1000))
    assert.ok(leak<.0002,JSON.stringify({option,rate,frames,level,leak}))
    assert.ok(level>0&&level<=(option===0?.8:option===1?.64:.15))
  }
  assert.ok(measured.both.peak < .00001,JSON.stringify(measured.both))
  assert.equal(measured.one.offset,528)
  assert.ok(measured.one.peak>.59)
  assert.ok(measured.switching<.0001,JSON.stringify(measured))
  console.log('Glue lookahead',measured.renders.filter(r=>r.rate===48000),measured.both,measured.switching)
}
