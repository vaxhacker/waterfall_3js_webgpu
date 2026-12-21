import assert from 'node:assert/strict'

async function create(page, app, width) {
  await page.evaluate(({ app, width }) => {
    const { CameraRig, DyeFlow, defaults, applyPatch } = window.model
    const host = document.createElement('instrument-view')
    const rig = new CameraRig(), dye = new DyeFlow()
    const scene = { ...defaults, dyeMask: 32, lensMm: 52 }
    rig.frame(scene)
    rig.update(16 / 9, scene.fov, 0, scene)
    host.style.cssText = `display:block;position:absolute;inset:0 auto auto 0;width:${width}px;z-index:2;background:#101520`
    host.id = 'motion-test'
    Object.assign(host, { app, rig, dye, standalone: true, settings: scene, base: scene, playing: true, edits: [] })
    host.addEventListener('tune', ({ detail }) => {
      host.edits.push(detail)
      const s = applyPatch(host.settings, detail)
      host.base = host.settings = s
      if ('frameRadius' in detail || 'path' in detail) rig.frame(s)
      rig.update(16 / 9, s.fov, 0, s)
    })
    host.addEventListener('map-lfo', ({ detail }) => { host.mapping = detail })
    document.body.append(host)
  }, { app, width })
  const host = page.locator('#motion-test')
  await host.locator('dye-print span, shot-scope span').waitFor()
  return host
}
const frame = host => host.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const shot = (host, file) => host.screenshot({ path: '.cache/motion-' + file + '.png' })
const tab = (host, name) => host.getByRole('tab', { name, exact:true })
const button = (host, name) => host.getByRole('button', { name, exact:true })
const patch = host => host.evaluate(el => el.edits.at(-1))
const image = canvas => canvas.evaluate(el => el.toDataURL())
async function checkBounds(host, name) {
  await frame(host)
  // Measure the actual device and tap targets, including nested shadows.
  const bounds = await host.evaluate(el => {
    const rect = el.getBoundingClientRect()
    const roots = [el.shadowRoot]
    const overflow = []
    for (const root of roots) {
      for (const item of root.querySelectorAll('*')) {
        if (item.shadowRoot) roots.push(item.shadowRoot)
        if (!item.matches('button,select,input,canvas,label,output,precise-value')) continue
        const box = item.getBoundingClientRect()
        if (box.width && (box.left < rect.left - 1 || box.right > rect.right + 1))
          overflow.push(item.ariaLabel ?? item.localName)
      }
    }
    return { w:rect.width, h:Math.ceil(rect.height), overflow }
  })
  assert.deepEqual(bounds.overflow, [], name + ' at ' + bounds.w + ' px')
  return [bounds.w, bounds.h]
}

async function verifyFlow(host, pad, canvas) {
  assert.equal(await host.evaluate(el => el.dye.rows.length), 0)
  assert.match(await pad.locator('span').textContent(), /Study/)
  assert.equal(await button(host, 'Dose now').isDisabled(), true)
  await host.locator('preset-picker select').selectOption({label:'Madder'})
  assert.equal(await host.evaluate(el => el.edits.length), 1)
  assert.equal(await host.evaluate(el => el.settings.dyeMask), 32)
  const applied = await patch(host)
  assert.equal(applied.riverEnabled && applied.dyeEnabled, true)
  assert.ok(Object.keys(applied).every(k => k.startsWith('dye') || k === 'riverEnabled'))
  const before = await image(canvas)
  await host.evaluate(el => {
    const s = {...el.settings, dyeLead:6}
    el.dye.prime(s,6)
    el.traceRevision = el.dye.revision
  })
  await frame(host)
  assert.notEqual(await image(canvas), before)
  assert.ok(await host.evaluate(el => el.dye.rows.some(r => r.landed)))
  await shot(host,'chroma-run')
  const pulse = await image(canvas)
  await host.evaluate(el => {
    const s = el.settings, clock = new window.model.CascadeTransit()
    for (let i=0; i<20; i++) el.dye.advance(s,clock,6+i/24,1/24)
  })
  await host.page().waitForFunction(url => {
    const el = document.querySelector('#motion-test').shadowRoot.querySelector('chroma-flow')
    return el.shadowRoot.querySelector('dye-print').shadowRoot.querySelector('canvas').toDataURL() !== url
  }, pulse)
  await button(host, 'Hold print').click()
  await frame(host)
  assert.match(await pad.locator('span').textContent(), /Held/)
  assert.equal(await button(host, 'Dose now').isDisabled(), true)
  await host.getByLabel('Pigment A',{ exact:true }).fill('#fd6702')
  assert.deepEqual(Object.keys(await patch(host)).sort(), ['dyeAHue','dyeALightness','dyeASaturation'])
  await button(host,'Hold print').click()
  await button(host,'Sidechain · Dose').click()
  assert.deepEqual(await host.evaluate(el => el.mapping), { key:'dyeDose', bit:16 })
  await tab(host,'Pigments').click()
  await shot(host,'chroma-pigments')
  await button(host,'Use K0LORS palette').click()
  assert.equal(Object.keys(await patch(host)).length,9)
  await tab(host,'Source').click()
  await canvas.press('Shift+ArrowLeft')
  assert.equal((await patch(host)).dyeStation,42.1)
  await canvas.press('ArrowUp')
  assert.equal((await patch(host)).dyeAcross,-7)
  await shot(host,'chroma-source')
  await tab(host,'Flow').click()
}

