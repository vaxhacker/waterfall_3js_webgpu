import assert from 'node:assert/strict'
import { contrastRatio } from './desktops.mjs'

/** Run on the theme fixture after the Explorer comparisons. */
export async function checkControlStyles(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(async () => {
    const { updateWindowStyle, preset, palette } = window.model
    document.body.innerHTML = `<main style="width:340px">
      <ab-slider position="0.4" a="Rain" b="Mist"></ab-slider>
      <choice-keys name="View" chosen="River"></choice-keys>
      <star-rating value="3"></star-rating>
      <flow-slider param="flow" value="3" direct></flow-slider>
      <flow-slider param="flow" value="4" direct></flow-slider>
      <gate-steps label="Pattern" field="flow" value="1"></gate-steps>
    </main>`
    const main = document.querySelector('main')
    updateWindowStyle(main.style, { ...preset(0), ...palette('Lagoon'), theme: 'Lagoon' })
    main.querySelector('choice-keys').keys = [{ id: 'River' }, { id: 'Pool' }]
    await Promise.all(Array.from(main.children, el => el.updateComplete))
  })

  const fader = page.locator('ab-slider')
  assert.ok(await fader.evaluate(el => {
    const sheets = el.shadowRoot.adoptedStyleSheets
    const other = document.querySelector('choice-keys').shadowRoot.adoptedStyleSheets
    return new Set(sheets).size === sheets.length && sheets.filter(sheet => other.includes(sheet)).length === 4
  }), 'the two controls reuse the interaction, base, focus and key sheets')
  const a = fader.getByRole('button').first(), b = fader.getByRole('button').last()
  const thumb = fader.getByRole('slider')
  const state = el => {
    const s = getComputedStyle(el)
    return [s.color, s.backgroundColor, s.getPropertyValue('--cap')]
  }
  const tabTo = async el => {
    await page.keyboard.press('Tab')
    assert.ok(await el.evaluate(node => node.matches(':focus-visible')), await el.getAttribute('aria-label'))
    assert.equal(await el.evaluate(node => getComputedStyle(node).outlineStyle), 'none')
  }
  for (const target of [a, thumb, b]) {
    const before = await target.evaluate(state)
    const bounds = await target.boundingBox()
    await tabTo(target)
    assert.notDeepEqual(await target.evaluate(state), before)
    assert.deepEqual(await target.boundingBox(), bounds)
  }
  assert.equal(await thumb.inputValue(), '40')
  await fader.evaluate(el => el.addEventListener('seek', e => { el.dataset.sought = e.detail }, { once: true }))
  await thumb.press('ArrowRight')
  assert.equal(await fader.getAttribute('data-sought'), '0.41')
  await tabTo(b)
  const selected = page.getByRole('button', { name: 'River', exact: true })
  const other = page.getByRole('button', { name: 'Pool', exact: true })
  await tabTo(selected)
  const down = await selected.evaluate(state)
  await tabTo(other)
  assert.notDeepEqual(down, await other.evaluate(state))
  assert.equal(await selected.getAttribute('aria-pressed'), 'true')
  await page.emulateMedia({ forcedColors: 'active' })
  assert.equal(await other.evaluate(el => getComputedStyle(el).outlineStyle), 'solid')
  await page.emulateMedia({ forcedColors: 'none' })
  const rating = page.getByRole('radio', { name: '3 stars' })
  await tabTo(rating)
  assert.equal(await rating.evaluate(el => getComputedStyle(el.nextElementSibling).scale), '1.25')
  await page.emulateMedia({ forcedColors: 'active' })
  assert.equal(await rating.evaluate(el => getComputedStyle(el.parentElement).outlineStyle), 'solid')
  await page.emulateMedia({ forcedColors: 'none' })

  // Check the actual native buttons, including a return to glass that
  // must clear all the previous desktop's tokens.
  const desktops = await page.evaluate(() => window.model.desktopNames)
  for (const theme of [...desktops, 'Lagoon']) {
    const style = await fader.evaluate((el, theme) => {
      const { updateWindowStyle, preset, palette } = window.model
      updateWindowStyle(el.parentElement.style, { ...preset(0), ...palette(theme), theme })
      const button = el.shadowRoot.querySelector('button')
      button.focus()
      const css = getComputedStyle(button)
      const prop = name => css.getPropertyValue(`--desk-${name}`).trim()
      return { family: css.fontFamily, expected: prop('font'), scheme: css.colorScheme,
        ink: css.color, paper: css.backgroundColor, focus: button.matches(':focus-visible') }
    }, theme)
    assert.ok(style.focus, theme)
    assert.ok(contrastRatio(style.ink, style.paper) >= 4.5, `${theme} focused A button`)
    if (theme === 'Lagoon') assert.equal(style.expected, '')
    else assert.equal(style.family.split(',')[0], style.expected.split(',')[0], theme)
    if (theme === 'Windows 95') assert.equal(style.scheme, 'light')
    if (theme === 'macOS Dark') assert.equal(style.scheme, 'dark')
  }

  const sliders = page.locator('flow-slider')
  const dimensions = fields => fields.map(el => {
    const style = getComputedStyle(el.shadowRoot.querySelector('input[type=range]'))
    return ['--track-height', '--thumb-width', '--thumb-height'].map(name => style.getPropertyValue(name).trim())
  })
  await page.locator('main').evaluate(el => {
    el.style.setProperty('--desk-track', '7px')
    el.style.setProperty('--desk-thumb', '15px')
  })
  await sliders.first().evaluate(el => {
    el.style.setProperty('--slider-track-height', '10px')
    el.style.setProperty('--slider-thumb-width', '16px')
    el.style.setProperty('--slider-thumb-height', '14px')
  })
  assert.deepEqual(await sliders.evaluateAll(dimensions), [['10px', '16px', '14px'], ['7px', '15px', '12px']])
  await page.locator('main').evaluate(async main => {
    const surface = document.createElement('panel-surface')
    surface.kind = 'Graphite'
    main.append(surface)
    surface.append(main.querySelector('flow-slider:last-of-type'))
    await surface.updateComplete
  })
  assert.deepEqual(await sliders.evaluateAll(dimensions), [['10px', '16px', '14px'], ['4px', '12px', '12px']])

  const rows = () => page.locator('gate-steps button').evaluateAll(buttons =>
    new Set(buttons.map(button => button.getBoundingClientRect().top)).size)
  assert.equal(await rows(), 2)
  await page.locator('main').evaluate(el => { el.style.width = '720px' })
  assert.equal(await rows(), 1)
  await page.locator('main').evaluate(el => { el.style.width = '240px' })
  assert.equal(await rows(), 4)
}

