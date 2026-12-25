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
    check(root.querySelector('shroom-glass') && Object.keys(last()).length === 37, 'edit opens the live model')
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
    await click('Save look')
    const input = bar().querySelector('input')
    input.value = 'Forest lights'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await frame()
    bar().querySelector('button[type=submit]').click()
    await frame()
    check(view.writes.length === n && list().querySelector('button').textContent.includes('Forest lights'), 'save without tuning')
    check(localStorage.getItem(storage)?.includes('Forest lights'), 'stored in this browser')
    await click('Shuffle')
    list().querySelector('button').click()
    await frame()
    list().querySelector('[role=option][aria-label="Forest lights"]').click()
    await frame()
    check(current() === look && Object.keys(last()).every(k => keys.includes(k)), 'recall exactly one look')
    view.owner = {}
    await frame()
    check(button('Swap').disabled && !track(), 'a new scene forgets the previous look')
  } finally {
    if (old === null) localStorage.removeItem(storage)
    else localStorage.setItem(storage, old)
  }
}
