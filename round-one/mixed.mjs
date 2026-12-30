// Requires installed dependencies, local Chrome and both commits in git.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { instrument, prepare,run,setup,refs,code } from './compare-base.mjs'
const bundles={base:await code(refs.pr),next:await code(null)}
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--disable-gpu', '--mute-audio', '--disable-dev-shm-usage', '--disk-cache-size=1',
] })
const emit = row => console.log(JSON.stringify(row))
try {
  emit({ baseline:refs.pr, chrome: browser.version(), viewport: [1440,900], units: 'ms' })
  for (let pair = 0; pair <= 6; pair++) {
    for (const version of (pair % 2 ? ['base','next'] : ['next','base'])) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Performance.enable')
      const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]))
      await page.route('**/*', route => route.request().url() === 'https://cascade.test/' ?
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0;background:#14252e"><main></main></body>' }) : route.abort())
      await page.goto('https://cascade.test/')
      await page.evaluate(instrument)
      await page.addScriptTag({ content: bundles[version] })
      const start=await metrics()
      assert.equal(await page.evaluate(setup), 35)
      const ready=await metrics()
      const opening=1000*(ready.ThreadTime-start.ThreadTime)
      const openElapsed=1000*(ready.Timestamp-start.Timestamp)
      for (const work of ['mixer','changed','custom']) {
        if(work!=='mixer'){
          const state=await page.evaluate(async work=>{
            panel.style.left='180px'
            panel.style.top='140px'
            const dials=[]
            function visit(node){
              dials.push(...node.querySelectorAll('pad-dial'))
              for(const el of node.querySelectorAll('*'))if(el.shadowRoot)visit(el.shadowRoot)
            }
            visit(root.querySelector('sound-mixer').shadowRoot.querySelector('.console'))
            // Turn every fifth send across the strips, then all sends.
            const adjust=dials.filter((_,i)=>work==='custom'||i%5===0)
            adjust.forEach((d,i)=>{d.value=-43.2+i*.3})
            await waitFrames(6)
            return {n:dials.length,changed:dials.filter(d=>d.value!==d.initial).length}
          },work)
          assert.ok(state.n >= 90)
          assert.ok(state.changed>=(work==='changed'?Math.ceil(state.n/5):state.n))
        }
        await page.evaluate(prepare, 'mixer')
        const before = await metrics()
        const row = await page.evaluate(run, 'mixer')
        const after = await metrics()
        emit({ pair, version, work, opening, openElapsed, ...row, layouts: after.LayoutCount - before.LayoutCount,
          thread: 1000 * (after.ThreadTime - before.ThreadTime), layout: 1000 * (after.LayoutDuration - before.LayoutDuration) })
        assert.deepEqual(row.endpoint.slice(0,2), [499,244])
        if (work === 'resize') assert.deepEqual(row.endpoint.slice(2), [1332,792])
      }
      assert.deepEqual(errors, [])
      await page.close()
    }
  }
} finally { await browser.close() }
