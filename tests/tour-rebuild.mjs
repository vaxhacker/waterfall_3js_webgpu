import assert from 'node:assert/strict'

// Start at New and use only the public authoring fields. Compare what
// actually leaves the editor to a factory tour rather than its screen text.
export async function checkTourRebuild(page) {
  const old = page.viewportSize()
  await page.setViewportSize({width:1240,height:820})
  const slide=page.locator('#rebuild')
  await page.evaluate(()=>{
    const desk=document.createElement('tour-library')
    desk.id='rebuild'
    window.model.updateWindowStyle(desk.style,window.model.defaults)
    desk.addEventListener('edit-tour',({detail})=>{
      const editor=document.createElement('tour-editor')
      editor.id=desk.id
      editor.settings=window.model.defaults
      editor.open(detail)
      window.model.updateWindowStyle(editor.style,window.model.defaults)
      editor.addEventListener('play-tour-at',e=>editor.played=e.detail.tour)
      editor.addEventListener('choose-tour-scene',e=>editor.requested=e.detail.index)
      desk.replaceWith(editor)
    })
    document.body.append(desk)
  })
  try {
    const pick=slide.locator('tour-picker')
    const field=name=>slide.getByLabel(name,{exact:true})
    const action=name=>slide.getByRole('button',{name,exact:true})
    await pick.getByRole('searchbox').fill('Living Score')
    await pick.getByRole('option',{name:'Living Score',exact:true}).click()
    const source=await slide.evaluate(el=>el.selected)
    assert.equal(source.cues.length,9)
    await action('Edit tour').click()
    await action('New').click()
    await field('Tour name').fill('By hand')
    for(const [index,cue] of source.cues.entries()){
      const n=index+1
      if(index)await action('+ Scene').click()
      await field('Scene '+n).click()
      assert.equal(await slide.evaluate(el=>el.requested),index)
      await slide.evaluate((el,name)=>el.chooseScene(el.requested,name),cue.scene)
      await field('Transition '+n).selectOption(cue.mode)
      const volume=field('Master volume on cue '+n)
      assert.equal(await volume.inputValue(),'keep')
      await volume.selectOption('scene')
      await volume.selectOption('keep')
      for(const key of ['hold','out','in']){
        const el=field(key[0].toUpperCase()+key.slice(1)+' seconds '+n)
        await el.fill(String(+cue[key].toFixed(2)))
        await el.press('Tab')
        assert.equal(await el.evaluate(e=>e.checkValidity()),true,cue.scene+' '+key)
      }
      const shape=slide.locator('morph-controls')
      if(cue.mode.endsWith('morph')) assert.ok(await shape.locator('morpheus-device').isVisible())
      else if(!await shape.locator('details').evaluate(e=>e.open))await shape.locator('summary').click()
      for(const [key,label] of [['warp','Warp'],['feather','Feather'],['swirl','Swirl'],['stagger','Lens delay']]){
        if(cue[key]===undefined)continue
        const el=shape.getByRole('slider',{name:label,exact:true})
        await el.focus()
        // Use the native step to reach the authored value, including the
        // negative part of the swirl range. Never write the settings object.
        await el.evaluate((e,v)=>{
          const steps=(v-e.valueAsNumber)/Number(e.step)
          if(!Number.isInteger(steps))throw Error('unreachable '+v)
          if(steps!==0)e.stepUp(steps)
          e.dispatchEvent(new Event('input',{bubbles:true}))
        },cue[key])
        assert.equal(await el.inputValue(),String(cue[key]))
      }
    }
    await action('Play tour').click()
    const actual=await slide.evaluate(el=>el.played)
    assert.equal(actual.name,'By hand')
    assert.equal(actual.loop,source.loop)
    assert.equal(actual.cues.length,9)
    await checkMorpheus(page, slide, actual)
    for(const [i,cue] of actual.cues.entries()){
      const expected=source.cues[i]
      for(const k of ['hold','in','out']) {
        assert.ok(Math.abs(expected[k]-cue[k])<1e-12,expected.scene+' '+k)
        cue[k]=expected[k]
      }
      assert.deepEqual(cue,expected)
    }
    console.log('Nine Living Score cues rebuilt in the tour editor with matching levels, timing and curves')
  } finally {
    await slide.evaluate(el=>el.remove())
    await page.setViewportSize(old)
  }
}

