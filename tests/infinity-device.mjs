import assert from 'node:assert/strict'

export async function checkInfinity(page) {
  await page.evaluate(() => {
    const host = document.createElement('infinity-looper')
    host.id = 'infinity-fixture'
    host.style.cssText = 'position:fixed;left:0;top:0;z-index:100;background:#101010;max-height:100vh;overflow:auto;width:640px'
    let settings = {...window.model.defaults,audioInfinity:61,audioTempo:82,audioBeat:32,audioInfinitySpeed:2}
    host.settings = settings
    host.pins = []
    host.tick = 6.5
    host.readTick = () => host.tick
    host.running = true
    host.addEventListener('tune',e=>{ host.settings = settings = {...settings, ...e.detail} })
    document.body.append(host)
  })
  const host = page.locator('#infinity-fixture')
  const read = key => host.evaluate((el,key)=>el.settings[key],key)
  const pad = name => host.getByRole('button',{name,exact:true})
  const knob = host.getByRole('slider',{name:'Infinity level'})
  try {
    assert.equal(await host.locator('.pads button').count(),2)
    assert.equal(await host.locator('.readout span').innerText(),'164 BPM')
    const path = host.locator('.scope svg > path')
    const start = await path.getAttribute('d')
    const cursor = host.locator('.cursor')
    await cursor.waitFor()
    const x = () => cursor.evaluate(el=>el.style.transform)
    const initial = await x()
    await pad('Night Swim').press('Enter')
    assert.equal(await read('audioInfinityLoop'),1)
    assert.notEqual(await path.getAttribute('d'),start)
    assert.equal(initial,await x())
    await pad('Half speed').click()
    assert.equal(await read('audioInfinitySpeed'),0)
    assert.equal(await host.locator('.readout span').innerText(),'41 BPM')
    assert.notEqual(await x(),initial)
    await host.evaluate(el=>el.tick=13)
    await page.waitForFunction(() => document.querySelector('#infinity-fixture').shadowRoot
      .querySelector('.cursor').style.transform.startsWith('translateX(20.31'))
    await knob.press('Home')
    assert.ok(await cursor.isHidden())
    assert.equal(await read('audioInfinity'),0)
    await host.getByRole('button',{name:'Edit value · Infinity level'}).click()
    const field = host.getByLabel('Exact value · Infinity level')
    await field.fill('64')
    await field.press('Enter')
    assert.equal(await read('audioInfinity'),64)
    const marker = host.getByRole('slider', { name: 'Infinity start' })
    await marker.press('ArrowRight')
    assert.equal(await read('audioInfinityStart'), 1)
    await pad('Normal speed').click()
    assert.equal(await read('audioInfinityLoop'), 1)
    assert.equal(await read('audioInfinityStart'), 1)
    await host.evaluate(el=>el.running=false)
    assert.ok(await cursor.isHidden())
    await pad('Slipstream').click()
    assert.equal(await read('audioInfinitySpeed'),1)
    assert.equal(await read('audioBeat'),32)
    assert.equal(await read('audioTempo'),82)
    await pad('Double speed').click()
    assert.equal(await read('audioInfinityLoop'), 0)
    assert.equal(await read('audioInfinityStart'), 1)
    await marker.press('Home')
    await host.evaluate(el=>{el.running=true; el.tick=8.4})
    const layout = []
    for(const width of [900,640,490,375,306,265,225]) {
      await host.evaluate((el,w)=>el.style.width=`${w}px`,width)
      const metric = await host.evaluate(el=>{
        const root=el.shadowRoot
        const nodes = [el,...root.querySelectorAll('article,header,.readout,button,.screen,.pads,.speed,.level')]
        return {width:el.clientWidth,height:el.clientHeight,overflow:Math.max(...nodes.map(node=>node.scrollWidth-node.clientWidth))}
      })
      layout.push(metric)
      if([640,306,225,900].includes(width)) await host.screenshot({path:`.cache/infinity-${width}.png`})
    }
    console.log('Infinity layout',layout)
    assert.ok(layout.every(a=>a.overflow<=1))
    await host.evaluate(el=>el.style.width='640px')
    await host.locator('summary').click()
    assert.equal(await host.locator('parameter-routes button[data-bit]').count(),25)
    await host.screenshot({path:'.cache/infinity-routes.png'})
  } finally { await host.evaluate(el=>el.remove()) }

  // Search into the real mixer with an off sampler and playing Drums.
  // Opening a source panel cannot change the signal or the other editor.
  await page.evaluate(() => {
    const el = document.createElement('sound-mixer')
    el.id = 'infinity-mixer'
    el.style.cssText = 'position:fixed;left:0;top:0;width:840px;height:700px;z-index:999'
    el.showAll = true
    el.settings = el.base = {...window.model.defaults, audioInfinity: 0, audioBeat: 47}
    el.edits = 0
    el.addEventListener('tune', () => el.edits++)
    document.body.append(el)
  })
  const mixer = page.locator('#infinity-mixer')
  try {
    for (const key of ['audioInfinityStart', 'audioInfinitySoften']) {
      assert.ok(await mixer.evaluate((el, key) => el.reveal(key), key))
      assert.equal(await mixer.evaluate(el => el.track), 'Infinity')
      const control = mixer.locator(`infinity-looper input[data-setting="${key}"]`)
      assert.ok(await control.evaluate(input => input.matches(':focus')))
    }
    await mixer.locator('.console mix-strip[track="Drums"] button.owner').click()
    assert.equal(await mixer.locator('infinity-looper').count(), 0)
    assert.deepEqual(await mixer.evaluate(el => [el.track, el.edits, el.base.audioBeat, el.base.audioInfinity]),
      ['Drums', 0, 47, 0])
  } finally { await mixer.evaluate(el => el.remove()) }
}

