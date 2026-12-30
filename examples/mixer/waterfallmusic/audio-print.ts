import { LitElement, css, html, type PropertyValues } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { live } from 'lit/directives/live.js'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { wave } from '@waterfallmusic/sdk/clip-transport'
import { download } from '@waterfallmusic/sdk/clips'
import type { MusicMixer } from '@waterfallmusic/sdk/controllers'
import { renderTap, type MusicTransport } from '@waterfallmusic/sdk/transport'
import { audioLabel, listeners } from '@waterfallmusic/sdk/midi-routing'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import type { MusicProject } from '@waterfallmusic/sdk/project'

/** Move edits the source's Audio To. Listen adds a parallel tap and
 * leaves the source's dry output and other listeners intact. */
export function audioStripRouting(project: MusicProject, bus: Bus) {
  const here = project.audioLabel(bus)
  const feed = project.stripFeeds[bus]
  const current = project.submix[bus] ?? 'main'
  const output = (id: Bus) => project.submix[id] ?? 'main'
  const label = (id: Bus | 'main' | 'sends' | 'off') =>
    id === 'main'
      ? 'Main'
      : id === 'sends'
        ? 'Sends Only'
        : id === 'off'
          ? 'No Output'
          : project.audioLabel(id)
  const channels = channelNumbers.flatMap(n => {
    const devices = listeners(project, n)
    if (!devices.length) return []
    const title = project.sequence.channelLabel(n).replace(/^CH /, 'MIDI ') + ' · ' + devices.join(' + ')
    return [{ n, title }]
  })
  const clips = ([0, 1] as const).filter(
    slot => !project.instruments.legacy && project.clips.clipBuffer(slot),
  )
  const move = (event: Event) => {
    const select = event.currentTarget as HTMLSelectElement
    const value = select.value
    select.value = ''
    const channel = channels.find(row => value === 'midi:' + row.n)
    const clip = clips.find(slot => value === 'clip:' + slot)
    const strip = mixerBuses.find(row => value === 'strip:' + row.id)
    const tap = mixerBuses.find(row => value === 'tap:' + row.id)
    if (channel) project.routeAudio(channel.n, bus)
    else if (clip !== undefined) project.routeClip(clip, bus)
    else if (strip && project.canRouteStrip(strip.id, bus)) project.routeStrip(strip.id, bus)
    else if (tap && project.canRouteStrip(tap.id, bus)) project.listenTo(bus, tap.id, feed?.stage)
  }
  const disconnect = (title: string, action: () => void, verb = 'Disconnect ') =>
    html`<button type="button" title=${verb + title} aria-label=${verb + title} @click=${action}>${title} ×</button>`
  return html`<div class="audio-routing" role="group" aria-label=${here + ' routing'}>
    <label>Audio From<select aria-label=${here + ' Audio From'} @change=${move}>
      <option value="" selected disabled>Choose input…</option>
      <optgroup label="Move MIDI instrument output">
        ${
          channels.length
            ? channels.map(
                ({ n, title }) => html`<option value=${'midi:' + n}
          ?disabled=${project.audioTo(n) === bus}>${title} → ${audioLabel(project, n)}</option>`,
              )
            : html`<option disabled>Choose an instrument in MIDI Mixer</option>`
        }
      </optgroup>
      ${
        clips.length
          ? html`<optgroup label="Move recording output">
        ${clips.map(
          slot => html`<option value=${'clip:' + slot} ?disabled=${project.clipTo(slot) === bus}>
          Clip ${slot + 1} → ${label(project.clipTo(slot))}</option>`,
        )}
      </optgroup>`
          : null
      }
      <optgroup label="Move strip output · Post Mixer">
        ${mixerBuses.map(
          ({ id }) => html`<option value=${'strip:' + id}
          ?disabled=${output(id) === bus || !project.canRouteStrip(id, bus)}>${label(id)} → ${label(output(id))}</option>`,
        )}
      </optgroup>
      <optgroup label=${feed ? 'Replace listen source · keep original output' : 'Listen to strip · keep original output'}>
        ${mixerBuses.map(
          ({ id }) => html`<option value=${'tap:' + id}
          ?disabled=${output(id) === bus || !project.canRouteStrip(id, bus)}>${label(id)}</option>`,
        )}
      </optgroup>
    </select></label>
    ${
      feed
        ? html`<label>Listen at
      ${indexedSelect({ label: here + ' tap' }, taps, stages.indexOf(feed.stage), i => project.listenTo(bus, feed.bus, stages[i]!))}
    </label>
    ${disconnect(label(feed.bus), () => project.listenTo(bus), 'Stop listening to ')}`
        : null
    }
    <label>Audio To<select aria-label=${here + ' Audio To'}
      @change=${(event: Event) => project.routeStrip(bus, (event.currentTarget as HTMLSelectElement).value as Bus | 'main' | 'sends')}>
      <option value="main" .selected=${live(current === 'main')}>Main</option>
      <option value="sends" .selected=${live(current === 'sends')}>Sends Only</option>
      ${mixerBuses.map(
        ({ id }) => html`<option value=${id} ?disabled=${!project.canRouteStrip(bus, id)}
        .selected=${live(current === id)}>${label(id)}</option>`,
      )}
    </select></label>
    ${channels
      .filter(({ n }) => project.audioTo(n) === bus)
      .map(({ n, title }) => disconnect(title, () => project.routeAudio(n, 'off')))}
    ${clips
      .filter(slot => project.clipTo(slot) === bus)
      .map(slot => disconnect('Clip ' + (slot + 1), () => project.routeClip(slot, 'off')))}
    ${mixerBuses
      .filter(({ id }) => output(id) === bus)
      .map(({ id }) => disconnect(label(id), () => project.routeStrip(id, 'main'), 'Return to Main · '))}
    ${project.canUndoInput ? html`<button type="button" @click=${() => project.undoInput()}>Undo input</button>` : null}
    ${project.canUndoSubmix ? html`<button type="button" @click=${() => project.undoSubmix()}>Undo strip routing</button>` : null}
  </div>`
}

