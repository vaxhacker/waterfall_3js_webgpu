import { renderApollo } from './apollo-render.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export async function checkApollo(page) {
  const initial = page.viewportSize()
  const loaded = []
  const route = async request => {
    const file = new URL(request.request().url()).pathname.split('/').pop()
    loaded.push(file)
    await request.fulfill({contentType:'audio/mpeg', body:await readFile('public/audio/apollo/'+file)})
  }
  await page.route('**/audio/apollo/*.mp3',route)
  await page.setViewportSize({width:1100,height:1650})
  await page.evaluate(() => {
    const {defaults} = window.model
    const el = document.createElement('instrument-view')
    el.id = 'test-apollo'
    el.style.cssText = 'display:block;position:fixed;z-index:2000;inset:0 auto auto 0;width:920px;max-height:100dvh;overflow:auto'
    Object.assign(el,{ app:'apollo',settings:{...defaults}, playing:true,audible:false,pins:[],events:[],writes:[] })
    el.addEventListener('tune', ({detail})=> {
      el.writes.push(detail)
      el.settings = {...el.settings,...detail}
    })
    for (const type of ['pin-setting','map-lfo','instrument-note','get-audio','toggle-audio'])
      el.addEventListener(type,({detail}) => el.events.push([type,detail]))
    document.body.append(el)
  })
  const host = page.locator('#test-apollo')
  const device = host.locator('apollo-studio')
  const select = device.getByRole('combobox',{name:'Start reel'})
  const volume = device.getByRole('slider',{name:'Level',exact:true})
  try {
    await device.waitFor()
    assert.equal(await device.locator('.status').innerText(),'Raise Level to tune in')
    await volume.press('End')
    for (const [width,reel] of [[920,0],[850,7],[730,4],[650,6],[390,11],[270,2],[245,8]]) {
      await select.selectOption(String(reel))
      const fit = await host.evaluate(async (el,w) => {
        const {palette,updateWindowStyle} = window.model
        const theme=w===850?'Windows 95':'Polar'
        updateWindowStyle(el.style,{...el.settings,...palette(theme),theme})
        el.style.width=w+'px'
        await new Promise(done=>requestAnimationFrame(done))
        return [el.clientWidth,el.scrollWidth,el.scrollHeight]
      },width)
      console.log('APOLLO screen', width, fit)
      await device.screenshot({path:'.cache/apollo-'+width+'.png'})
      assert.ok(fit[1]<=fit[0]+1,'APOLLO horizontal overflow')
    }
    await host.evaluate(el=>{el.style.width='920px'})
    const key=name=>device.getByRole('button',{name,exact:true})
    const value=name=>host.evaluate((el,name)=>el.settings[name],name)
    const presets=device.getByRole('combobox',{name:'APOLLO preset'})
    await select.selectOption('0')
    const arc = device.getByRole('slider', { name: 'Mission reel' })
    await arc.press('End')
    assert.equal(await value('audioApolloReel'), 11)
    await arc.press('Home')
    const rect = await arc.boundingBox()
    await page.mouse.move(rect.x + rect.width * .91, rect.y + rect.height * .69)
    await page.mouse.down()
    assert.equal(await value('audioApolloReel'), 0)
    await arc.press('Escape')
    await page.mouse.up()
    assert.equal(await value('audioApolloReel'), 0)
    await arc.click({ position: { x: rect.width * .91, y: rect.height * .69 } })
    assert.equal(await value('audioApolloReel'), 11)
    await arc.press('Home')
    const wave = device.locator('.wave')
    const w = await wave.boundingBox()
    // The end of a long exchange is still inside its measured window,
    // even if the start of the next call is closer.
    await wave.click({ position: { x: w.width * .79, y: 22 } })
    assert.equal(await value('audioApolloCall'), 3)
    await select.selectOption('5')
    await device.getByRole('combobox',{name:'Start call'}).selectOption('4')
    assert.equal(await value('audioApolloCall'),4)
    assert.equal(await value('audioApolloReel'),5)
    await presets.selectOption('Radio watch')
    assert.equal(await value('audioApolloScan'),1)
    assert.equal(await value('audioApolloCall'),4)
    assert.equal(await value('audioApollo'),100)
    await key('Flight').click()
    assert.equal(await value('audioApolloScan'),0)
    await key('Scan').click()
    assert.equal(await value('audioApolloScan'),1)
    await device.locator('.wave').press('ArrowRight')
    assert.equal(await value('audioApolloCall'),5)
    await device.locator('.wave').click({position:{x:2,y:18}})
    assert.equal(await value('audioApolloCall'),0)
    await select.selectOption('0')
    await device.locator('.wave').press('End')
    assert.equal(await value('audioApolloCall'),5)
    await device.locator('.wave').press('Home')
    await page.mouse.move(1050,300)
    await key('Pin Level').click()
    await key('LFO A · Start reel').click()
    await key('Sidechain · Gap').click()
    await device.getByRole('slider',{name:'Nudge',exact:true}).press('End')
    assert.equal(await value('audioApolloNudge'),24)
    assert.deepEqual(await host.evaluate(el=>el.events),[
      ['pin-setting','audioApollo'],['map-lfo',{key:'audioApolloReel',bit:1}],
      ['map-lfo',{key:'audioApolloGap',bit:16}],
    ])
    await presets.selectOption('Open circuit')
    assert.equal(await value('audioApolloNudge'),0)
    assert.deepEqual(loaded,[])
    assert.ok(await host.evaluate(el=>el.writes.every(p=>Object.keys(p).every(k=>k.startsWith('audioApollo')))))
    await renderApollo(page,host,loaded)
    const offline = (await readFile('dist/offline.html','utf8')).match(/id="apollo-check">([^<]+)<\/script>/)?.[1]
    assert.ok(offline)
    const beforeOffline = loaded.length
    const offlinePeak = await page.evaluate(async code=>{
      const tag = document.createElement('script')
      tag.id = 'apollo-check'
      tag.type = 'text/plain'
      tag.textContent = code
      document.body.append(tag)
      const {voiceBuilders,audioNodes,defaults}=window.model
      const ctx = new OfflineAudioContext(1,32000*4,32000)
      const receiver = voiceBuilders().Apollo(audioNodes(ctx),ctx.destination)
      try {
        receiver.update({...defaults,audioApollo:100,audioApolloReel:5,audioApolloNoise:0},0)
        await receiver.ready
        const output = await ctx.startRendering()
        return output.getChannelData(0).reduce((top,x)=>Math.max(top,Math.abs(x)),0)
      } finally {
        tag.remove()
        receiver.close()
      }
    },offline)
    assert.equal(loaded.length,beforeOffline)
    assert.ok(offlinePeak>.01 && offlinePeak<.75)
    await host.evaluate(el=>{
      el.reads=0
      el.audio={readVoice(id){ if(id==='Apollo'){el.reads++;return el.frame}}}
      el.audible=true
    })
    await device.getByText('Receiving',{exact:true}).waitFor()
    await device.screenshot({path:'.cache/apollo-live.png'})
    await host.evaluate(el=>{el.style.display='none'})
    await page.waitForTimeout(200)
    const before=await host.evaluate(el=>el.reads)
    await page.waitForTimeout(170)
    assert.equal(await host.evaluate(el=>el.reads),before)
    console.log('APOLLO Chrome controls, offline DSP, idle, 245–920 px layouts passed')
  } finally {
    await host.evaluate(el=>el.remove())
    await page.setViewportSize(initial)
    await page.unroute('**/audio/apollo/*.mp3',route)
  }
}
