import assert from 'node:assert/strict'
import { programBar } from './program-bar.mjs'

const focused = (page) => page.evaluate(() => {
  let node = document.activeElement
  while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
  return node?.getAttribute('aria-label') ?? node?.localName
})

/** The dressed Macros panel: every look, each kind of control, its bar and the picker. */
export async function checkMacroLooks(page) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 860 })
  await page.evaluate(() => {
    const win = document.createElement('studio-window')
    win.id = 'looks'
    win.heading = 'Scene macros'
    win.style.cssText = 'left:20px;top:10px'
    const rack = document.createElement('scene-macros')
    rack.setAttribute('floating', '')
    rack.compactSliders = true
    rack.scene = 'Hidden Sanctuary'
    window.dress = (macroLook, more = {}) => {
      rack.settings = rack.base = { ...window.model.preset(window.model.presets.findIndex((p) => p.name === rack.scene)), macroLook, ...more }
      return rack.updateComplete
    }
    window.patches = []
    rack.addEventListener('tune', ({ detail }) => {
      window.patches.push(detail)
      rack.settings = rack.base = window.model.applyPatch(rack.base, detail)
    })
    // What the app would hear once the panel is done with a key.
    window.escaped = 0
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented) ++window.escaped })
    dress(undefined)
    win.append(rack)
    document.body.append(win)
  })
  const rack = page.locator('#looks scene-macros')
  try {
    await everyLook(page, rack)
    await comeBack(rack)
    await dialFaces(rack)
    await everyControl(page, rack)
    // Buttons fade into another theme's colours, and are read at rest.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await everyTheme(page, rack)
    await page.emulateMedia({ reducedMotion: null })
    await bar(page, rack)
    await touring(page, rack)
    await recall(page, rack)
    await picker(page, rack)
    await narrow(page, rack)
    await short(page, rack)
  } finally {
    await page.emulateMedia({ forcedColors: null, reducedMotion: null })
    await page.locator('#looks').evaluate((el) => el.remove())
    await page.setViewportSize(previous)
  }
  console.log('Macro looks, drawn controls, the program bar and the look picker passed')
}

/** A picture is there again after another look, at the same size. */
async function comeBack(rack) {
  const blank = await rack.evaluate(async (panel) => {
    const out = [], look = (name) => window.model.schemes.find((scheme) => scheme.name === name)
    const inked = () => {
      const canvas = panel.shadowRoot.querySelector('panel-surface').shadowRoot.querySelector('canvas')
      return !!canvas?.width && canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((byte) => byte)
    }
    for (const between of ['Graphite', 'Plain', 'Tropical']) for (const name of ['Space', between, 'Space']) {
      await dress(look(name))
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      if (name === 'Space' && !inked()) out.push(`Space around ${between}`)
    }
    return out
  })
  assert.deepEqual(blank, [])
}

/** Losing the canvas used to leave just the scale and pointer until a dial turned. */
async function dialFaces(rack) {
  const result = await rack.evaluate(async (panel) => {
    const { scene } = panel
    panel.scene = 'The Bell in the Leaf'
    await dress(undefined)
    const sliders = [...panel.shadowRoot.querySelectorAll('flow-slider')]
    await Promise.all(sliders.map((slider) => slider.updateComplete))
    const faces = sliders.map((slider) => slider.shadowRoot.querySelector('control-face'))
    const canvas = (face) => face.shadowRoot.querySelector('canvas')
    const solid = (face) => {
      const c = canvas(face), half = Math.floor(c.width / 2)
      return c.getContext('2d').getImageData(half, half, 1, 1).data[3] === 255
    }
    await Promise.all(faces.map((face) => face.updateComplete))
    for (const face of faces) {
      const c = canvas(face)
      c.getContext('2d').clearRect(0, 0, c.width, c.height)
      c.dispatchEvent(new Event('contextlost'))
    }
    const covered = faces.filter((face) => {
      const cap = getComputedStyle(face, '::before')
      return !solid(face) && cap.content !== 'none' && cap.backgroundImage !== 'none'
    }).length
    for (const face of faces) canvas(face).dispatchEvent(new Event('contextrestored'))
    await Promise.all(faces.map((face) => face.updateComplete))
    const restored = faces.filter(solid).length
    const [face] = faces, { kind } = face
    face.kind = 'Slider'
    await face.updateComplete
    face.kind = kind
    await face.updateComplete
    const replaced = solid(face)
    panel.scene = scene
    await dress(undefined)
    return { covered, restored, replaced }
  })
  assert.deepEqual(result, { covered: 12, restored: 12, replaced: true })
}

