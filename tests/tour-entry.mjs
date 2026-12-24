import assert from 'node:assert/strict'

// A first visit, including one with motion enabled, must leave the camera,
// audio permission and transport alone. Only an explicit selection cues a shot.
export async function checkTourEntry(page, url) {
  const app = page.locator('cascade-lab')
  const button = name => app.getByRole('button',{name, exact:true})
  const state = () => app.evaluate(({lab,tour})=>({
    name: tour?.tour.name ?? null, held: tour?.held ?? false, scene: tour?.current?.scene ?? null,
    audio:lab.audio.enabled, capturing:Boolean(lab.chain.mode), paused:lab.sim.paused,
  }))
  const quiet = {name:null,held:false,scene:null,audio:false,capturing:false,paused:false}
  const visit = async () => {
    await page.goto(url, { waitUntil:'domcontentloaded',timeout:60000 })
    await app.locator('canvas[aria-label^="Interactive waterfall"]').evaluate(el=>{
      el.style.cssText='width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
    })
    await page.waitForFunction(()=>document.querySelector('cascade-lab')?.lab?.ready,null,{timeout:200000})
    await button('Choose a tour').waitFor()
    assert.deepEqual(await state(),quiet)
  }
  await visit()
  await button('Choose a tour').click()
  const opening=app.getByRole('option',{name:'In One Breath',exact:true})
  await opening.hover()
  assert.deepEqual(await state(),quiet)
  await opening.click()
  const selected={...quiet,name:'In One Breath',held:true,scene:'Hidden Sanctuary'}
  assert.deepEqual(await state(),selected)
  await button('Edit tour').click()
  assert.equal(await app.getByLabel('Tour name',{exact:true}).inputValue(), selected.name)
  assert.deepEqual(await state(),selected)
  await button('Close Tour Editor').click()
  await button('Resume tour').waitFor()
  assert.deepEqual(await state(),selected)
  await button('Choose a tour').click()
  assert.equal(await opening.getAttribute('aria-selected'),'true')
  await button('Play tour').click()
  await button('Hold tour').waitFor()
  const playing={...selected,held:false}
  assert.deepEqual(await state(),playing)
  // Another tour can be looked at, and follow, while this one plays.
  await button('Choose a tour').click()
  await app.getByRole('option',{name:'After dark',exact:true}).click()
  assert.deepEqual(await state(),playing)
  await button('Close tours').click()
  await app.getByRole('combobox',{name:'Follow action'}).selectOption('Another tour')
  await app.getByRole('option',{name:'After dark',exact:true}).click()
  await app.evaluate(shell => new Promise(done => { const look = () => shell.tour.follow?.tour.name === 'After dark' ? done() : setTimeout(look,50); look() }))
  assert.deepEqual(await state(),playing)
  await button('Stop tour').click()
  assert.deepEqual(await state(),quiet)
  await visit()
  await (await import('./tour-editor-browser.mjs')).checkEditorPlayback(page)
  console.log('Fresh entry, hover, cue, edit, playback and returning visitor passed')
}
