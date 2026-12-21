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
      if(!await shape.locator('details').evaluate(e=>e.open))await shape.locator('summary').click()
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