async function everyLook(page, rack) {
  const { faults, painted } = await rack.evaluate(async (panel) => {
    const out = [], painted = {}, { schemes, macros } = window.model
    const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const light = (css) => {
      paint.fillStyle = css
      paint.fillRect(0, 0, 1, 1)
      const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((byte) => byte / 255)
        .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
    }
    const contrast = (a, b) => Math.max(light(a) / light(b), light(b) / light(a))
    const settled = async (sliders) => {
      await Promise.all(sliders.map((slider) => slider.updateComplete))
      await new Promise(requestAnimationFrame)
    }
    const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5
    const win = panel.closest('studio-window'), body = win.shadowRoot.querySelector('#content')
    const picker = panel.shadowRoot.querySelector('macro-look-picker'), draw = picker.performUpdate
    // The least contrast of the panel's own print against the very pixels of a
    // picture behind it: names, the LFO and assignment buttons and the marks.
    const overPicture = (surface, sliders, ink) => {
      const canvas = surface.shadowRoot.querySelector('canvas')
      if (!canvas) return
      const context = canvas.getContext('2d'), edge = surface.getBoundingClientRect(), dense = canvas.width / edge.width
      const boxes = sliders.flatMap((slider) => [
        ...slider.lastElementChild ? [slider.lastElementChild] : [], ...slider.shadowRoot.querySelectorAll('.row > label > span, .row > .map'),
      ]).map((node) => node.getBoundingClientRect()).filter((box) => box.width > 2)
      const shade = light(ink), known = new Map()
      let least = 22
      for (const box of boxes) {
        const { data } = context.getImageData(Math.floor((box.left - edge.left) * dense), Math.floor((box.top - edge.top) * dense),
          Math.ceil(box.width * dense), Math.ceil(box.height * dense))
        for (let i = 0; i < data.length; i += 4) {
          const key = data[i] << 16 | data[i + 1] << 8 | data[i + 2]
          if (!known.has(key)) known.set(key, light(`rgb(${data[i]} ${data[i + 1]} ${data[i + 2]})`))
          const ground = known.get(key)
          least = Math.min(least, Math.max(shade / ground, ground / shade))
        }
      }
      return least
    }
    // Every wallpaper hangs in the window that all other panels have.
    const frame = () => ['.glass', 'header', 'h2', 'button.square', '#content'].map((part) => {
      const { font, color, background, border, borderRadius, boxShadow } = getComputedStyle(win.shadowRoot.querySelector(part))
      return JSON.stringify([part, font, color, background, border, borderRadius, boxShadow])
    }).join()
    await dress(schemes.at(-1))
    const ordinary = frame()
    let drawn = 0
    picker.performUpdate = function () { ++drawn; return draw.call(this) }
    for (const scheme of schemes) for (const label of new Set([scheme.label, 'Masking tape'])) {
      const { wallpaper, control } = scheme, look = { wallpaper, control, label }, name = `${scheme.name}, ${label}`
      await dress(look)
      const root = panel.shadowRoot, sliders = [...root.querySelectorAll('flow-slider')], slots = macros(panel.base)
      await settled(sliders)
      if (sliders.length !== slots.filter((slot) => slot.targets.length).length) out.push(`${name}: ${sliders.length} controls`)
      const surface = root.querySelector('panel-surface')
      if (surface.kind !== wallpaper) out.push(`${name}: on ${surface.kind}`)
      if (frame() !== ordinary) out.push(`${name}: the window has a frame of its own`)
      if (label === 'Plain') {
        if (sliders.some((slider) => slider.hasAttribute('dressed'))) out.push('Plain is dressed')
        continue
      }
      const inked = (canvas) => canvas?.width && canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((byte) => byte)
      for (const [i, slider] of sliders.entries()) {
        const inside = slider.shadowRoot, input = inside.querySelector('input[type=range]')
        // The drawing is only a picture. The words and the range stay.
        if (input.labels[0]?.querySelector('span').textContent !== slots[i].label) out.push(`${name}: control ${i} lost its name`)
        if (control !== 'Slider' && !inked(inside.querySelector('control-face')?.shadowRoot.querySelector('canvas'))) out.push(`${name}: control ${i} is not drawn`)
        if (label === 'Masking tape' && !inked(inside.querySelector('tape-label[aria-hidden=true]')?.shadowRoot.querySelector('canvas'))) out.push(`${name}: strip ${i} is not drawn`)
      }
      if (wallpaper !== 'Plain') {
        const style = getComputedStyle(surface), stops = (key) => style.getPropertyValue(key).match(/#[\da-f]{3,8}\b/gi) ?? []
        const wall = stops('--panel-plate').length ? stops('--panel-plate') : stops('--panel-wall')
        const bar = stops('--panel-bar').length ? stops('--panel-bar') : wall
        for (const [ink, ground, least] of [['ink', wall, 4.5], ['mark', wall, 4.5], ['bar-ink', bar, 4.5],
          ['key-ink', stops('--panel-key'), 4.5], ['slot-ink', stops('--panel-slot'), 7], ['lamp', stops('--panel-slot'), 4.5]]) {
          const ratio = Math.min(...ground.map((stop) => contrast(style.getPropertyValue(`--panel-${ink}`), stop)))
          if (!(ratio >= least && ratio < 22)) out.push(`${name}: ${ink} is ${ratio.toFixed(1)}:1`)
        }
      }
      for (const width of [320, 560]) {
        win.style.setProperty('--window-width', `${width}px`)
        await settled(sliders)
        if (body.scrollWidth > body.clientWidth + 1) out.push(`${name}: wider than its ${width}px window`)
        if (wallpaper !== 'Plain') {
          const canvas = surface.shadowRoot.querySelector('canvas')
          if (canvas && Math.abs(canvas.width / canvas.height - surface.clientWidth / surface.clientHeight) > 0.01) out.push(`${name}: the picture is stretched at ${width}px`)
          const least = overPicture(surface, sliders, getComputedStyle(surface).getPropertyValue('--panel-ink'))
          if (least < 4.5) out.push(`${name}: the picture leaves ${least.toFixed(2)}:1 at ${width}px`)
          if (least) painted[scheme.name] = Math.min(painted[scheme.name] ?? 22, least)
          // The panel runs to the edges of the window and no further.
          const edge = surface.getBoundingClientRect(), frame = body.getBoundingClientRect()
          if (Math.abs(edge.left - frame.left) > 1.5 || Math.abs(edge.width - body.clientWidth) > 3) out.push(`${name}: leaves a gap beside the panel at ${width}px`)
        }
      }
      // The buttons of a macro are as large as in every other window.
      const [map, edit] = [sliders[0].shadowRoot.querySelector('.map'), sliders[0].lastElementChild].map((node) => node.getBoundingClientRect())
      if ([map.width, map.height, edit.width, edit.height].some((size) => size < 26)) out.push(`${name}: small buttons`)
      if (control !== 'Slider' && !getComputedStyle(sliders[0].shadowRoot.querySelector('input[type=range]')).cursor.endsWith('ns-resize')) out.push(`${name}: another pointer than a dial's`)
      // With its sources always showing, a control and its number stay clear of them.
      win.style.setProperty('--window-width', '320px')
      panel.compactSliders = false
      await panel.updateComplete
      await settled(sliders)
      if (body.scrollWidth > body.clientWidth + 1) out.push(`${name}: the sources stick out`)
      for (const [i, slider] of sliders.entries()) {
        const inside = slider.shadowRoot, sources = [...inside.querySelectorAll('.channels button')].map((button) => button.getBoundingClientRect())
        const face = (inside.querySelector('control-face') ?? inside.querySelector('input[type=range]')).getBoundingClientRect()
        const number = inside.querySelector('precise-value').getBoundingClientRect()
        if (sources.length !== 5) out.push(`${name}: control ${i} has ${sources.length} sources`)
        if (sources.some((box) => !apart(box, face) || !apart(box, number))) out.push(`${name}: a source covers control ${i}`)
      }
      panel.compactSliders = true
      win.style.removeProperty('--window-width')
      await panel.updateComplete
      // A moving control redraws neither its label, the panel nor the picker.
      const seen = new MutationObserver(() => {})
      for (const node of [surface, ...sliders.map((s) => s.shadowRoot.querySelector('tape-label'))])
        if (node) seen.observe(node.shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true })
      await picker.updateComplete
      drawn = 0
      const face = sliders[0].shadowRoot.querySelector('control-face') ?? sliders[0].shadowRoot.querySelector('input'), { x } = face.getBoundingClientRect()
      await dress(look, { macro1: 100 })
      await settled(sliders)
      await picker.updateComplete
      if (seen.takeRecords().length || drawn) out.push(`${name}: redrawn by a moving fader`)
      if (control !== 'Slider' && face.at !== 1) out.push(`${name}: does not follow its value`)
      if (Math.abs(face.getBoundingClientRect().x - x) > 0.5) out.push(`${name}: shifts as its number grows`)
    }
    // Another scene fills its panel in steps. The picture waits for the last one.
    const { scene } = panel, surface = panel.shadowRoot.querySelector('panel-surface')
    for (const [name, kind] of [['Periapsis', 'Space'], ['Caldera', 'Lava'], ['Midnight Spillway', 'Neon']]) {
      panel.scene = name
      await dress(undefined)
      await settled([...panel.shadowRoot.querySelectorAll('flow-slider')])
      const canvas = surface.shadowRoot.querySelector('canvas')
      if (surface.kind !== kind) out.push(`${name} wears ${surface.kind}`)
      if (Math.abs(canvas.width / canvas.height - surface.clientWidth / surface.clientHeight) > 0.01) out.push(`${name}: the picture is stretched`)
    }
    panel.scene = scene
    await dress(undefined)
    delete picker.performUpdate
    return { faults: out, painted }
  })
  assert.deepEqual(faults, [])
  assert.equal(Object.keys(painted).length, 6)
  console.log('Least contrast on the painted pixels:', Object.entries(painted).map(([name, least]) => `${name} ${least.toFixed(2)}`).join(', '))
}

