import { checkSidechain } from './sidechain-controls.mjs'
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
    Object.assign(host, { app, rig, dye, standalone: true, settings: scene, base: scene, playing: true, owner: {}, edits: [], holds: [] })
    host.addEventListener('hold-setting', ({ detail }) => host.holds.push(detail.key))
    host.addEventListener('tune', ({ detail }) => {
      host.edits.push(detail)
      const s = applyPatch(host.base, detail)
      host.base = host.settings = s
      if ('frameRadius' in detail || 'path' in detail) rig.frame(s)
      rig.update(16 / 9, s.fov, 0, s)
    })
    host.addEventListener('map-lfo', ({ detail }) => { host.mapping = detail })
    document.body.append(host)
  }, { app, width })
  const host = page.locator('#motion-test')
  await host.locator('dye-print span, shot-scope span').filter({hasText:/\S/}).waitFor()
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

async function verifyCorridor(host) {
  const output = host.locator('chroma-flow .deck output')
  await host.evaluate(el => {
    el.dye.clear()
    el.base = el.settings = { ...el.settings, hallBays: 7, hallBypass: false, hallCut: 2,
      riverEnabled: true, waterwaySource: 'Match', waterwayEntry: 'Roman arch', dyeFeed: 'Manual', dyeEnabled: false, dyeHold: false }
    el.addEventListener('dye-action', ({ detail }) => {
      if (detail === 'dose') el.dye.dispense(el.settings)
    })
  })
  await frame(host)
  assert.match(await output.textContent(), /Liminal corridor/)
  await button(host, 'Dye this river').click()
  assert.deepEqual(await patch(host), { dyeEnabled: true })
  assert.equal(await host.evaluate(el => el.dye.rows.length), 1)
  for (const [change, reason] of [
    [{ dyeHold: true }, 'Print held'], [{ freeze: 100 }, 'Frozen solid'],
    [{ dyeDose: 0 }, 'Dose at zero'], [{ riverEnabled: false }, 'No upstream river'],
  ]) {
    await host.evaluate((el, patch) => {
      el.base = el.settings = { ...el.settings, dyeHold: false, freeze: 0, dyeDose: 1, ...patch }
    }, change)
    await frame(host)
    assert.ok((await output.textContent()).includes(reason))
    assert.ok(await button(host, 'Dose now').isDisabled())
  }
  await button(host, 'Enable river').click()
  assert.deepEqual(await patch(host), { riverEnabled: true })
  assert.deepEqual(await host.evaluate(el => [el.settings.waterwayEntry, el.settings.hallCut, el.dye.rows.length]), ['Roman arch', 2, 1])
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
  const beforeSC = await host.evaluate(el => el.mapping)
  await checkSidechain(button(host,'Sidechain · Dose'), 'dyeDose')
  assert.deepEqual(await host.evaluate(el => el.mapping), beforeSC)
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
  // Before projection the sample includes entrance motion. Keep it distinct
  // from both the editable base pose and the first real camera frame.
  await pad.evaluate(el => { el.rig = new window.model.CameraRig() })
  await pad.locator('span').filter({ hasText: /^PREVIEW / }).waitFor({ state: 'attached' })
  await pad.evaluate(el => { el.rig = document.querySelector('#motion-test').rig })
  await pad.locator('span').filter({ hasText: /^LIVE / }).waitFor({ state: 'attached' })
  const first = await pad.locator('span').textContent()
  const origin = await host.evaluate(el => el.rig.camera.position.toArray())
  await tab(host,'Framing').click()
  assert.equal(await host.locator('.frame .take').count(), 1)
  assert.equal(await button(host,'Replay entrance').count(), 1)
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
  assert.equal(await host.evaluate(el => el.holds.some(key => key.startsWith('frame'))), false, 'camera framing is not assignable')
  for (const label of ['Print view','River view']) {
    await host.locator('preset-picker select').selectOption({label})
    assert.ok(await host.evaluate(el => Object.keys(el.edits.at(-1)).every(key => window.model.instruments.grip.keys.includes(key))))
    assert.equal(await host.evaluate(el => el.settings.riverEnabled),false)
    assert.equal(await host.evaluate(el => el.settings.lensMm),52)
  }
  await host.locator('preset-picker select').selectOption({label:'Survey'})
}

