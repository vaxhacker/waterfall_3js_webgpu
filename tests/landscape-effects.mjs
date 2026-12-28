import assert from 'node:assert/strict'

export async function checkLandscapeEffects(page) {
  const report = await page.evaluate(async () => {
    const { defaults, updateWindowStyle } = window.model
    const face = document.createElement('sound-mixer')
    face.style.cssText = 'width:860px;height:800px'
    face.scene = {}
    face.pins = []
    const original = { ...defaults, audioRoar: 60, audioLevel: 27, audioTempo: 90, effectChains: { Master: ['Glue'] } }
    updateWindowStyle(face.style, original)
    face.settings = face.base = original
    const edits = []
    // The enclosing editor applies the change after Mixer captures the previous values.
    const shell = document.createElement('div')
    shell.addEventListener('tune', event => {
      edits.push(event.detail)
      face.settings = face.base = { ...face.settings, ...event.detail }
    })
    shell.append(face)
    document.body.append(shell)
    try {
      await face.updateComplete
      const picker = face.shadowRoot.querySelector('header preset-picker')
      await picker.updateComplete
      const select = picker.shadowRoot.querySelector('select')
      const choices = select.querySelectorAll('optgroup[label="Landscape effects"] option')
      const checks = []
      for (const option of choices) {
        const before = face.base
        select.value = option.value
        select.dispatchEvent(new Event('change'))
        await face.updateComplete
        await picker.updateComplete
        const s = face.base
        const label = select.value
        const [track] = Object.keys(s.effectChains).filter(key => key !== 'Master')
        const undo = [...face.shadowRoot.querySelectorAll('header button')].find(b => b.textContent.trim() === 'Undo change')
        if (!undo) throw Error('Missing Mixer undo for ' + option.value)
        undo.click()
        await face.updateComplete
        await picker.updateComplete
        checks.push({
          choice: option.value, label, track, routes: Object.keys(s.routes).length,
          restored: Object.keys(before).every(key => face.base[key] === before[key]),
          level: s.audioLevel, tempo: s.audioTempo,
        })
      }
      return { edits: edits.length, checks }
    } finally { shell.remove() }
  })
  assert.equal(report.edits, 16, 'one edit and one undo per program')
  assert.equal(new Set(report.checks.map(c => c.track)).size, 8)
  for (const { choice, label, routes, restored, level, tempo } of report.checks) {
    assert.equal(choice, label)
    assert.equal(routes, 2)
    assert.ok(restored, choice)
    assert.equal(level, 27)
    assert.equal(tempo, 90)
  }
  console.log('Landscape effect recalls and undos', report.edits)
}