async function everyControl(page, rack) {
  const value = () => rack.evaluate((panel) => panel.base.macro2)
  const slider = rack.getByRole('slider', { name: 'Shred', exact: true })
  const popups = new Set()
  for (const [wallpaper, control, dressed] of [
    ['Graphite', 'Light ring', 'knob'], ['Champagne', 'Machined knob', 'knob'], ['Crimson', 'Gloss knob', 'knob'],
    ['Graphite', 'Slider', 'slider'], ['Plain', 'Light ring', 'knob'], ['Plain', 'Slider', 'name'],
  ]) {
    const name = `${control} on ${wallpaper}`, turns = dressed === 'knob'
    await rack.evaluate((_, look) => dress(look), { wallpaper, control, label: 'Masking tape' })
    const host = rack.locator('flow-slider').nth(1)
    assert.equal(await host.getAttribute('dressed'), dressed)
    const box = await slider.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    // A press on the control picks it up where it is.
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.ok(Math.abs(await value() - 50) < 1.5, name)
    await page.mouse.move(turns ? x : x + 40, turns ? y - 25 : y, { steps: 4 })
    await page.mouse.up()
    const moved = await value()
    assert.ok(moved > 60, `${name} moved to ${moved}`)
    await slider.press('Home')
    assert.equal(await value(), 0)
    await slider.press('ArrowRight')
    assert.equal(await value(), 0.1)
    await slider.press('End')
    assert.equal(await value(), 100)
    if (turns) {
      // The wheel turns a knob only while it has the focus.
      await page.mouse.wheel(0, 200)
      await page.waitForFunction(() => window.patches.at(-1).macro2 === 96)
      await slider.evaluate((input) => input.blur())
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(40)
      assert.equal(await value(), 96)
    }
    await slider.dblclick()
    assert.equal(await value(), 50, `A double press centers the ${name}`)
    const before = await slider.boundingBox()
    await host.locator('precise-value').click()
    const field = host.locator('precise-value input')
    await field.fill('99.95')
    assert.ok(await field.evaluate((input) => input.scrollWidth <= input.clientWidth + 1), `${name} cuts off the number being typed`)
    assert.deepEqual(await slider.boundingBox(), before, `${name} moves while its number is typed`)
    const typed = await field.boundingBox()
    assert.ok(typed.x >= before.x + before.width || typed.y >= before.y + before.height || typed.y + typed.height <= before.y + 1,
      `The number being typed covers the ${name}`)
    await field.fill('37.5')
    await field.press('Enter')
    assert.equal(await value(), 37.5)
    assert.equal(await slider.getAttribute('aria-valuetext'), '37.5%')
    // The mapping popup is the ordinary one on every panel.
    const map = host.locator('.row > .map')
    if (await map.getAttribute('aria-expanded') !== 'true') await map.click()
    await host.locator('[data-bit="1"]').press('ArrowDown')
    await host.locator('.amount').waitFor()
    popups.add(await host.evaluate(async (node) => {
      await node.updateComplete
      const box = node.shadowRoot.querySelector('.amount')
      const look = [box, box.querySelector('.row strong'), box.querySelector('.link-toggle'), box.querySelector('route-amount')].map((part) => {
        const { color, backgroundColor, borderColor, borderRadius, fontFamily } = getComputedStyle(part)
        return [color, backgroundColor, borderColor, borderRadius, fontFamily].join(' ')
      }).join('\n')
      node.closeAmount()
      return look
    }))
    await map.click()
    // The editor opens under the row, on a surface of its own.
    await rack.getByRole('button', { name: /Edit macro 2 ·/ }).click()
    await rack.getByRole('button', { name: 'Done' }).press('Enter')
    assert.equal(await focused(page), 'Edit macro 2 · Shred')
  }
  assert.equal(popups.size, 1, [...popups].join('\n\n'))
  // A forced palette hides the drawings and brings back the words and the slider.
  await page.emulateMedia({ forcedColors: 'active' })
  await rack.evaluate(() => dress({ wallpaper: 'Crimson', control: 'Gloss knob', label: 'Masking tape' }))
  const plain = await rack.locator('flow-slider').nth(1).evaluate((host) => {
    const root = host.shadowRoot, name = root.querySelector('label > span').getBoundingClientRect()
    const input = root.querySelector('input[type=range]'), shown = (node) => getComputedStyle(node).display !== 'none'
    return [getComputedStyle(input).opacity, input.clientWidth > 200, name.width > 20 && name.height < 24,
      shown(root.querySelector('tape-label')), shown(root.querySelector('control-face').shadowRoot.querySelector('canvas'))]
  })
  assert.deepEqual(plain, ['1', true, true, false, false])
  await page.emulateMedia({ forcedColors: null })
}