const stages = ['pre', 'post', 'mixer'] as const
const taps = ['Pre FX', 'Post FX', 'Post Mixer']
const details = [
  'Before inserts and pan',
  'After inserts, before pan and level',
  'Includes pan, level and mute',
]

/** A one-pattern offline print. Clip takes remain outside the live signal path. */
export class MusicAudioPrint extends LitElement {
  static override properties = {
    transport: { attribute: false },
    clips: { attribute: false },
    save: { attribute: false },
  }
  declare transport: MusicTransport
  declare clips?: MusicMixer
  declare save?: (blob: Blob) => void

  static override styles = [
    ...foundation,
    css`
      :host { display:block; container-type:inline-size; min-width:0; color-scheme:dark }
      section { padding:10px 12px; color:#e1edf1; background:linear-gradient(155deg,#263741,#121d24);
        font:600 12px/1.4 system-ui,sans-serif; border-top:1px solid #53636c }
      p { color:#bfd1da; margin:6px 0 12px; font-weight:400; overflow-wrap:anywhere }
      footer button { width:auto }
      button:disabled { opacity:.55 }
      header,footer { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 10px }
      header { justify-content:space-between; margin-bottom:8px }
      strong { font-size:13px; letter-spacing:.035em }
      small { color:#89ebcf; font:12px monospace }
      fieldset { margin:0; border:0; padding:0; display:grid; min-width:0; align-items:end; gap:8px;
        grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1.1fr) auto }
      label { display:grid; gap:3px; min-width:0; color:#bed1dc }
      select,button,output { width:100%; min-width:0; min-height:36px; padding:6px 8px;
        color:#e8f5f7; border:1px solid #536c78; background:#0e181f; border-radius:5px }
      output { display:flex; align-items:center; color:#bfd0d8 }
      button { background:#84e4c8; color:#0d2925; font-weight:750; border-color:#92f8dc; padding-inline:14px }
      button:enabled:hover { background:#adf8df; color:#132422 }
      select:focus-visible,button:focus-visible { outline:2px solid #ffdb96; outline-offset:2px }
      fieldset:disabled { opacity:.72 }
      footer { margin-top:7px; font-weight:400; color:#bfd1da; overflow-wrap:anywhere }
      footer[data-error] { color:#ffd198 }
      @container (max-width:630px) {
        fieldset { grid-template-columns:repeat(2,minmax(0,1fr)) }
        select,button,output { min-height:42px }
      }
      @media (forced-colors:active) { select,button,output { border-color:ButtonText } }
      @container (max-width:285px) { fieldset { grid-template-columns:minmax(0,1fr) } }
    `,
  ]

