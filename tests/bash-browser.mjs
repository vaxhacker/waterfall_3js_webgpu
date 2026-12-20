import assert from 'node:assert/strict'

// Both readings come from the compositor. A successful uniform upload,
// meter update or change of text alone cannot pass this check.
export async function checkBashBrowser(page) {
  const app=page.locator('cascade-lab')
  const menu=app.locator('.utilities instrument-menu select')
  const shell=app.locator('studio-window#bash')
  const body=shell.locator('bash-studio')
  const screen=body.locator('canvas')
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
  await menu.selectOption('bash')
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
  const filter=body.getByRole('combobox',{name:'Video filter'})
  await filter.selectOption('Game Boy')
  const green=await sample('game-boy')
  assert.equal(await app.evaluate(el=>el.lab.settings.bashBypass),true)
  await filter.selectOption('None')
  const restored=await sample('unfiltered')
  for(const part of ['display','stage']){
    assert.ok(difference(clean[part],green[part])>8,`${part} ignored filter with distortion bypassed`)
    assert.ok(difference(clean[part],restored[part])<2,`${part} did not clear filter`)
  }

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
  await menu.selectOption('bash')
  await screen.waitFor()
  assert.equal(await picker.inputValue(),'Loose tracking')

  // A second open device shares the rendered frame. It must not replace
  // the console's observer or leave it frozen when the new window closes.
  await menu.selectOption('saver')
  const saver = app.locator('studio-window#saver')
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
