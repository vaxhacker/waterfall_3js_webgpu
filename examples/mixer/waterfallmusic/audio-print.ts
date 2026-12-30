import { LitElement, css, html, type PropertyValues } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { live } from 'lit/directives/live.js'
import { guard } from 'lit/directives/guard.js'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import '@waterfallsim/studio/ui/channel-controls'
import type { MonitorMode } from '@waterfallsim/studio/ui/channel-controls'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { download, wave } from '@waterfallmusic/sdk/wave'
import type { MusicMixer } from '@waterfallmusic/sdk/controllers'
import { renderTap, type MusicTransport } from '@waterfallmusic/sdk/transport'
import { listeners } from '@waterfallmusic/sdk/midi-routing'
import type { MusicProject } from '@waterfallmusic/sdk/project'

// Input is a tap. Redirecting a source is always done at its own output.
// Share labels across the bank and keep each menu in its own channel.
export function audioStripRouting(project: MusicProject) {
  const rows = project.tracks.audio.map(id => ({ id, title: project.audioLabel(id) }))
  // Meter refreshes run during playback. Reuse the menus across those ticks
  // instead of checking every possible edge on every animation update.
  const dependencies = [project, project.tracks, project.submix, project.stripFeeds, ...project.audioNames]
  const controls = (bus: Bus, hasInput: boolean) => {
    const here = project.audioLabel(bus)
    const feed = project.stripFeeds[bus]
    const current = project.submix[bus] ?? 'main'
    const input = (event: Event) => {
      const id = (event.currentTarget as HTMLSelectElement).value
      if (!id) project.listenTo(bus)
      else
        project.listenTo(
          bus,
          id as Bus,
          feed?.stage,
          feed ? (feed.monitor ?? 'in') : 'off',
          feed?.armed ?? false,
        )
    }
    return html`<div slot="io" class="audio-routing" role="group" aria-label=${here + ' routing'}>
      <div class="source">
        <label>Audio From<select aria-label=${here + ' Audio From'} @change=${input}>
          <option value="" .selected=${live(!feed)}>${hasInput && !feed ? 'No tap' : 'No Input'}</option>
          ${rows.map(
            ({ id, title }) => html`<option value=${id}
            ?disabled=${feed?.bus !== id && (project.submix[id] === bus || !project.canRouteStrip(id, bus))}
            .selected=${live(feed?.bus === id)}>${title}</option>`,
          )}
        </select></label>
        ${feed ? indexedSelect({ label: here + ' tap' }, taps, stages.indexOf(feed.stage), i => project.listenTo(bus, feed.bus, stages[i]!)) : null}
      </div>
      <mixer-channel-monitor .label=${here} .mode=${feed ? (feed.monitor ?? 'in') : 'off'} ?disabled=${!feed}
        .armed=${feed ? !!feed.armed : undefined}
        @monitor-change=${(e: CustomEvent<MonitorMode>) => feed && project.listenTo(bus, feed.bus, feed.stage, e.detail)}
        @arm-change=${(e: CustomEvent<boolean>) => feed && project.listenTo(bus, feed.bus, feed.stage, feed.monitor, e.detail)}>
      </mixer-channel-monitor>
      <label>Audio To<select aria-label=${here + ' Audio To'}
        @change=${(event: Event) => project.routeStrip(bus, (event.currentTarget as HTMLSelectElement).value as Bus | 'main' | 'sends')}>
        <option value="main" .selected=${live(current === 'main')}>Main</option>
        <option value="sends" .selected=${live(current === 'sends')}>Sends Only</option>
        ${rows.map(
          ({ id, title }) => html`<option value=${id} ?disabled=${!project.canRouteStrip(bus, id)}
          .selected=${live(current === id)}>${title}</option>`,
        )}
      </select></label>
    </div>`
  }
  return (bus: Bus, hasInput = false) =>
    html`${guard([...dependencies, bus, hasInput], () => controls(bus, hasInput))}`
}