// Exercise the live scheduling path. First render the entire score, then
// join it from zero, a different pad, and a different speed mid-phrase.
export async function checkInfinityAudio(page) {
  const block=route=>route.fulfill({status:204})
  await page.route('**/audio/*.wav',block)
  try {
    const report=await page.evaluate(async()=>{
      const {defaults,createStudio,presets,preset,editMapping,modulate}=window.model
      const dry={...defaults,audioMixInfinitySolo:1,audioResponse:0,audioTempo:164,
        audioSwing:18,audioBeat:0,audioPulse:0,audioTapeBLevel:-60,audioInfinity:72,
        audioRoar:0,audioField:0,audioSpray:0,audioDrops:0,audioMixInfinityTapeB:-60}
      const peak=x=>x.reduce((a,v)=>Math.max(a,Math.abs(v)),0)
      const rms=x=>Math.sqrt(x.reduce((a,v)=>a+v*v,0)/x.length)
      const diff=(a,b,start=0)=>peak(a.subarray(start).map((v,i)=>v-b[i+start]))
      async function render(s,rate=48000,change,full=false,seconds=2.2,track='Infinity'){
        const ctx=new OfflineAudioContext(2,Math.round(rate*seconds),rate)
        const deck=createStudio(ctx,full?ctx.destination:ctx.createGain())
        if(!full)deck.scopeTap(track).connect(ctx.destination)
        deck.update(16,1,s,0)
        await deck.ready
        const start=performance.now()
        let t=.04
        function fill(end) {
          for(;t<end;t+=.04) deck.schedule(t)
        }
        const edits=Array.isArray(change)?change:change?[{time:.611,patch:change}]:[]
        fill(edits[0]?.time??seconds)
        const updates=edits.map(({time,patch},i)=>ctx.suspend(time).then(async()=>{
          if(patch==='pause') deck.silence()
          else {
            deck.update(16,1,{...s,...patch},ctx.currentTime)
            fill(edits[i+1]?.time??seconds)
          }
          await ctx.resume()
        }))
        const [out]=await Promise.all([ctx.startRendering(),...updates])
        const ms=(performance.now()-start)/seconds
        const left=out.getChannelData(0), right=out.getChannelData(1)
        deck.close()
        return {left,peak:peak(left),rms:rms(left),stereo:diff(left,right),ms}
      }
      const results=[]
      for(const [i,rate] of [32000,44100,48000,96000].entries()){
        const target={...dry,audioInfinityLoop:i%2,audioInfinitySpeed:i%3}
        const original=await render(target,rate)
        const join=await render({...target,audioInfinity:0},rate,{audioInfinity:target.audioInfinity})
        const switched=await render({...target,audioInfinityLoop:1-i%2},rate,target)
        const speed=await render({...target,audioInfinitySpeed:(i+1)%3},rate,target)
        const {peak:level,rms,stereo,ms}=original
        results.push({rate,level,rms,stereo,ms,quiet:peak(join.left.subarray(0,Math.floor(rate*.61))),
          // Browsers round the seek position of a partial 24 kHz tail
          // during sample-rate conversion. Newly scheduled slices line up exactly.
          partial:Math.max(...[join,switched,speed].map(test=>diff(test.left,original.left,Math.round(rate*.74)))),
          worst:Math.max(...[join,switched,speed].map(test=>diff(test.left,original.left,rate)))})
      }
      const muted=await render({...dry,audioMixInfinityMute:1})
      const independent={...dry,audioMixInfinitySolo:0}
      const off=await render({...independent,audioInfinity:0,audioBeat:65})
      const stopped=await render(dry,48000,{audioInfinity:0})
      const paused=await render(dry,48000,'pause')
      const leaked=await render(independent,48000,undefined,false,1,'Drums')
      const together=await render({...independent,audioBeat:66,audioPulse:61})
      const reference=await render(dry)
      const drumMute=await render({...independent,audioMixDrumsMute:1})
      const softer=await render({...dry,audioInfinitySoften:100})
      const shifted={...dry,audioInfinityStart:31,audioInfinitySoften:70}
      const shiftedOnly=await render(shifted)
      const moved=await render(dry,48000,shifted)
      // Move Start from LFO A and Soften from the sidechain on the real
      // scheduler. Hold the last reading and compare to an unedited take.
      const live={...dry,audioInfinitySpeed:2,audioInfinityStart:15,rateA:3.7,depthA:90}
      Object.assign(live,editMapping(live,{key:'audioInfinityStart',bit:1,amount:.68}))
      Object.assign(live,editMapping(live,{key:'audioInfinitySoften',bit:16,amount:1}))
      const frames=Array.from({length:48},(_,i)=>{
        const time=.2+i/60
        const {audioInfinityStart,audioInfinitySoften}=modulate(live,time,(i%12)/11)
        return {time,patch:{audioInfinityStart,audioInfinitySoften}}
      })
      const sweep=await render(live,48000,frames)
      const held=await render({...live,...frames.at(-1).patch})
      const compare={
        alongside:diff(reference.left,together.left),drumMute:diff(reference.left,drumMute.left),
        soft:softer.rms/reference.rms,changed:diff(moved.left,reference.left),
        oldAttack:diff(moved.left.slice(0,30000),reference.left),settled:diff(moved.left,shiftedOnly.left,48000),
        starts:new Set(frames.map(f=>f.patch.audioInfinityStart)).size,peak:sweep.peak,
        held:diff(sweep.left,held.left,72000),
      }
      const scored=[]
      for(const [index,scene] of presets.entries()){
        if(!scene.options.audioInfinity)continue
        const {peak,rms,ms}=await render(preset(index),48000,undefined,true,6)
        scored.push({name:scene.name,peak,rms,ms})
      }
      return {results,muted:muted.peak,off:off.peak,leaked:leaked.peak,compare,
        stopped:peak(stopped.left.subarray(48000)),paused:peak(paused.left.subarray(48000)),scored}
    })
    console.log('Infinity stereo, mid-phrase joins and scene renders in ms per audio second',report)
    for(const r of report.results){
      assert.equal(r.quiet,0)
      assert.ok(r.level>.19&&r.level<.55&&r.rms>.02&&r.stereo>.01)
      assert.ok(r.partial<.003&&r.worst<1e-6,JSON.stringify(r))
    }
    assert.equal(report.muted,0)
    assert.equal(report.off,0)
    assert.equal(report.leaked,0)
    assert.ok(report.stopped<1e-7)
    assert.ok(report.paused<1e-7)
    const {alongside,drumMute,soft,changed,oldAttack,settled,starts,peak,held}=report.compare
    assert.ok(alongside<1e-6 && drumMute<1e-6)
    assert.ok(soft>.3 && soft<.8)
    assert.ok(changed>.1 && oldAttack<1e-6 && settled<1e-6)
    assert.ok(starts>10 && peak>.09 && peak<1 && held<1e-6)
    // Keep coverage for each authored mix. More scenes may use the looper.
    const names = new Set(report.scored.map(scene => scene.name))
    for (const name of ['The Offshore Hours', 'Coral Interval', 'A School of Lanterns', 'Slow Water Radio', 'Nine Hours per Frame'])
      assert.ok(names.has(name), name)
    for(const r of report.scored) assert.ok(r.peak>.09&&r.peak<.8&&r.rms>.009&&r.rms<.2)
  } finally {await page.unroute('**/audio/*.wav',block)}
}