/** What opens from a panel is the app's own list, menu and window on every desktop
 * theme, and what stands on the panel can be read on every one. */
async function everyTheme(page, rack) {
  const faults = await rack.evaluate(async (panel) => {
    const out = [], { palette, updateWindowStyle, macros } = window.model, win = panel.closest('studio-window')
    const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const pixel = (css) => {
      paint.clearRect(0, 0, 1, 1)
      paint.fillStyle = css
      paint.fillRect(0, 0, 1, 1)
      return [...paint.getImageData(0, 0, 1, 1).data]
    }
    const light = (rgb) => {
      const [r, g, b] = rgb.map((byte) => byte / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
    }
    // The solid colours behind a node: a fill, the stops of a gradient or the
    // pixels of a picture. A window's paper may let a trace of the scene through.
    // Clear glass has none of these, and the page behind it stands for the scene.
    const grounds = (node) => {
      const box = node.getBoundingClientRect()
      for (let at = node; at && at !== document.body; at = at.assignedSlot ?? at.parentElement ?? at.getRootNode().host) {
        const { backgroundImage, backgroundColor } = getComputedStyle(at)
        const picture = at.localName === 'panel-surface' && at.shadowRoot.querySelector('canvas')
        if (picture) {
          const edge = at.getBoundingClientRect(), dense = picture.width / edge.width, shades = new Set()
          const { data } = picture.getContext('2d').getImageData(Math.floor((box.left - edge.left) * dense), Math.floor((box.top - edge.top) * dense),
            Math.ceil(box.width * dense), Math.ceil(box.height * dense))
          for (let i = 0; i < data.length; i += 4) shades.add(data[i] << 16 | data[i + 1] << 8 | data[i + 2])
          return [...shades].map((shade) => [shade >> 16, shade >> 8 & 255, shade & 255])
        }
        const solid = [...backgroundImage.match(/(?:rgba?|hsla?|color)\([^()]*\)/g) ?? [], backgroundColor].map(pixel).filter((colour) => colour[3] > 229)
        if (solid.length) return solid.map((colour) => colour.slice(0, 3))
      }
      return []
    }
    const read = (name, node) => {
      const ink = light(pixel(getComputedStyle(node).color).slice(0, 3))
      const least = Math.min(22, ...grounds(node).map(light).map((ground) => Math.max(ink / ground, ground / ink)))
      if (least < 4.5) out.push(`${name} is ${least.toFixed(1)}:1`)
    }
    const face = (node, pseudo) => {
      const { color, backgroundColor, backgroundImage, border, borderRadius, boxShadow, fontFamily, fontSize, fontWeight } = getComputedStyle(node, pseudo)
      return [color, backgroundColor, backgroundImage, border, borderRadius, boxShadow, fontFamily, fontSize, fontWeight].join(' | ')
    }
    const same = (name, one, other) => { if (one !== other) out.push(`${name}\n  ${one}\n  ${other}`) }
    // An ordinary window with an ordinary list and menu in it, to compare with.
    const ordinary = document.createElement('studio-window'), list = document.createElement('face-picker'), menu = document.createElement('action-menu')
    ordinary.id = 'plain-looks'
    ordinary.heading = 'Panel look'
    ordinary.subtitle = 'Automatic'
    ordinary.style.cssText = 'left:20px;top:10px'
    list.label = menu.label = 'Ordinary'
    list.options = [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }]
    list.value = 'one'
    menu.actions = [{ id: 'one', label: 'One', detail: 'First' }]
    ordinary.append(list, menu)
    document.body.append(ordinary)
    await Promise.all([ordinary.updateComplete, list.updateComplete, menu.updateComplete])
    const parts = async (list, menu) => {
      list.show()
      await list.updateComplete
      const option = (selected) => list.shadowRoot.querySelector(`[role=option][aria-selected=${selected}]`)
      const { color, fontFamily, borderRadius } = getComputedStyle(option(false)), chosen = getComputedStyle(option(true))
      const looks = { list: face(list.shadowRoot.querySelector('#picker')), options: [color, fontFamily, borderRadius, chosen.color, chosen.fontWeight].join(' | ') }
      list.dismiss()
      await menu.show()
      looks.menu = face(menu.shadowRoot.querySelector('#menu'))
      looks.row = face(menu.shadowRoot.querySelector('[role=menuitem]'))
      menu.close()
      return looks
    }
    const frame = (glass, theme) => {
      const header = glass.querySelector('header'), close = header.querySelector('[aria-label^="Close "]'), title = header.querySelector('.handle')
      // Clear glass has a backing in the picker, as in the Apps list. Paper has the
      // same colour in both, though a window may let a trace of the scene through.
      const { backgroundColor } = getComputedStyle(glass), paper = backgroundColor.match(/[\d.]+/g).slice(0, 3).join()
      return { window: face(glass).replace(backgroundColor, ''), ...theme === 'Glass' ? {} : { paper }, 'title bar': face(header), title: face(title), 'title bar height': header.offsetHeight,
        close: face(close), gadget: face(close, '::before'), 'close size': [close.offsetWidth, close.offsetHeight].join() }
    }
    const picker = panel.shadowRoot.querySelector('macro-look-picker')
    const slots = macros(panel.base), empty = slots.length - 1
    const macroMap = slots.map((slot, i) => i === empty ? { ...slot, targets: [] } : slot)
    const walls = ['Graphite', 'Champagne', 'Crimson', 'Tropical', 'Space', 'Ice', 'Lava', 'Ruins', 'Neon', 'Plain']
    for (const theme of ['Glass', 'Windows 95', 'Atari ST', 'Amiga Workbench', 'Mac OS X Aqua', 'DOS ASCII']) {
      const worn = theme === 'Glass' ? {} : { ...palette(theme), theme }
      for (const el of [win, ordinary]) updateWindowStyle(el.style, { ...panel.base, ...worn })
      const reference = { ...await parts(list, menu), ...frame(ordinary.shadowRoot.querySelector('.glass'), theme) }
      for (const wallpaper of walls) for (const control of ['Light ring', 'Slider']) {
        const name = `${theme}, ${control} on ${wallpaper}`
        await dress({ wallpaper, control, label: 'Print' }, { ...worn, macroMap })
        // A picture is painted at the end of the frame that lays the panel out.
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        const root = panel.shadowRoot, bar = root.querySelector('macro-preset-picker').shadowRoot.querySelector('program-bar').shadowRoot
        const own = await parts(bar.querySelector('face-picker'), bar.querySelector('action-menu'))
        // Letters on the keys, the name in the display and an empty slot.
        for (const key of [...bar.querySelectorAll('.key'), bar.querySelector('action-menu').shadowRoot.querySelector('.key'),
          bar.querySelector('face-picker').shadowRoot.querySelector('button')]) read(`${name}: ${key.getAttribute('aria-label')}`, key)
        read(`${name}: the empty slot`, root.querySelector('.assign strong'))
        // A number that is being typed, before it is selected.
        const value = root.querySelector('flow-slider').shadowRoot.querySelector('precise-value')
        await value.edit()
        read(`${name}: a typed number`, value.shadowRoot.querySelector('input'))
        value.editing = false
        // The editor with an open assignment.
        root.querySelector('.pin').click()
        await panel.updateComplete
        const editor = root.querySelector('section'), assignment = editor.querySelector('macro-assignment')
        await assignment.updateComplete
        assignment.shadowRoot.querySelector('details').open = true
        for (const node of [...editor.querySelectorAll('label, input, .done'), ...assignment.shadowRoot.querySelectorAll('output, small, input, select, footer button')])
          read(`${name}: ${node.localName} “${node.textContent.trim().slice(0, 12)}” in the editor`, node)
        root.querySelector('.pin').click()
        await panel.updateComplete
        if (control === 'Slider') {
          picker.show(bar.querySelector('action-menu').key)
          await picker.updateComplete
          Object.assign(own, frame(picker.shadowRoot.querySelector('#sheet'), theme))
          picker.shadowRoot.querySelector('#sheet').hidePopover()
        }
        for (const part of Object.keys(own)) same(`${name}: the ${part} is not the ordinary one`, own[part], reference[part])
      }
    }
    ordinary.remove()
    updateWindowStyle(win.style, window.model.preset(0))
    win.removeAttribute('style')
    win.style.cssText = 'left:20px;top:10px'
    await dress(undefined)
    return out
  })
  assert.deepEqual(faults, [])
}

