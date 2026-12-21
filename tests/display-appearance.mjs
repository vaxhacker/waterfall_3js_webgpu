import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

// Walk real nested controls. A clipped row in a shadow root won't necessarily
// cause overflow in its owner, and can be invisible in the scaled Apps preview.
function measure(panel) {
  const root = panel.shadowRoot
  const problems = []
  const check = (node,label) => {
    if (node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 1)
      problems.push([label,node.clientWidth,node.scrollWidth])
  }
  check(panel,'editor')
  for (const selector of ['section','.layout','.heading','.pair','.sample','.controls'])
    for (const node of root.querySelectorAll(selector)) check(node,selector)
  const fields = root.querySelectorAll('flow-select,flow-slider')
  for (const field of fields) {
    const key = field.param || field.field
    check(field,key)
    check(field.shadowRoot.querySelector('.row'),key+' row')
    const text = field.shadowRoot.querySelector('label')
    check(text,key+' label')
    const select = field.shadowRoot.querySelector('select')
    if (select) {
      const style = getComputedStyle(select)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = style.font
      const length = ctx.measureText(select.value).width + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      if (length > select.clientWidth+1) problems.push([key+' value',select.clientWidth,Math.round(length)])
    }
  }
  const sample = root.querySelector('studio-window')
  check(root.querySelector('.sample input'),'sample text')
  const display = root.querySelector('.screen').getBoundingClientRect()
  const preview = sample.getBoundingClientRect()
  if (preview.left < display.left || preview.top < display.top || preview.right > display.right || preview.bottom > display.bottom)
    problems.push('sample clipped')
  const active = panel.getRootNode().host.closest('studio-window')
  if (active) {
    const frame = active.getBoundingClientRect()
    if (frame.left < 0 || frame.top < 0 || frame.right > innerWidth || frame.bottom > innerHeight)
      problems.push('outer window clipped')
    const same = (a,b,label,keys,pseudo) => {
      const actual = getComputedStyle(a,pseudo)
      const proof = getComputedStyle(b,pseudo)
      for (const key of keys)
        if (actual[key] !== proof[key]) problems.push([label,key,actual[key],proof[key]])
    }
    const paint = ['color','backgroundColor','backgroundImage','borderRadius','boxShadow']
    for (const selector of ['section','header','h2','button[aria-expanded]','button:last-child']) {
      const a = active.shadowRoot.querySelector(selector)
      const b = sample.shadowRoot.querySelector(selector)
      check(a,'window '+selector)
      check(b,'sample '+selector)
      same(a,b,selector,[...paint,'fontFamily','fontWeight','fontSize'])
      if (selector.startsWith('button')) same(a,b,selector,paint,'::before')
    }
    const picker = root.querySelector('flow-select').shadowRoot
    same(picker.querySelector('select'),root.querySelector('.sample input'),'input',paint)
    same(picker.querySelector('.input svg:last-child'),root.querySelector('.sample .input svg'),'arrow',paint)
    same(picker.querySelector('.input svg:last-child path'),root.querySelector('.sample .input path'),
      'arrow shape',['d','stroke','fill'])
    same(root.querySelector('.heading .command'),root.querySelector('.sample .command'),'button',paint)
    check(active.shadowRoot.querySelector('#content'),'window body')
  }
  return {
    name:panel.settings.theme, width:panel.clientWidth, height:panel.offsetHeight,
    overflow:panel.scrollWidth-panel.clientWidth, controls:fields.length, problems,
  }
}

// A theme preview must not replace the select or steal focus halfway
// through an edit. Check the actual open list, including the top layer.
async function checkList(page, theme, folder) {
  const custom = await page.evaluate(() =>
    CSS.supports('appearance: base-select') && CSS.supports('selector(select::picker(select))'),
  )
  if (!custom) return
  await theme.selectOption('Windows 95')
  await theme.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  assert.equal(await theme.inputValue(),'Windows 95')
  await page.keyboard.press('Enter')
  assert.equal(await theme.inputValue(),'Windows 98')
  assert.equal(await theme.evaluate(el => el.matches(':focus')),true)
  for (const [width,height,name] of [[1024,565,'Windows 3.11'],[568,320,'Windows Me'],[270,620,'Atari ST']]) {
    await page.setViewportSize({width,height})
    await theme.selectOption(name)
    await theme.click()
    const problems = await theme.evaluate(el => {
      if (!el.matches(':open')) return ['list closed']
      const selected = el.selectedOptions[0]
      const row = selected.getBoundingClientRect()
      const minimum = matchMedia('(pointer:coarse)').matches ? 44 : 24
      if (row.height < minimum || row.left < 0 || row.right > innerWidth || row.top < 0 || row.bottom > innerHeight)
        return [selected.value,row.toJSON()]
      return Array.from(el.options).filter(o => o.scrollWidth > o.clientWidth + 1 ||
        getComputedStyle(o,'::before').backgroundImage === 'none').map(o => o.value)
    })
    assert.deepEqual(problems,[],name)
    if (folder) await page.screenshot({path:folder+'/list-'+width+'.png'})
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    assert.equal(await theme.inputValue(),name)
    assert.equal(await theme.evaluate(el => el.matches(':focus')),true)
  }
}