// Start from the reconstructed tour, mutate only the last transition and
// inspect the public JSON. No test-only writes to the editor model.
async function checkMorpheus(page, editor, tour) {
  const field = name => editor.getByLabel(name, { exact: true })
  const action = name => editor.getByRole('button', { name, exact: true })
  const transition = field('Transition ' + tour.cues.length)
  const device = editor.locator('morpheus-device')
  const plot = device.locator('.scope svg')
  const inspect = () => plot.evaluate(svg => svg.innerHTML)
  await transition.selectOption('Soft morph')
  assert.equal(await device.locator('.lane').count(), 1)
  assert.equal(await device.getByRole('slider').count(), 10)
  const preset = field('Morph shape preset')
  const original = await inspect()
  await preset.selectOption({ label: 'Prism rush' })
  assert.notEqual(await inspect(), original)
  assert.equal(await field('Prism spread').inputValue(), '80')
  await transition.selectOption('Cascade morph')
  assert.equal(await device.locator('.lane').count(), 3)
  await field('Lens delay').press('End')
  assert.equal(await field('Lens delay').inputValue(), '80')
  const graph = await inspect()
  await field('Warp').press('ArrowLeft')
  assert.notEqual(await inspect(), graph)
  assert.equal(await field('Warp').inputValue(), '52')
  const seek = field('Scrub morph')
  const cue = tour.cues.at(-1)
  const seconds = cue.out + cue.in
  await seek.press('Home')
  await seek.press('ArrowRight')
  assert.ok(Number(await seek.inputValue()) > 0)
  const box = await seek.boundingBox()
  await page.mouse.click(box.x + .66 * box.width, box.y + box.height / 2)
  const time = await editor.locator('tour-sequence').evaluate(el => el.offset)
  assert.ok(Math.abs(time - cue.hold - .66 * seconds) < .03 * seconds)
  await action('JSON').click()
  const { cues } = JSON.parse(await field('Tour JSON').inputValue())
  assert.deepEqual(cues.slice(0, -1), tour.cues.slice(0, -1))
  const last = cues.at(-1)
  for (const key of ['out', 'in', 'hold', 'scene', 'keepVolume']) assert.equal(last[key], cue[key])
  assert.equal(last.warp, 52)
  assert.equal(last.prism, 80)
  assert.equal(last.stagger, 80)
  assert.equal(last.mode, 'Cascade morph')
  await action('JSON').click()
  for (const [width, height] of [[1240,820],[925,740],[820,607],[750,700],[414,800],[320,568]]) {
    await page.setViewportSize({ width, height })
    await device.scrollIntoViewIfNeeded()
    const dimensions = await device.evaluate(el => {
      const panel = el.getRootNode().host.parentElement
      return [el.scrollWidth - el.clientWidth, panel.scrollWidth - panel.clientWidth, panel.scrollHeight - panel.clientHeight]
    })
    assert.ok(dimensions.every(diff => diff <= 1), 'Morpheus overflow at ' + width + ' ' + dimensions)
    if (width === 1240 || width === 320) await device.screenshot({path: '.cache/morpheus-' + width + '.png'})
  }
  await page.setViewportSize({width:1240, height:820})
  await action('Reset effect').click()
  assert.equal(await field('Prism spread').inputValue(), '0')
  assert.equal(await field('Lens delay').inputValue(), '36')
  // A tour that stops has no exit from its last scene.
  const follow = editor.locator('follow-action')
  await follow.getByRole('button', { name: 'Stop', exact: true }).click()
  assert.match(await device.locator('time').innerText(), /^exit off$/i)
  await follow.getByRole('button', { name: 'Loop', exact: true }).click()
  await transition.selectOption('Fade')
  assert.equal(await device.count(), 0)
  assert.equal(await field('fade treatment preset').count(), 1)
  console.log('Morpheus cue isolation, instant presets, timing, graph, JSON and six responsive layouts passed')
}
