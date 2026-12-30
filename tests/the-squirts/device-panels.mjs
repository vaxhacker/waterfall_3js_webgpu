// Exercise the published Lit components from a consumer outside either host.
import { render } from 'lit'
import {
  StepSequence,
  devices,
  generators,
  generatorPanel,
  devicePanel,
  readRack,
  panelDials,
  deviceDefaults,
  deviceProgram,
} from '@waterfallmusic/sdk/studio'
import { defaults } from '@waterfallsim/studio/scene/settings'

const names = Object.keys({ ...generators, ...devices })
const same = (x, y) => Math.abs(x - y) < 1e-7
async function run(id) {
  const spec = generators[id] ?? devices[id]
  const midi = !!generators[id]
  const record = { id, controls: [], errors: [], programs: [], extra: [], skipped: [], widths: [] }
  const require = (ok, label) => {
    if (!ok) record.errors.push(label)
  }
  const sequence = new StepSequence()
  const transport = Object.assign(new EventTarget(), { playing: false, position: 0 })
  const host = document.createElement('main')
  document.body.append(host)
  const settings = { ...defaults, constellation: null }
  render(midi ? generatorPanel(id, sequence, transport) : devicePanel(id, { settings, editor: true }), host)
  const el = host.firstElementChild
  el.addEventListener('tune', e => {
    el.settings = { ...el.settings, constellation: readRack(e.detail.constellation) }
  })
  await el.updateComplete
  const root = el.shadowRoot
  const state = () => (midi ? sequence.generator(1) : el.settings.constellation?.[id])
  const patch = () => (midi ? (state().patches[id] ?? deviceDefaults(spec)) : state()?.patch)
  const on = () => (midi ? state().active === id : !!state()?.on)
  const press = async b => {
    b.click()
    await el.updateComplete
  }
  const edit = async (field, value) => {
    field.value = String(value)
    const actual = field.value
    field.dispatchEvent(
      new Event(field.localName === 'select' ? 'change' : 'input', { bubbles: true, composed: true }),
    )
    await el.updateComplete
    return actual
  }
  const power = () => press(root.querySelector('.topline button'))
  require(!on(), 'Unexpected active preview')
  await power()
  require(on(), 'Power')
  if (midi) {
    // A user-edited select can ignore subsequent changes to the selected
    // attribute. Exercise the same live element after a song replacement.
    const send = root.querySelector('[aria-label="Send to MIDI channel"]')
    const originalChannel = sequence.track(1).channel
    await edit(send, 16)
    require(sequence.track(1).channel === 16, 'Send to CH16')
    const saved = new StepSequence()
    saved.replaceFrom(sequence)
    const notes = () => sequence.messages().filter(event => event.voice !== undefined)
    const before = JSON.stringify(notes())
    await edit(send, 1)
    require(sequence.track(1).channel === 1, 'Send to CH1')
    sequence.replaceFrom(saved)
    await el.updateComplete
    require(sequence.track(1).channel === 16 && send.value === '16', 'Displayed channel after recall')
    require(JSON.stringify(notes()) === before, 'MIDI events after recall')
    record.extra.push(['channel recall', send.value, notes().length])
    sequence.setTrack(1, { channel: originalChannel })
    await el.updateComplete
    require(Number(send.value) === originalChannel, 'Original channel')
    const layer = root.querySelector('.switches.track button[aria-pressed]')
    const original = !!state().layer
    for (const expected of [!original, original]) {
      await press(layer)
      require(!!state().layer === expected, 'Layer steps')
      record.extra.push(['layer', expected])
    }
  }
  for (const editor of midi ? [true] : [true, false]) {
    if (!midi) {
      el.editor = editor
      await el.updateComplete
    }
    const view = editor ? 'music' : 'sim'
    for (const width of [280, 640]) {
      host.style.width = width + 'px'
      const ingress = root.querySelectorAll(
        'input[type=file],[ondrop],[ondragover],form[enctype="multipart/form-data"]',
      )
      require(!ingress.length, view + ' external file input')
      require(!Array.from(root.querySelectorAll('button')).some(b =>
        /^(import|upload|load file)\b/i.test(b.textContent.trim()),
      ), view + ' file command')
      const a = root.querySelector('article'),
        scope = root.querySelector('.scope')
      record.widths.push({
        view,
        width,
        height: a.offsetHeight,
        overflow: a.scrollWidth - a.clientWidth,
        face: scope.scrollWidth - scope.clientWidth,
      })
      require(a.scrollWidth <= a.clientWidth + 1, view + ' overflow at ' + width)
    }
    const expected = midi ? spec.dials : panelDials(spec, editor)
    const fields = root.querySelectorAll('article[data-instrument] .channel > label[data-key]')
    require(fields.length === expected.filter(d => !d.hidden).length + Number(!midi), view + ' dial count')
    for (const label of fields) {
      const key = label.dataset.key
      const field = label.querySelector('input,select')
      const select = field.localName === 'select'
      const level = !midi && label.hasAttribute('data-level')
      const old = field.value
      const values = select
        ? [...field.options].map(o => o.value)
        : [
            field.min,
            +field.min +
              Math.round((+field.max - +field.min) / (2 * (+field.step || 1))) * (+field.step || 1),
            field.max,
          ]
      const changes = []
      for (const v of [...values, old]) {
        const value = await edit(field, v)
        const saved = level ? state().level : patch()[key]
        changes.push([+value, saved])
        require(same(saved, +value), [view, key, value, saved])
      }
      record.controls.push({ view, key, level, label: field.getAttribute('aria-label'), changes })
    }
    const rhythm = root.querySelector('select[aria-label=Rhythm]')
    if (rhythm) {
      require(!editor &&
        !root.querySelector('.scope input,.scope button,.scope [role=slider]'), 'Editable score in Sim')
      for (const o of [...rhythm.options].reverse()) {
        await edit(rhythm, o.value)
        require(state().rhythm === +o.value, 'Rhythm ' + o.value)
        record.extra.push(['rhythm', o.value])
      }
    }
    if (!editor) continue
    const input = root.querySelector('select[aria-label="Input strip"]')
    if (input)
      for (const o of [...input.options]) {
        await edit(input, o.value)
        require(state().source === o.value, 'Strip ' + o.value)
        record.extra.push(['source', o.value])
      }
    const sockets = root.querySelectorAll('.sockets select')
    for (const [i, socket] of sockets.entries()) {
      const value = socket.options[i + 1].value
      await edit(socket, value)
      require(state().destinations[i] === value, 'Socket ' + i)
      record.extra.push(['socket', i, value])
    }
    if (!midi) {
      const before = { ...patch() }
      await press(root.querySelector('.patches button'))
      const undo = root.querySelector('.patches button:last-child')
      require(undo.textContent.trim() === 'Undo program', 'Undo location')
      await press(undo)
      require(Object.entries(before).every(([k, v]) => patch()[k] === v), 'Undo program')
      record.extra.push(['undo'])
    }
    const buttons = root.querySelectorAll('.patches button')
    for (const [i, b] of buttons.entries()) {
      await press(b)
      const target = i === spec.presets.length ? deviceDefaults(spec) : deviceProgram(spec, i)
      require(Object.entries(target).every(([k, v]) => patch()[k] === v), 'Program ' + i)
      record.programs.push(b.textContent.trim())
    }
    for (const control of root.querySelectorAll('.scope input,.scope [role=slider]')) {
      const label = control.getAttribute('aria-label') || control.name || control.type
      if (!control.isConnected || control.disabled) {
        record.skipped.push([label, 'inactive'])
        continue
      }
      if (['range', 'number'].includes(control.type) && control.min !== '' && control.max !== '') {
        const old = control.value
        for (const value of [control.min, control.max, old]) {
          await edit(control, value)
          control.dispatchEvent(new Event('change', { bubbles: true }))
          await el.updateComplete
        }
        record.extra.push(['range', label, control.min, control.max])
      } else if (control.getAttribute('role') === 'slider') {
        for (const key of ['ArrowRight', 'ArrowLeft']) {
          control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
          await el.updateComplete
        }
        record.extra.push(['arrow', label])
      } else record.skipped.push([label, control.type])
    }
    await press(buttons[buttons.length - 1])
    // Exercise controls inside the score, including edits that only appear
    // after switching lanes or modes. Verify the patch, not just the markup.
    const find = selector => root.querySelector(selector)
    const keypress = async (control, key) => {
      control.focus()
      control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true }))
      await el.updateComplete
    }
    const expect = (key, value) => {
      const actual = patch()[key]
      require(actual === value, ['score', key, value, actual])
      record.extra.push(['score', key, value, actual])
    }
    if (find('.rr-grip')) {
      for (const grip of root.querySelectorAll('.rr-grip')) {
        await keypress(grip, 'Home')
        expect(grip.dataset.key, 0)
        await keypress(grip, 'End')
        expect(grip.dataset.key, 100)
      }
    }
    if (find('.jg-pads')) {
      for (const [lane, button] of root.querySelectorAll('.jg-tracks button').entries()) {
        await press(button)
        expect('lane', lane)
        const fader = find('.jg-fader input')
        await edit(fader, 77)
        expect('hit' + lane + '_0', 77)
        await press(find('[aria-label="Reshuffle"]'))
        expect('hit' + lane + '_0', 77)
        await press(find('.jg-pin'))
        expect('hit' + lane + '_0', 0)
      }
    }
    if (find('.nm-room')) {
      for (const lane of ['pitch', 'velocity', 'duration', 'mute']) {
        const k = lane + 'Length'
        await edit(find('.nm-caption [data-key="' + k + '"] select'), 16)
        expect(k, 16)
      }
      for (let i = 0; i < 16; i++) {
        const k = 'mute' + i
        const old = patch()[k]
        await press(find('.nm-room[data-key="' + k + '"] button'))
        expect(k, 1 - old)
      }
    }
    if (find('.darwin-school')) {
      await press(find('.darwin-school button:nth-child(2)'))
      expect('selected', 1)
      const pin = find('.darwin-pin')
      if (pin.getAttribute('aria-pressed') === 'false') await press(pin)
      require(!!(patch().pins0 & 2), 'Pinned fish A2')
      const rows = patch().rows
      await press(find('.darwin-breed'))
      expect('rows', rows + 1)
      require(root.querySelectorAll('.darwin-school button').length === (rows + 1) * 8, 'Eight offspring')
      await press(find('.darwin-breed + button'))
      expect('rows', rows)
    }
    if (find('.cm-lane')) {
      for (const [i, lane] of ['player', 'slice', 'stretchStep', 'pitchStep', 'gate', 'ratchet'].entries()) {
        const group = root.querySelectorAll('.cm-lane')[i]
        await edit(group.querySelector('select'), 16)
        expect(lane + 'Length', 16)
        await keypress(group.querySelector('.cm-step'), 'End')
        const value = +group.querySelector('.cm-step').getAttribute('aria-valuemax')
        expect(lane + '0', value)
        await press(group.querySelector('button'))
        expect(lane + '15', value)
      }
    }
    if (find('.wh-lane')) {
      for (let i = 0; i < 3; i++) {
        for (const mode of [2, 1, 0]) {
          await edit(find('.wh-lane select[data-key="mode' + i + '"]'), mode)
          expect('mode' + i, mode)
          if (mode === 0) {
            await edit(find('.wh-lane select[data-key="direction' + i + '"]'), 2)
            expect('direction' + i, 2)
          }
        }
      }
    }
    if (record.extra.some(item => item[0] === 'score'))
      await press(root.querySelectorAll('.patches button')[spec.presets.length])
  }
  await power()
  require(!on(), 'Bypass')
  host.remove()
  return record
}
Object.assign(window, { deviceCases: { names, run } })