async function verifyGrip(host, pad, canvas) {
  const first = await pad.locator('span').textContent()
  const origin = await host.evaluate(el => el.rig.camera.position.toArray())
  await tab(host,'Framing').press('ArrowRight')
  assert.equal(await tab(host,'Sway').getAttribute('aria-selected'),'true')
  assert.equal(await host.evaluate(el => el.edits.length),0)
  await host.locator('preset-picker select').selectOption({label:'Survey'})
  assert.equal(await host.evaluate(el => el.edits.length),1)
  assert.ok(await host.evaluate(el => Object.keys(el.edits.at(-1)).every(key => window.model.instruments.grip.keys.includes(key))))
  await tab(host,'Travel').click()
  await host.evaluate(el => {
    for (let i=0; i<90; i++) el.rig.advance(.1,el.settings,new Set())
    el.rig.update(16/9, el.settings.fov, 0, el.settings)
  })
  await host.page().waitForFunction(previous => {
    const el = document.querySelector('#motion-test').shadowRoot.querySelector('grip-hand')
    return el.shadowRoot.querySelector('shot-scope').shadowRoot.querySelector('span').textContent !== previous
  },first)
  const eye = await host.evaluate(el => el.rig.camera.position.toArray())
  assert.notDeepEqual(eye,origin)
  await shot(host,'grip-run')
  await button(host,'LFO A · Drift arc').click()
  assert.deepEqual(await host.evaluate(el => el.mapping),{ key:'panArc', bit:1 })
  await canvas.press('ArrowRight')
  const start = await patch(host)
  assert.ok(start.frameRadius > 0)
  assert.ok(start.frameYaw > 1)
  await canvas.press('Shift+ArrowUp')
  assert.equal(Math.round(10 * ((await patch(host)).framePitch - start.framePitch)),1)
  for (const label of ['Print view','River view']) {
    await host.locator('preset-picker select').selectOption({label})
    assert.ok(await host.evaluate(el => Object.keys(el.edits.at(-1)).every(key => window.model.instruments.grip.keys.includes(key))))
    assert.equal(await host.evaluate(el => el.settings.riverEnabled),false)
    assert.equal(await host.evaluate(el => el.settings.lensMm),52)
  }
  await host.locator('preset-picker select').selectOption({label:'Survey'})
}

async function gesture(page, host, app, canvas, touch) {
  const {x,y,width,height} = await canvas.boundingBox()
  const start = await host.evaluate(el => [el.settings.dyeStation,el.settings.frameYaw])
  if (touch) {
    const client = await page.context().newCDPSession(page)
    const move = (type, dx,dy) => client.send('Input.dispatchTouchEvent',{ type,
      touchPoints: type==='touchEnd' ? [] : [{x:x+width*dx,y:y+height*dy}] })
    await move('touchStart',.18,.47)
    await move('touchMove',.38,.35)
    await move('touchEnd')
    await client.detach()
  } else {
    await page.mouse.move(x+width*.18,y+height*.47)
    await page.mouse.down()
    await page.mouse.move(x+width*.38,y+height*.35,{steps:4})
    await page.mouse.up()
  }
  const changed = await patch(host)
  if (app==='chroma') {
    assert.ok(changed.dyeStation >= 20 && changed.dyeStation <= 26)
    assert.notEqual(changed.dyeStation,start[0])
    assert.ok(changed.dyeAcross < -10)
  } else {
    assert.ok(Math.abs(changed.frameYaw - start[1]) > 30)
    assert.ok(changed.framePitch > 10)
  }
}

export async function checkMotion(browser, code) {
  for (const scale of [1,2]) {
    const page = await browser.newPage({ viewport:{width:990,height:1450}, deviceScaleFactor:scale, hasTouch:scale===2 })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setContent('<body style="margin:0"><flow-inspector hidden></flow-inspector></body>')
    await page.addScriptTag({content:code})
    page.setDefaultTimeout(5000)
    for (const app of ['chroma','grip']) {
      const host = await create(page, app, scale === 1 ? 900 : 390)
      const pad = host.locator('dye-print,shot-scope')
      const canvas = pad.locator('canvas')
      assert.equal(await canvas.evaluate(el => el.width/el.clientWidth),scale)
      assert.equal(await host.evaluate(el => el.edits.length),0)
      if (scale===1) {
        await shot(host,app)
        if (app==='chroma') await verifyFlow(host,pad,canvas)
        else await verifyGrip(host,pad,canvas)
      } else await shot(host,app+'-2x')
      await gesture(page, host, app, canvas, scale===2)
      const sizes = []
      for (const width of scale===1 ? [900,650,390,270,245] : [390]) {
        await host.evaluate((el,n) => { el.style.width=n+'px' },width)
        sizes.push(await checkBounds(host,app))
        if (scale===1 && width!==900) await shot(host,app+'-'+width)
        for (const entry of await host.getByRole('tab').all()) {
          await entry.click()
          await checkBounds(host,app)
        }
        await host.getByRole('tab').first().click()
      }
      console.log(app,scale+'x',JSON.stringify(sizes))
      const missing = await host.evaluate(async el=>{
        const device = el.shadowRoot.querySelector('chroma-flow, grip-hand')
        const missing = []
        for (const key of window.model.instruments[el.app].keys) if (!await device.reveal(key)) missing.push(key)
        return missing
      })
      assert.deepEqual(missing, [])
      const hidden = await pad.evaluate(async el => {
        // Hide the actual display while its owner remains alive. A hidden
        // surface must stop polling the rig or the simulation.
        el.style.display = 'none'
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        let reads = 0
        const c = el.shadowRoot.querySelector('canvas')
        const read = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth').get
        Object.defineProperty(c, 'clientWidth', { get() { reads++; return read.call(this) } })
        await new Promise(done => setTimeout(done, 170))
        return reads
      })
      assert.equal(hidden,0)
      await host.evaluate(el=>el.remove())
    }
    await page.close()
    assert.deepEqual(errors,[])
  }
}