/** One row holds the name, the keys that step it and a menu for the rest. */
async function bar(page, rack) {
  await rack.evaluate(() => dress(undefined))
  const presets = programBar(rack, 'Macro preset')
  const shape = () => rack.evaluate((panel) => {
    const { height } = panel.shadowRoot.querySelector('macro-preset-picker').getBoundingClientRect()
    return [height, panel.shadowRoot.querySelector('flow-slider').getBoundingClientRect().top]
  })
  const calm = await shape()
  // The menu takes the keyboard, and Escape in it never reaches the window.
  await presets.menu.press('Enter')
  await presets.row('Look…').waitFor()
  const names = await rack.getByRole('menuitem').evaluateAll((rows) => rows.map((row) => row.getAttribute('aria-label')))
  assert.deepEqual(names, ['Save preset as…', 'Store setup', 'Look…'])
  assert.equal(await focused(page), names[0])
  await page.keyboard.press('ArrowUp')
  assert.equal(await focused(page), 'Look…')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('s')
  assert.equal(await focused(page), names[1])
  await page.keyboard.press('Escape')
  assert.equal(await focused(page), 'Macro preset menu')
  assert.equal(await presets.menu.getAttribute('aria-expanded'), 'false')
  assert.equal(await page.evaluate(() => window.escaped), 0)
  // Focus can return to the opener while the menu is still visible.
  // Escape should close only that menu, leaving the Macros window in place.
  await presets.menu.click()
  await presets.row('Look…').waitFor()
  await presets.menu.press('Escape')
  assert.equal(await presets.menu.getAttribute('aria-expanded'), 'false')
  assert.equal(await focused(page), 'Macro preset menu')
  assert.equal(await page.evaluate(() => window.escaped), 0, 'Escape on the open menu button reached the app')
  await presets.menu.click()
  await presets.menu.click()
  assert.equal(await presets.row('Look…').count(), 0, 'A second press closes the menu')
  // Naming and messages happen in the display and push nothing down.
  await presets.pick('Save preset as…')
  await presets.field.waitFor()
  assert.equal(await focused(page), 'Macro preset name')
  assert.deepEqual(await shape(), calm)
  await page.keyboard.press('Escape')
  assert.equal(await focused(page), 'Macro preset')
  await presets.pick('Store setup')
  assert.match(await presets.notice.innerText(), /Setup stored/)
  assert.deepEqual(await shape(), calm)
  assert.ok(await presets.offers('Recall setup'))
  await page.evaluate(() => {
    localStorage.removeItem('cascade.macros.v1.Hidden Sanctuary')
    window.dispatchEvent(new StorageEvent('storage'))
  })
  // Tours start and stop under Tours, not here.
  assert.ok(!await presets.offers('Play tour'))
  // Two arrows, the name and the menu are all there is above the controls.
  const keys = () => rack.locator('macro-preset-picker').getByRole('button').evaluateAll((all) => all.map((key) => key.getAttribute('aria-label')))
  assert.deepEqual(await keys(), ['Previous macro preset', 'Next macro preset', 'Macro preset menu'])
}

