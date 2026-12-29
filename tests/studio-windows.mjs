import { checkExplorerMorph } from './explorer-morph.mjs'
import { launcher } from './app-launcher.mjs'
import { explorerRows } from './explorer-rows.mjs'
import { addEffect } from './rack-ui.mjs'
import { programBar } from './program-bar.mjs'
import assert from 'node:assert/strict'
import { checkColorWindow, imageSample } from './color-browser.mjs'
import { checkExplorerMix, checkMixThemes } from './explorer-mix.mjs'
import { checkExplorerWindow } from './explorer-window.mjs'
import { checkAchievementsWindow } from './achievements-window.mjs'
import { checkSteadyBar } from './steady-bar.mjs'
import { checkHistory } from './history-window.mjs'
import { checkScriptScene } from './script-device.mjs'
import { checkScriptAnswersScene } from './script-answers-device.mjs'

export async function checkStudioWindows(page) {
  const app = page.locator('cascade-lab')
  const panel = page.locator('studio-window#explorer')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const trigger = button('Macros')
  const rack = page.locator('studio-window#macros')
  const region = rack.getByRole('region', { name: 'Scene macros' })
  const current = (name) => app.evaluate((el, key) => el.lab.settings[key], name)
  const handle = rack.getByRole('group', { name: 'Move Scene macros' })
  // Exercise every breakpoint with actual shadow styles, fonts and tour controls.
  const broken = []
  for (const width of [
    320, 355, 356, 360, 365, 376, 390, 420, 421, 460, 461, 570, 571,
    675, 676, 810, 811, 851, 965, 966, 976, 1011, 1024, 1161, 1191, 1280, 1351, 1361, 1440,
  ]) {
    await page.setViewportSize({ width, height: width < 640 ? 760 : 900 })
    const layout = await app.evaluate((root) => {
      const rect = (name) => root.shadowRoot.querySelector(name).getBoundingClientRect()
      const chooser = rect('.chooser'),
        utilities = rect('.utilities'),
        scene = rect('.scene')
      const right = Math.max(rect('.tour-actions').right, rect('studio-launch').right)
      return [chooser.left, scene.width, chooser.right, right, utilities.left, utilities.right].map(
        Math.round,
      )
    })
    const [start, nameWidth, end, last, next, edge] = layout
    if (start < 0 || nameWidth < 32 || last > end + 1 || end > next || edge > width)
      broken.push([width, ...layout])
  }
  assert.deepEqual(broken, [], 'Toolbar at [viewport, start, scene width, end, last, next, edge] ' + JSON.stringify(broken))
  await checkDockedExplorer(page)
  await checkExplorerWindow(page)
  await checkExplorerMorph(page)
  await checkExplorerMix(page)
  await checkMixThemes(page)
  await checkAchievementsWindow(page)
  await checkHistory(page)
  await checkScriptScene(page)
  await checkScriptAnswersScene(page)
  // A tour in the History check set the water going. Color compares still frames.
  await app.evaluate(({ lab }) => { lab.sim.paused = true; lab.invalidate() })
  await checkColorWindow(page)
  await checkSteadyBar(page)
  const startFlow = await current('flow')
  await trigger.click()
  await region.waitFor()
  assert.equal(await rack.locator('flow-slider').count(), 9)
  await rack.getByRole('slider', { name: 'Canopy distance', exact: true }).waitFor()
  // The opening scene already drives both balance targets with Sens0R.
  assert.equal(await rack.getByRole('slider', { name: 'Spray balance', exact: true }).count(), 0)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  const overflow = (box) => box.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
  assert.ok(!(await overflow(rack)))
  await page.screenshot({ path: '.cache/macros-open.png' })
  await rack.screenshot({ path: '.cache/macros-window.png' })
  const fader = rack.getByRole('slider', { name: 'Discharge', exact: true })
  await fader.press('End')
  assert.equal(await current('macro1'), 100)
  assert.ok((await current('flow')) > startFlow)
  const before = await rack.boundingBox()
  await handle.press('ArrowRight')
  assert.equal((await rack.boundingBox()).x, before.x + 8)
  const handleAt = await handle.boundingBox()
  await page.mouse.move(handleAt.x + 45, handleAt.y + 10)
  await page.mouse.down()
  await page.mouse.move(1418, 876, { steps: 3 })
  await page.mouse.up()
  const moved = await rack.boundingBox()
  assert.ok(moved.x > before.x + 30)
  assert.ok(moved.x + moved.width <= 1440 && moved.y + moved.height <= 900)
  await button('Fold Scene macros').click()
  assert.equal(await fader.isVisible(), false)
  await button('Expand Scene macros').click()
  await page.setViewportSize({ width: 390, height: 760 })
  await page.waitForFunction(() => {
    const rack = document.querySelector('cascade-lab').shadowRoot.querySelector('#macros')
    const rect = rack.getBoundingClientRect()
    return rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight
  })
  assert.ok(!(await overflow(rack)))
  await button('Edit macro 1 · Discharge').click()
  await page.screenshot({ path: '.cache/macros-mobile.png' })
  await button('Done').click()
  await button('Close Scene macros').click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('k')
  await region.waitFor()
  assert.equal(await fader.inputValue(), '100')
  await programBar(rack, 'Macro preset').load('Centered')
  assert.equal(await current('flow'), startFlow)
  await page.keyboard.press('Escape')
  await region.waitFor({ state: 'detached' })
  assert.equal(await panel.locator('scene-macros').count(), 0)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await app.locator('.chooser studio-launch').count(), 1)
  assert.equal(await trigger.evaluate((button) => button.matches(':focus')), true)
  await trigger.click()
  assert.equal(await fader.inputValue(), '50')
  await trigger.click()
  await region.waitFor({ state: 'detached' })
  assert.deepEqual(await app.locator('.utilities studio-launch').evaluateAll(nodes=>nodes.map(n=>n.kind)), ['explorer'])
  await page.keyboard.press('n')
  await panel.waitFor()
  await launcher(app).choose('mixer')
  const desk = page.locator('studio-window#mixer')
  const consoleRow = desk.locator('.console:has(> .channels)')
  const stripRows = () =>
    consoleRow.locator('mix-strip').evaluateAll((strips) => new Set(strips.map((s) => s.offsetTop)).size)
  const use = (name) => desk.getByRole('button', { name, exact: true })
  await desk.waitFor()
  const bank = consoleRow.locator('.channels')
  const sources = bank.locator('mix-strip:not([track=TapeA]):not([track=TapeB])')
  const returns = bank.locator('mix-strip[track=TapeA], mix-strip[track=TapeB]')
  const master = consoleRow.locator('mix-strip[track=Master]')
  // The mixer opens on the sources this scene uses. These steps need them all.
  const everySource = () => desk.getByRole('combobox', { name: 'Mixer sources' }).selectOption('All')
  const sourceIds = await app.evaluate(el => Object.keys(el.lab.settings)
    .flatMap(key => key.match(/^audioMix(.+)Dry$/)?.slice(1) ?? []).sort())
  assert.ok(sourceIds.includes('Wf33') && sourceIds.includes('NoiseMachine'))
  assert.ok(await sources.count() < sourceIds.length)
  await everySource()
  assert.deepEqual(await sources.evaluateAll(rows => rows.map(el => el.track).sort()), sourceIds)
  assert.equal(await returns.count(), 2)
  assert.equal(await sources.getByRole('slider', { name: / · Dry gain$/ }).count(), sourceIds.length)
  assert.equal(await sources.getByRole('slider', { name: / · Return [AB] send$/ }).count(), 2 * sourceIds.length)
  assert.equal(await bank.getByRole('slider', { name: 'Haptics level', exact: true }).count(), 1)
  assert.equal(await returns.getByRole('slider').count(), 2)
  assert.equal(await master.getByRole('slider').count(), 1)
  assert.equal(await consoleRow.locator('strip-eq').count(), 0)
  assert.equal(await desk.getByRole('combobox',{name:/^(Device|Channel)$/}).count(),0)
  // Explorer is a window of its own, too wide to stand beside the mixer. A
  // piece of it stays in view, so a click can bring it to the front.
  const explorerShows = async () => {
    const [mixer, explorer] = await Promise.all([desk.boundingBox(), panel.boundingBox()])
    return mixer.x - explorer.x > 100
  }
  assert.ok(await explorerShows(), 'a piece of Explorer stays in view')
  await page.setViewportSize({ width: 1280, height: 900 })
  assert.ok(await explorerShows(), 'also as the viewport narrows')
  await page.setViewportSize({ width: 1440, height: 900 })
  assert.equal(await stripRows(), 1)
  assert.ok(!(await overflow(consoleRow)))
  assert.ok(await overflow(bank.locator('.generators')))
  const openEq = async name => {
    await use('Select '+name+' channel').click()
    const row = desk.locator('rack-device[data-device=EQ]')
    if(!await row.count()) await addEffect(desk, 'EQ')
    else if(await row.locator('#face').first().isHidden()) await row.locator('header h3').first().dblclick()
    await row.evaluate(el=>el.scrollIntoView({block:'start'}))
  }
  await openEq('Master')
  const eq = desk.locator('rack-device[data-device=EQ] eq-studio')
  const graph = eq.locator('eq-plot')
  await graph.waitFor()
  await desk.screenshot({ path: '.cache/mixer-wide.png' })
  const nodes=graph.locator('button')
  assert.equal(await nodes.count(),8)
  const gain = await current('audioEqAGain')
  await nodes.first().press('ArrowUp')
  assert.equal(await current('audioEqAGain'), gain + 1)
  await nodes.first().press('ArrowDown')
  const fold = desk.locator('rack-device[data-device=EQ] header h3').first()
  await fold.dblclick()
  assert.equal(await eq.isVisible(),false)
  await openEq('Master')
  await graph.waitFor()
  const pinned = await master.boundingBox()
  await use('Select Crickets channel').click()
  const channel = desk.locator('.editor mix-strip[horizontal][track=Crickets]')
  const source = channel.getByRole('switch', { name: 'Crickets source' })
  const crickets = await current('audioCrickets')
  if(crickets) await source.click()
  assert.equal(await current('audioCrickets'), 0)
  await source.click()
  const chirping = await current('audioCrickets')
  assert.ok(crickets ? chirping === crickets : chirping > 0 && chirping <= 80, `Crickets start at ${chirping}`)
  assert.equal((await master.boundingBox()).x,pinned.x)
  const dry = channel.getByRole('slider', { name: /Dry gain/ })
  await dry.press('Home')
  assert.equal(await current('audioMixCricketsDry'), -60)
  await dry.dblclick()
  assert.equal(await current('audioMixCricketsDry'), 0)
  const pan = channel.getByRole('slider', { name: /Pan/ })
  await pan.press('End')
  assert.equal(await current('audioMixCricketsPan'), 100)
  await channel.getByRole('slider', { name: /Return B send/ }).press('Home')
  assert.equal(await current('audioMixCricketsTapeB'), -60)
  await channel.getByRole('button',{name:'Solo Crickets'}).click()
  assert.equal(await current('audioMixCricketsSolo'), 1)
  await use('Clear solos').click()
  assert.equal(await current('audioMixCricketsSolo'), 0)
  await use('Select Crickets channel').click()
  await openEq('Crickets')
  await eq.getByRole('combobox',{name:'EQ band',exact:true}).selectOption('2')
  const curve = eq.getByRole('img',{name:/Crickets EQ response/})
  await curve.scrollIntoViewIfNeeded()
  const rect = await curve.boundingBox()
  const falls=await current('audioMixFallsMid')
  await curve.click({ position: { x: rect.width * 0.63, y: rect.height * 0.26 } })
  assert.ok(Math.abs((await current('audioMixCricketsMid')) - 10) < 0.5)
  assert.ok((await current('audioMixCricketsMidHz')) > 1400)
  assert.equal(await current('audioMixFallsMid'), falls)
  const air = nodes.nth(5)
  await air.press('ArrowDown')
  await air.press('Shift+ArrowUp')
  await air.press('Home')
  const eqPower=eq.getByRole('switch',{name:'EQ',exact:true})
  await eqPower.click()
  assert.equal(await current('audioMixCricketsBypass'), 1)
  assert.ok((await current('audioMixCricketsMid')) > 9)
  await eqPower.click()
  await desk.screenshot({ path: '.cache/mixer-channel.png' })
  await eq.getByRole('combobox',{name:'Crickets EQ preset',exact:true}).selectOption({label:'Flat'})
  assert.equal(await current('audioMixCricketsMid'), 0)
  assert.equal(await current('audioMixCricketsMidHz'), 740)
  assert.equal(await current('audioMixCricketsTapeB'), -60)
  await source.click()
  assert.equal(await current('audioCrickets'), 0)
  await use('Fold Channel mixer').click()
  const search = panel.getByLabel('Search settings')
  await search.fill('Bells mid gain')
  const path = panel.getByRole('button', { name: /Mixer › Bells › EQ/ }).first()
  await path.click()
  // Bells has no EQ yet. The jump previews one and leaves the chain alone.
  const adding = desk.locator('rack-add face-picker')
  await adding.locator('app-preview eq-studio').waitFor()
  assert.equal(await desk.locator('rack-device[data-device=EQ]').count(), 0)
  await adding.getByRole('combobox').press('Enter')
  await eq.waitFor()
  await use('Fold Channel mixer').click()
  await path.click()
  const bell = eq.getByRole('slider', { name: 'Gain', exact: true })
  await bell.and(page.locator(':focus')).waitFor()
  await bell.press('ArrowUp')
  assert.equal(await current('audioMixBellsMid'), 0.1)
  // Following the Bells result expanded the floating mixer over the
  // window. Fold it again before clicking the next result.
  await use('Fold Channel mixer').click()
  await search.fill('tempo')
  await panel
    .getByRole('button', { name: /Apps › Орбита · Audio tempo/ })
    .first()
    .click()
  await page.locator('clock-studio').waitFor()
  await search.press('Escape')
  await page.locator('studio-window#orbita').getByRole('button', {name:/^Fold /}).first().click()
  await page.keyboard.press('k')
  await region.waitFor()
  assert.ok(await rack.evaluate((el) => el.hasAttribute('front')))
  await button('Fold Scene macros').click()
  await search.fill('scene macros')
  await panel.getByRole('button', { name: 'Macros · Macro 1', exact: true }).press('Enter')
  await fader.waitFor()
  assert.ok(await fader.evaluate((el) => el.matches(':focus')))
  assert.ok(await desk.isVisible())
  await search.press('Escape')
  await fader.press('Escape')
  await region.waitFor({ state: 'detached' })
  assert.ok(await desk.isVisible())
  await page.keyboard.press('l')
  await desk.waitFor({ state: 'detached' })
  await page.setViewportSize({ width: 390, height: 715 })
  await page.keyboard.press('l')
  await desk.waitFor()
  await desk.screenshot({ path: '.cache/mixer-small.png' })
  await everySource()
  await use('Select FireSound channel').click()
  const fire = desk.locator('.editor mix-strip[horizontal][track=Fire]')
  const firePower=fire.getByRole('switch',{name:'FireSound source'})
  const fireStart=await current('audioFlame')
  if(await firePower.getAttribute('aria-checked')==='true')await firePower.click()
  await firePower.click()
  const burning = await current('audioFlame')
  assert.ok(fireStart ? burning === fireStart : burning > 0 && burning <= 80, `Fire starts at ${burning}`)
  await fire.getByRole('button',{name:'Solo FireSound'}).click()
  assert.equal(await current('audioMixFireSolo'), 1)
  await use('Clear solos').click()
  assert.equal(await current('audioMixFireSolo'), 0)
  await use('Select Falls channel').click()
  await openEq('Falls')
  await eq.waitFor()
  assert.ok(!(await overflow(eq)))
  assert.ok(!(await overflow(desk)))
  assert.equal(await stripRows(), 1)
  assert.ok(await overflow(bank))
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1440, height: 900 })
  console.log(
    `Floating mixer, ${sourceIds.length} sources, both returns, Haptics, pinned Master, activation, sends, pan, mute, solo and window ownership passed`,
  )
  await page.locator('studio-window#orbita').getByRole('button', { name: /^Close / }).first().click()
  await button('Close Explorer').click()
  await page.keyboard.press('k')
  await region.waitFor()
  // Windows come back as they were left, after H and after a presented tour.
  await app.evaluate(async (el) => {
    await el.openInstrument('events')
    await el.updateComplete
    window.left = [...el.shadowRoot.querySelectorAll('studio-window')]
    const events = el.shadowRoot.querySelector('#events')
    events.setAttribute('floating', '')
    events.style.left = '310px'
  })
  const kept = () => app.evaluate((el) => {
    const now = [...el.shadowRoot.querySelectorAll('studio-window')]
    return { same: now.length === window.left.length && now.every((w, i) => w === window.left[i]),
      left: el.shadowRoot.querySelector('#events').style.left, shown: now.filter((w) => w.checkVisibility()).length }
  })
  const open = await kept()
  await app.evaluate((el) => el.canvas.focus())
  await page.keyboard.press('h')
  assert.equal(await region.isVisible(), false)
  assert.deepEqual(await kept(), { ...open, shown: 0 })
  await page.keyboard.press('h')
  await region.waitFor()
  assert.deepEqual(await kept(), open)
  const present = (on) => app.evaluate(async (el, on) => { el.presenting = on; el.requestUpdate(); await el.updateComplete }, on)
  await present(true)
  assert.deepEqual(await kept(), { ...open, shown: 0 })
  await present(false)
  assert.deepEqual(await kept(), open)
  await app.evaluate(async (el) => { el.toggleStudio('events'); await el.updateComplete; delete window.left })
  await checkHiddenWindows(page)
  await page.keyboard.press('k')
  await region.waitFor({ state: 'detached' })
  console.log(
    'Scene macros, floating controls, keyboard, visibility, viewport clamping and shared state passed',
  )
}

