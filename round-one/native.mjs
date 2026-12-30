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
const old='2bafb6303e7ec6ed87443d690590a2c0ddee62c2'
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
 const job=await build({plugins:[assets,litStyles],stdin:{resolveDir:process.cwd(),contents},loader:{'.wgsl':'text'},bundle:true,minify:!trace,write:false,target:'es2022'})
 bundles[v]=job.outputFiles[0].text
}
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-gpu','--mute-audio','--disable-dev-shm-usage','--disk-cache-size=1']})
console.log(JSON.stringify({chrome:browser.version(),old,paths:[...changed],versions,names,cycles}))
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
   await app.showStudio('mixer')
   await waitFrames(6)
   root.querySelector('sound-mixer').showAll=true
   await waitFrames(6)
 },preview)
 const ev=[]
 cdp.on('Tracing.dataCollected',({value})=>ev.push(...value))
 for(const scene of names.split(',')){
   const inputs=await page.evaluate(async({scene,version})=>{
    const id=scene==='console'?'mixer':scene==='agate'?'agate':'waterfallscript'
    if(id==='mixer') await app.showStudio(id)
    else await app.openInstrument(id)
    await waitFrames(7)
    const panel=window.panel=root.querySelector('#'+id)
    const el=scene==='resize'?panel.querySelector('size-grip'):panel.shadowRoot.querySelector('header .handle')
    const r=el.getBoundingClientRect(),p=panel.getBoundingClientRect()
    window.events=0;window.times=[]
    panel.addEventListener('pointermove',e=>{if(e.buttons){events++;times.push(performance.now())}},{capture:true})
    if(version==='opacity')panel.style.willChange='opacity'
    if(version==='layer')panel.style.willChange='transform'
    if(version==='none')panel.style.willChange='auto'
    if(version==='flat')for(const box of root.querySelectorAll('studio-window')){
      for(const face of box.shadowRoot.querySelectorAll('.glass,.edge,.bands i,header'))face.style.backdropFilter='none'
    }
    if(version==='shift'){
     panel.style.willChange='transform'
     el.addEventListener('pointerdown',e=>{e.stopImmediatePropagation();el.setPointerCapture(e.pointerId);window.start=[e.clientX,e.clientY]},true)
     el.addEventListener('pointermove',e=>{
       if(!e.buttons)return
       e.stopImmediatePropagation()
       const x=Math.min(innerWidth-p.width-8,Math.max(8,p.x+e.clientX-start[0]))
       const y=Math.min(innerHeight-p.height-8,Math.max(8,p.y+e.clientY-start[1]))
       panel.style.translate=(x-p.x)+'px '+(y-p.y)+'px'
     },true)
    }
    await waitFrames(4)
    return {x:r.x+Math.min(22,r.width/2),y:r.y+Math.min(12,r.height/2),pos:[p.x,p.y,p.width,p.height],dx:scene==='console'?165:scene==='agate'?215:333,dy:scene==='resize'?-148:0,
     strips:root.querySelector('sound-mixer').shadowRoot.querySelectorAll('mix-strip').length}
   },{scene,version})
   const {x,y,dx,dy}=inputs
   await page.mouse.move(x,y)
   await page.evaluate(()=>waitFrames(3))
   if(trace)await cdp.send('Tracing.start',{categories:'devtools.timeline,v8.execute,blink.user_timing,disabled-by-default-devtools.timeline,disabled-by-default-v8.cpu_profiler',options:'record-as-much-as-possible',transferMode:'ReportEvents'})
   const before=await metrics()
   const start=performance.now()
   await page.mouse.down()
   await page.mouse.move(x+dx,y+dy,{steps:36})
   await page.mouse.up()
   await page.evaluate(()=>waitFrames(5))
   const elapsed=performance.now()-start
   const after=await metrics()
   if(trace){
     const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
     await cdp.send('Tracing.end');await done
     await writeFile(dir+'native-'+version+'-'+scene+'.json.gz',gzipSync(JSON.stringify({traceEvents:ev}),{level:1}));ev.length=0
   }
   const out=await page.evaluate(()=>{
     const r=panel.getBoundingClientRect()
     const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
     return {events,endpoint:[r.x,r.y,r.width,r.height],p95:gaps[Math.ceil(.95*gaps.length)-1],max:gaps.at(-1)}
   })
   const m={}
   for(const key of ['LayoutCount','RecalcStyleCount','LayoutDuration','ScriptDuration','RecalcStyleDuration','ThreadTime','TaskDuration'])m[key]=Math.round(100*(after[key]-before[key])*(key.endsWith('Count')?1:1000))/100
   console.log(JSON.stringify({scene,pair,version,elapsed,...inputs,...out,...m}))
   if(version==='next'||version==='base')assert.ok(out.events>25)
   if(scene!=='console')await page.evaluate(async()=>{app.toggleStudio(panel.id);await waitFrames(4)})
   else await page.evaluate(async()=>{panel.style.removeProperty('translate');panel.style.removeProperty('will-change');panel.shadowRoot.querySelector('.handle').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}));await waitFrames(5)})
 }
 assert.deepEqual(errors,[])
 await page.close()
}
try{
 for(let i=0;i<=Number(cycles);i++) for(const v of (i%2?stages:stages.toReversed()))await test(v,i)
} finally {await browser.close()}