/** A tour shows its own name until a preset is chosen, and the keys go on from there. */
async function touring(page, rack) {
  await rack.evaluate(() => dress(undefined))
  const presets = programBar(rack, 'Macro preset')
  const play = (tourName) => rack.evaluate((panel, name) => { panel.tourName = name; return panel.updateComplete }, tourName)
  const key = (name) => rack.getByRole('button', { name: `${name} macro preset`, exact: true })
  const shown = async () => (await presets.list.innerText()).split('\n')[0].trim()
  await presets.list.click()
  const names = await presets.rows.evaluateAll((rows) => rows.map((row) => row.getAttribute('aria-label')))
  await presets.list.press('Escape')
  await play('My own tour')
  assert.equal(await shown(), 'My own tour')
  for (const name of names.slice(0, 3)) {
    await key('Next').click()
    assert.equal(await shown(), name)
  }
  await key('Previous').click()
  assert.equal(await shown(), names[1])
  await presets.load(names[4])
  assert.equal(await shown(), names[4])
  // The next tour starts with its name again, and the keys at either end.
  await play(undefined)
  assert.equal(await shown(), names[4])
  await play('Another tour')
  assert.equal(await shown(), 'Another tour')
  await key('Previous').click()
  assert.equal(await shown(), names.at(-1))
  await play(undefined)
}