// Feed separate bass and treble tones to the actual shared master. Hold
// the same output throughout a crossing, quick reversal and full drying.
async function verifyDiveSound(page) {
  const result = await page.evaluate(async () => {
    const { CameraRig, defaults, SoundMixer, diveAudio, blendDive } = window.model
    const rate = 48000, ctx = new OfflineAudioContext(2, rate * 1.6, rate)
    const mixer = new SoundMixer(ctx)
    const output = mixer.output
    const buffer = ctx.createBuffer(2, rate / 10, rate)
    for (let j = 0; j < 2; j++) {
      const a = buffer.getChannelData(j)
      for (let i = 0; i < a.length; i++) a[i] = .2 * Math.sin(2 * Math.PI * i / rate * (j ? 6000 : 100))
    }
    const tone = ctx.createBufferSource()
    tone.buffer = buffer
    tone.loop = true
    tone.connect(mixer.keyTap)
    tone.start()
    const rig = new CameraRig()
    const scene = {...defaults, audioLevel:0, diveEnabled:true, diveHeight:-1, diveEase:0, diveMuffle:100}
    rig.frame(scene)
    const layers = []
    function update(height, enabled = true, muffle = 100) {
      const s = {...scene, diveHeight:height, diveEnabled:enabled, diveMuffle:muffle}
      rig.update(16/9, s.fov, 0, s)
      const listener = diveAudio(s, rig.dive)
      layers.push(listener?.mix ?? 0)
      mixer.update(12, 6, s, ctx.currentTime, undefined, undefined, undefined, listener)
      if (output !== mixer.output) throw Error('The recorder output moved')
      return listener
    }
    update(-1, false)
    await mixer.ready
    const changes = [[.24,-1], [.52,.5], [.58,-1], [.92,.5], [1.34,-1,true,0]]
    const events = changes.map(([time,...args]) => ctx.suspend(time).then(async () => {
      update(...args)
      await mixer.ready
      return ctx.resume()
    }))
    const [render] = await Promise.all([ctx.startRendering(),...events])
    mixer.close()
    const readings = [0,1].map(channel => {
      const data = render.getChannelData(channel)
      const rms = start => {
        const at = Math.round(start * rate), size = rate / 20
        let total = 0
        for (let i = at; i < at + size; i++) total += data[i] ** 2
        return Math.sqrt(total / size)
      }
      const dry = rms(.15), wet = rms(.44) / dry, again = rms(.84) / dry
      let difference = 0
      for (let i = .15 * rate; i < .2 * rate; i++)
        difference = Math.max(difference, Math.abs(data[i] - data[i + 1.3 * rate]))
      return {dry,wet,again,difference}
    })
    const a = {mix:1,cutoff:480}, b = {mix:1,cutoff:1920}
    return { readings, layers, half:blendDive(a,undefined,.5), between:blendDive(a,b,.5) }
  })
  const [bass, treble] = result.readings
  const info = JSON.stringify(result)
  console.log('Immersion at 100 Hz and 6 kHz', info)
  assert.deepEqual(result.layers,[0,1,0,1,0,0])
  assert.deepEqual(result.half,{mix:.5,cutoff:480})
  assert.deepEqual(result.between,{mix:1,cutoff:960})
  for (const side of result.readings) {
    assert.ok(side.dry > .13 && side.dry < .15,info)
    assert.ok(side.difference < .000001,info)
    assert.ok(Math.abs(side.again - side.wet) < .002,info)
  }
  assert.ok(bass.wet > .79 && bass.wet < .87,info)
  assert.ok(treble.wet < .02,info)
}

async function verifyDive(host, scale) {
  const picker = host.locator('preset-picker select')
  const pad = host.locator('dive-scope')
  const canvas = pad.locator('canvas')
  const before = await host.evaluate(el => [el.edits.length, el.settings.path, el.rig.target.toArray()])
  await picker.selectOption({label:'Waterline'})
  await pad.locator('span').filter({hasText:/AIR|MUFFLE/}).waitFor()
  assert.equal(await tab(host,'Dive').getAttribute('aria-selected'),'true')
  assert.equal(await button(host,'Waterline camera').getAttribute('aria-pressed'),'true')
  assert.equal(await canvas.evaluate(el => el.width / el.clientWidth), scale)
  assert.deepEqual(await host.evaluate(el => [el.edits.length,el.settings.path,el.rig.target.toArray()]),
    [before[0] + 1,before[1],before[2]])
  const tick = seconds => host.evaluate((el,seconds) => {
    const s = el.settings
    el.rig.advance(seconds, s, new Set())
    el.rig.update(16/9, s.fov, 0, s)
  },seconds)
  const phase = async text => pad.locator('span').filter({hasText:text}).waitFor()
  const slate = name => host.screenshot({path:`.cache/dive-${name}${scale === 1 ? '' : '-2x'}.png`})
  await tick(1.4)
  await phase('AIR')
  await slate('entry')
  await tick(2)
  await phase('MUFFLE')
  await slate('submerged')
  const size = await checkBounds(host, 'Dive')
  await button(host,'Map LFO · Waterline height').click()
  await button(host,'LFO A · Waterline height').click()
  assert.deepEqual(await host.evaluate(el => el.mapping), {key:'diveHeight',bit:1})
  await button(host,'Map LFO · Waterline height').click()
  await button(host,'Map LFO · Underwater muffle').click()
  await checkSidechain(button(host,'Sidechain · Underwater muffle'), 'diveMuffle')
  await button(host,'Map LFO · Underwater muffle').click()
  assert.deepEqual(await host.evaluate(el => el.mapping), {key:'diveHeight',bit:1})
  await canvas.press('Shift+ArrowUp')
  assert.deepEqual(await patch(host), {diveHeight:-.84})
  await canvas.press('ArrowRight')
  assert.deepEqual(await patch(host), {diveEase:4.2})
  await button(host,'Repeat dive').click()
  await canvas.press('Shift+ArrowRight')
  assert.deepEqual(await patch(host), {divePeriod:12.1})
  await tick(5)
  await phase('AIR')
  await tick(1)
  await slate('surface')
  await canvas.scrollIntoViewIfNeeded()
  await gesture(host.page(), host, 'dive', canvas, scale === 2)
  if (scale === 1) await verifyPadVisit(host, canvas, true)
  await button(host,'Waterline camera').click()
  await phase('OFF')
  assert.equal(await button(host,'Replay dive').isDisabled(),true)
  await slate('idle')
  await checkBounds(host, 'Dive')
  await picker.selectOption({label:'Waterline'})
  await tick(4)
  await phase('MUFFLE')
  await picker.selectOption({label:'Survey'})
  assert.equal(await host.evaluate(el => el.settings.diveEnabled),false)
  await host.locator('shot-scope span').waitFor()
  console.log('Dive',`${scale}x`,JSON.stringify(size))
}