// Show direct connections in the selected channel's rack. These reach
// the strip independently of monitoring and can be unplugged individually.
export function audioStripActions(project: MusicProject, bus: Bus) {
  const disconnect = (title: string, action: () => void, verb = 'Disconnect ') =>
    html`<button type="button" title=${verb + title} aria-label=${verb + title} @click=${action}>${title} ×</button>`
  return html`<div class="audio-actions">
    ${project.tracks.midi
      .filter(n => project.audioTo(n) === bus)
      .map(n => {
        const devices = listeners(project, n)
        return devices.length
          ? disconnect(
              project.sequence.channelLabel(n).replace(/^CH /, 'MIDI ') + ' · ' + devices.join(' + '),
              () => project.routeAudio(n, 'off'),
            )
          : null
      })}
    ${([0, 1] as const)
      .filter(
        slot => !project.instruments.legacy && project.clips.clipBuffer(slot) && project.clipTo(slot) === bus,
      )
      .map(slot => disconnect('Clip ' + (slot + 1), () => project.routeClip(slot, 'off')))}
    ${mixerBuses
      .filter(({ id }) => project.submix[id] === bus)
      .map(({ id }) =>
        disconnect(project.audioLabel(id), () => project.routeStrip(id, 'main'), 'Return to Main · '),
      )}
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
    clearPrint: { attribute: false },
    save: { attribute: false },
  }
  declare transport: MusicTransport
  declare clips?: MusicMixer
  declare clearPrint?: (slot: 0 | 1) => boolean
  declare save?: (blob: Blob) => void

  static override styles = [
    ...foundation,
    css`
      :host { display:block; container-type:inline-size; min-width:0; color-scheme:dark }
      section { padding:10px 12px; color:#e1edf1; background:linear-gradient(155deg,#263741,#121d24);
        font:600 12px/1.4 system-ui,sans-serif; border-top:1px solid #53636c }
      p { color:#bfd1da; margin:6px 0 12px; font-weight:400; overflow-wrap:anywhere }
      footer button { width:auto; background:#16262d; color:#e8f5f7; border-color:#536c78 }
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

  private source: Bus | undefined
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
    this.transport.addEventListener('change', () => this.requestUpdate(), { signal })
    project.addEventListener('change', this.refresh, { signal })
    project.addEventListener('audio-name', this.refresh, { signal })
    project.addEventListener('tracks', this.refresh, { signal })
    project.clips.events.addEventListener('clips-change', this.refresh, { signal })
    this.refresh()
  }

  private readonly refresh = () => {
    if (this.source && !this.transport.project.tracks.audio.includes(this.source)) this.source = undefined
    this.message = ''
    this.warning = false
    this.requestUpdate()
  }

  private hasPrint(slot: 0 | 1) {
    const { transport, clips } = this
    // A printed take occupies the strip but is excluded from live playback.
    return !!(
      this.clearPrint &&
      clips &&
      clips.deck === transport.project.clips &&
      clips.tracks[slot].loaded &&
      !clips.deck.clipBuffer(slot)
    )
  }

  private clearBlocked(slot: 0 | 1) {
    const { transport, clips } = this
    return (
      !!this.job || transport.playing || transport.starting || !!clips?.playing || !!clips?.tracks[slot].busy
    )
  }

  private clear(slot: 0 | 1) {
    if (!this.isConnected || !this.hasPrint(slot) || this.clearBlocked(slot)) return
    const cleared = this.clearPrint?.(slot)
    this.warning = !cleared
    this.message = 'Track ' + (slot + 1) + (cleared ? ' cleared.' : ' could not be cleared.')
    this.requestUpdate()
  }

  private async print() {
    if (this.job || !this.isConnected) return
    const { transport, clips, save, source, stage } = this
    const { project } = transport
    const bus = mixerBuses.find(row => row.id === source)
    const from = bus ? { bus: bus.id, stage: stages[stage]! } : undefined
    const name = bus ? project.audioLabel(bus.id) + ' · ' + taps[stage] : 'Main'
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
        if (!clips || clips.deck !== project.clips) throw Error('The print deck belongs to another project.')
        if (clips.tracks[slot].busy) throw Error('Audio is still loading. Try again when it finishes.')
        if (clips.tracks[slot].loaded || project.clips.clipBuffer(slot))
          throw Error('Track ' + (slot + 1) + ' is occupied. Choose an empty track or WAV file.')
        // Clip changes re-cue a running transport, including armed MIDI outputs.
        if (transport.playing || transport.starting || clips.playing || clips.deck.playbackContext())
          throw Error('Pause playback to print a track, or choose WAV file.')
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
        this.message = name + ' · Printed to Track ' + (slot + 1) + '.'
      } else {
        const { blob, clipped } = wave(buffer, 0)
        if (save) save(blob)
        else
          download(
            blob,
            'waterfallmusic-' +
              (bus ? 'audio-' + (mixerBuses.indexOf(bus) + 1) + '-' + stages[stage] : 'main') +
              '.wav',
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
    return ['Main', ...this.transport.project.tracks.audio.map(id => this.transport.project.audioLabel(id))]
  }
  /** Clip outputs belong to a host that supplies a deck. WaterfallMusic has no audio tracks. */
  private clipAndSendControls() {
    const sources = this.labels()
    const { project } = this.transport
    const modes = ['legacy', 'pre', 'post'] as const
    const send = (which: 'TapeA' | 'TapeB', label: string) => html`<label>${label}
      ${indexedSelect({ label }, ['Legacy · after pan', 'Pre · before pan', 'Post · after Dry'], modes.indexOf(project.sendModes[which]), n => project.setSendMode(which, modes[n]!))}
    </label>`
    return html`<fieldset ?disabled=${!!this.job}>
        ${
          !this.clips || project.instruments.legacy
            ? null
            : ([0, 1] as const).map(
                slot =>
                  html`<label>Clip ${slot + 1} output ${indexedSelect(
                    { label: 'Clip ' + (slot + 1) + ' output' },
                    [...sources.slice(1), 'No Output'],
                    [...project.tracks.audio, 'off'].indexOf(project.clipTo(slot)),
                    i => project.routeClip(slot, project.tracks.audio[i] ?? 'off'),
                  )}</label>`,
              )
        }
        ${send('TapeA', 'Send A · all strips')}
        ${send('TapeB', 'Send B · all strips')}
      </fieldset>
      <p>Pre ignores mute and level. Post follows both.</p>`
  }

  protected override render() {
    if (!this.transport) return html``
    const sources = this.labels()
    const busy = !!this.job
    const file = !this.clips || this.target === 2
    const ids = this.transport.project.tracks.audio
    const selected = this.source ? ids.indexOf(this.source) + 1 : 0
    const detail = this.source ? details[this.stage] : 'Main mix including returns'
    return html`<section aria-label="Print audio">
      ${this.clipAndSendControls()}
      <header><strong>Print audio</strong><small>1 pattern · ${this.transport.project.sequence.seconds.toFixed(2)} s</small></header>
      <fieldset ?disabled=${busy}>
        <label>Audio From ${indexedSelect({ label: 'Audio From' }, sources, selected, n => {
          this.source = ids[n - 1]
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
            ? indexedSelect({ label: 'Print to' }, ['Track 1', 'Track 2', 'WAV file'], this.target, n => {
                this.target = n
                this.refresh()
              })
            : html`<output>WAV file</output>`
        }</label>
        <button type="button" aria-label=${file ? 'Export pattern WAV' : 'Print pattern to Track ' + (this.target + 1)} @click=${this.print}>${busy ? 'Rendering…' : file ? 'Export pattern WAV' : 'Print pattern'}</button>
      </fieldset>
      <footer ?data-error=${this.warning}>
        <span role="status">${
          busy
            ? 'Rendering one pattern…'
            : this.message || detail + (file ? ' · Stereo 16-bit PCM' : ' · Internal take')
        }</span>
        ${([0, 1] as const).map(slot =>
          this.hasPrint(slot)
            ? html`<button type="button" ?disabled=${this.clearBlocked(slot)}
                @click=${() => this.clear(slot)}>Clear Track ${slot + 1}</button>`
            : null,
        )}
      </footer>
    </section>`
  }
}

customElements.define('music-audio-print', MusicAudioPrint)