/** Automatic is a look like any other, and a stored setup brings it back. */
async function recall(page, rack) {
  const presets = programBar(rack, 'Macro preset')
  const look = () => rack.evaluate((panel) => panel.base.macroLook?.wallpaper ?? 'Automatic')
  const crimson = { wallpaper: 'Crimson', control: 'Gloss knob', label: 'Print' }
  const wear = (macroLook) => rack.evaluate((panel, macroLook) => {
    panel.dispatchEvent(new CustomEvent('tune', { detail: { macroLook: macroLook ?? undefined } }))
    return panel.updateComplete
  }, macroLook)
  for (const [first, then, name] of [[null, crimson, 'Automatic'], [crimson, null, 'Crimson']]) {
    await wear(first)
    await presets.pick('Store setup')
    await wear(then)
    await presets.pick('Recall setup')
    assert.equal(await look(), name)
  }
  await page.evaluate(() => {
    localStorage.removeItem('cascade.macros.v1.Hidden Sanctuary')
    window.dispatchEvent(new StorageEvent('storage'))
  })
}

/** In a short window the editor comes into view, and the menu goes with its key. */
async function short(page, rack) {
  const presets = programBar(rack, 'Macro preset')
  for (const height of [600, 480]) {
    await page.setViewportSize({ width: 1200, height })
    for (const wallpaper of ['Graphite', 'Plain']) {
      await rack.evaluate((_, look) => dress(look), { wallpaper, control: wallpaper === 'Plain' ? 'Slider' : 'Light ring', label: 'Print' })
      const last = rack.locator('button:is(.pin, .assign)').last()
      await last.click()
      const [seen, whole] = await rack.evaluate(async (panel) => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        const editor = panel.shadowRoot.querySelector('section').getBoundingClientRect()
        const view = panel.closest('studio-window').shadowRoot.querySelector('#content').getBoundingClientRect()
        return [Math.min(editor.bottom, view.bottom) - Math.max(editor.top, view.top), Math.min(editor.height, view.height)]
      })
      assert.ok(seen > whole - 3, `${Math.round(seen)} of ${Math.round(whole)} px of the editor on ${wallpaper} show at a height of ${height}`)
      await last.click()
    }
  }
  const scroll = (top) => rack.evaluate(async (panel, top) => {
    const content = panel.closest('studio-window').shadowRoot.querySelector('#content')
    content.scrollTop = top
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return content.scrollTop
  }, top)
  // This one is taller than the window. Plain is not, and would never scroll.
  await rack.evaluate(() => dress({ wallpaper: 'Graphite', control: 'Light ring', label: 'Print' }))
  await scroll(0)
  await presets.menu.click()
  await presets.row('Look…').waitFor()
  await scroll(0)
  assert.equal(await presets.menu.getAttribute('aria-expanded'), 'true')
  const below = () => rack.evaluate(async (panel) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const menu = panel.shadowRoot.querySelector('macro-preset-picker').shadowRoot.querySelector('program-bar').shadowRoot.querySelector('action-menu').shadowRoot
    const key = menu.querySelector('.key').getBoundingClientRect(), box = menu.querySelector('#menu').getBoundingClientRect()
    return Math.round(box.top - key.bottom) === 5 && box.left >= 0 && box.right <= innerWidth && box.height > 60
  })
  assert.equal(await scroll(8), 8)
  assert.ok(await below(), 'The menu stays behind when the panel scrolls a little')
  assert.ok(await scroll(60) > 50)
  assert.equal(await presets.menu.getAttribute('aria-expanded'), 'false', 'The menu stays behind when the panel scrolls')
  await scroll(0)
  // A phone can report its new size after the menu has been opened.
  await presets.menu.click()
  await presets.row('Look…').waitFor()
  await page.setViewportSize({ width: 390, height: 780 })
  assert.ok(await below(), 'A new size of the screen shuts the menu or leaves it behind')
  await presets.row('Look…').press('Escape')
  assert.equal(await presets.menu.getAttribute('aria-expanded'), 'false')
}

