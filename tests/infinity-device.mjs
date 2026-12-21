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
    await pad('Normal speed').click()
    await host.evaluate(el=>el.running=false)
    assert.ok(await cursor.isHidden())
    await pad('Slipstream').click()
    assert.equal(await read('audioInfinitySpeed'),1)
    assert.equal(await read('audioBeat'),32)
    assert.equal(await read('audioTempo'),82)
    await pad('Double speed').click()
    await host.evaluate(el=>{el.running=true; el.tick=8.4})
    const layout = []
    for(const width of [900,640,490,375,306,265,225]) {
      await host.evaluate((el,w)=>el.style.width=w+'px',width)
      const metric = await host.evaluate(el=>{
        const root=el.shadowRoot
        const nodes = [el,...root.querySelectorAll('article,header,.readout,button,.screen,.pads,.speed,.level')]
        return {width:el.clientWidth,height:el.clientHeight,overflow:Math.max(...nodes.map(node=>node.scrollWidth-node.clientWidth))}
      })
      layout.push(metric)
      if([640,306,225,900].includes(width)) await host.screenshot({path:'.cache/infinity-'+width+'.png'})
    }
    console.log('Infinity layout',layout)
    assert.ok(layout.every(a=>a.overflow<=1))
    await host.evaluate(el=>el.style.width='640px')
    await host.locator('summary').click()
    assert.equal(await host.locator('parameter-routes button[data-bit]').count(),15)
    await host.screenshot({path:'.cache/infinity-routes.png'})
  } finally { await host.evaluate(el=>el.remove()) }
}

// Exercise the live scheduling path. First render the entire score, then
// join it from zero, a different pad, and a different speed mid-phrase.
export async function checkInfinityAudio(page) {
  const block=route=>route.fulfill({status:204})
  await page.route('**/audio/*.wav',block)
  try {
    const report=await page.evaluate(async()=>{
      const {defaults,createStudio,presets,preset}=window.model
      const dry={...defaults,audioMixDrumsSolo:1,audioResponse:0,audioTempo:164,
        audioSwing:18,audioBeat:0,audioPulse:0,audioTapeBLevel:-60,audioInfinity:72,
        audioRoar:0,audioField:0,audioSpray:0,audioDrops:0,audioMixDrumsTapeB:-60}
      const peak=x=>x.reduce((a,v)=>Math.max(a,Math.abs(v)),0)
      const rms=x=>Math.sqrt(x.reduce((a,v)=>a+v*v,0)/x.length)
      const diff=(a,b,start=0)=>peak(a.subarray(start).map((v,i)=>v-b[i+start]))
      async function render(s,rate=48000,change,full=false,seconds=2.2){
        const ctx=new OfflineAudioContext(2,Math.round(rate*seconds),rate)
        const deck=createStudio(ctx,full?ctx.destination:ctx.createGain())
        if(!full)deck.scopeTap('Drums').connect(ctx.destination)
        deck.update(16,1,s,0)
        await deck.ready
        const start=performance.now()
        let t=.04
        function fill(end) {
          for(;t<end;t+=.04) deck.schedule(t)
        }
        let update
        if(change) {
          fill(.611)
          update=ctx.suspend(.611).then(async()=>{
            deck.update(16,1,{...s,...change},ctx.currentTime)
            fill(seconds)
            await ctx.resume()
          })
        }else fill(seconds)
        const [out]=await Promise.all([ctx.startRendering(),update])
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
      const muted=await render({...dry,audioMixDrumsMute:1})
      const off=await render({...dry,audioInfinity:0})
      const stopped=await render(dry,48000,{audioInfinity:0})
      const together=await render({...dry,audioBeat:66,audioPulse:61})
      const scored=[]
      for(const [index,scene] of presets.entries()){
        if(!scene.options.audioInfinity)continue
        const {peak,rms,ms}=await render(preset(index),48000,undefined,true,6)
        scored.push({name:scene.name,peak,rms,ms})
      }
      return {results,muted:muted.peak,off:off.peak,together:together.peak,
        stopped:peak(stopped.left.subarray(48000)),scored}
    })
    console.log('Infinity stereo, mid-phrase joins and scene renders in ms per audio second',report)
    for(const r of report.results){
      assert.equal(r.quiet,0)
      assert.ok(r.level>.19&&r.level<.55&&r.rms>.02&&r.stereo>.01)
      assert.ok(r.partial<.003&&r.worst<1e-6,JSON.stringify(r))
    }
    assert.equal(report.muted,0)
    assert.equal(report.off,0)
    assert.ok(report.stopped<1e-7)
    assert.ok(report.together>.24&&report.together<1)
    assert.equal(report.scored.length,4)
    for(const r of report.scored) assert.ok(r.peak>.09&&r.peak<.8&&r.rms>.009&&r.rms<.2)
  } finally {await page.unroute('**/audio/*.wav',block)}
}
