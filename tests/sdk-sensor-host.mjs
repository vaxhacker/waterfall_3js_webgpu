import assert from 'node:assert/strict'

// Mount the same public controls inside and outside the installed desktop.
// The absence of a simulation belongs to one host, never to a global flag.
async function scopedPickers(page) {
  const snapshot = await page.evaluate(async () => {
    const shell = window.waterfallMusic.shell
    const picker = Object.assign(document.createElement('route-sources'), { mode: 'Mix', pickOnly:true })
    const glue = Object.assign(document.createElement('chain-lane'), {lane:-1})
    const inspect = async host => {
      host.append(picker,glue)
      await Promise.all([picker.updateComplete,glue.updateComplete])
      const buttons = group => [...picker.shadowRoot.querySelectorAll('[aria-label="' + group + '"] button')]
        .map(el=>el.getAttribute('aria-label'))
      return {
        links: picker.dispatchEvent(new Event('check-app-links', { cancelable: true, bubbles: true, composed: true })),
        banks: buttons('Source'),
        lanes: buttons('Readings'),
        keys: [...glue.shadowRoot.querySelectorAll('select option')].map(option=>option.value),
      }
    }
    try {
      const normal = await inspect(document.body)
      const limited = await inspect(shell)
      const input = [...picker.shadowRoot.querySelectorAll('button')].find(el=>el.getAttribute('aria-label')==='Input')
      input.click()
      await picker.updateComplete
      const bands = [...picker.shadowRoot.querySelectorAll('[data-lane]')].map(el=>el.getAttribute('aria-label'))
      const again = await inspect(document.body)
      return {normal,limited,bands,again}
    } finally {
      picker.remove()
      glue.remove()
    }
  })
  assert.deepEqual(snapshot.normal.banks,['Scene','Synesthesia','Drums & grains','Input'])
  assert.deepEqual(snapshot.again.banks,snapshot.normal.banks)
  assert.deepEqual([snapshot.normal.links, snapshot.limited.links, snapshot.again.links], [true, false, true])
  assert.deepEqual(snapshot.again.keys,snapshot.normal.keys)
  assert.ok(snapshot.normal.keys.length>5)
  assert.deepEqual(snapshot.limited.keys,['-1','0','1','2','3'])
  assert.deepEqual(snapshot.limited.banks,['Drums & grains','Input'])
  assert.deepEqual(snapshot.bands,['Mixer level','Bass','Midrange','Treble'])
}

export async function sensorHostChecks(page) {
  const sensor = page.locator('sensor-studio')
  const matrix = sensor.locator('.matrix input-targets')
  const button = (host,name) => host.getByRole('button',{name,exact:true})
  const model = () => page.evaluate(()=>window.waterfallMusic.project.describe())
  const original = await model()
  await scopedPickers(page)
  const active = await page.evaluate(async()=>{
    const h = window.waterfallMusic
    await h.openInput({picture:null})
    return h.launcher.active
  })
  assert.equal(active,'sensor')
  await matrix.waitFor({state:'attached'})
  assert.equal(await sensor.getByRole('status').filter({hasText:/connected audio/}).count(),0)
  assert.equal(await sensor.locator('sensor-screen,picture-sampler,pickup-meter,.connect').count(),0)
  // Music exposes the mix processor, while scene and pickup tabs belong to the simulator.
  const sections = sensor.getByRole('tablist', { name: 'Input sections', exact: true })
  assert.deepEqual(await sections.getByRole('tab').allTextContents(), ['Matrix', 'Detector', 'Input EQ', 'Compressor'])
  assert.deepEqual(await sections.getByRole('tab', { selected: true }).allTextContents(), ['Matrix'])
  assert.equal(await matrix.getByRole('button',{name:/^(Scene|Synesthesia|Water pickup|Contacts)$/}).count(),0)
  // It opens on the mix, which is what the sidechain hears here.
  await button(matrix,'Drums & grains').click()
  await button(matrix,'Kick').click()
  await button(matrix,'Map Kick').waitFor()
  await button(matrix,'Grain burst').click()
  await button(matrix,'Map Grain burst').waitFor()
  assert.deepEqual(await model(),original,'Browsing the score lanes changed the project')
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.project.route({key:'audioWf33X',bit:16,amount:0.75,lane:30})
    await h.openInput({target:'audioWf33X'})
  })
  const inline = matrix.locator('sidechain-fields')
  await button(inline,'Change source').click()
  assert.equal(await inline.getByRole('button',{name:/^(Scene|Synesthesia)$/}).count(),0)
  await button(inline,'Snare').click()
  await page.waitForFunction(()=>window.waterfallMusic.project.settings.chainLanes.audioWf33X === 31)
  const changed = await model()
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    await h.openInput({picture:4})
    await h.openInput({matrix:true})
    await h.openInput({target:'audioWf33X'})
  })
  await button(inline,'Change source').waitFor()
  assert.deepEqual(await model(),changed)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.chain.mode),'Mix')

  // A standalone socket must read the resolved value from its own host.
  const live = await page.evaluate(async()=>{
    const h=window.waterfallMusic
    const field=Object.assign(document.createElement('sidechain-fields'),{
      active:true,inline:false,param:'audioWf33X',label:'WF-33 X',
      base:h.project.settings,value:{lane:31,amount:0.75,range:undefined},
    })
    h.shell.append(field)
    try {
      await field.updateComplete
      return {
        label:field.shadowRoot.querySelector('.readout').textContent,
        markers:[...field.shadowRoot.querySelectorAll('.travel i')].map(el=>el.style.left),
      }
    } finally {
      field.remove()
    }
  })
  assert.match(live.label,/→ Live /)
  assert.equal(live.markers.length,2)
  assert.ok(live.markers.every(pos=>pos.endsWith('%')))

  // The desk has no window for an outside source. Every way there leads to Sens0R.
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.launcher.close('sensor')
    await h.openInput(null)
  })
  await matrix.waitFor({state:'attached'})
  assert.equal(await page.evaluate(()=>window.waterfallMusic.launcher.active),'sensor')
  assert.ok(!await page.evaluate(()=>window.waterfallMusic.launcher.apps.some(({id})=>id==='input'||id==='scrubz')))
  assert.deepEqual(await model(),changed)
  await page.reload()
  console.log('Passed scoped Sens0R sources, score mappings, live destination and simulator defaults')
}
