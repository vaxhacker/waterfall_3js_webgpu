/** Exercise the actual instrument and its events. The video feed is a test double. */
export async function checkShroomPlay() {
  const view = document.querySelector('#shroomz instrument-view')
  const panel = view.shadowRoot.querySelector('shroomz-studio'), root = panel.shadowRoot
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const check = (value, message) => { if (!value) throw Error(message) }
  const button = name => [...root.querySelectorAll('.tools button')].find(b => b.textContent.trim() === name)
  const click = async name => { button(name).click(); await frame() }
  const bar = () => root.querySelector('program-bar').shadowRoot
  const list = () => bar().querySelector('face-picker').shadowRoot
  const keys = window.model.instruments.shroomz.keys
  const current = () => JSON.stringify(keys.map(key => view.base[key]))
  const storage = 'cascade.shroomz.looks.v1', old = localStorage.getItem(storage)
  const last = () => view.writes.at(-1)
  try {
    // The instrument may already have been used in another scene.
    view.owner = {}
    await frame()
    view.writes.length = 0
    const sliders = new Set()
    for (const page of ['Grove', 'Shape', 'Color', 'Motion']) {
      await click(page)
      check(button(page).ariaPressed === 'true', page)
      for (const el of root.querySelectorAll('flow-slider')) sliders.add(el.param)
    }
    check(sliders.size === 36 && !view.writes.length, '36 different sliders and no write from browsing')
    const track = () => root.querySelector('.blend input')
    const mix = async percent => {
      track().value = String(percent)
      track().dispatchEvent(new Event('input', { bubbles: true }))
      await frame()
      check(Number(track().value) === percent, 'blend holds its position')
    }
    check(!track(), 'no second look yet')
    const original = current()
    await click('Shuffle')
    check(view.base.fungi && view.writes.length === 1 && current() !== original, 'shuffle plants one look')
    check(root.querySelector('shroom-glass') && Object.keys(last()).length === 37, 'edit keeps the live model')
    const shuffled = current(), species = view.base.mushroom
    await click('Vary')
    const varied = current()
    check(species === view.base.mushroom && shuffled !== varied, 'vary keeps the kind')
    check(Object.keys(last()).every(k => root.querySelector(`[data-param="${k}"]`)), 'only the current page varies')
    await click('Swap')
    check(current() === shuffled, 'swap back')
    await click('Swap')
    check(current() === varied, 'swap forward')
    await mix(38)
    const halfway = current()
    await mix(0)
    check(current() === shuffled, 'left end of blend')
    await mix(100)
    check(current() === varied, 'right end of blend')
    await mix(38)
    check(current() === halfway, 'blending is reversible without drift')
    await mix(100)
    for (const [name, x, y] of [['Shape', 'capTilt', 'capCurl'], ['Color', 'capHue', 'capSaturation'], ['Motion', 'shroomSway', 'shroomBreath']]) {
      await click(name)
      const canvas = root.querySelector('shroom-pad').shadowRoot.querySelector('canvas')
      check(canvas.clientWidth && canvas.clientHeight, `${name} pad`)
      for (const [key, field] of [['ArrowRight', x], ['ArrowDown', y]]) {
        const before = view.base[field], n = view.writes.length
        canvas.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true }))
        await frame()
        check(view.writes.length === n + 1 && Object.keys(last()).join() === field, `${name} nudge`)
        check(before !== view.base[field], `${name} value changed`)
      }
    }
    const edited = current()
    await mix(0)
    await mix(100)
    check(current() === edited, 'a pad edit changes the right endpoint')
    await mix(61)
    const look = current(), n = view.writes.length
    const nameLook = async name => {
      const input = bar().querySelector('input')
      input.value = name
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await frame()
      bar().querySelector('button[type=submit]').click()
      await frame()
    }
    const choose = async name => {
      list().querySelector('button').click()
      await frame()
      list().querySelector(`[role=option][aria-label="${name}"]`).click()
      await frame()
    }
    await click('Save look')
    await nameLook('Forest lights')
    check(view.writes.length === n && list().querySelector('button').textContent.includes('Forest lights'), 'save without tuning')
    check(localStorage.getItem(storage)?.includes('Forest lights'), 'stored in this browser')
    await click('Shuffle')
    await choose('Forest lights')
    check(current() === look && Object.keys(last()).every(k => keys.includes(k)), 'recall exactly one look')
    // A named copy can have the same values as a built-in look. Always
    // honor the choice, or Previous / Next can loop back to the copy.
    await choose('Honeycomb')
    await click('Save look')
    await nameLook('Wild honey')
    const writes = view.writes.length
    await choose('Honeycomb')
    const selected = () => bar().querySelector('face-picker').value
    check(selected() === 'Honeycomb' && view.writes.length === writes, 'choose the original without a scene edit')
    bar().querySelector('[aria-label="Next look"]').click()
    await frame()
    check(selected() === 'Forager’s basket', 'step forward from the original')
    bar().querySelector('[aria-label="Previous look"]').click()
    await frame()
    check(selected() === 'Honeycomb', 'step back to the original')
    await choose('Wild honey')
    check(list().querySelector('button').textContent.includes('Wild honey'), 'choose a personal copy')
    const act = async verb => {
      const menu = bar().querySelector('action-menu').shadowRoot
      menu.querySelector('button.key').click()
      await frame()
      const action = [...menu.querySelectorAll('[role=menuitem]')].find(el => el.textContent.trim().startsWith(verb))
      check(action, verb)
      action.click()
      await frame()
    }
    const count = view.writes.length, honey = current()
    await act('Rename')
    await nameLook('FOREST LIGHTS')
    check(bar().querySelector('button[type=submit]')?.disabled, 'duplicate personal names are blocked')
    await nameLook('Candlelight')
    check(list().querySelector('button').textContent.includes('Candlelight'), 'a renamed copy stays selected')
    const saved = name => JSON.parse(localStorage.getItem(storage)).some(row => row.name === name)
    check(saved('Candlelight') && !saved('Wild honey'), 'rename persists')
    await act('Remove')
    check(selected() === 'Honeycomb' && !saved('Candlelight'), 'removing a copy uncovers the original')
    await act('Restore')
    check(saved('Candlelight') && list().querySelector('button').textContent.includes('Candlelight'), 'restore a removed look')
    await act('Remove')
    await click('Save look')
    await nameLook('CANDLELIGHT')
    const menu = bar().querySelector('action-menu')
    check(!menu.actions.some(action => action.id === 'restore'), 'reusing a name retires its old restore action')
    check(view.writes.length === count && current() === honey, 'manage saved looks without tuning the scene')
    view.owner = {}
    await frame()
    check(button('Swap').disabled && !track(), 'a new scene forgets the previous look')
  } finally {
    if (old === null) localStorage.removeItem(storage)
    else localStorage.setItem(storage, old)
  }
}
