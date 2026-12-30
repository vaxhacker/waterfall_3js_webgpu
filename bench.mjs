import { readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../../build/styles.mjs'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
const dir=fileURLToPath(new URL('.',import.meta.url))
const text = await readFile('tests/studio-window-performance.mjs','utf8')
const contents = text.split('contents: '+String.fromCharCode(96))[1].split(String.fromCharCode(96)+',\n  },')[0]
const old=process.env.BASE||'2e994854c2540cf95787520b4595c865b71bf6fa'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'})
const changed=new Set(git('diff','--name-only',old,'--','src').trim().split('\n'))
const [,,versions='base,next',cycles='0',names='agate,console,tool,resize',trace]=process.argv
const stages=versions.split(',')
const preview=await readFile('public/preview.webp','base64')
const bundles={}
for(const v of new Set(stages.map(k=>k==='next'?k:'base'))){
 const assets={name:'unused',setup(b){
  if(v==='base'){
   b.onLoad({filter:/\.ts$/},({path})=>{
    const f=relative(process.cwd(),path)
    if(changed.has(f))return {loader:'ts',contents:git('show',old+':'+f)}
   })
   b.onResolve({filter:/\.css$/},({path,resolveDir})=>{
    const f=relative(process.cwd(),resolveDir+'/'+path)
    if(changed.has(f))return {path:dir+'old-'+f.split('/').pop()}
   })
  }
  b.onResolve({filter:/\.(webp|bin)$/},({path})=>({path,namespace:'unused'}))
  b.onLoad({filter:/.*/,namespace:'unused'},()=>({contents:'export default ""'}))
 }}
 for(const f of changed)if(f.endsWith('.css'))await writeFile(dir+'old-'+f.split('/').pop(),git('show',old+':'+f))
 const job=await build({plugins:[assets,litStyles],stdin:{resolveDir:process.cwd(),contents},loader:{'.wgsl':'text'},bundle:true,minify:true,write:false,target:'es2022'})
 bundles[v]=job.outputFiles[0].text
}
const shared=process.env.SHARED==='1'
const browser=await chromium.launch({headless:true,channel:'chrome',args:[...(shared?['--enable-unsafe-webgpu','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']:['--disable-gpu']),'--mute-audio','--disable-dev-shm-usage','--disk-cache-size=1']})

const system=await browser.newBrowserCDPSession()
const {gpu}=await system.send('SystemInfo.getInfo')
console.log(JSON.stringify({chrome:browser.version(),old,paths:[...changed],versions,names,cycles,shared,renderer:gpu.auxAttributes.glRenderer}))
if(shared)assert.match(gpu.auxAttributes.glRenderer,/swiftshader/i)
const times=async()=>{
 const sample=await system.send("SystemInfo.getProcessInfo")
 const t={}
 for(const {type,cpuTime} of sample.processInfo)t[type]=(t[type]||0)+cpuTime*1000
 return t
}
async function test(version,pair){
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Performance.enable')
 const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>r.request().url()==='https://cascade.test/'?r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;background:#11242c"><window-fixture></window-fixture></body>'}):r.abort())
 await page.goto('https://cascade.test/')
 await page.addScriptTag({content:bundles[version==='next'?'next':'base']})
 await page.evaluate(async preview=>{
   window.app=document.querySelector('window-fixture')
   await app.updateComplete
   window.root=app.shadowRoot
   const css=document.createElement('style')
   css.textContent=':host > canvas{background:center center/cover no-repeat url(data:image/webp;base64,'+preview+')!important}'
   root.append(css)
   window.waitFrames=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
   app.desktop.install({id:'sample',title:'Installed',icon:'clock',width:600,view:()=>{
     const body=document.createElement('article')
     body.style.cssText='padding:24px;height:360px;line-height:2;'
     body.textContent='Installed window'
     return body
   }})
   await app.showStudio('mixer')
   await waitFrames(6)
   root.querySelector('sound-mixer').showAll=true
   await waitFrames(6)
 },preview)
 if(shared)await page.evaluate(async preview=>{
   const adapter=await navigator.gpu.requestAdapter({forceFallbackAdapter:true})
   if(!adapter)throw Error('No software adapter')
   const device=await adapter.requestDevice()
   device.addEventListener('uncapturederror',e=>{throw Error(e.error.message)})
   const img=new Image()
   img.src='data:image/webp;base64,'+preview
   await img.decode()
   const tile=new OffscreenCanvas(1440,900)
   const scale=Math.max(1440/img.width,900/img.height)
   const w=img.width*scale,h=img.height*scale
   const ctx=tile.getContext('2d')
   ctx.drawImage(img,(1440-w)/2,(900-h)/2,w,h)
   const texture=device.createTexture({size:[1440,900],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST})
   device.queue.writeTexture({texture},ctx.getImageData(0,0,1440,900).data,{bytesPerRow:1440*4},[1440,900])
   app.lab.ready=true;app.requestUpdate()
   await app.updateComplete
   const sheet=root.querySelector('studio-glass')
   const draw=now=>{app.lab.glass?.paint(device,texture,now,false);window.tick=requestAnimationFrame(draw)}
   window.tick=requestAnimationFrame(draw)
   for(let i=0;i<100&&!sheet.hasAttribute('active');i++)await waitFrames(1)
   if(!sheet.hasAttribute('active')) throw Error('no backdrop')
   window.switches=0
   const check=new MutationObserver(entries=>{switches+=entries.length})
   check.observe(sheet,{attributes:true,attributeFilter:['active']})
   window.stopFeed=async()=>{cancelAnimationFrame(tick);check.disconnect();await device.queue.onSubmittedWorkDone();texture.destroy();device.destroy()}
 },preview)
 const ev=[]
 cdp.on('Tracing.dataCollected',({value})=>ev.push(...value))
 for(const scene of names.split(',')){
   const inputs=await page.evaluate(async({scene,version})=>{
    const id=scene==='app'?'desktop-sample':scene==='console'?'mixer':scene==='agate'?'agate':'waterfallscript'
    if(id==='mixer') await app.showStudio(id)
    else if(scene==='app')await app.desktop.open('sample')
    else await app.openInstrument(id)
    await waitFrames(7)
    const panel=window.panel=root.querySelector('#'+id)
    const el=scene==='resize'?panel.querySelector('size-grip'):panel.shadowRoot.querySelector('header .handle')
    const r=el.getBoundingClientRect(),p=panel.getBoundingClientRect()
    const windows=[...root.querySelectorAll('studio-window,desktop-window')]
    const bank=root.querySelector('#mixer')
    const background=windows.filter(w=>w!==panel)
    const details=box=>[box.id,...[...box.shadowRoot.querySelectorAll('.glass,.edge,.bands i,header')].map(e=>getComputedStyle(e).backdropFilter)]
    const glass=windows.map(details)
    window.events=0;window.times=[]
    panel.addEventListener('pointermove',e=>{if(e.buttons){events++;times.push(performance.now())}},{capture:true})
    await waitFrames(4)
    return {x:r.x+Math.min(22,r.width/2),y:r.y+Math.min(12,r.height/2),pos:[p.x,p.y,p.width,p.height],dx:scene==='console'?165:scene==='agate'?215:333,dy:scene==='resize'?-148:0,
     glass,strips:root.querySelector('sound-mixer').shadowRoot.querySelectorAll('mix-strip').length}
   },{scene,version})
   const {x,y,dx,dy}=inputs
   await page.mouse.move(x,y)
   await page.evaluate(()=>waitFrames(3))
   if(trace)await cdp.send('Tracing.start',{categories:'viz,cc,blink,devtools.timeline,v8.execute,blink.user_timing,disabled-by-default-devtools.timeline',options:'record-as-much-as-possible',transferMode:'ReportEvents'})
   const c=await times(); const before=await metrics()
   const start=performance.now()
   await page.mouse.down()
   const pressed=performance.now()
   await page.mouse.move(x+dx,y+dy,{steps:36})
   const released=performance.now()
   await page.mouse.up()
   await page.evaluate(()=>waitFrames(5))
   const elapsed=performance.now()-start
   const after=await metrics(); const end=await times()
   const cpus=Object.fromEntries(Object.keys(end).map(k=>[k,Math.round(end[k]-(c[k]||0))]))
   if(trace){
     const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
     await cdp.send('Tracing.end');await done
     await writeFile(dir+'timing-'+version+'-'+scene+'.json.gz',gzipSync(JSON.stringify({traceEvents:ev}),{level:1}));ev.length=0
   }
   const out=await page.evaluate(()=>{
     const r=panel.getBoundingClientRect()
     const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
     return {events,active:!!root.querySelector('studio-glass[active]'),switches:window.switches||0,dragging:panel.hasAttribute('dragging'),endpoint:[r.x,r.y,r.width,r.height],p95:gaps[Math.ceil(.95*gaps.length)-1],max:gaps.at(-1),first:times[1]-times[0],median:gaps[17]}
   })
   const m={}
   for(const key of ['LayoutCount','RecalcStyleCount','LayoutDuration','ScriptDuration','RecalcStyleDuration','ThreadTime','TaskDuration'])m[key]=Math.round(100*(after[key]-before[key])*(key.endsWith('Count')?1:1000))/100
   console.log(JSON.stringify({scene,pair,version,elapsed,scroll:released-pressed,settle:elapsed-(released-start),cpus,...inputs,...out,...m}))
   if(version==='next'||version==='base')assert.ok(out.events>25)
   assert.equal(out.active,shared);assert.equal(out.switches,0);assert.equal(out.dragging,false)
   if(scene==='app')await page.evaluate(async()=>{app.desktop.close('sample');await waitFrames(4)})
   else if(scene!=='console')await page.evaluate(async()=>{app.toggleStudio(panel.id);await waitFrames(4)})
   else await page.evaluate(async()=>{panel.style.removeProperty('translate');panel.style.removeProperty('will-change');panel.shadowRoot.querySelector('.handle').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));await waitFrames(5)})
 }
 if(shared)await page.evaluate(()=>stopFeed())
 assert.deepEqual(errors,[])
 await page.close()
}
try{
 for(let i=0;i<=Number(cycles);i++) for(const v of (i%2?stages:stages.toReversed()))await test(v,i)
} finally {await browser.close()}
