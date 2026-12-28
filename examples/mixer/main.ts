import { html, render } from 'lit'
import {
  eqCurve, eqModes, eqPresets, outputEQAdvice, outputEQControls, outputEQDefaults,
  plotCurve, plotFrequencies, readEQSetup, writeEQSetup, type OutputEQSettings
} from '@waterfallsim/sdk/audio/eq'
import { rangeField, selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { DocumentHistory } from '@waterfallsim/sdk/history'
import { defineDials, dialOptions } from '@waterfallsim/sdk/parameters'
import { loadClip, mixdown, play, setStrip, stop } from './transport.js'

const find = requiredElements(document)
const host = find('main')
const presets = eqPresets('audio')
const eqBank = { controls: outputEQControls, defaults: outputEQDefaults, advice: outputEQAdvice }
const keys = Object.keys(outputEQControls) as (keyof OutputEQSettings)[]
const mixBank = defineDials({ level: [40, 'Level', 0, 100, 1, '%', 'Playback level after EQ'] })
type Strip = { eq: OutputEQSettings; level: number; muted: boolean }

function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

function plot(eq: OutputEQSettings) {
  const points = plotCurve(eqCurve('audio', eq, plotFrequencies))
  const second = eq.audioEqMode ? plotCurve(eqCurve('audio', eq, plotFrequencies, 48000, 1)) : ''
  return html`<figure>
    <figcaption>${eq.audioEqBypass ? 'Bypassed' : eqModes[eq.audioEqMode]} · 48 kHz</figcaption>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="EQ response from 20 Hz to 20 kHz">
      <path class="grid" d="M4 21.2H96M4 50H96M4 78.8H96 M4 5V95M34.67 5V95M65.33 5V95M96 5V95"/>
      <path class="area" d="${points} L96 95H4Z"/>
      <path class="response" d=${points}/>
      <path class="second" d=${second}/>
    </svg>
    <div class="scale"><span>20 Hz</span><span>200</span><span>2k</span><span>20k</span></div>
  </figure>`
}

function makeStrip(track: 0 | 1) {
  const title = `Track ${track + 1}`
  const history = new DocumentHistory<Strip>({ ...mixBank.defaults, muted: false, eq: presets[track + 1]?.patch ?? outputEQDefaults })
  let clip = ''
  let loading = false
  let message = ''
  let revision = 0

  function sync() {
    const { eq, level, muted } = history.value
    setStrip(track, eq, level / 100, muted)
  }
  sync()

  function changed() {
    revision++
    message = ''
    sync()
    draw()
  }
  function edit(patch: Partial<Strip>, group?: string) {
    history.edit({ ...history.value, ...patch }, group)
    changed()
  }
  function dial(key: 'audioEqTrim' | 'audioEqLowCut' | 'audioEqHighCut') {
    const field = dialOptions(eqBank, key, history.value.eq[key],
      value => edit({ eq: { ...history.value.eq, [key]: value } }, key))
    const label = field.label.replace('Output EQ · ', '')
    return rangeField({ ...field, label, name: `${title} ${label}` })
  }

  async function choose(event: Event, audio: boolean) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    input.value = ''
    const request = ++revision
    if (audio) {
      loading = true
      message = 'Reading audio…'
      halt()
      try {
        const seconds = await loadClip(track, file)
        clip = `${file.name} · ${seconds.toFixed(1)} s`
        message = ''
        sync()
      } catch {
        message = 'Cannot read that audio file.'
      } finally {
        loading = false
        draw()
      }
    } else {
      try {
        const json = await file.text()
        if (request !== revision) return
        edit({ eq: readEQSetup(JSON.parse(json)) })
        message = 'EQ loaded'
      } catch {
        if (request === revision) message = 'Invalid EQ file. Settings unchanged.'
      }
      draw()
    }
  }

  function save() {
    const json = JSON.stringify(writeEQSetup(history.value.eq))
    download(new Blob([json], { type: 'application/json' }), `track-${track + 1}.eq.json`)
  }

  function view() {
    const { eq, level, muted } = history.value
    const bypass = Boolean(eq.audioEqBypass)
    const picker = (kind: string) => find(`#${kind}-${track}`).click()
    const commit = () => history.commit()
    const selected = presets.findIndex(({ patch }) => keys.every(key => eq[key] === patch[key]))
    const options = presets.map(({ name }, i) => html`<option value=${i} .selected=${selected === i}>${name}</option>`)
    return html`<section data-track=${track} aria-label=${title} @change=${commit} @focusout=${commit}>
      <div class="row">
        <h2>${title}</h2>
        <button class="pick" ?disabled=${loading} @click=${() => picker('audio')}>${clip ? 'Replace audio' : 'Add audio'}</button>
        <input class="audio" id="audio-${track}" type="file" hidden accept="audio/*" @change=${(e: Event) => choose(e, true)}>
      </div>
      <p class="clip" title=${clip}>${clip || 'No audio loaded'}</p>
      <div class="row level">
        ${rangeField({ ...dialOptions(mixBank, 'level', level, level => edit({ level }, 'level')), name: title + ' Level' })}
        ${toggleButton({ text: 'Mute', setting: 'mute', pressed: muted }, () => edit({ muted: !muted }))}
      </div>
      ${plot(eq)}
      <div class="row presets">
        ${selectField({ label: title + ' EQ preset' }, html`${options}
          <option value="-1" disabled .selected=${selected === -1}>Custom EQ</option>`,
          value => {
            const preset = presets[Number(value)]
            if (preset) edit({ eq: preset.patch })
          })}
        ${toggleButton({ text: 'Bypass', setting: 'bypass', pressed: bypass },
          () => edit({ eq: { ...eq, audioEqBypass: bypass ? 0 : 1 } }))}
      </div>
      ${dial('audioEqTrim')}
      ${dial('audioEqLowCut')}
      ${dial('audioEqHighCut')}
      <footer>
        <button class="undo" ?disabled=${!history.canUndo} @click=${() => { history.undo(); changed() }}>Undo</button>
        <button class="redo" ?disabled=${!history.canRedo} @click=${() => { history.redo(); changed() }}>Redo</button>
        <button class="load" @click=${() => picker('setup')}>Load EQ</button>
        <input class="setup" id="setup-${track}" type="file" accept=".json,application/json" hidden @change=${(e: Event) => choose(e, false)}>
        <button class="save" @click=${save}>Save EQ</button>
      </footer>
      <p class="message" role="status">${message}</p>
    </section>`
  }
  return { view, get ready() { return Boolean(clip) }, get busy() { return loading } }
}

