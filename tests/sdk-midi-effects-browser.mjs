import assert from 'node:assert/strict'

/** Run against a freshly opened installed WaterfallMusic workstation. */
export async function midiEffectsChecks(page) {
  const viewport = page.viewportSize()
  const rack = page.locator('midi-effects-panel')
  const button = name => rack.getByRole('button', { name, exact: true })
  const track = n => button('Effects track ' + n)
  const number = name => rack.getByRole('spinbutton', { name, exact:true })
  const slider = name => rack.getByRole('slider', { name, exact:true })
  const set = async (name, value) => {
    await number(name).fill(String(value))
    await number(name).press('Enter')
  }
  const open = () => page.evaluate(() => window.waterfallMusic.desktop.open('midi-effects'))
  const close = () => page.evaluate(() => window.waterfallMusic.desktop.close('midi-effects'))
  const read = n => page.evaluate(track => window.waterfallMusic.sequence.effects(track), n)
  const wire = () => page.evaluate(() => window.waterfallMusic.sequence.messages().filter(e => e.voice !== undefined))
  const snapshot = () => page.evaluate(() => {
    const { project, sequence, transport } = window.waterfallMusic
    return { cells: sequence.steps(16), output: sequence.track(16), part: sequence.channel(3),
      other: sequence.effects(1), mix: project.settings.audioLevel, playing: transport.playing }
  })
  await page.evaluate(() => {
    const {sequence} = window.waterfallMusic
    sequence.clock(120,4)
    sequence.setTrack(16,{channel:3})
    sequence.setStep(16,2,{note:60,velocity:64,gate:100})
  })
  const pristine = await read(16)
  const original = await snapshot()
  const dry = await wire()
  const revision = () => page.evaluate(() => window.waterfallMusic.sequence.version)
  const beforeOpen = await revision()
  await open()
  await track(1).waitFor()
  assert.equal(await rack.getByRole('button',{name:/^Effects track /}).count(), 16)
  await track(16).click()
  assert.equal(await track(16).getAttribute('aria-pressed'), 'true')
  assert.match(await rack.getByRole('status').innerText(), /Track 16 → CH 03/)
  assert.equal(await revision(),beforeOpen)
  assert.deepEqual(await wire(),dry)

  await set('Low note',60)
  await set('High note',60)
  assert.equal(await slider('Low note').getAttribute('max'),'60')
  assert.equal(await slider('High note').getAttribute('min'),'60')
  await set('Curve',99)
  await slider('Curve').press('ArrowRight')
  assert.equal(await number('Curve').inputValue(),'100')
  await set('Gate %',50)
  await set('Offset ms',25)
  const edited = { ...pristine, lowNote:60, highNote:60, curve:100, gateScale:50, offsetMs:25 }
  assert.deepEqual(await read(16),edited)
  const processed = await wire()
  assert.deepEqual(processed.map(e => e.bytes),[[0x92,60,90],[0x82,60,0]])
  assert.equal(processed[0].voice,processed[1].voice)
  assert.ok(Math.abs(processed[0].seconds-0.15)<1e-10)
  assert.ok(Math.abs(processed[1].seconds-0.2125)<1e-10)
  assert.deepEqual(await snapshot(),original)
  const bypass = button('Bypass MIDI effects')
  await bypass.click()
  assert.equal(await bypass.getAttribute('aria-pressed'),'true')
  assert.deepEqual(await wire(),dry)
  assert.deepEqual(await read(16),{...edited,bypass:true})
  await track(1).click()
  assert.deepEqual(await read(1),pristine)
  assert.equal(await number('Offset ms').inputValue(),'0')
  await track(16).click()
  assert.equal(await number('Offset ms').inputValue(),'25')
  await bypass.click()
  assert.deepEqual(await wire(),processed)
  await close()
  await rack.waitFor({state:'detached'})
  await open()
  await track(16).click()
  assert.deepEqual(await read(16),edited)
  assert.deepEqual(await wire(),processed)

  // An external public editor updates both the live graph and exact editors.
  await page.evaluate(() => window.waterfallMusic.sequence.setEffects(16,{lowNote:61,highNote:62}))
  assert.equal(await number('Low note').inputValue(),'61')
  assert.equal(await number('High note').inputValue(),'62')
  assert.deepEqual(await wire(),[])
  if (viewport) {
    try {
      await page.setViewportSize({width:360,height:780})
      await track(16).scrollIntoViewIfNeeded()
      assert.ok(await rack.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'MIDI rack overflow on phone')
      await track(1).click()
      await track(16).click()
      await slider('Curve').press('ArrowLeft')
      assert.equal((await read(16)).curve,99)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await button('Reset track effects').click()
  assert.deepEqual(await read(16),pristine)
  assert.deepEqual(await wire(),dry)
  assert.deepEqual(await snapshot(),original)
  await close()
  await page.reload()
  console.log('Passed MIDI Effects rack, shared controls, bypass, filtering, score isolation and phone layout')
}