export async function checkDisplay(fixture, page, proof = false) {
  const folder = '.cache/display'
  if (proof) await mkdir(folder,{recursive:true})
  const viewport = page.viewportSize()
  const menu = launcher(fixture)
  await page.setViewportSize({width:1440,height:820})
  await page.emulateMedia({reducedMotion:'reduce'})
  const read = () => fixture.evaluate(({lab}) => ({
    settings:lab.settings, scene:lab.index, audio:lab.audio.enabled, paused:lab.sim.paused,
  }))
  // A paused shot preserves the LFO clock and needs no canvas invalidation.
  const paused = await fixture.evaluate(({lab})=>{
    const old = lab.sim.paused
    lab.sim.paused = true
    return old
  })
  const initial = await read()
  await menu.trigger.click()
  await menu.search.fill('Display properties')
  await menu.dialog.locator('[data-app=interface]').waitFor()
  await menu.search.clear()
  await menu.dialog.locator('[data-app=interface]').hover()
  const tile = menu.dialog.locator('interface-studio')
  await tile.waitFor()
  const preview = await tile.evaluate(measure)
  assert.deepEqual(preview.problems,[])
  if (proof) await menu.dialog.screenshot({path:folder+'/apps.png'})
  await menu.dialog.locator('[data-app=interface]').click()
  const shell = fixture.locator('studio-window#interface')
  const panel = shell.locator('interface-studio')
  const theme = panel.getByLabel('Window theme',{exact:true})
  const button = name => panel.getByRole('button',{name,exact:true})
  const slider = name => panel.getByRole('slider',{name,exact:true})
  const names = await theme.locator('option').allTextContents()
  assert.ok(names.length >= 44)
  if (proof) await panel.locator('#display').click()
  await page.mouse.move(1,1)

  const measurements = [preview]
  const widths = proof ? [[1440,820],[1024,565],[390,740],[568,320],[270,620]] : [[1024,565],[270,620]]
  for (const [width,height] of widths) {
    await page.setViewportSize({width,height})
    for (const [i,name] of names.entries()) {
      await theme.selectOption(name)
      const result = await panel.evaluate(measure)
      assert.equal(result.name,name)
      measurements.push({...result,viewport:width})
      if (proof) {
        const id = String(i).padStart(2,'0')
        if (width === 1440) {
          await shell.screenshot({path:folder+'/'+id+'.png'})
          await panel.locator('.monitor').screenshot({path:folder+'/samples/'+id+'.png'})
          await page.screenshot({path:folder+'/windows/'+id+'.png'})
          for (const css of [882,902]) {
            await panel.evaluate((el,w)=>el.style.width=w+'px',css)
            measurements.push(await panel.evaluate(measure))
          }
          await panel.evaluate(el=>el.style.removeProperty('width'))
        }
        if ([0,11,19,20,24,29,32,36,41,43].includes(i) && width !== 1440)
          await page.screenshot({path:folder+'/viewports/'+width+'-'+id+'.png'})
      }
    }
    console.log('Display',width,height,names.length,'themes',measurements.filter(r=>r.problems.length).length,'issues')
  }
  if (proof) await writeFile(folder+'/measurements.json',JSON.stringify(measurements,null,2))
  const failures = measurements.filter(r=>r.problems.length)
  assert.deepEqual(failures.slice(0,3),[])
  await checkList(page,theme,proof && folder)
  await page.setViewportSize({width:1440,height:820})
  await theme.selectOption('Windows XP')
  const restore = button('Restore palette')
  assert.equal(await restore.isDisabled(),true)
  const start = await read()
  const original = await slider('Glass hue').inputValue()
  const mark = await slider('Glass hue').boundingBox()
  const sample = panel.locator('studio-window section')
  const background = () => sample.evaluate(el=>getComputedStyle(el).backgroundColor)
  const before = await background()
  await slider('Glass hue').press('ArrowRight')
  assert.equal(Number(await slider('Glass hue').inputValue()), Number(original)+1)
  assert.equal(await slider('Glass hue').evaluate(el=>el.matches(':focus')),true)
  assert.deepEqual(await slider('Glass hue').boundingBox(),mark)
  assert.ok(await panel.getByText('Custom',{exact:true}).isVisible())
  await button('Edit value · Glass hue').click()
  const edit = panel.getByLabel('Exact value · Glass hue',{exact:true})
  await edit.fill('142')
  await edit.press('Enter')
  assert.equal(await slider('Glass hue').inputValue(),'142')
  assert.notEqual(await background(),before)
  await button('Pin Glass hue').click()
  await button('Unpin Glass hue').click()
  await button('Map LFO · Glass hue').click()
  await button('LFO A · Glass hue').press('ArrowDown')
  await panel.getByRole('group',{name:'LFO A mapping · Glass hue'}).waitFor()
  await page.keyboard.press('Escape')
  await button('Map LFO · Glass hue').click()
  await restore.click()
  assert.deepEqual(await read(),start)
  await slider('Text size').press('ArrowRight')
  const tip = panel.locator('tip-surface')
  assert.equal(await tip.isVisible(),true)
  assert.equal(await tip.evaluate(node=>getComputedStyle(node).fontSize),(start.settings.tipSize+1)+'px')
  if (proof) await shell.screenshot({path:folder+'/tooltip.png'})
  await slider('Text size').press('ArrowLeft')
  await shell.getByRole('button',{name:'Fold UI Settings'}).click()
  assert.ok(await panel.isHidden())
  await shell.getByRole('button',{name:'Expand UI Settings'}).click()
  assert.equal(await theme.inputValue(),'Windows XP')
  await theme.selectOption(initial.settings.theme)
  await shell.getByRole('button',{name:'Close UI Settings'}).click()
  await shell.waitFor({state:'detached'})
  assert.deepEqual(await read(),initial)
  await fixture.evaluate(({lab},value)=>{lab.sim.paused = value},paused)
  await page.setViewportSize(viewport)
  await page.emulateMedia({reducedMotion:'no-preference'})
  console.log('Display',measurements.length,'layouts, sample parity, exact entry, pin, mapping, restore, tooltip, fold passed')
}
