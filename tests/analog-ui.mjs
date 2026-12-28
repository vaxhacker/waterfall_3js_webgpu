import assert from 'node:assert/strict'
import { checkSidechain } from './sidechain-controls.mjs'

// Real controls from the Drone strip and the independent Brïn Éo strip. Never open an
// AudioContext here. All navigation and model previews must be silent.
export async function checkAnalogUI(page) {
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'analog-ui'
    host.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:999;background:#10191d;color:white;padding:6px'
    const desk = document.createElement('sound-mixer')
    desk.showAll = true
    const makeApp = app => Object.assign(document.createElement('instrument-view'), {
      app, standalone:true, playing:false, audible:false, readTime:()=>0,
    })
    const editors = [desk,makeApp('drone'),makeApp('brin')]
    let state = {...window.model.defaults}
    host.writes=0
    host.apply = (patch) => {
      state = {...state,...patch}
      for (const el of editors) el.settings = el.base = state
    }
    host.addEventListener('tune', event => { host.writes++; host.apply(event.detail) })
    host.apply({})
    host.append(...editors)
    document.body.append(host)
  })
  const bench = page.locator('#analog-ui')
  const mixer = bench.locator('sound-mixer')
  const bank = mixer.locator('.console mix-strip[track="Drone"]')
  const strip = mixer.locator('.editor mix-strip[horizontal]')
  const app = bench.locator(':scope > instrument-view').first()
  const horizontal = app.locator('mix-strip')
  const brin = bench.locator(':scope > instrument-view').last().locator('mix-strip')
  const dial = (el,field) => el.locator(`[data-setting="audioToneDrone${field}"]`)
  const mix = (el,field) => el.locator(`[data-setting="audioMixDrone${field}"]`)
  const writes = () => bench.evaluate(el=>el.writes)
  try {
    // Every source strip, both returns and Master.
    assert.equal(await mixer.locator('.console mix-strip').count(), await page.evaluate(() => window.model.mixerBuses.length) + 3)
    assert.equal(await mixer.locator('.console strip-tone, .console .feeds').count(),0)
    assert.equal(await mixer.locator('strip-tone').count(),1)
    await bank.locator('.owner').click()
    assert.equal(await strip.getAttribute('track'), 'Drone')
    assert.equal(await bank.locator('audio-fader').count(),1)
    assert.equal(await bank.getByRole('switch').count(),0)
    assert.equal(await app.locator('rack-device').count(),0)
    assert.equal(await mixer.locator('eq-studio').count(),0)
    assert.equal(await strip.locator('stereo-meter').count(),1)
    assert.equal(await horizontal.locator('stereo-meter').count(),1)
    assert.equal(await horizontal.getByRole('meter').first().getAttribute('aria-valuenow'),'-60.0')
    assert.equal(await horizontal.locator('audio-fader').count(),4)
    // The console has one header. Standalone channels have their own row
    // and following focus must never change the sound or the other app.
    assert.equal(await strip.locator('.strip-routing').count(),0)
    const routes = horizontal.locator('.strip-routing parameter-routes')
    const selected = row => row.evaluate(el => el.param)
    assert.equal(await selected(routes),'audioMixDroneDry')
    for (const key of ['Model','Bypass','Low','Mid','Hz','High','Pan','TapeA','TapeB','Dry','Mute','Solo']) {
      const tone = ['Model','Bypass','Low','Mid','Hz','High'].includes(key)
      await (tone ? dial : mix)(horizontal,key).focus()
      assert.equal(await selected(routes), `audio${tone ? 'Tone' : 'Mix'}Drone${key}`)
      assert.deepEqual(await routes.locator('button[data-bit]:visible').evaluateAll(nodes => nodes.map(b => +b.dataset.bit)), [1,2,4,8,16])
    }
    assert.equal(await selected(brin.locator('.strip-routing parameter-routes')),'audioMixBrinDry')
    await mix(horizontal,'Pan').focus()
    await horizontal.evaluate(el => el.addEventListener('map-lfo', e => { el.mappingEvent = e.detail }, {once:true}))
    await routes.locator('[data-bit="2"]').click()
    assert.deepEqual(await horizontal.evaluate(el => el.mappingEvent), {key:'audioMixDronePan',bit:2})
    await checkSidechain(routes.locator('[data-bit="16"]'),'audioMixDronePan')
    await bench.evaluate(el => el.apply({ routes: { audioMixDronePan: 2 } }))
    assert.equal(await routes.locator('[data-bit="2"]').getAttribute('aria-pressed'),'true')
    await bench.evaluate(el => el.apply({ routes: {} }))
    assert.equal(await routes.locator('[data-bit="2"]').getAttribute('aria-pressed'),'false')
    assert.equal(await writes(),0)
    const interrupted = await horizontal.evaluate(async strip => {
      const range = mode => strip.shadowRoot.querySelector('audio-fader[mode="' + mode + '"]').shadowRoot.querySelector('input[type=range]')
      const dry = range('Dry'), live = () => dry.hasAttribute('data-manual-hold')
      const start = dry.value
      dry.focus({ preventScroll: true })
      dry.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerId: 51 }))
      range('Pan').focus({ preventScroll: true })
      const afterFocus = live()
      strip.inert = true
      try {
        await Promise.resolve()
        const afterInert = live()
        window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 51 }))
        dry.value = start === '0' ? '-9' : '0'
        dry.dispatchEvent(new Event('input', { bubbles: true }))
        return [afterFocus, afterInert, dry.value === start]
      } finally {
        strip.inert = false
      }
    })
    assert.deepEqual(interrupted, [true, false, true], 'another finger may take focus, an inert strip must relinquish the fader')
    const picker = dial(strip,'Model')
    await picker.click()
    const options = strip.getByRole('option')
    assert.equal(await options.locator('svg').count(),8)
    await options.nth(1).hover()
    await strip.locator('app-preview .screen[inert] polyline').waitFor()
    await page.screenshot({path:'.cache/analog-models.png'})
    await picker.press('Escape')
    assert.equal(await writes(),0)
    await picker.press('ArrowDown')
    await picker.press('p')
    await picker.press('Enter')
    assert.equal(await writes(),1)
    for (const bar of [strip,horizontal]) {
      assert.equal(await dial(bar,'Model').innerText(),'Passive')
      assert.equal(await bar.locator('strip-tone .plate').getAttribute('data-model'),'Passive')
    }
    assert.equal(await brin.getAttribute('track'),'Brin')
    assert.equal(await brin.locator('[data-setting="audioToneBrinModel"]').innerText(),'Clean')
    await brin.locator('[data-setting="audioToneBrinLow"]').press('Home')
    assert.equal(await dial(horizontal,'Low').inputValue(),'0')
    await dial(horizontal,'Low').press('End')
    await dial(horizontal,'Mid').press('Home')
    await dial(strip,'High').press('ArrowUp')
    await dial(horizontal,'Hz').press('End')
    await horizontal.locator('[data-knob="Hz"] precise-value button').click()
    await horizontal.locator('[data-knob="Hz"] precise-value input').fill('1760')
    await horizontal.locator('[data-knob="Hz"] precise-value input').press('Enter')
    await dial(strip,'Bypass').click()
    for (const [i,field] of ['Pan','TapeA','TapeB','Dry'].entries()) {
      await mix(i%2 ? horizontal : strip,field).press(i%2?'End':'Home')
    }
    await mix(bank,'Mute').click()
    await mix(horizontal,'Solo').click()
    for (const bar of [strip,horizontal]) {
      assert.equal(await dial(bar,'Low').inputValue(),'9')
      assert.equal(await dial(bar,'Mid').inputValue(),'-9')
      assert.equal(await dial(bar,'High').inputValue(),'0.1')
      assert.equal(await dial(bar,'Hz').getAttribute('aria-valuetext'),'1760 Hz')
      assert.equal(await dial(bar,'Bypass').getAttribute('aria-pressed'),'false')
      for (const [key,value] of Object.entries({Pan:-100,TapeA:6,TapeB:-60,Dry:6}))
        assert.equal(await mix(bar,key).inputValue(),String(value))
      for (const key of ['Mute','Solo']) assert.equal(await mix(bar,key).getAttribute('aria-pressed'),'true')
    }
    assert.equal(await app.locator('rack-device').count(),0)
    assert.equal(await mix(bank,'Dry').inputValue(),'6')
    for (const key of ['Mute','Solo']) {
      assert.equal(await mix(bank,key).getAttribute('aria-pressed'),'true')
      await mix(strip,key).click()
      for (const target of [bank, horizontal]) {
        assert.equal(await mix(target,key).getAttribute('aria-pressed'),'false')
      }
      await mix(horizontal,key).click()
    }
    assert.equal(await mixer.evaluate(el=>el.settings.audioToneFallsModel),0)
    await dial(horizontal,'Bypass').click()
    // Automation updates live readings only. The authored state must survive.
    await mixer.evaluate(el=>el.settings={...el.base,audioToneDroneHigh:-2.3})
    assert.equal(await dial(strip,'High').inputValue(),'-2.3')
    assert.equal(await mixer.evaluate(el=>el.base.audioToneDroneHigh),0.1)
    const high = strip.locator('[data-knob="High"] precise-value')
    await high.locator('button').click()
    assert.equal(await high.locator('input').inputValue(), '0.1')
    await high.locator('input').press('Escape')
    // A coalesced drag can end before the dial sees a pointermove. Keep
    // the saved +0.1 dB as the origin even with a live reading of -2.3.
    const rotary = dial(strip, 'High'), beforeRelease = await writes()
    await rotary.evaluate(input => {
      input.addEventListener('pointerdown', event => {
        const release = (pointerId, dx) => window.dispatchEvent(new PointerEvent('pointerup', {
          pointerId, clientX: event.clientX + dx, clientY: event.clientY,
        }))
        release(event.pointerId + 1, 39)
        release(event.pointerId, 13)
      }, { once: true })
    })
    await rotary.click()
    assert.equal(await writes(), beforeRelease + 1)
    assert.equal(await rotary.inputValue(), '1.9')
    assert.equal(await dial(horizontal,'High').inputValue(), '1.9')
    assert.equal(await rotary.evaluate(input => input.hasAttribute('data-manual-hold')), false)
    const routing = await strip.evaluate(async el => {
      const original = el.settings
      const snapshots = []
      const set = async patch => {
        el.settings = { ...el.settings, ...patch }
        await el.updateComplete
        snapshots.push(el.shadowRoot.querySelector('.status').textContent)
      }
      await set({ audioPad: 42, audioMixDroneMute: 0, audioMixDroneSolo: 1,
        audioMixDroneDry: -60, audioMixDroneTapeA: -60, audioMixDroneTapeB: -7,
        audioTapeBLevel: -9, audioTapeBMute: 0, audioTapeASolo: 0, audioTapeBSolo: 0 })
      await set({ audioTapeASolo: 1 })
      await set({ audioTapeBSolo: 1 })
      await set({ audioTapeBMute: 1 })
      el.settings = original
      return snapshots
    })
    assert.deepEqual(routing, ['Via B', 'No output', 'Via B', 'No output'])
    await mixer.getByRole('button',{name:'Reset Drone strip'}).click()
    assert.equal(await dial(horizontal,'Low').inputValue(),'0')
    assert.equal(await brin.locator('[data-setting="audioToneBrinLow"]').inputValue(),'-9')
    assert.equal(await brin.locator('[data-setting="audioMixBrinSolo"]').getAttribute('aria-pressed'),'false')
    assert.equal(await dial(horizontal,'Model').innerText(),'Clean')
    await mixer.getByRole('button',{name:'Undo change'}).click()
    assert.equal(await dial(horizontal,'Model').innerText(),'Passive')

    const tools = await mixer.evaluate(async el => {
      const { track, base, settings } = el
      const clean = { ...base, audioTapeAMute: 0, audioTapeASolo: 0, audioTapeBMute: 0, audioTapeBSolo: 0 }
      for (const { id } of window.model.mixerBuses) {
        clean['audioMix' + id + 'Mute'] = clean['audioMix' + id + 'Solo'] = 0
        clean['audioMix' + id + 'TapeB'] = -60
      }
      const changed = { ...clean, audioTapeBMute: 1, audioMixDroneSolo: 1, audioMixDroneTapeB: -6 }
      const read = async (written, live) => {
        el.base = written
        el.settings = live
        await el.updateComplete
        const buttons = [...el.shadowRoot.querySelectorAll('button')]
        return ['Clear solos', 'Clear mutes', 'Clear sends to'].map(text =>
          buttons.some(button => button.textContent.trim().startsWith(text) && !button.disabled))
      }
      try {
        el.track = 'TapeB'
        return [await read(clean, changed), await read(changed, clean)]
      } finally {
        Object.assign(el, { track, base, settings })
        await el.updateComplete
      }
    })
    assert.deepEqual(tools, [[false, false, false], [true, true, true]])

    // Live switches can disagree with the saved ones on either side of the rack.
    const saved = { audioMixDroneMute: 0, audioMixDroneSolo: 0, audioTapeBMute: 0, audioTapeBSolo: 0,
      audioToneDroneModel: 1, audioToneDroneBypass: 0 }
    const automate = async () => {
      await bench.evaluate((host, patch) => host.apply(patch), saved)
      await mixer.evaluate(el => {
        el.settings = { ...el.base, audioMixDroneMute: 1, audioMixDroneSolo: 1, audioTapeBMute: 1,
          audioTapeBSolo: 1, audioToneDroneModel: 0, audioToneDroneBypass: 1 }
      })
    }
    const wet = mixer.locator('.console mix-strip[track="TapeB"]')
    for (const [target, key] of [[bank, 'audioMixDroneMute'], [strip, 'audioMixDroneSolo'],
      [wet, 'audioTapeBMute'], [wet, 'audioTapeBSolo']]) {
      await automate()
      const gate = target.locator('button[data-setting="' + key + '"]')
      assert.equal(await gate.getAttribute('aria-pressed'), 'false')
      assert.equal(await target.locator('.status').textContent(), 'Muted')
      await gate.click()
      assert.deepEqual(await mixer.evaluate((el, keys) =>
        Object.fromEntries(keys.map(k => [k, el.base[k]])), Object.keys(saved)), { ...saved, [key]: 1 })
    }
    await automate()
    assert.equal(await dial(strip, 'Bypass').getAttribute('aria-pressed'), 'true')
    assert.equal(await strip.locator('strip-tone .plate[data-bypassed][data-model=Clean]').count(), 1)
    await dial(strip, 'Bypass').click()
    assert.equal(await mixer.evaluate(el => el.base.audioToneDroneBypass), 1)
    await automate()
    assert.equal(await picker.innerText(), 'Passive')
    await picker.click()
    await strip.getByRole('option', { name: 'Clean', exact: true }).click()
    assert.equal(await mixer.evaluate(el => el.base.audioToneDroneModel), 0, 'the playing model can become the saved choice')

    await bench.evaluate((el, patch) => el.apply(patch), saved)
    await bench.evaluate(el => el.apply({
      audioMixDroneSolo:0,audioMixDroneMute:0,audioMixDroneDry:-3.2,audioMixDronePan:18,
      audioToneDroneLow:3.5,audioToneDroneMid:-2.6,audioToneDroneHigh:1.7,audioMixDroneTapeA:-18,
      audioToneFallsModel:1,audioToneFieldModel:2,audioToneBirdsModel:3,
    }))
    await mixer.locator('.chain-title').click()
    await page.setViewportSize({width:1190,height:880})
    await mixer.screenshot({path:'.cache/analog-mixer.png'})
    await mixer.evaluate(el=>el.style.display='none')
    await bench.locator(':scope > instrument-view').last().evaluate(el=>el.style.display='none')
    const measures=[]
    for (const [width,zoom] of [[920,1],[710,1],[650,1],[420,1],[390,1],[320,1],[560,2],[1024,1.5]]) {
      await page.setViewportSize({width,height:790})
      await bench.evaluate((el,zoom)=>el.style.zoom=zoom, zoom)
      await horizontal.evaluate(el=>el.scrollIntoView({block:'center'}))
      const metrics = await horizontal.evaluate(el => {
        const tone = el.shadowRoot.querySelector('strip-tone')
        const row = tone.shadowRoot.querySelector('.plate')
        const trigger = tone.shadowRoot.querySelector('face-picker').shadowRoot.querySelector('button span')
        const width = el.clientWidth, height = el.clientHeight
        const overflow = Math.max(...[el,tone,row,trigger].map(el=>el.scrollWidth-el.clientWidth))
        return {width,height,overflow}
      })
      measures.push({zoom,...metrics})
      assert.ok(metrics.overflow<=2,JSON.stringify(measures))
      if ([920,320].includes(width)) await page.screenshot({path:`.cache/analog-app-${width}.png`})
    }
    console.log('Analog strip · independent apps, linked mixer, silent previews and layouts',measures)
  } finally {
    await bench.evaluate(el=>el.remove())
    await page.setViewportSize({width:1200,height:800})
  }
}
