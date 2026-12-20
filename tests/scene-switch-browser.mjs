import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'

// Use packaged terrain workers and decoded scans. No GPU adapter is requested.
const {outputFiles} = await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import { LandscapeCache } from './src/gpu/cache'
    import { preset } from './src/sim/settings'
    window.modules={ LandscapeCache, preset }
  `}, bundle:true,write:false,target:'es2022',loader:{'.bin':'binary'}
})
const index = await readFile('dist/index.html','utf8')
const offline = await readFile('dist/offline.html','utf8')
const meta = index.match(/<meta name="terrain-worker" content="[^"]+">/)[0]
const worker = meta.match(/content="([^"]+)"/)[1]
const blobScript = offline.match(/<script type="text\/plain" id="terrain-code">.*?<\/script>/s)[0]
const browser = await chromium.launch({channel:'chrome',headless:true})
try{
  for (const local of [false,true]) {
    const page = await browser.newPage()
    const errors=[]
    const workers=[]
    page.on('pageerror', error=>errors.push(error.message))
    page.on('worker', w=>workers.push(w.url()))
    if(local) {
      await page.goto(pathToFileURL(resolve('dist/LICENSE.txt')).href)
      await page.setContent('<!DOCTYPE html>'+blobScript)
    } else {
      await page.route('https://cascade.test/**', async route=>{
        const path = new URL(route.request().url()).pathname
        if(path==='/') return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html>'+meta})
        if(path==='/'+worker) return route.fulfill({contentType:'text/javascript',path:'dist/'+worker})
        return route.abort()
      })
      await page.goto('https://cascade.test/')
    }
    await page.addScriptTag({content:outputFiles[0].text})
    const result=await page.evaluate(async ()=>{
      const { LandscapeCache,preset }=window.modules
      const cache = new LandscapeCache()
      const switches=[379,380,196,380].map(i=>preset(i))
      const started=performance.now()
      cache.prefetch(switches[0])
      const requests=switches.map(s=>cache.request(s))
      const wait=requests.at(-1)
      let frames=0
      while (wait?.()){
        frames++
        await new Promise(requestAnimationFrame)
      }
      const duration=performance.now()-started
      const hits=switches.map(s=>cache.has(s))
      const t=performance.now()
      const first=cache.read(switches[1])
      const readMs=performance.now()-t
      const quick=cache.request(switches[1])===undefined
      const skipped=(first.vertices.length/8)-first.withoutHemp
      const compact=first.vertices.byteLength===first.vertices.buffer.byteLength
      cache.dispose()
      return {frames,duration,readMs,hits,quick,skipped,compact,dropped:requests.every(wait=>!wait?.())}
    })
    console.log(local?'file worker':'hosted worker',result)
    assert.deepEqual(errors,[])
    assert.equal(workers.length,1)
    assert.equal(workers[0].startsWith('blob:'),local)
    assert.ok(result.frames>0)
    assert.equal(result.hits[1],true)
    assert.equal(result.hits[2],false)
    assert.ok(result.quick && result.compact && result.dropped)
    assert.ok(result.skipped>0)
    await page.close()
  }
}finally{await browser.close()}