/** Windows stay in the page while H hides them. They must not work on, or be worked on. */
export async function checkHiddenWindows(page) {
  const app = page.locator('cascade-lab')
  // A morph draws the app with every picture. Windows that nobody sees stay out of it.
  await app.evaluate(async (el) => {
    for (const id of ['city', 'grip', 'chroma', 'beamz']) await el.openInstrument(id)
    await el.updateComplete
    const windows = [...el.shadowRoot.querySelectorAll('studio-window')]
    window.drawn = { count: 0, undo: [] }
    const seen = new Set()
    const each = (node) => {
      if (node.requestUpdate && node.localName !== 'studio-window') {
        const type = Object.getPrototypeOf(node), { update } = type
        if (!seen.has(type)) {
          seen.add(type)
          const own = Object.hasOwn(type, 'update')
          type.update = function (changed) { if (window.drawn.inside(this)) window.drawn.count++; return update.call(this, changed) }
          window.drawn.undo.push(() => { if (own) type.update = update; else delete type.update })
        }
      }
      for (const child of [...node.children, ...node.shadowRoot?.children ?? []]) each(child)
    }
    window.drawn.inside = (node) => {
      for (let at = node; at; at = at.parentNode ?? at.host) if (windows.includes(at)) return true
      return false
    }
    windows.forEach(each)
  })
  const morphing = async () => {
    await app.evaluate((el) => {
      el.morphTo((el.index + 1) % 100, { mode: 'Soft morph', hold: 0, out: 20, in: 20 })
    })
    await page.waitForFunction(() => document.querySelector('cascade-lab').track.active)
    await page.waitForTimeout(500)
    return app.evaluate(async (el) => {
      const base = el.editable
      window.drawn.count = 0
      for (let i = 0; i < 20; i++) { el.requestUpdate(); await new Promise(requestAnimationFrame) }
      return { count: window.drawn.count, moved: base !== el.editable }
    })
  }
  const watchedMorph = await morphing()
  await page.keyboard.press('h')
  await page.waitForTimeout(300)
  const hiddenMorph = await morphing()
  assert.ok(watchedMorph.moved && hiddenMorph.moved, JSON.stringify([watchedMorph, hiddenMorph]))
  assert.ok(watchedMorph.count > 100 && hiddenMorph.count < 20, JSON.stringify([watchedMorph, hiddenMorph]))
  await page.keyboard.press('h')
  await app.evaluate(async (el) => {
    for (const undo of window.drawn.undo) undo()
    el.load(0)
    await el.updateComplete
    if (el.shadowRoot.querySelector('#city instrument-view').base !== el.editable) throw Error('The windows are behind')
    delete window.drawn
  })
  // H and F in the middle of a drag. A pad without a size must not write NaN.
  const broken = () => app.evaluate((el) => Object.entries(el.editable).filter(([, v]) => typeof v === 'number' && !Number.isFinite(v)).map(([k]) => k))
  const pads = { city: '.street canvas', grip: 'shot-scope canvas', chroma: 'dye-print canvas' }
  for (const [id, pad] of Object.entries(pads)) for (const key of ['h', 'f']) {
    await app.evaluate(async (el, id) => { await el.openInstrument(id); await el.updateComplete }, id)
    const box = await page.locator(`studio-window#${id} ${pad}`).first().boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 6, y + 6)
    await page.keyboard.press(key)
    // Back to where it began is nothing over nothing.
    await page.mouse.move(x, y)
    await page.mouse.move(x + 9, y)
    await page.mouse.up()
    assert.deepEqual(await broken(), [], `${id} with ${key}`)
    await page.keyboard.press(key === 'h' ? 'h' : 'Escape')
    await page.locator(`studio-window#${id} ${pad}`).first().waitFor()
  }
  await app.evaluate(async (el) => { for (const id of ['city', 'grip', 'chroma', 'beamz']) el.closeApp({ detail: id }); await el.updateComplete })
  console.log('Hidden windows rest during a morph and ignore a drag')
}