/** Exercise the frame itself, without rendering sixteen live instruments. */
export async function checkInstrumentWindows(page) {
  const sizes = { treez: [940, 704], frondz: [930, 1000], shroomz: [860, 820], fathomz: [860, 800], mudd: [880, 820],
    toxic: [980, 824], oldgrowth: [924, 1060], openwide: [1060, 900], pelt: [1016, 964] }
  const side = ['flood', 'icicle', 'spheres']
  const flush = [...side, 'puremoods', 'beatdevil', 'wf2080', 'wf33', 'leakypipe']
  for (const [width, height] of [[1600, 1140], [390, 815], [567, 380], [568, 380]]) {
    await page.setViewportSize({ width, height })
    const windows = await page.evaluate(async ids => {
      const main = document.querySelector('main')
      main.replaceChildren()
      const result = {}
      for (const id of ids) {
        const frame = Object.assign(document.createElement('studio-window'), { id, heading: id, className: 'instrument' })
        main.append(frame)
        await frame.updateComplete
        const content = frame.shadowRoot.querySelector('#content')
        const style = getComputedStyle(content)
        const rect = frame.getBoundingClientRect()
        const box = { layout: frame.dataset.layout, width: rect.width, height: rect.height, top: rect.top,
          padding: style.padding, edge: style.borderTopWidth, overflow: style.overflowX }
        frame.folded = true
        await frame.updateComplete
        box.folded = frame.offsetHeight
        frame.folded = false
        await frame.updateComplete
        box.restored = frame.offsetHeight
        result[id] = box
        frame.remove()
      }
      return result
    }, [...Object.keys(sizes), ...flush])
    for (const [id, [w, h]] of Object.entries(sizes)) {
      const frame = windows[id]
      const label = `${id} at ${width}`
      assert.equal(frame.layout, 'illustrated', label)
      assert.equal(frame.width, Math.min(w, width - 16), label)
      assert.equal(frame.height, Math.min(h, height - 16), label)
      assert.equal(frame.padding, '0px', label)
      assert.equal(frame.overflow, 'hidden', label)
      assert.ok(frame.folded > 0 && frame.folded < 60, label)
      assert.equal(frame.restored, frame.height, label)
    }
    for (const id of flush) {
      assert.equal(windows[id].layout, side.includes(id) ? 'side' : 'flush', id)
      assert.equal(windows[id].edge, '0px', id)
      assert.equal(windows[id].padding, '0px', id)
    }
    const phone = width < 568 || (width < 780 && width <= height)
    for (const id of side) {
      assert.equal(windows[id].width, phone ? width - 16 : Math.min(width / 2, 640), id)
      const top = phone ? Math.min(height * .26, Math.max(height * .16, height - 625)) : Math.min(72, Math.max(8, height - 818))
      assert.ok(Math.abs(windows[id].top - top) < 1, id)
    }
  }
}

/** Resize the real illustrated editor with the same events as the grip.
 * A phone viewport would also activate viewport media queries. */
export async function checkNarrowEditor(page, shell, panel) {
  await page.setViewportSize({ width: 1440, height: 900 })
  const resize = detail => shell.evaluate(async (el, detail) => {
    el.dispatchEvent(new CustomEvent('size-window', { detail }))
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    return [el.offsetWidth, el.offsetHeight]
  }, detail)
  const [width, height] = await shell.evaluate(el => [el.offsetWidth, el.offsetHeight])
  const name = await shell.getAttribute('id')
  try {
    assert.deepEqual(await resize({ x: 320 - width, y: 640 - height }), [320, 640], name)
    const overflow = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('.level, flow-slider, program-bar')]
      .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
    assert.deepEqual(overflow, [], name)
    const [collapsed, restored] = await shell.evaluate(async el => {
      el.folded = true
      await el.updateComplete
      const bar = el.offsetHeight
      el.folded = false
      await el.updateComplete
      return [bar, el.offsetHeight]
    })
    assert.ok(collapsed > 0 && collapsed < 60, name)
    assert.equal(restored, 640, name)
  } finally {
    assert.deepEqual(await resize(null), [width, height], name)
  }
}