/** The samples fill the sheet, however much room there is for it. */
async function narrow(page, rack) {
  const sheet = page.getByRole('dialog', { name: 'Look of this panel' }), presets = programBar(rack, 'Macro preset')
  for (const width of [960, 600, 430, 320]) {
    await page.setViewportSize({ width, height: 860 })
    await presets.pick('Look…')
    await sheet.getByRole('option').first().waitFor()
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const [columns, spare, inside] = await sheet.evaluate((node) => {
      const grid = node.querySelector('.grid'), edge = grid.getBoundingClientRect(), frame = node.getBoundingClientRect()
      const tiles = [...grid.children], row = tiles.filter((tile) => tile.offsetTop === tiles[0].offsetTop)
      const last = row.at(-1).querySelector('look-sample').getBoundingClientRect()
      return [row.length, edge.left + grid.clientWidth - last.right, frame.left >= 0 && frame.right <= innerWidth && frame.bottom <= innerHeight]
    })
    assert.ok(columns >= 2 && spare > 8 && spare < 20, `${columns} samples in a row leave ${spare}px at ${width}px`)
    assert.ok(inside, `The sheet leaves the ${width}px screen`)
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'hidden' })
    // The bar stays one row, and on a phone everything in it is easy to press.
    const [rows, least] = await rack.evaluate((panel) => {
      const all = [], walk = (root) => root.querySelectorAll('*').forEach((node) => {
        if (node.localName === 'button' && node.getClientRects().length) all.push(node.getBoundingClientRect())
        if (node.shadowRoot) walk(node.shadowRoot)
      })
      walk(panel.shadowRoot.querySelector('macro-preset-picker').shadowRoot)
      return [new Set(all.map((box) => Math.round(box.top))).size, Math.min(...all.flatMap((box) => [box.width, box.height]))]
    })
    assert.equal(rows, 1, `The bar breaks at ${width}px`)
    assert.ok(least >= (width <= 600 ? 44 : 28), `A key of the bar is ${least}px at ${width}px`)
  }
}

async function picker(page, rack) {
  await rack.evaluate(() => {
    window.patches.length = 0
    window.escaped = 0
    return dress(undefined)
  })
  const look = () => rack.evaluate((panel) => panel.base.macroLook ?? null)
  const presets = programBar(rack, 'Macro preset')
  const sheet = page.getByRole('dialog', { name: 'Look of this panel' })
  const tiles = sheet.getByRole('listbox', { name: 'Looks' }).getByRole('option')
  const open = async () => {
    await presets.menu.press('Enter')
    await presets.row('Look…').press('Enter')
    await page.waitForFunction(() => {
      let node = document.activeElement
      while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
      return node?.getAttribute('role') === 'option'
    })
  }
  await open()
  assert.match(await focused(page), /^Automatic · /)
  assert.equal(await tiles.count(), await page.evaluate(() => window.model.schemes.length + 1))
  assert.equal(await tiles.first().getAttribute('aria-selected'), 'true')
  // The sheet stands beside the panel, not on it.
  const panel = await page.locator('#looks').boundingBox(), place = await sheet.boundingBox()
  assert.ok(place.x >= panel.x + panel.width, 'The sheet covers the panel')
  assert.ok(place.y >= 0 && place.y + place.height <= 860)
  // Walking looks around. Choosing is a separate act.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('End')
  assert.equal(await focused(page), 'Plain')
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => window.patches.length), 0)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.deepEqual(await look(), { wallpaper: 'Graphite', control: 'Light ring', label: 'Print' })
  assert.equal(await focused(page), 'Graphite')
  assert.equal(await tiles.nth(1).getAttribute('aria-selected'), 'true')
  // One part can change on its own.
  await sheet.getByRole('combobox', { name: 'Wallpaper', exact: true }).click()
  await page.getByRole('option', { name: 'Crimson', exact: true }).last().click()
  assert.deepEqual(await look(), { wallpaper: 'Crimson', control: 'Light ring', label: 'Print' })
  assert.ok(await sheet.isVisible())
  assert.equal(await sheet.locator('#chosen').innerText(), 'Custom')
  // Escape closes a list, then the sheet, and never reaches the app, which
  // would close the whole window.
  await sheet.getByRole('combobox', { name: 'Labels', exact: true }).click()
  await page.getByRole('option', { name: 'Engraved', exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('option', { name: 'Engraved', exact: true }).waitFor({ state: 'hidden' })
  assert.ok(await sheet.isVisible())
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'hidden' })
  assert.equal(await focused(page), 'Macro preset menu')
  assert.equal(await page.evaluate(() => window.escaped), 0, 'Escape in the picker reached the app')
  // Closed, it leaves the key to the window again.
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => window.escaped), 1)
  // It opens at the look in use, and the first tile gives the choice back.
  await rack.evaluate(() => dress({ wallpaper: 'Champagne', control: 'Machined knob', label: 'Engraved' }))
  await open()
  assert.equal(await focused(page), 'Champagne')
  await tiles.first().click()
  assert.equal(await look(), null)
  await page.keyboard.press('Escape')
  // On a phone it becomes a sheet at the foot of the screen.
  await page.setViewportSize({ width: 390, height: 780 })
  // A resize closes an open menu, so let it arrive before opening one.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  await open()
  await page.waitForFunction(() => {
    const sheet = document.querySelector('#looks scene-macros').shadowRoot.querySelector('macro-look-picker').shadowRoot.querySelector('#sheet')
    const { left, right, top, bottom, height } = sheet.getBoundingClientRect()
    return left >= 0 && right <= 390 && bottom <= 780 && top > 200 && height > 300
  })
  await sheet.getByRole('button', { name: 'Close' }).click()
  await sheet.waitFor({ state: 'hidden' })
}
