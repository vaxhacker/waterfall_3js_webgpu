import assert from 'node:assert/strict'

// Exercise a real preset through the shell. One arm moves and one hand
// keeps Mist still, so its changed pivot is absent from the preset itself.
export async function checkLinkedPresetUndo(app) {
  const result = await app.evaluate(async shell => {
    const { lab, inputScene, mixerOpen, foreground } = shell
    const original = lab.settings
    const hold = { value: 50, moved: false }
    const tell = () => shell.dispatchEvent(new CustomEvent('hold-setting', { detail: { key: 'mist', hold } }))
    try {
      const source = 'audioMixFallsPan'
      const targets = ['mist', 'audioRoar'].map(key => ({ key, low: 0, home: 50, high: 100, at: 50, curve: 1 }))
      const octopus = { source, targets }
      const macroMap = Array.from({ length: 8 }, (_, i) => ({
        label: 'Dial ' + i, targets: i ? [] : [{ key: source, low: -100, home: -20, high: 40, at: 25, curve: 1 }],
      }))
      shell.inputScene = {}
      lab.settings = { ...original, routes: {}, [source]: 0, mist: 50, audioRoar: 50,
        audioMixFallsMute: 0, octopus, macroMap, macro1: 50 }
      const panel = await shell.showStudio('mixer')
      const desk = panel.querySelector('sound-mixer')
      const settle = async () => { await shell.updateComplete; await desk.updateComplete }
      await settle()
      const picker = desk.shadowRoot.querySelector('header preset-picker')
      const undo = () => [...desk.shadowRoot.querySelectorAll('header button')].find(b => b.textContent === 'Undo change')
      const recall = async () => {
        await picker.updateComplete
        const menu = picker.shadowRoot.querySelector('select')
        menu.value = 'Near bank'
        menu.dispatchEvent(new Event('change'))
        await settle()
      }
      const read = () => {
        const s = lab.settings
        return [s[source], s.mist, s.audioRoar, s.octopus.targets[0].at, s.macroMap[0].targets[0].at, s.audioMixFallsMute]
      }
      tell()
      await recall()
      const applied = read()
      hold.value = undefined
      tell()
      shell.change({ detail: { audioMixFallsMute: 1 } })
      await settle()
      undo().click()
      await settle()
      const restored = read()
      await recall()
      // A different editor changed the same arm. Its edit takes precedence.
      shell.change({ detail: { mist: 19 } })
      await settle()
      const invalidated = !undo()
      shell.change({ detail: { [source]: 0 } })
      await settle()
      await recall()
      const offered = !!undo()
      shell.inputScene = {}
      shell.requestUpdate()
      await settle()
      return { applied, restored, invalidated, offered, cut: !undo() }
    } finally {
      hold.value = undefined
      tell()
      shell.inputScene = inputScene
      shell.mixerOpen = mixerOpen
      shell.foreground = foreground
      lab.settings = original
      shell.requestUpdate()
      await shell.updateComplete
    }
  })
  assert.deepEqual(result.applied.slice(0, 2), [21, 50])
  assert.ok(result.applied[2] > 50 && result.applied[3] > 50)
  assert.equal(result.applied[4], 50)
  assert.deepEqual(result.restored, [0, 50, 50, 50, 25, 1])
  assert.ok(result.invalidated && result.offered && result.cut)
}