const strips = [makeStrip(0), makeStrip(1)]
let playing = false
let exporting = false
let session = 0
let error = ''

function halt() {
  session++
  stop()
  playing = false
  error = ''
  draw()
}

async function start() {
  const id = ++session
  error = ''
  playing = true
  draw()
  try {
    await play(() => {
      if (session === id) {
        playing = false
        draw()
      }
    })
  } catch {
    if (session === id) {
      halt()
      error = 'Could not start playback.'
      draw()
    }
  }
}

async function exportWave() {
  exporting = true
  error = ''
  draw()
  try {
    download(await mixdown(), 'duet.wav')
  } catch {
    error = 'Could not export the mix.'
  } finally {
    exporting = false
    draw()
  }
}

function draw() {
  const busy = strips.some(s => s.busy)
  const ready = strips.some(s => s.ready)
  const status = busy ? 'Loading audio…' : playing ? 'Playing' : ready ? 'Ready' : 'Add a local audio file to play.'
  render(html`
    <header>
      <div><h1>Duet</h1><span>Two-track mixer</span></div>
      <div class="row">
        <button id="play" ?disabled=${playing || busy || !ready} @click=${start}>Play</button>
        <button id="stop" ?disabled=${!playing} @click=${halt}>Stop</button>
        <button id="export" ?disabled=${exporting || busy || !ready} @click=${exportWave}>
          ${exporting ? 'Exporting…' : 'Export WAV'}
        </button>
      </div>
    </header>
    <p id="status" role="status">${error || status}</p>
    <div class="desk">${strips.map(s => s.view())}</div>
  `, host)
}

draw()