  private strip = 0
  private source = 0
  private stage = 1
  private target = 0
  private message = ''
  private warning = false
  private job?: AbortController
  private listening?: AbortController

  override connectedCallback() {
    super.connectedCallback()
    this.bind()
  }

  override disconnectedCallback() {
    this.listening?.abort()
    this.job?.abort()
    delete this.job
    super.disconnectedCallback()
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('transport') || changes.has('clips')) {
      this.job?.abort()
      delete this.job
      this.message = ''
      this.bind()
    }
  }

  private bind() {
    this.listening?.abort()
    if (!this.isConnected || !this.transport) return
    this.listening = new AbortController()
    const { signal } = this.listening
    const { project } = this.transport
    project.addEventListener('change', this.refresh, { signal })
    project.addEventListener('audio-name', this.refresh, { signal })
    project.clips.events.addEventListener('clips-change', this.refresh, { signal })
    this.refresh()
  }

  private readonly refresh = () => {
    this.message = ''
    this.warning = false
    this.requestUpdate()
  }

  private async print() {
    if (this.job || !this.isConnected) return
    const { transport, clips, save, source, stage } = this
    const { project } = transport
    const bus = mixerBuses[source - 1]
    const from = bus ? { bus: bus.id, stage: stages[stage]! } : undefined
    const name = bus ? this.labels()[source] + ' · ' + taps[stage] : 'Main'
    const slot = clips && this.target < 2 ? (this.target as 0 | 1) : undefined
    const job = new AbortController()
    this.job = job
    this.refresh()
    const stale = () => job.abort()
    project.addEventListener('change', stale, { signal: job.signal })
    project.clips.events.addEventListener('clips-change', stale, { signal: job.signal })
    try {
      const checkSlot = () => {
        if (slot === undefined) return
        if (!clips || clips.deck !== project.clips) throw Error('Clips belongs to another project.')
        if (clips.tracks[slot].busy) throw Error('Audio is still loading. Try again when it finishes.')
        if (clips.tracks[slot].loaded || project.clips.clipBuffer(slot))
          throw Error('Track ' + (slot + 1) + ' is occupied. Choose an empty track or WAV file.')
        // Clip changes re-cue a running transport, including armed MIDI outputs.
        if (transport.playing || transport.starting || clips.playing)
          throw Error('Pause playback to print a clip, or choose WAV file.')
      }
      checkSlot()
      const buffer = await renderTap(project, from)
      if (this.job !== job || transport !== this.transport || clips !== this.clips || save !== this.save)
        return
      if (job.signal.aborted)
        throw Error('The song changed during rendering. Print again to use the new mix.')
      checkSlot()
      if (slot !== undefined && clips) {
        clips.tracks[slot].print(name, buffer)
        this.message = name + ' · Track ' + (slot + 1) + ' ready for audition in Clips.'
      } else {
        const { blob, clipped } = wave(buffer, 0)
        if (save) save(blob)
        else
          download(
            blob,
            'waterfallmusic-' + (bus ? 'audio-' + source + '-' + stages[stage] : 'main') + '.wav',
          )
        this.warning = clipped
        this.message =
          name + (clipped ? ' · WAV clipped. Reduce the source level.' : ' · Stereo WAV exported.')
      }
    } catch (error) {
      if (this.job !== job) return
      this.warning = true
      this.message = error instanceof Error ? error.message : 'Could not print audio.'
    } finally {
      job.abort()
      if (this.job === job) {
        delete this.job
        this.requestUpdate()
      }
    }
  }

  private labels() {
    return ['Main', ...mixerBuses.map(bus => this.transport.project.audioLabel(bus.id))]
  }
  private routing() {
    const sources = this.labels()
    const { project } = this.transport
    const { id } = mixerBuses[this.strip]!
    const path = project.submix
    const current = path[id] ?? 'main'
    const toName = (bus: Bus) => sources[mixerBuses.findIndex(row => row.id === bus) + 1]
    const next = (e: Event) => {
      const select = e.currentTarget as HTMLSelectElement
      try {
        project.routeStrip(id, select.value as Bus | 'main' | 'sends')
      } catch (error) {
        select.value = current
        this.warning = true
        this.message = error instanceof Error ? error.message : 'Invalid audio route'
        this.requestUpdate()
      }
    }
    const modes = ['legacy', 'pre', 'post'] as const
    const send = (which: 'TapeA' | 'TapeB', label: string) => html`<label>${label}
      ${indexedSelect({ label }, ['Legacy · after pan', 'Pre · before pan', 'Post · after Dry'], modes.indexOf(project.sendModes[which]), n => project.setSendMode(which, modes[n]!))}
    </label>`
    const paths = Object.entries(path).map(
      ([from, to]) => toName(from as Bus) + ' → ' + (to === 'sends' ? 'Sends Only' : toName(to)),
    )
    return html`<header><strong>Audio routing</strong><small>Post Mixer</small></header>
      <fieldset ?disabled=${!!this.job}>
        <label>Strip ${indexedSelect({ label: 'Audio strip' }, sources.slice(1), this.strip, n => {
          this.strip = n
          this.refresh()
        })}</label>
        <label>Output <select aria-label="Strip output" @change=${next}>
          <option value="main" .selected=${live(current === 'main')}>Main</option>
          <option value="sends" .selected=${live(current === 'sends')}>Sends Only</option>
          ${mixerBuses.map(
            (bus, i) => html`<option value=${bus.id} ?disabled=${id === bus.id}
            .selected=${live(current === bus.id)}>${sources[i + 1]}</option>`,
          )}
        </select></label>
        ${
          project.instruments.legacy
            ? null
            : ([0, 1] as const).map(
                slot =>
                  html`<label>Clip ${slot + 1} output ${indexedSelect(
                    { label: 'Clip ' + (slot + 1) + ' output' },
                    [...sources.slice(1), 'No Output'],
                    project.clipTo(slot) === 'off'
                      ? mixerBuses.length
                      : mixerBuses.findIndex(bus => bus.id === project.clipTo(slot)),
                    i => project.routeClip(slot, mixerBuses[i]?.id ?? 'off'),
                  )}</label>`,
              )
        }
        ${send('TapeA', 'Send A · all strips')}
        ${send('TapeB', 'Send B · all strips')}
      </fieldset>
      <footer>
        <button ?disabled=${!project.canUndoSubmix} aria-label="Undo strip routing"
          @click=${() => project.undoSubmix()}>Undo</button>
      </footer>
      <p>${paths.length ? paths.join(' · ') : 'All strips feed Main'} · Pre ignores mute and level. Post follows both.</p>`
  }

  protected override render() {
    const sources = this.labels()
    if (!this.transport) return html``
    const busy = !!this.job
    const file = !this.clips || this.target === 2
    const detail = this.source ? details[this.stage] : 'Main mix including returns'
    return html`<section aria-label="Print audio">
      ${this.routing()}
      <header><strong>Print audio</strong><small>1 pattern · ${this.transport.project.sequence.seconds.toFixed(2)} s</small></header>
      <fieldset ?disabled=${busy}>
        <label>Audio From ${indexedSelect({ label: 'Audio From' }, sources, this.source, n => {
          this.source = n
          this.refresh()
        })}</label>
        <label>Tap ${
          this.source
            ? indexedSelect({ label: 'Audio tap' }, taps, this.stage, n => {
                this.stage = n
                this.refresh()
              })
            : html`<output>Main out</output>`
        }</label>
        <label>Print to ${
          this.clips
            ? indexedSelect(
                { label: 'Print to' },
                ['Clips · Track 1', 'Clips · Track 2', 'WAV file'],
                this.target,
                n => {
                  this.target = n
                  this.refresh()
                },
              )
            : html`<output>WAV file</output>`
        }</label>
        <button type="button" aria-label=${file ? 'Export pattern WAV' : 'Print pattern to Track ' + (this.target + 1)} @click=${this.print}>${busy ? 'Rendering…' : file ? 'Export pattern WAV' : 'Print pattern'}</button>
      </fieldset>
      <footer role="status" ?data-error=${this.warning}>${
        busy
          ? 'Rendering one pattern…'
          : this.message || detail + (file ? ' · Stereo 16-bit PCM' : ' · Clip preview only')
      }</footer>
    </section>`
  }
}

customElements.define('music-audio-print', MusicAudioPrint)
