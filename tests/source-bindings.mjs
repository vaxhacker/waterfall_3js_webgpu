import assert from 'node:assert/strict'

// The same channel definition serves a window and a Mixer strip. Changing
// bank must replace every reader, including the extra ones on a single face.
export async function checkSourceBindings(app) {
  const results = await app.evaluate(async el => {
    const calls = []
    const bank = side => ({
      readTick() {}, readStep: () => -1, readField() {}, meterLevels: () => [0, 0], insert() {},
      readVoice(voice) { calls.push([side, 'read', voice]) },
      beginVoice(voice) { calls.push([side, 'start', voice]) },
      playVoice(voice, note, velocity) { calls.push([side, 'play', voice, note, velocity]) },
      clearTail() { calls.push([side, 'stop']) },
    })
    const a = bank('A'), b = bank('B')
    const audio = { sampleRate: 48000, forSlot: slot => slot }
    const base = { ...el.lab.settings, audioPanFord: 22 }
    const settings = { ...base, audioPanFord: 36 }
    const watchVideo = () => () => {}
    const rig = el.lab.camera
    const event = (face, name) => face.dispatchEvent(new CustomEvent(name, {
      bubbles: true, composed: true, detail: { note: 7, velocity: .6 },
    }))
    const check = async standalone => {
      const host = document.createElement(standalone ? 'instrument-view' : 'sound-studio')
      const select = (track, deck) => {
        host.deck = deck
        if (standalone) {
          host.app = track.toLowerCase()
          host.owner = deck
        } else {
          host.track = track
          host.scene = deck
        }
      }
      Object.assign(host, { base, settings, rig, watchVideo, audio })
      if (standalone) host.standalone = host.playing = host.audible = true
      else host.enabled = true
      host.style.display = 'none'
      select('Field', a)
      document.body.append(host)
      const face = async (tag, deck, running = true) => {
        await host.updateComplete
        const view = standalone ? host : host.shadowRoot.querySelector('instrument-view')
        await view.updateComplete
        const child = view.shadowRoot.querySelector(tag)
        await child.updateComplete
        if (child.scene !== deck || child.settings !== settings || child.base !== base || child.running !== running ||
          child.meterLevels !== deck.meterLevels || child.readTick !== deck.readTick || child.beatClock !== deck.readStep)
          throw Error('Wrong transport on ' + tag)
        if (tag === 'field-recorder') {
          if (child.readField !== deck.readField || child.watchVideo) throw Error('Wrong recording input')
        } else if (tag === 'chant-studio') {
          // Chant draws the singer from the voice monitor. Only PAN•FORD
          // in this sequence declares the picture feed and camera.
          if (child.watchVideo || child.camera || child.readField) throw Error('Unexpected input on Chant')
        } else if (child.watchVideo !== watchVideo || child.camera !== rig.camera || child.readField)
          throw Error('Wrong video input on ' + tag)
        return child
      }
      try {
        await face('field-recorder', a)
        select('Field', b)
        await face('field-recorder', b)
        select('Chant', b)
        const chant = await face('chant-studio', b)
        calls.length = 0
        chant.readVoice()
        const read = calls.splice(0)
        select('PanFord', b)
        const pan = await face('pan-ford-studio', b)
        calls.length = 0
        pan.readVoice()
        event(pan, 'begin-voice')
        event(pan, 'instrument-note')
        event(pan, 'clear-tail')
        const emitted = calls.splice(0)
        // Keep the same mounted face through a pause and a listener mute.
        // A queued press must neither start a voice nor sound a late note.
        for (const gate of standalone ? ['playing', 'audible'] : ['paused', 'enabled']) {
          host[gate] = gate === 'paused'
          if (await face('pan-ford-studio', b, false) !== pan) throw Error('Lost the source on ' + gate)
          calls.length = 0
          event(pan, 'begin-voice')
          event(pan, 'instrument-note')
          if (calls.length) throw Error('Late note through ' + gate + ' on ' + host.localName)
          host[gate] = gate !== 'paused'
          await face('pan-ford-studio', b)
        }
        calls.length = 0
        event(pan, 'instrument-note')
        const resumed = calls.splice(0)
        select('PanFord', a)
        const other = await face('pan-ford-studio', a)
        calls.length = 0
        event(other, 'instrument-note')
        const swapped = calls.splice(0)
        select('Chant', a)
        await face('chant-studio', a)
        calls.length = 0
        event(other, 'clear-tail')
        return [...read, ...emitted, ...resumed, ...swapped, ...calls]
      } finally {
        host.remove()
      }
    }
    return [await check(false), await check(true)]
  })
  for (const result of results) assert.deepEqual(result, [
    ['B', 'read', 'Chant'], ['B', 'read', 'PanFord'], ['B', 'start', 'PanFord'],
    ['B', 'play', 'PanFord', 7, .6], ['B', 'stop'], ['B', 'play', 'PanFord', 7, .6], ['A', 'play', 'PanFord', 7, .6],
  ])
}