async function verifyPadVisit(host, canvas, dive) {
  const page = host.page()
  const [key, other, arrow, own, live, stepped] = dive
    ? ['diveHeight', 'divePeriod', 'ArrowUp', -1.5, 4, -1.4]
    : ['dyeStation', 'dyeAcross', 'ArrowLeft', 32, 80, 33]
  await host.evaluate((el, { key, own, live }) => {
    el.previous = el.base
    el.holds = []
    el.base = { ...el.base, [key]: own, routes: { ...el.base.routes, [key]: 3 } }
    el.settings = { ...el.base, [key]: live }
  }, { key, own, live })
  await frame(host)
  const held = () => canvas.evaluate(el => el.hasAttribute('data-manual-hold'))
  await canvas.focus()
  await page.keyboard.down(arrow)
  try {
    assert.deepEqual(await patch(host), { [key]: stepped }, 'arrows step from the authored value')
    assert.equal(await held(), true)
    await host.evaluate(el => { el.owner = {} })
    await frame(host)
    assert.equal(await held(), false)
    const count = await host.evaluate(el => el.edits.length)
    await page.keyboard.down(arrow)
    assert.equal(await host.evaluate(el => el.edits.length), count, 'a repeat cannot cross visits')
  } finally {
    await page.keyboard.up(arrow)
  }
  await canvas.scrollIntoViewIfNeeded()
  const box = await canvas.boundingBox()
  // The right of the dye print is relative, the left places both axes.
  const move = d => page.mouse.move(box.x + box.width * .8 - (dive ? 0 : d), box.y + box.height / 2 - (dive ? d : 0))
  await move(0)
  await page.mouse.down()
  try {
    await move(12)
    assert.equal(await held(), true)
    await host.evaluate((el, other) => { el.base = el.settings = { ...el.base, [other]: 7.25 } }, other)
    await frame(host)
    await move(24)
    assert.deepEqual(Object.keys(await patch(host)), [key])
    assert.equal(await host.evaluate((el, other) => el.base[other], other), 7.25)
    const count = await host.evaluate(el => { el.owner = {}; return el.edits.length })
    await frame(host)
    assert.equal(await held(), false)
    await move(35)
    assert.equal(await host.evaluate(el => el.edits.length), count, 'the retained canvas drops the previous drag')
  } finally {
    await page.mouse.up()
  }
  assert.deepEqual(await host.evaluate(el => el.holds), [key, key, key, key])
  assert.equal(await host.evaluate((el, key) => el.base.routes[key], key), 3)
  await host.evaluate(el => {
    el.settings = el.base = el.previous
    el.rig.update(16 / 9, el.settings.fov, 0, el.settings)
  })
  await frame(host)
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
  const changed = await host.evaluate(el => el.base)
  if (app==='dive') {
    assert.ok(changed.diveHeight > -.8)
    assert.ok(changed.divePeriod > 14)
  } else if (app==='chroma') {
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
    await page.setContent('<body style="margin:0"></body>')
    await page.addScriptTag({content:code})
    page.setDefaultTimeout(5000)
    if (scale === 1) await verifyDiveSound(page)
    for (const app of ['chroma','grip']) {
      const host = await create(page, app, scale === 1 ? 900 : 390)
      const pad = host.locator('dye-print,shot-scope')
      const canvas = pad.locator('canvas')
      assert.equal(await canvas.evaluate(el => el.width/el.clientWidth),scale)
      assert.equal(await host.evaluate(el => el.edits.length),0)
      if (scale===1) {
        await shot(host,app)
        if (app==='chroma') {
          await verifyFlow(host,pad,canvas)
          await verifyPadVisit(host, canvas, false)
        } else await verifyGrip(host,pad,canvas)
      } else await shot(host,app+'-2x')
      await gesture(page, host, app, canvas, scale===2)
      if (app === 'grip') await verifyDive(host,scale)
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
      if (app === 'chroma') await verifyCorridor(host)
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
