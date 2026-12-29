import assert from 'node:assert/strict'

// Run with node tests/studio-window-performance.mjs --mix-banks.
// A has no water channel. B plays it through the real Web Audio graph.
export async function checkMixBanks(page, app) {
  await app.evaluate(el => el.testMix())
  const mixer = app.locator('#mixer sound-mixer')
  const falls = mixer.locator('.console mix-strip[track=Falls]')
  const light = falls.locator('.mix-light')
  const button = side => mixer.locator('.banks button').getByText(side, {exact:true})
  const state = () => app.evaluate(el => {
    const mix = el.lab.crossfader
    return [mix.position, mix.side, mix.running, ...['A','B'].map(side=>mix.slot(side).settings.audioMixFallsMute)]
  })
  await mixer.getByRole('switch', {name:'Master audio'}).click()
  await light.locator('stereo-meter[data-active]').waitFor({timeout:60000})
  assert.match(await light.getAttribute('data-tip'), /^B · .+ · Falls/)
  await mixer.locator('.console').screenshot({path:'.cache/mixer-a.png'})
  await app.evaluate(el=>el.lab.crossfader.play())
  const before = await state()
  assert.deepEqual(before, [.37, 'A', true, 0, 0])
  await app.evaluate(el => {
    const { audio, crossfader: mix } = el.lab
    const raw = audio.deckLevels(mix,'B',false,'Falls')
    const mixed = audio.deckLevels(mix,'B',true,'Falls')
    if (!raw.some(n=>n>0) || mixed.some((n,i)=>Math.abs(n-raw[i]*Math.sin(.37*Math.PI/2))>1e-6))
      throw Error('MIX meter should follow the audio fader')
  })
  // Step a brief stereo peak through the mounted MIX meter without
  // depending on the playback waveform or the browser's frame cadence.
  const peaks = await light.locator('stereo-meter').evaluate(async meter => {
    const reader = meter.reader
    let pair = [1, .25]
    meter.reader = () => pair
    await meter.updateComplete
    const rails = [...meter.shadowRoot.querySelectorAll('.rail')]
    const sample = now => {
      meter.tick(now)
      return rails.map(rail => ({
        level: Number(rail.getAttribute('aria-valuenow')),
        peak: new DOMMatrix(getComputedStyle(rail.querySelector('.hold')).transform).m41,
      }))
    }
    const start = sample(100)
    pair = [0, 0]
    const held = sample(900)
    const falling = sample(1100)
    sample(5000)
    const dark = !meter.hasAttribute('data-active')
    const height = rails[0].getBoundingClientRect().height
    meter.reader = reader
    await meter.updateComplete
    return {start, held, falling, dark, height}
  })
  assert.equal(peaks.height, 3)
  assert.ok(peaks.start[0].peak > peaks.start[1].peak)
  for (const i of [0,1]) {
    assert.ok(peaks.held[i].level < peaks.start[i].level)
    assert.equal(peaks.held[i].peak, peaks.start[i].peak)
    assert.ok(peaks.falling[i].peak < peaks.held[i].peak)
  }
  assert.ok(peaks.dark)
  await light.click()
  await mixer.locator('.banks button[aria-pressed=true]').getByText('B',{exact:true}).waitFor()
  assert.deepEqual(await state(), before)
  assert.ok(await falls.evaluate(el=>el.selected))
  const changeMaster = async desk => {
    const slider = desk.locator('.console mix-strip[track=Master]').getByRole('slider', { name: 'Master volume' })
    const levels = () => app.evaluate(el => ['A', 'B'].map(side => el.lab.crossfader.slot(side).settings.audioLevel))
    const original = await levels()
    for (const [key, volume] of [['Home', 0], ['PageUp', 10]]) {
      await slider.press(key)
      assert.deepEqual(await levels(), [volume, volume])
      assert.deepEqual(await state(), before)
    }
    await slider.evaluate((input, level) => {
      input.value = String(level)
      input.dispatchEvent(new Event('input', { bubbles:true, composed:true }))
    }, original[0])
    assert.deepEqual(await levels(), original)
  }
  await changeMaster(mixer)
  assert.equal(await mixer.locator('.console').evaluate(el=>el.getAnimations().length),0)
  await falls.locator('.mute').click()
  assert.deepEqual(await state(), [.37, 'A', true, 0, 1])
  await falls.locator('.mute').click()
  const routes = await mixer.evaluate(el => {
    el.dispatchEvent(new CustomEvent('map-lfo', {bubbles:true, composed:true, detail:{key:'audioMixFallsDry',bit:1}}))
    return ['A','B'].map(side=>el.mix.slot(side).settings.routes.audioMixFallsDry ?? 0)
  })
  assert.deepEqual(routes, [0,1])
  // The script panel and the window share a bank. An edit from inside the
  // listener must not also bubble through to the scene on screen.
  await app.evaluate(el => el.openInstrument('waterfallscript'))
  const repl = app.locator('#waterfallscript script-listener')
  const prompt = repl.getByLabel('WaterfallScript', { exact: true })
  await prompt.fill('embed("Mixer")')
  await prompt.press('Enter')
  const embedded = repl.locator('script-panel sound-mixer')
  const chosen = (desk, side) => desk.locator('.banks button[aria-pressed=true]').getByText(side, { exact: true }).waitFor()
  await chosen(embedded, 'B')
  const mute = embedded.locator('.console mix-strip[track=Falls] .mute')
  await mute.click()
  assert.deepEqual(await state(), [.37, 'A', true, 0, 1])
  assert.equal(await repl.getByText('Detach', { exact: true }).count(), 0)
  await mute.click()
  assert.deepEqual(await state(), before)
  const mapped = await embedded.evaluate(el => {
    el.dispatchEvent(new CustomEvent('map-lfo', { bubbles:true, composed:true, detail:{key:'audioMixFallsDry',bit:1} }))
    return ['A','B'].map(side=>el.mix.slot(side).settings.routes.audioMixFallsDry ?? 0)
  })
  assert.deepEqual(mapped, [0, 0], 'only B loses its mapping')
  // The embedded desk is editing B while A leads. Only the master
  // fader is shared. Channel mutes and mappings above still belong to B.
  await changeMaster(embedded)
  await embedded.locator('.banks button').getByText('A',{ exact: true }).click()
  await chosen(mixer, 'A')
  await embedded.locator('.banks button').getByText('B',{ exact: true }).click()
  await chosen(mixer, 'B')
  assert.deepEqual(await state(), before)
  await app.evaluate(el => el.toggleStudio('waterfallscript'))
  await page.emulateMedia({reducedMotion:'no-preference'})
  await mixer.locator('.console').evaluate(el=>{
    el.motion = []
    const animate = el.animate.bind(el)
    el.animate = (...args) => {
      const flip = animate(...args)
      el.motion.push(flip.effect.getTiming().duration)
      return flip
    }
  })
  await mixer.screenshot({path:'.cache/mixer-b.png'})
  await button('A').click()
  await light.locator('stereo-meter[data-active]').waitFor()
  await mixer.locator('.banks button[aria-pressed=true]').getByText('A',{exact:true}).waitFor()
  assert.deepEqual(await mixer.locator('.console').evaluate(el=>el.motion),[120,120])
  assert.ok(await falls.evaluate(el=>el.selected))
  assert.deepEqual(await state(), before)
  await app.evaluate(el=>{
    const mix = el.lab.crossfader
    mix.swap()
    el.requestUpdate()
  })
  await button('B').waitFor()
  assert.equal(await button('B').getAttribute('aria-pressed'),'true')
  assert.match(await light.getAttribute('data-tip'), /^A · /)
  await app.evaluate(el=>{
    const { audio, crossfader: mix } = el.lab
    mix.switchTo({name:'Inset'})
    if (audio.deckLevels(mix,'A',true,'Falls').some(Boolean)) throw Error('Held base audio must silence the overlay light')
  })
  for (const width of [1088, 780, 390, 320]) {
    const overflow = await mixer.evaluate(async (el,w)=>{
      el.style.width = w+'px'
      await el.updateComplete
      const elements = [el.shadowRoot.querySelector('header'), ...Array.from(el.shadowRoot.querySelectorAll('mix-strip'), s=>s.shadowRoot.querySelector('.status')).filter(Boolean)]
      return elements.filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.className)
    },width)
    assert.deepEqual(overflow,[], 'bank and status fit at '+width)
  }
  await app.evaluate(el=>{
    clearInterval(el.sourceTimer)
    el.lab.audio.close()
    el.lab.crossfader = undefined
    el.requestUpdate()
  })
  await mixer.locator('.banks').waitFor({state:'detached'})
  assert.equal(await mixer.locator('.mix-light').count(),0)
  console.log('Mixer bank signal, silent flip, independent edit, Auto, swap, motion and layouts passed')
}
