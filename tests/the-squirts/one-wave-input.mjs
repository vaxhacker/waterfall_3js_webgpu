// Observe the messages at the preview boundary. The separate reader tests
// measure audio. No OS input permission, worklet or speaker is needed here.
import assert from 'node:assert/strict'

export async function midiJourney(page) {
  const el = page.locator('one-wave-panel').first()
  const result = await el.evaluate(async panel => {
    const root = panel.shadowRoot
    const input = panel.input
    // Monitor belongs to the mixer strip, which hands the inputs over.
    panel.input = undefined
    await panel.updateComplete
    const packet = (...bytes) => input.enqueue(1, bytes)
    const outputs = []
    for (const op of ['down', 'up', 'expression', 'stop'])
      panel.preview[op] = (...args) => outputs.push([op, ...args])
    const key = (name, code, down) => {
      const target = down ? root.querySelector('.instrument') : window
      target.dispatchEvent(
        new KeyboardEvent(down ? 'keydown' : 'keyup', {
          key: name,
          code,
          bubbles: true,
        }),
      )
    }
    const read = () => outputs.splice(0)
    const result = {}
    packet(144, 48, 111)
    result.unarmed = read()
    result.controls = [...root.querySelectorAll('button,select')]
      .map(el => el.getAttribute('aria-label') ?? '')
      .filter(label => /midi/i.test(label))
    panel.input = input
    await panel.updateComplete
    read()
    packet(145, 48, 111)
    result.otherChannel = read()
    packet(144, 48, 111)
    packet(176, 64, 127)
    packet(144, 48, 0)
    result.held = read()
    packet(176, 64, 0)
    result.released = read()
    packet(224, 127, 127)
    read()
    // Releasing ] typed in a search field must not clear the hardware bend.
    key(']', 'BracketRight', false)
    result.foreignRelease = read()
    key('[', 'BracketLeft', true)
    key(']', 'BracketRight', true)
    key(']', 'BracketRight', false)
    key('[', 'BracketLeft', false)
    result.bends = read()
    packet(176, 1, 127)
    packet(208, 127)
    result.expression = read()
    for (const ctl of [120, 123]) {
      packet(144, 52, 83)
      packet(176, 64, 127)
      packet(128, 52, 0)
      read()
      packet(177, ctl, 0)
      result['ignore' + ctl] = read()
      packet(176, ctl, 0)
      packet(176, 64, 0)
      result[ctl] = read()
    }
    key('a', 'KeyA', true)
    packet(144, 36, 64)
    key('a', 'KeyA', false)
    packet(128, 36, 0)
    result.owners = read()
    packet(144, 36, 64)
    read()
    panel.input = undefined
    await panel.updateComplete
    packet(144, 36, 64)
    result.detach = read()
    panel.input = input
    await panel.updateComplete
    return result
  })
  for (const key of ['unarmed', 'controls', 'otherChannel', 'foreignRelease', 'ignore120', 'ignore123'])
    assert.deepEqual(result[key], [], key)
  assert.deepEqual(result.held, [['down', 'midi:1:1:note48', 48, 111]])
  assert.deepEqual(result.released, [['up', 'midi:1:1:note48']])
  assert.deepEqual(
    result.bends.map(([, bend]) => bend),
    [-100, 100, -100, 100],
  )
  assert.deepEqual(result.expression.at(-1), ['expression', 100, 100, 1])
  for (const key of [120, 123, 'detach'])
    assert.deepEqual(result[key], [['expression', 0, 0, 0], ['stop']], String(key))
  assert.deepEqual(result.owners, [
    ['down', 'KeyA', 36, 106],
    ['down', 'midi:1:1:note36', 36, 64],
    ['up', 'KeyA'],
    ['up', 'midi:1:1:note36'],
  ])
  return result
}
