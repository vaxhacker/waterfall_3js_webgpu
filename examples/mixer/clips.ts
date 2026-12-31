import { html, render } from 'lit'
import {
  eqCurve,
  eqModes,
  eqPresets,
  outputEQAdvice,
  outputEQControls,
  outputEQDefaults,
  plotCurve,
  plotFrequencies,
  readEQSetup,
  writeEQSetup,
  type OutputEQSettings,
} from '@waterfallsim/sdk/audio/eq'
import { eqFailure } from '@waterfallsim/sdk/audio/eq/moving-path'
import { rangeField, selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { DocumentHistory } from '@waterfallsim/sdk/history'
import { defineDials, dialOptions } from '@waterfallsim/sdk/parameters'
import { createClipDeck } from '@waterfallmusic/sdk/clip-transport'
import { download } from '@waterfallmusic/sdk/wave'

export { download }
const presets = eqPresets('audio')
const eqBank = { controls: outputEQControls, defaults: outputEQDefaults, advice: outputEQAdvice }
const keys = Object.keys(outputEQControls) as (keyof OutputEQSettings)[]
const mixBank = defineDials({
  level: [40, 'Level', 0, 100, 1, '%', 'Playback level after EQ'],
  pan: [0, 'Pan', -100, 100, 1, '%', 'Negative values move left. Positive values move right.'],
})
export type Strip = { eq: OutputEQSettings; level: number; pan: number; muted: boolean; solo: boolean }

function clock(seconds: number) {
  const hundredths = Math.floor(seconds * 100)
  const pair = (n: number) => String(n).padStart(2, '0')
  return `${Math.floor(hundredths / 6000)}:${pair(Math.floor(hundredths / 100) % 60)}.${pair(hundredths % 100)}`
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

/** Mount explicitly, keeping the document and playback nodes local to this instance. */
export function mountClips(host: HTMLElement, deck = createClipDeck(), saveWave?: (blob: Blob) => void) {
  const desktop = host.closest('duet-desktop')
  // WaterfallMusic keeps its prints here and never opens a file.
  const music = !deck.allowFileImport
  const find = requiredElements(desktop ?? host)
  const eqPanel = desktop && find('[slot=eq]')
  const historyPanel = desktop && find('[slot=history]')
  const { clearClip, elapsed, loadClip, loadBuffer, mixdown, play, setStrip, stop } = deck
  let closed = false
  let selectedTrack: 0 | 1 = 0
  function makeStrip(track: 0 | 1) {
    const title = `Track ${track + 1}`
    let history = new DocumentHistory<Strip>({
      ...mixBank.defaults,
      muted: false,
      solo: false,
      eq: presets[track + 1]?.patch ?? outputEQDefaults,
    })
    let monitor: Partial<Strip> | undefined
    let writing = false
    const liveStrip = () => (monitor ? { ...history.value, ...monitor } : history.value)
    let plotted = history.value.eq
    let chart = plot(plotted)
    const existing = deck.clipBuffer(track)
    let clip = existing ? 'Loaded audio · ' + clock(existing.duration) : ''
    let printed = false
    let audio: Awaited<ReturnType<typeof loadClip>> | undefined = existing
      ? { duration: existing.duration, path: '' }
      : undefined
    let loading = false
    let message = ''
    let revision = 0
    const labels = new WeakMap<Strip, string>()

    // Strip edits belong to the session. The level used by a controller in
    // Hold mode is transient, so read the authored value and not liveStrip().
    function rememberMix() {
      const saved = history.snapshot()
      return {
        current: history.value,
        length: saved.values.length,
        restore() {
          history = DocumentHistory.restore(saved, value => value as Strip)
          checkpoint = undefined
          monitor = undefined
          writing = false
          changed()
        },
      }
    }
    let checkpoint: ReturnType<typeof rememberMix> | undefined

    function sync(soloing: boolean) {
      const { eq, level, pan, muted, solo } = liveStrip()
      return setStrip(track, eq, level / 100, pan / 100, muted || (soloing && !solo))
    }

    function changed() {
      revision++
      message = ''
      syncMix()
      draw()
      deck.events.dispatchEvent(new Event('clip-mix'))
    }
    function edit(patch: Partial<Strip>, group?: string) {
      history.edit({ ...history.value, ...patch }, group)
      changed()
    }
    function dial(key: 'audioEqTrim' | 'audioEqLowCut' | 'audioEqHighCut') {
      const field = dialOptions(eqBank, key, history.value.eq[key], value =>
        edit({ eq: { ...history.value.eq, [key]: value } }, key),
      )
      const label = field.label.replace('Output EQ · ', '')
      return rangeField({ ...field, label, name: `${title} ${label}` })
    }

    function choose(event: Event, isClip: boolean) {
      const input = event.currentTarget as HTMLInputElement
      const file = input.files?.[0]
      input.value = ''
      if (file) void openFile(file, isClip)
    }

    function drag(event: DragEvent) {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      if (music) return
      const target = event.currentTarget as HTMLElement
      if (event.type === 'dragover') {
        event.dataTransfer.dropEffect = loading ? 'none' : 'copy'
        target.toggleAttribute('data-drop', !loading)
      } else {
        if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return
        target.removeAttribute('data-drop')
        const file = event.dataTransfer.files[0]
        if (event.type === 'drop' && file && !loading)
          void openFile(file, !file.name.toLowerCase().endsWith('.json'))
      }
    }

    async function openFile(file: File, isClip: boolean) {
      if (closed || music) return
      const request = ++revision
      if (isClip) {
        loading = true
        message = 'Reading audio…'
        halt()
        try {
          const decoded = await loadClip(track, file)
          if (closed) return
          audio = decoded
          printed = false
          clip = `${file.name} · ${clock(audio.duration)}`
          message = ''
          syncMix()
        } catch {
          message = 'Cannot read that audio file.'
        } finally {
          loading = false
          draw()
        }
      } else {
        try {
          const json = await file.text()
          if (closed || request !== revision) return
          edit({ eq: readEQSetup(JSON.parse(json)) })
          message = 'EQ loaded'
        } catch {
          if (request === revision) message = 'Invalid EQ file. Settings unchanged.'
        }
        draw()
      }
    }

    function remove() {
      revision++
      clearClip(track)
      clip = ''
      audio = undefined
      message = ''
      syncMix()
      halt()
    }

    function lane(length: number) {
      return html`<div class="lane" aria-hidden="true">
      ${
        audio
          ? html`<svg viewBox="0 0 320 100" preserveAspectRatio="none" style="width:${(100 * audio.duration) / length}%">
        <path d=${audio.path}/>
      </svg>`
          : ''
      }
    </div>`
    }

    function save() {
      const json = JSON.stringify(writeEQSetup(history.value.eq))
      download(new Blob([json], { type: 'application/json' }), `track-${track + 1}.eq.json`)
    }

    function timeline() {
      const { at, values } = history.snapshot()
      const jump = (to: number) => {
        for (let i = at; i > to; i--) history.undo()
        for (let i = at; i < to; i++) history.redo()
        changed()
      }
      function describe(strip: Strip, previous?: Strip) {
        if (!previous) return 'Initial settings'
        if (strip.level !== previous.level) return 'Level · ' + strip.level + '%'
        if (strip.pan !== previous.pan) return 'Pan · ' + strip.pan + '%'
        if (strip.muted !== previous.muted) return strip.muted ? 'Mute' : 'Unmute'
        if (strip.solo !== previous.solo) return strip.solo ? 'Solo' : 'Solo off'
        const preset = presets.find(p => keys.every(key => strip.eq[key] === p.patch[key]))
        if (preset) return 'EQ · ' + preset.name
        const changedKeys = keys.filter(key => strip.eq[key] !== previous.eq[key])
        const key = changedKeys[0]
        if (!key || changedKeys.length > 1) return 'Custom EQ'
        const [name, , , , unit] = outputEQControls[key]
        return name.replace('Output EQ · ', '') + ' · ' + strip.eq[key] + unit
      }
      function label(strip: Strip, previous?: Strip) {
        const text = labels.get(strip) ?? describe(strip, previous)
        labels.set(strip, text)
        return text
      }
      return html`<section data-track=${track} aria-label=${title}>
      <div class="row"><h2>${title}</h2>
        <button ?disabled=${!history.canUndo} @click=${() => jump(at - 1)}>Undo</button>
        <button ?disabled=${!history.canRedo} @click=${() => jump(at + 1)}>Redo</button>
      </div>
      <ol>${values
        .map(
          (value, i) => html`<li>
        <button aria-current=${i === at} @click=${() => jump(i)}>${label(value, values[i - 1])}</button>
      </li>`,
        )
        .reverse()}</ol>
    </section>`
    }

    function view(part: 'channel' | 'eq' | 'both') {
      const { eq, level, muted, pan, solo } = liveStrip()
      // The EQ settings are immutable snapshots. Seeking and moving a fader
      // should not need to calculate both 721-point curves again.
      if (plotted !== eq) {
        plotted = eq
        chart = plot(eq)
      }
      const bypass = Boolean(eq.audioEqBypass)
      const picker = (kind: string) => find(`#${kind}-${track}`).click()
      const commit = () => history.commit()
      const selected = presets.findIndex(({ patch }) => keys.every(key => eq[key] === patch[key]))
      const options = presets.map(
        ({ name }, i) => html`<option value=${i} .selected=${selected === i}>${name}</option>`,
      )
      const channel = html`
      <div class="row track-heading">
        <h2>${title}</h2>
        ${
          music
            ? null
            : html`<button class="pick" ?disabled=${loading} @click=${() => picker('audio')}>${clip ? 'Replace audio' : 'Add audio'}</button>
        <input class="audio" id="audio-${track}" type="file" hidden accept="audio/*" @change=${(e: Event) => choose(e, true)}>`
        }
        ${clip ? html`<button class="clear" ?disabled=${loading} aria-label=${'Remove audio from ' + title} title="Remove audio" @click=${remove}>×</button>` : ''}
      </div>
      <p class="clip" title=${clip}>${clip || (music ? 'No take' : 'Drop audio or an EQ file here')}</p>
      <div class="row level">
        ${rangeField({ ...dialOptions(mixBank, 'level', level, level => edit({ level }, 'level')), name: title + ' Level' })}
        ${toggleButton({ text: 'Mute', label: title + ' Mute', setting: 'mute', pressed: muted }, () => edit({ muted: !muted }))}
      </div>
      <div class="row pan">
        ${rangeField({ ...dialOptions(mixBank, 'pan', pan, pan => edit({ pan }, 'pan')), name: title + ' Pan' })}
        ${toggleButton({ text: 'Solo', label: title + ' Solo', setting: 'solo', disabled: !audio, pressed: solo }, () => edit({ solo: !solo }))}
      </div>
    `
      const equalizer = html`
      ${chart}
      <div class="row presets">
        ${selectField(
          { label: title + ' EQ preset' },
          html`${options}
          <option value="-1" disabled .selected=${selected === -1}>Custom EQ</option>`,
          value => {
            const preset = presets[Number(value)]
            if (preset) edit({ eq: preset.patch })
          },
        )}
        ${toggleButton({ text: 'Bypass', label: title + ' Bypass', setting: 'bypass', pressed: bypass }, () =>
          edit({ eq: { ...eq, audioEqBypass: bypass ? 0 : 1 } }),
        )}
      </div>
      ${dial('audioEqTrim')}
      ${dial('audioEqLowCut')}
      ${dial('audioEqHighCut')}
    `
      return html`<section data-track=${track} aria-label=${title} @change=${commit} @focusout=${commit}
      @dragover=${drag} @dragleave=${drag} @drop=${drag}>
      ${part === 'eq' ? null : channel}
      ${
        part === 'channel'
          ? html`<div class="eq-preview">
        ${chart}<span>EQ · ${bypass ? 'Bypassed' : (presets[selected]?.name ?? 'Custom')}</span>
      </div>`
          : equalizer
      }
      <footer>
        <button class="undo" ?disabled=${!history.canUndo} @click=${() => {
          history.undo()
          changed()
        }}>Undo</button>
        <button class="redo" ?disabled=${!history.canRedo} @click=${() => {
          history.redo()
          changed()
        }}>Redo</button>
        ${
          part === 'channel'
            ? null
            : html`${
                music
                  ? null
                  : html`<button class="load" @click=${() => picker('setup')}>Load EQ</button>
        <input class="setup" id="setup-${track}" type="file" accept=".json,application/json" hidden @change=${(e: Event) => choose(e, false)}>`
              }
        <button class="save" @click=${save}>Save EQ</button>`
        }
      </footer>
      <p class="message" role="status">${message}</p>
    </section>`
    }
    return {
      view,
      sync,
      lane,
      timeline,
      set(patch: Partial<Strip>) {
        if (closed) throw Error('Clip desk is closed')
        if (patch.solo && !audio) throw Error('Load a clip before using Solo.')
        const values = { ...history.value, ...patch }
        if (
          !Number.isFinite(values.level) ||
          values.level < 0 ||
          values.level > 100 ||
          !Number.isFinite(values.pan) ||
          Math.abs(values.pan) > 100 ||
          typeof values.muted !== 'boolean' ||
          typeof values.solo !== 'boolean'
        )
          throw Error('Invalid mix settings.')
        if (patch.eq) values.eq = writeEQSetup(patch.eq).values
        edit(values)
      },
      get state() {
        return history.value
      },
      rememberMix() {
        if (checkpoint?.current !== history.value) checkpoint = rememberMix()
        return checkpoint
      },
      get live() {
        return liveStrip()
      },
      get loaded() {
        return !!audio
      },
      /** Keep an internal print by reference. Recalling one never reads a
       * file or changes the preview player's mix and EQ. */
      rememberPrint() {
        const buffer = printed ? deck.takes()[track].buffer : undefined
        const name = clip
        return {
          buffer,
          restore() {
            if (buffer) audio = loadBuffer(track, buffer, true)
            else if (printed) {
              clearClip(track)
              audio = undefined
            } else return
            printed = !!buffer
            clip = name
            changed()
          },
        }
      },
      /** Clear an internal print without touching an imported clip or the other strip. */
      clearPrint() {
        if (closed || loading || !printed || !audio || deck.playbackContext()) return false
        remove()
        printed = false
        return true
      },
      print(name: string, buffer: AudioBuffer) {
        if (closed) throw Error('Clip desk is closed')
        // A sequencer bounce can replace its own take, never a user's imported file.
        if (loading || (audio && !printed)) throw Error('Clear Track ' + (track + 1) + ' in Mixer first.')
        halt()
        audio = loadBuffer(track, buffer, true)
        printed = true
        clip = name + ' · ' + clock(audio.duration)
        message = ''
        syncMix()
        draw()
      },
      toggle(field: 'muted' | 'solo' | 'bypass') {
        const current = history.value
        if (field === 'bypass')
          edit({ eq: { ...current.eq, audioEqBypass: current.eq.audioEqBypass ? 0 : 1 } })
        else if (field !== 'solo' || audio) edit({ [field]: !current[field] })
      },
      undo() {
        history.undo()
        changed()
      },
      redo() {
        history.redo()
        changed()
      },
      setPreset(index: number) {
        const preset = presets[index]
        if (!preset) throw RangeError('Unknown EQ preset')
        edit({ eq: preset.patch })
      },
      control(changes: Partial<Strip>, hold: Partial<Strip>, adjusting: boolean) {
        if (Object.keys(changes).length) {
          history.edit({ ...history.value, ...changes }, 'controller')
          deck.events.dispatchEvent(new Event('clip-mix'))
        }
        if (writing && !adjusting) history.commit()
        writing = adjusting
        const active = !!Object.keys(hold).length
        const changed = active || !!monitor || !!Object.keys(changes).length
        monitor = active ? hold : undefined
        return changed
      },
      get duration() {
        return audio?.duration ?? 0
      },
      get solo() {
        return Boolean(audio) && history.value.solo
      },
      get busy() {
        return loading
      },
    }
  }

  const strips = [makeStrip(0), makeStrip(1)] as const
  const duration = () => Math.max(...strips.map(strip => strip.duration))
  let playing = false
  let exporting = false
  let session = 0
  let error = ''
  let offset = 0
  let frame = 0

  function syncMix() {
    if (closed) return
    const soloing = strips.some(strip => strip.solo)
    let reschedule = false
    for (const strip of strips) if (strip.sync(soloing)) reschedule = true
    // A preset or bypass can change EQ latency. Re-cue both tracks at the
    // audible cursor only for that change. Ordinary edits stay live.
    if (reschedule && playing) {
      pause()
      if (offset < duration()) void start()
    }
    error = ''
  }

  // Follow the device clock. Painting the cursor never schedules audio or
  // re-renders the EQ graphs.
  function progress() {
    if (closed) return
    const length = duration()
    const position = Math.min(length, offset + elapsed())
    const label = clock(position)
    find('#position').textContent = label
    if (!music) {
      const seek = find<HTMLInputElement>('#seek')
      seek.value = String(position)
      seek.setAttribute('aria-valuetext', label)
    }
    find('.lanes').style.setProperty('--played', length ? (100 * position) / length + '%' : '0%')
    if (playing) frame = requestAnimationFrame(progress)
  }

  function cue(value: number) {
    if (playing) {
      session++
      stop()
      playing = false
    }
    offset = value
    error = ''
    draw()
  }

  const halt = () => cue(0)
  const pause = () => cue(Math.min(duration(), offset + elapsed()))
  const seek = (event: Event) => cue((event.currentTarget as HTMLInputElement).valueAsNumber)

  async function start() {
    if (closed) return
    const id = ++session
    if (offset >= duration()) offset = 0
    error = ''
    playing = true
    draw()
    try {
      await play(offset, () => {
        if (session === id) halt()
      })
    } catch (cause) {
      if (session === id) {
        halt()
        error = (cause as Error).message === eqFailure ? eqFailure : 'Could not start playback.'
        draw()
      }
    }
  }

  async function exportWave() {
    if (closed || exporting) return
    exporting = true
    error = ''
    draw()
    try {
      const { blob, clipped } = await mixdown()
      if (closed) return
      if (saveWave) saveWave(blob)
      else download(blob, music ? 'waterfallmusic.wav' : 'duet.wav')
      if (clipped) error = 'The exported WAV clipped. Lower the track levels and export again.'
    } catch {
      error = 'Could not export the mix.'
    } finally {
      exporting = false
      draw()
    }
  }

  function draw() {
    if (closed) return
    const busy = strips.some(s => s.busy)
    const length = duration()
    const ready = length > 0
    const status = busy
      ? 'Loading audio…'
      : playing
        ? 'Playing'
        : offset
          ? 'Paused'
          : ready
            ? 'Ready'
            : music
              ? 'No takes yet.'
              : 'Add a local audio file to play.'
    render(
      html`
    <header>
      <div><h1>${music ? 'Clips' : 'Duet'}</h1><span>${music ? 'Two tracks' : 'Two-track mixer'}</span></div>
      <div class="row">
        ${
          desktop
            ? null
            : html`<button id="script" aria-label="WaterfallScript" title="WaterfallScript"
          @click=${() => host.dispatchEvent(new Event('open-script'))}>ƒx</button>`
        }
        ${
          music
            ? null
            : html`<button id="play" aria-label=${playing ? 'Pause' : 'Play'} ?disabled=${busy || !ready} ?data-playing=${playing} @click=${playing ? pause : start}>
          ${playing ? 'Pause' : 'Play'}
        </button>
        <button id="stop" aria-label="Stop" ?disabled=${!playing && !offset} @click=${halt}>Stop</button>`
        }
        <button id="export" ?disabled=${exporting || busy || !ready} @click=${exportWave}>
          ${exporting ? 'Exporting…' : 'Export WAV'}
        </button>
      </div>
    </header>
    <div class="row readout">
      <p id="status" role="status" ?data-warning=${Boolean(error)}>${error || status}</p>
      <div class="clock"><span id="position"></span> / ${clock(length)}</div>
    </div>
    <div class="lanes" ?hidden=${!ready}>
      ${strips.map(strip => strip.lane(length))}
      ${
        music
          ? null
          : html`<input id="seek" type="range" min="0" max=${length || 1} step="any" aria-label="Playback position"
        aria-description="Seeking pauses playback. Press Play to start from the cursor. Export always includes the full mix."
        ?disabled=${busy} @input=${seek}>`
      }
    </div>
    <div class="desk">${strips.map(s => s.view(desktop ? 'channel' : 'both'))}</div>
    <p class="hint">${music ? 'Export renders both clip tracks.' : ready ? 'Seek to cue playback. Export renders the full mix.' : 'Use short audio clips. Your files stay on this device.'}
      <span>WAV · Stereo · 48 kHz · 16 bit</span></p>
  `,
      host,
    )
    if (desktop && eqPanel && historyPanel) {
      render(
        html`<div class="row tabs">${([0, 1] as const).map(
          i => html`
      <button aria-pressed=${selectedTrack === i} @click=${() => {
        selectedTrack = i
        draw()
      }}>Track ${i + 1}</button>
    `,
        )}</div>${strips[selectedTrack].view('eq')}`,
        eqPanel,
      )
      render(
        html`${strips.map(strip => strip.timeline())}
      <p>Choose a step to return to it. A new edit replaces later steps. Audio files stay in place.</p>
    `,
        historyPanel,
      )
    }
    cancelAnimationFrame(frame)
    progress()
  }

  /** Public document port shared by the desktop, controller adapters and scripts.
   * Hold changes live only in the audio graph. Adjust produces one undo step per gesture. */
  const mixer = {
    deck,
    close() {
      if (closed) return
      closed = true
      cancelAnimationFrame(frame)
      window.removeEventListener('pagehide', halt)
      desktop?.removeEventListener('pause-clips', pause)
      deck.events.removeEventListener('stop-preview', halt)
      halt()
      render(null, host)
      if (eqPanel) render(null, eqPanel)
      if (historyPanel) render(null, historyPanel)
    },
    controls: { ...mixBank.controls, ...outputEQControls },
    tracks: strips,
    get playing() {
      return playing
    },
    get ready() {
      return !!duration() && !strips.some(s => s.busy)
    },
    get selectedTrack() {
      return selectedTrack
    },
    get position() {
      return Math.min(duration(), offset + elapsed())
    },
    get duration() {
      return duration()
    },
    select(track: 0 | 1) {
      selectedTrack = track
      draw()
    },
    togglePlayback() {
      if (playing) pause()
      else if (this.ready) void start()
    },
    stop: halt,
    seek(seconds: number) {
      if (!Number.isFinite(seconds)) throw RangeError('Invalid position')
      cue(Math.max(0, Math.min(duration(), seconds)))
    },
    exportWave,
    refresh() {
      syncMix()
      draw()
    },
  }

  syncMix()
  draw()
  window.addEventListener('pagehide', halt)
  desktop?.addEventListener('pause-clips', pause)
  deck.events.addEventListener('stop-preview', halt)
  return mixer
}
