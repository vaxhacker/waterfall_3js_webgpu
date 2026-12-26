/** Run after --play. Capture real app panels at a fixed playback rate.
 * The white ring is a cursor witness. No settings or solver results are
 * injected. Set PICTURES to a scratch directory. Requires Chrome and ffmpeg. */
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'

const out = process.env.PICTURES ?? '.cache/placer-journeys'
await mkdir(out,{recursive:true})
const browser = await chromium.launch({channel:'chrome',headless:true})
const preview = new URL('../.cache/PLACER.html',import.meta.url)
const failures = []
try {
  for (const app of ['spheres','shroomz','hush','tinsel']) {
    const page = await browser.newPage({viewport:{width:960,height:1560},hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(20000)
    const button = name=>page.getByRole('button',{name,exact:true})
    const bank = app==='hush'||app==='tinsel'
    const tag = bank ? app==='hush'?'deer-map':'tree-map' : 'placement-map'
    const map = page.locator(tag)
    const panel = page.locator('main > *')
    const read = () => panel.evaluate(el=>JSON.stringify([el.settings.deer,el.settings.xmasTrees,
      el.settings.orbX,el.settings.orbZ,el.settings.mushroomPatches]))
    try {
      const trial = {spheres:1,shroomz:4,hush:7,tinsel:8}[app]
      await page.goto(preview.href+'#'+trial)
      await map.waitFor()
      if(bank && !await map.locator('.thing').count()) {
        await button(app==='hush'?'Add a deer':'Put up this tree').click()
      }
      const tile=map.locator(bank?'.thing':'button[data-id]').first()
      await tile.waitFor()
      const sites=map.locator(bank?'button.place':'i.site')
      await sites.first().waitFor({state:'attached'})
      await map.scrollIntoViewIfNeeded()
      await page.waitForTimeout(350)
      const rect=await map.boundingBox()
      const box=await tile.boundingBox()
      const from=[box.x+box.width/2,box.y+box.height/2]
      const destinations = await sites.evaluateAll(els=>els.map(e=>{
        const b=e.getBoundingClientRect()
        return [b.x+b.width/2,b.y+b.height/2]
      }))
      const distance=([x,y])=>Math.hypot(x-from[0],y-from[1])
      const target=destinations.filter(([x,y])=>x>rect.x+8&&x<rect.x+rect.width-8&&
        y>rect.y+8&&y<rect.y+rect.height-8).sort((a,b)=>distance(b)-distance(a))[0]
      assert.ok(target && distance(target)>30,'a distinct visible destination')
      await page.evaluate(()=>{
        const dot=document.createElement('span')
        dot.id='cursor-witness'
        dot.style.cssText='position:fixed;z-index:9999;pointer-events:none;translate:-50% -50%;width:25px;height:25px;border-radius:50%;border:2px solid white;box-shadow:0 0 0 1px #111,0 0 12px #0008'
        document.body.appendChild(dot)
        document.addEventListener('pointermove',e=>{
          dot.style.left=e.clientX+'px'
          dot.style.top=e.clientY+'px'
        },true)
      })
      const before = await read()
      const dir=out+'/'+app
      await mkdir(dir,{recursive:true})
      let frame=0
      const shoot = async () => {
        await page.screenshot({clip:rect,path:dir+'/'+String(frame++).padStart(3,'0')+'.png'})
      }
      await page.mouse.move(...from)
      await shoot()
      await page.mouse.down()
      for(let i=1;i<=26;i++){
        const t=(1-Math.cos(Math.PI*i/26))/2
        await page.mouse.move(from[0]+(target[0]-from[0])*t,from[1]+(target[1]-from[1])*t)
        await shoot()
      }
      await page.waitForTimeout(160)
      const caught = await map.getAttribute(bank?'snapped':'data-snap')!==null
      const held=await read()
      await map.screenshot({path:out+'/'+app+'-catch.png'})
      await panel.screenshot({path:out+'/'+app+'-held.png'})
      await page.mouse.up()
      for(let i=0;i<6;i++) await shoot()
      const released=await read()
      await page.locator('#cursor-witness').evaluate(el=>el.remove())
      await panel.screenshot({path:out+'/'+app+'-landed.png'})
      execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','10','-i',dir+'/%03d.png',
        '-frames:v',String(frame),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-an','-c:v','libx264',
        '-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out+'/'+app+'.mp4'])
      console.log(app,{targets:destinations.length,caught,changed:before!==released,stable:held===released})
      assert.ok(caught,'the slot lights under the hand')
      assert.notEqual(released,before)
      assert.equal(released,held,'the landing matches the highlighted preview')
      await page.locator('#size').click()
      await page.waitForTimeout(350)
      await panel.screenshot({path:out+'/'+app+'-phone.png'})
      assert.deepEqual(errors,[])
    } catch (e) {
      console.error(app,e.message.slice(0,450),errors)
      failures.push(app)
      await page.screenshot({path:out+'/'+app+'-problem.png'})
    } finally { await page.close() }
  }
  // Exercise the actual numbered starts and reduced-motion controls without
  // changing any app state through the automation API.
  const page = await browser.newPage({viewport:{width:960,height:1560},hasTouch:true,reducedMotion:'reduce'})
  const issues = []
  page.on('pageerror',e=>issues.push(e.message))
  page.setDefaultTimeout(45000)
  await page.goto(preview.href)
  const app=page.locator('main > *')
  const read=key=>app.evaluate((el,key)=>el.settings[key],key)
  const map=page.locator('placement-map')
  const btn=name=>page.getByRole('button',{name,exact:true})
  for(let trial=1;trial<=13;trial++) {
    try {
      await page.locator('#trial').selectOption(String(trial-1))
      await app.evaluate(el=>el.updateComplete)
      if(trial<=6) await map.locator('canvas.mask[data-ready]').waitFor()
      if(trial===2) {
        assert.equal(await page.getByLabel('Height reference').inputValue(),'Fixed')
        const shaded=await map.locator('canvas.mask').evaluate(el=>{
          const bytes=el.getContext('2d').getImageData(0,0,el.width,el.height).data
          let n=0
          for(let k=3;k<bytes.length;k+=4) if(bytes[k]) n++
          return n/(bytes.length/4)
        })
        console.log('Low bank coverage',shaded)
        assert.ok(shaded>0 && shaded<1)
        // Release far into a blocked bank after a legal preview in the pool.
        const before=[await read('orbX'),await read('orbZ')]
        const rect=await map.boundingBox()
        await map.locator('button[data-id]').first().hover()
        await page.mouse.down()
        await page.mouse.move(rect.x+.5*rect.width,rect.y+.59*rect.height,{steps:8})
        const moved=await read('orbZ')
        await page.mouse.move(rect.x+.1*rect.width,rect.y+.15*rect.height,{steps:12})
        await map.screenshot({path:out+'/refused.png'})
        const barred=await map.locator('.blocked').count()
        const home=await map.locator('.return').count()
        await page.mouse.up()
        assert.notEqual(moved,before[1])
        assert.equal(barred,1)
        assert.equal(home,1)
        assert.deepEqual([await read('orbX'),await read('orbZ')],before)
        assert.equal(await map.locator('.blocked,.return').count(),0)
      }
      if(trial===3) {
        assert.equal(await read('orbAnchor'),2)
        assert.ok(await read('riverEnabled'))
        assert.ok(await map.locator('i.site').count()>=2)
      }
      if(trial===4||trial===5) assert.equal(await read('fungi'),trial===4?6:16)
      if(trial===6) {
        await page.locator('.patch-panel .pads').waitFor()
        assert.equal(await btn('Paint').getAttribute('aria-pressed'),'true')
        const location=await map.evaluate(el=>{
          const box=el.getBoundingClientRect()
          for(let j=6;j<66;j++)for(let i=6;i<66;i++){
            const x=(i+.5)/72,z=(j+.5)/72
            if(el.board.valid({x:x*15.4-8,z:z*15.4-4.4}))return [box.x+x*box.width,box.y+z*box.height]
          }
        })
        await page.touchscreen.tap(...location)
        assert.equal(await read('fungi'),1)
        const painted=await read('mushroomPatches')
        await page.locator('#spheres').click()
        await page.locator('#shroomz').click()
        assert.equal(await read('mushroomPatches'),painted)
        await page.locator('#reset').click()
        assert.equal(await read('fungi'),0)
      }
      if(trial===7||trial===8) {
        const bank=page.locator(trial===7?'deer-map':'tree-map')
        const mark=bank.locator('button.place').first()
        await mark.waitFor()
        await mark.tap()
        await bank.locator('.thing').first().waitFor()
        assert.ok(await read(trial===7?'deer':'xmasTrees'))
      }
      if(trial===9) {
        const pad=page.locator('placement-pad')
        const pos=await read('palmSide')
        await pad.locator('[role=group]').press(pos>0?'ArrowLeft':'ArrowRight')
        assert.notEqual(await read('palmSide'),pos)
      }
      if(trial===10 || trial===11) {
        const control=page.locator(trial===10?'[data-pad=source]':'field-stand-map button.body').first()
        const before=await app.evaluate(el=>JSON.stringify(el.settings))
        await control.press('ArrowRight')
        const right=await app.evaluate(el=>JSON.stringify(el.settings))
        await control.press('ArrowLeft')
        const left=await app.evaluate(el=>JSON.stringify(el.settings))
        assert.ok(right!==before || left!==right,'an arrow moved the selected control')
        assert.ok(await control.isVisible())
      }
      if(trial===12) {
        const field=app.locator('.print'), box=await field.boundingBox()
        const before=await read('fireDraft')
        await field.hover()
        await page.mouse.down()
        await page.mouse.move(box.x+box.width*(before>0?.2:.8),box.y+box.height/2,{steps:8})
        await page.mouse.up()
        assert.notEqual(await read('fireDraft'),before)
      }
      if(trial===13) {
        const stone=page.locator('boulder-shelf button').first()
        await stone.waitFor()
        await stone.focus()
        const rocks=await read('rocks')
        await stone.press('Enter')
        await page.waitForTimeout(400)
        assert.notEqual(await read('rocks'),rocks,'keyboard adds a stone to the shelf')
      }
      await page.waitForTimeout(200)
      await app.screenshot({path:out+'/trial-'+trial+'.png',animations:'disabled'})
      console.log('trial',trial,'passed')
    } catch(e) {
      console.error('trial',trial,e.message.slice(0,300))
      failures.push(trial)
    }
  }
  if(issues.length) { console.error(issues); failures.push('exceptions') }
  await page.close()
} finally { await browser.close() }
assert.deepEqual(failures,[])