/** Explorer leaves the scene alone, and comes back as it was left. */
export async function checkDockedExplorer(page) {
  const lab = page.locator('cascade-lab')
  const framing = async () => {
    await page.waitForFunction(() => !document.querySelector('cascade-lab').lab.dirty)
    const state = await lab.evaluate(async ({ lab }) => {
      await lab.device.queue.onSubmittedWorkDone()
      return [lab.sim.time, lab.camera.radius, ...lab.camera.vp.elements, ...lab.camera.inverse.elements]
    })
    const pixels = await imageSample(lab)
    assert.ok(pixels.some((v) => v > 0.1), 'A black frame could conceal a camera jump')
    return { state, pixels }
  }
  const unchanged = async (expected) => {
    const { state, pixels } = await framing()
    assert.deepEqual(state, expected.state, 'Window visibility moved the scene or picking projection')
    assert.equal(pixels.length, expected.pixels.length)
    const changed = pixels.reduce((n, v, i) => n + (v !== expected.pixels[i]), 0)
    assert.equal(changed, 0, 'Opening or closing Explorer changed WebGPU pixels')
  }
  const panel = page.locator('studio-window#explorer')
  const explorer = explorerRows(page)
  const { el, search } = explorer
  const toggle = lab.locator('.utilities studio-launch[kind=explorer] button')
  const handle = panel.getByRole('group', { name: 'Move Explorer' })
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'it is closed at the start')
  await toggle.click()
  await panel.waitFor()
  assert.equal(await toggle.getAttribute('aria-label'), 'Explorer')
  assert.equal(await el.locator('[data-id="~scene"]').getAttribute('aria-selected'), 'true')
  const initial = await panel.boundingBox()
  await search.fill('water')
  // The settings that were found. The folders beside them may all fit.
  const area = el.locator('.panes .settings')
  const scrolled = await area.evaluate((a) => (a.scrollTop = Math.min(180, a.scrollHeight - a.clientHeight)))
  assert.ok(scrolled > 0)
  await handle.press('Shift+ArrowRight')
  const moved = await panel.boundingBox()
  assert.equal(moved.x, initial.x + 48)
  // Initial texture streaming can still replace the atlas after first paint.
  // Wait for the full terrain and a subsequent draw before freezing a reference.
  await page.waitForFunction(() => {
    const { lab } = document.querySelector('cascade-lab')
    return lab.renderer?.bindings && !lab.dirty && lab.ready
  })
  let before = await framing()
  let stable = false
  for (let attempt = 0; attempt < 8 && !stable; attempt++) {
    await lab.evaluate((el) => el.lab.invalidate())
    const next = await framing()
    stable = next.pixels.every((v, i) => v === before.pixels[i])
    before = next
  }
  assert.equal(stable, true, 'A paused image should settle after texture streaming')
  // The button and both letters do the same.
  await toggle.click()
  await panel.waitFor({ state: 'hidden' })
  await unchanged(before)
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  await page.keyboard.press('n')
  await panel.waitFor()
  await unchanged(before)
  assert.equal(await search.inputValue(), 'water')
  assert.equal(await area.evaluate((a) => a.scrollTop), scrolled)
  assert.equal((await panel.boundingBox()).x, moved.x)
  await toggle.focus()
  await page.keyboard.press('y')
  await panel.waitFor({ state: 'hidden' })
  await page.keyboard.press('y')
  await panel.waitFor()
  await search.fill('')
  await toggle.focus()
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  await toggle.click()
  await panel.waitFor()
  await handle.press('Home')
  assert.equal((await panel.boundingBox()).x, initial.x)
  await explorer.open('World')
  const at = await handle.boundingBox()
  await page.mouse.move(at.x + 30, at.y + 10)
  await page.mouse.down()
  // A second touch losing capture must leave the mouse drag intact.
  await handle.dispatchEvent('lostpointercapture', { pointerId: 93, pointerType: 'touch', isPrimary: true })
  await page.mouse.move(210, 245, { steps: 4 })
  await page.mouse.up()
  assert.ok((await panel.boundingBox()).x < 240)
  await page.setViewportSize({ width: 390, height: 800 })
  await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot.querySelector('#explorer').getBoundingClientRect().right <= innerWidth)
  await handle.dblclick()
  assert.equal(await search.isVisible(), false)
  assert.ok((await panel.boundingBox()).height < 90)
  await handle.dblclick()
  assert.equal(await search.isVisible(), true)
  await handle.press('Home')
  await toggle.click()
  await toggle.click()
  // One column has no chosen row, its folders open in place.
  await page.setViewportSize({ width: 1440, height: 900 })
  await el.locator('[role=treeitem][data-id="World"][aria-selected=true]').waitFor()
  await explorer.open('~scene')
  await toggle.click()
  await panel.waitFor({ state: 'hidden' })
  console.log('Explorer drags, docks, clamps to the viewport and keeps its search, folder and scroll')
}
