import assert from 'node:assert/strict'

// Use the shell's real Octopus and macro edits, with a second, masked
// live frame supplied to a mounted Synth rack. No audio output is needed.
export async function checkEQLinks(app) {
  const result = await app.evaluate(async shell => {
    const { lab, inputScene } = shell
    const original = lab.settings
    const view = document.createElement('instrument-view')
    view.app = 'synth'
    view.standalone = true
    view.style.display = 'none'
    const gain = 'audioMixSynthMid', hz = 'audioMixSynthMidHz', trim = 'audioFxSynthEqTrim'
    const target = (key, low, home, high) => ({ key, low, home, high, at: 50, curve: 1 })
    const display = () => {
      view.base = lab.settings
      view.settings = { ...view.base, [gain]: -7, [hz]: 1550 }
    }
    const change = detail => {
      shell.change({ detail })
      display()
    }
    const edits = []
    view.addEventListener('tune', event => {
      edits.push(event.detail)
      change(event.detail)
    })
    const pointer = { pointerId: 43, isPrimary: true, bubbles: true, composed: true }
    try {
      shell.inputScene = view.owner = {}
      lab.settings = {
        ...original, routes: {}, effectChains: { Synth: ['EQ'] },
        [gain]: 0, [hz]: 740, [trim]: 0, audioRoar: 50, audioMixSynthMute: 0,
        octopus: { source: gain, targets: [target(hz, 200, 740, 4000), target('audioRoar', 0, 50, 100)] },
        macro1: 50, macroMap: Array.from({ length: 12 }, (_, i) => ({
          label: 'Dial ' + i, targets: i ? [] : [target(gain, -18, 0, 18)],
        })),
      }
      display()
      document.body.append(view)
      await view.updateComplete
      const eq = view.shadowRoot.querySelector('eq-studio')
      const settle = async () => { await view.updateComplete; await eq.updateComplete }
      await settle()
      const button = action => eq.shadowRoot.querySelector('[aria-label="' + action + ' EQ edit"]')
      const undo = button('Undo'), redo = button('Redo')
      const edit = async detail => {
        eq.dispatchEvent(new CustomEvent('tune', { detail, bubbles: true, composed: true }))
        await settle()
      }
      const click = async control => { control.click(); await settle() }
      const read = () => {
        const s = lab.settings
        return [s[gain], s[hz], s.audioRoar, s.octopus.targets[0].home, s.macroMap[0].targets[0].home]
      }

      // The frequency follows the gain, becomes a direct drag axis, then
      // follows again. An unrelated pointer release must not split the drag.
      eq.dispatchEvent(new PointerEvent('pointerdown', pointer))
      await edit({ [gain]: 6 })
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 44 }))
      await edit({ [hz]: 1234 })
      await edit({ [gain]: 9 })
      window.dispatchEvent(new PointerEvent('pointerup', pointer))
      const moved = read()
      change({ audioMixSynthMute: 1 })
      await settle()
      await click(undo)
      const restored = read()
      const single = undo.disabled && !redo.disabled
      await click(redo)
      const replayed = read()

      // A new arm edit invalidates a deeper Undo. Trim can still be redone.
      await edit({ [trim]: 2 })
      change({ audioRoar: 19 })
      await settle()
      await click(undo)
      const staleUndo = undo.disabled && !redo.disabled && lab.settings[trim] === 0
      await click(redo)
      const kept = [lab.settings[trim], lab.settings.audioRoar, lab.settings.audioMixSynthMute]

      // The same guard applies to a deeper Redo when a pivot changes.
      await edit({ [gain]: 4 })
      await click(undo)
      await click(undo)
      change({ audioRoar: 27 })
      await settle()
      await click(redo)
      const staleRedo = redo.disabled && !undo.disabled && lab.settings[trim] === 2 && lab.settings.audioRoar === 27

      // The rack already owns the newer frame but its EQ hasn't rendered.
      await edit({ [gain]: 3 })
      change({ audioRoar: 32 })
      const count = edits.length
      undo.click()
      await settle()
      const refused = edits.length === count && lab.settings.audioRoar === 32 && undo.disabled
      await edit({ [trim]: 4 })
      view.owner = {}
      const beforeCut = edits.length
      undo.click()
      await settle()
      return { moved, restored, single, replayed, staleUndo, kept, staleRedo,
        refused, cut: edits.length === beforeCut && lab.settings[trim] === 4 && undo.disabled }
    } finally {
      window.dispatchEvent(new PointerEvent('pointercancel', pointer))
      view.remove()
      shell.inputScene = inputScene
      lab.settings = original
      shell.requestUpdate()
      await shell.updateComplete
    }
  })
  assert.equal(result.moved[0], 9)
  assert.ok(result.moved[1] > 1234 && result.moved[2] > 50)
  assert.deepEqual(result.moved.slice(3), [1234, 9])
  assert.deepEqual(result.restored, [0, 740, 50, 740, 0])
  assert.deepEqual(result.replayed, result.moved)
  assert.deepEqual(result.kept, [2, 19, 1])
  assert.ok(result.single && result.staleUndo && result.staleRedo && result.refused && result.cut)
}
