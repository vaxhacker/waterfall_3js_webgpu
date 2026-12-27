import { launcher } from './app-launcher.mjs'
import assert from 'node:assert/strict'

// Both readings come from the compositor. A successful uniform upload,
// meter update or change of text alone cannot pass this check.
export async function checkBashBrowser(page) {
  const app=page.locator('cascade-lab')
  const menu = launcher(app)
  const shell=app.locator('studio-window#bash')
  const body=shell.locator('bash-studio')
  let screen=body.locator('canvas')
  const read=()=>app.evaluate(el=>({
    paused:el.lab.sim.paused, time:el.lab.sim.time, sound:el.lab.audio.enabled,
    camera:el.lab.camera.camera.matrixWorld.toArray()
  }))
  const settle=async()=>{
    await page.waitForFunction(()=>performance.getEntriesByName('cascade:materials').length && !document.querySelector('cascade-lab').lab.dirty)
    await app.evaluate(async el=>{
      await el.lab.device.queue.onSubmittedWorkDone()
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    })
  }
  await settle()
  const before=await read()
  await menu.choose('bash')
  await screen.waitFor()
  await page.waitForFunction(()=>document.querySelector('cascade-lab').lab.videoMonitors.size)
  const picker=body.getByLabel('Glitch & Bash preset',{exact:true})
  const power=body.getByRole('switch',{name:'Glitch & Bash power'})
  const sample=async(name,dragging=false)=>{
    if(!dragging)await page.mouse.move(78,209)
    await settle()
    const bounds=await screen.boundingBox()
    const shot=await page.screenshot({path:`.cache/video-${name}.png`})
    return page.evaluate(async({bounds,png})=>{
      const source=new Image()
      source.src=`data:image/png;base64,${png}`
      await source.decode()
      const target=document.createElement('canvas')
      target.width=96
      target.height=48
      const ctx=target.getContext('2d')
      const strip=(x,y,w,h)=>{
        ctx.drawImage(source,x,y,w,h,0,0,96,48)
        return [...ctx.getImageData(0,0,96,48).data].filter((_,i)=>i%4!==3)
      }
      return {
        display:strip(bounds.x+bounds.width*.1,bounds.y+bounds.height*.12,bounds.width*.8,bounds.height*.76),
        stage:strip(15,218,Math.min(160,bounds.x-76),370)
      }
    },{bounds,png:shot.toString('base64')})
  }
  const difference=(a,b)=>a.reduce((acc,x,i)=>acc+Math.abs(x-b[i]),0)/a.length
  const clean=await sample('clean')
  assert.deepEqual(await read(),before)
  assert.equal(await screen.evaluate(el=>el.width),640)
  await picker.selectOption('Negative film')
  const negative=await sample('negative')
  assert.equal(await app.evaluate(el=>el.lab.settings.bashFlip),1)
  for(const part of ['display','stage']){
    const delta=difference(clean[part],negative[part])
    assert.ok(delta>32,`${part} did not invert, mean change ${delta}`)
    console.log('Video negative',part,'mean absolute RGB change',delta)
  }
  const tbar=body.getByRole('slider',{name:'T-bar mix'})
  const bar=await tbar.boundingBox()
  await page.mouse.move(bar.x+bar.width/2,bar.y+13)
  await page.mouse.down()
  await page.mouse.move(bar.x+bar.width/2,bar.y+bar.height/2)
  const half=await sample('half',true)
  await page.mouse.up()
  for(const part of ['display','stage']){
    assert.ok(difference(clean[part],half[part])>10,`${part} did not respond while dragging`)
    assert.ok(difference(negative[part],half[part])>10,`${part} stayed fully negative`)
  }
  await tbar.press('End')
  await power.click()
  await app.evaluate(el=>{ if(!el.lab.settings.bashBypass)throw Error('Missing bypass') })
  const cleanAgain=await sample('bypass')
  assert.ok(difference(clean.display,cleanAgain.display)<2)
  assert.ok(difference(clean.stage,cleanAgain.stage)<2)

  // The distortion switch leaves VHS jitter active. One Undo restores
  // the old picture as well as both numbers changed by Bash image.
  const settings = () => app.evaluate(({ lab }) => {
    const { filter, filterMix, philterBypass, bashBypass, glitchSeed, glitch } = lab.settings
    return { filter, filterMix, philterBypass, bashBypass, glitchSeed, glitch }
  })
  const tune = detail => body.evaluate((el, detail) =>
    el.dispatchEvent(new CustomEvent('tune', { bubbles: true, composed: true, detail })), detail)
  const original = await settings(), status = body.locator('.readout output')
  const vhs = { filter: 'VHS', filterMix: 1, philterBypass: false, bashBypass: true, glitchSeed: 361, glitch: .31 }
  await tune(vhs)
  const fixed = await sample('vhs-bypassed')
  assert.deepEqual(await settings(), vhs)
  await body.getByRole('button', { name: 'Bash image', exact: true }).click()
  const changed = await sample('vhs-reseeded')
  const next = await settings()
  assert.notEqual(next.glitchSeed, vhs.glitchSeed)
  assert.deepEqual(next, { ...vhs, glitch: .7, glitchSeed: next.glitchSeed })
  assert.equal(await status.textContent(), 'Bypassed · VHS seed ' + next.glitchSeed)
  await page.keyboard.press('Control+z')
  const reset = await sample('vhs-undo')
  assert.deepEqual(await settings(), vhs)
  assert.equal(await status.textContent(), 'Bypassed · VHS seed 361')
  for (const part of ['stage', 'display']) {
    const delta = difference(fixed[part], changed[part]), error = difference(fixed[part], reset[part])
    assert.ok(delta > .1 && error < delta / 2, part + ' seed delta ' + delta + ', Undo error ' + error)
  }
  await power.click()
  assert.deepEqual(await settings(), { ...vhs, bashBypass: false })
  assert.equal(await status.textContent(), 'Corruption 31%')
  await tune(original)
  await shell.getByRole('button',{name:/^Fold /}).first().click()
  await page.waitForFunction(()=>!document.querySelector('cascade-lab').lab.videoMonitors.size)
  await menu.choose('philter')
  const formatWindow=app.locator('studio-window#philter')
  const philter=formatWindow.locator('philter-studio')
  screen=philter.getByRole('img',{name:'Stage video output'})
  await screen.waitFor()
  await page.waitForFunction(()=>document.querySelector('cascade-lab').lab.videoMonitors.size===1)
  const dryFormat=await sample('philter-original')
  const pick=async name=>{
    await philter.getByRole('combobox',{name:'Video filter format'}).click()
    await philter.getByRole('option',{name,exact:true}).click()
  }
  const switchFormat=philter.getByRole('switch',{name:'PHiLTER power'})
  await pick('Game Boy')
  const green=await sample('game-boy')
  assert.equal(await app.evaluate(el=>el.lab.settings.bashBypass),true)
  await switchFormat.click()
  const bypassed=await sample('philter-bypassed')
  assert.deepEqual(await app.evaluate(el=>[el.lab.settings.filter,el.lab.settings.philterBypass]),['Game Boy',true])
  await switchFormat.click()
  const again=await sample('philter-again')
  await pick('None')
  const restored=await sample('unfiltered')
  for(const part of ['display','stage']){
    const delta=difference(dryFormat[part],green[part])
    const bypass=difference(dryFormat[part],bypassed[part])
    const resume=difference(green[part],again[part])
    console.log('PHiLTER',part,'mean RGB change',delta,'bypass error',bypass,'resume error',resume)
    assert.ok(delta>8,`${part} ignored filter with distortion bypassed`)
    assert.ok(bypass<2,`${part} did not bypass filter`)
    assert.ok(resume<2,`${part} did not resume filter`)
    assert.ok(difference(dryFormat[part],restored[part])<2,`${part} did not clear filter`)
  }
  await formatWindow.getByRole('button',{name:/^Close /}).first().click()
  await page.waitForFunction(()=>!document.querySelector('cascade-lab').lab.videoMonitors.size)
  await menu.choose('bash')
  screen=body.locator('canvas')
  await screen.waitFor()
  await power.click()
  await picker.selectOption('Prism edges')
  const joystick=body.getByRole('group',{name:'Distortion joystick'})
  const gate=await joystick.boundingBox()
  await joystick.click({position:{x:4,y:gate.height-4}})
  const dry=await sample('joystick-min')
  await joystick.click({position:{x:gate.width-4,y:4}})
  const wet=await sample('joystick-max')
  for(const part of ['display','stage'])
    assert.ok(difference(dry[part],wet[part])>2,`${part} ignored joystick`)
  await picker.selectOption('Loose tracking')
  const loose=await sample('loose')
  assert.ok(difference(clean.display,loose.display)>2)
  assert.deepEqual(await read(),before)
  await shell.getByRole('button',{name:/^Fold /}).first().click()
  await page.waitForFunction(()=>!document.querySelector('cascade-lab').lab.videoMonitors.size)
  await menu.choose('bash')
  await screen.waitFor()
  assert.equal(await picker.inputValue(),'Loose tracking')

  // A second open device shares the rendered frame. It must not replace
  // the console's observer or leave it frozen when the new window closes.
  // A fully covered monitor rests. Expose both previews before checking
  // that they receive the same frame, using their window handles.
  const move = async (panel, x) => {
    const handle = await panel.getByRole('group', { name: /^Move / }).first().boundingBox()
    await page.mouse.move(handle.x + 90, handle.y + 11)
    await page.mouse.down()
    await page.mouse.move(x, handle.y + 11, { steps: 5 })
    await page.mouse.up()
  }
  await move(shell, 10)
  await menu.choose('saver')
  const saver = app.locator('studio-window#saver')
  await move(saver, page.viewportSize().width - 10)
  assert.ok((await screen.boundingBox()).x < (await saver.boundingBox()).x)
  const toggle = saver.getByRole('switch', { name: 'Screensaver power' })
  await page.waitForFunction(() => {
    const monitors = document.querySelector('cascade-lab').lab.videoMonitors
    return monitors.size === 2 && [...monitors].every(m => Number.isFinite(m.last) && !m.failed)
  })
  const monitors = () => app.evaluate(el => [...el.lab.videoMonitors].map(m => m.last))
  const initial = await monitors()
  await toggle.click()
  await settle()
  const active = await monitors()
  assert.equal(active.length, 2)
  assert.ok(active.every((paint, i) => paint > initial[i]), 'both monitors should follow the new frame')
  assert.equal(await app.evaluate(el => el.lab.settings.toasters), 7)
  await toggle.click()
  await settle()
  assert.ok(await app.evaluate(el => el.lab.settings.saverBypass))
  await saver.getByRole('button', { name: /^Close / }).first().click()
  assert.equal((await monitors()).length, 1)
  const last = (await monitors())[0]
  await power.click()
  await settle()
  assert.ok((await monitors())[0] > last, 'closing Screensavers froze Glitch & Bash')
  await power.click()
  await settle()
  await shell.getByRole('button',{name:/^Close /}).first().click()
  assert.equal(await app.evaluate(el=>Boolean(el.lab.videoMonitors.size)),false)
  assert.deepEqual(await read(),before)
  console.log('Video stage and live monitor changed together, bypass restored both, folding freed the observer')
}
