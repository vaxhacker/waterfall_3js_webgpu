import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/dropdown'
import { LitElement, css, html, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { mixerBuses, stripReaches, type Bus, type StripTapStage } from '@waterfallsim/studio/scene/mixer'
import '@waterfallsim/studio/ui/channel-controls'
import type { MonitorMode } from '@waterfallsim/studio/ui/channel-controls'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { download, wave } from '@waterfallmusic/sdk/wave'
import type { MusicMixer } from '@waterfallmusic/sdk/controllers'
import { renderTap, type MusicTransport } from '@waterfallmusic/sdk/transport'
import { players, stripHeading, stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioLevel, audioRows } from '@waterfallmusic/sdk/midi-routing'
import type { RouteChoice } from '@waterfallmusic/sdk/route-menu'
import '@waterfallmusic/sdk/route-menu'
import type { MusicProject } from '@waterfallmusic/sdk/project'

const stages = ['pre', 'post', 'mixer'] as const
const taps = ['Pre FX', 'Post FX', 'Post Mixer']
// Where each tap is measured. The last one is the strip's own meter.
const probes = { pre: 'Source', post: 'Channel', mixer: undefined } as const

// Input is a tap. Redirecting a source is always done at its own output.
// Pass the name of what already plays into the strip, so an input without a tap can show it.
export function audioStripRouting(project: MusicProject) {
  // Meter refreshes run during playback. Reuse the menus across those ticks.
  // Each menu checks its possible routes only while it is open.
  const titles = stripTitles(project)
  const dependencies = [project, project.tracks, project.submix, project.stripFeeds, ...titles.values()]
  const controls = (bus: Bus, source: boolean | string) => {
    const here = project.audioLabel(bus)
    const feed = project.stripFeeds[bus]
    const current = project.submix[bus] ?? 'main'
    const own = source ? (source === true ? 'Track' : source) : 'No Input'
    const strips = () => audioRows(project).filter(row => row.id !== bus)
    const from = (): DropRow[] => [
      { id: '', label: own },
      ...strips().map(row => ({
        ...row,
        blocked:
          feed?.bus === row.id
            ? undefined
            : project.submix[row.id] === bus
              ? 'Already plays into this strip'
              : stripReaches(project.submix, project.stripFeeds, bus, row.id)
                ? 'Makes a loop · this strip feeds it'
                : undefined,
        level: audioLevel(project, row.id, probes.post),
      })),
    ]
    const points = (): DropRow[] =>
      stages.map((id, i) => ({
        id,
        label: taps[i]!,
        level: feed && audioLevel(project, feed.bus, probes[id]),
      }))
    const to = (): DropRow[] => [
      { id: 'main', label: 'Main', level: audioLevel(project, 'Master') },
      { id: 'sends', label: 'Sends Only' },
      ...strips().map(row => ({
        ...row,
        blocked:
          current === row.id || project.canRouteStrip(bus, row.id)
            ? undefined
            : project.stripFeeds[row.id]?.bus === bus
              ? 'Already listens to this strip'
              : 'Makes a loop · it feeds this strip',
        level: audioLevel(project, row.id),
      })),
    ]
    const listen = ({ detail: { id, point } }: CustomEvent<RouteChoice>) => {
      const stage = point as StripTapStage | undefined
      if (!id) project.listenTo(bus)
      else if (id === feed?.bus) project.listenTo(bus, feed.bus, stage)
      else
        project.listenTo(bus, id as Bus, stage, feed ? (feed.monitor ?? 'in') : 'off', feed?.armed ?? false)
    }
    return html`<div slot="io" class="audio-routing" role="group" aria-label=${here + ' routing'}>
      <music-route-menu class="source" ?data-tap=${!!feed} caption="Audio From" .label=${here + ' Audio From'} .rows=${from}
        .value=${feed?.bus ?? ''} .text=${feed ? titles.get(feed.bus)! : own}
        .hint=${feed ? stripHeading(project, feed.bus, titles.get(feed.bus)) : undefined}
        .points=${points} .pointLabel=${here + ' tap'} .point=${feed?.stage}
        @route-choose=${listen}></music-route-menu>
      <mixer-channel-monitor .label=${here} .mode=${feed ? (feed.monitor ?? 'in') : 'off'} ?disabled=${!feed}
        .armed=${feed ? !!feed.armed : undefined}
        @monitor-change=${(e: CustomEvent<MonitorMode>) => feed && project.listenTo(bus, feed.bus, feed.stage, e.detail)}
        @arm-change=${(e: CustomEvent<boolean>) => feed && project.listenTo(bus, feed.bus, feed.stage, feed.monitor, e.detail)}>
      </mixer-channel-monitor>
      <music-route-menu caption="Audio To" .label=${here + ' Audio To'} .rows=${to} .value=${current}
        .text=${current === 'main' ? 'Main' : current === 'sends' ? 'Sends Only' : titles.get(current)!}
        .hint=${current === 'main' || current === 'sends' ? undefined : stripHeading(project, current, titles.get(current))}
        @route-choose=${({ detail }: CustomEvent<RouteChoice>) =>
          project.routeStrip(bus, detail.id as Bus | 'main' | 'sends')}></music-route-menu>
    </div>`
  }
  return (bus: Bus, source: boolean | string = false) =>
    html`${guard([...dependencies, bus, source], () => controls(bus, source))}`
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
        const devices = players(project, n).flatMap(d => (d.bypassed ? [] : [d.title]))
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
        disconnect(stripHeading(project, id), () => project.routeStrip(id, 'main'), 'Return to Main · '),
      )}
    ${project.canUndoInput ? html`<button type="button" @click=${() => project.undoInput()}>Undo input</button>` : null}
    ${project.canUndoSubmix ? html`<button type="button" @click=${() => project.undoSubmix()}>Undo strip routing</button>` : null}
  </div>`
}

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
      music-dropdown { font:inherit; cursor:pointer; --drop-focus:#ffdb96 }
      music-dropdown,button,output { width:100%; min-width:0; min-height:36px; padding:6px 8px;
        color:#e8f5f7; border:1px solid #536c78; background:#0e181f; border-radius:5px }
      output { display:flex; align-items:center; color:#bfd0d8 }
      button { background:#84e4c8; color:#0d2925; font-weight:750; border-color:#92f8dc; padding-inline:14px }
      button:enabled:hover { background:#adf8df; color:#132422 }
      button:focus-visible { outline:2px solid #ffdb96; outline-offset:2px }
      fieldset:disabled { opacity:.72 }
      footer { margin-top:7px; font-weight:400; color:#bfd1da; overflow-wrap:anywhere }
      footer[data-error] { color:#ffd198 }
      @container (max-width:630px) {
        fieldset { grid-template-columns:repeat(2,minmax(0,1fr)) }
        music-dropdown,button,output { min-height:42px }
      }
      @media (forced-colors:active) { music-dropdown,button,output { border-color:ButtonText } }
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
    const name = bus ? stripHeading(project, bus.id) + ' · ' + taps[stage] : 'Main'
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
    const { project } = this.transport
    const titles = stripTitles(project)
    return ['Main', ...project.tracks.audio.map(id => stripHeading(project, id, titles.get(id)))]
  }
  /** Clip outputs belong to a host that supplies a deck. WaterfallMusic has no audio tracks. */
  private clipAndSendControls() {
    const sources = this.labels()
    const { project } = this.transport
    const modes = ['legacy', 'pre', 'post'] as const
    const send = (which: 'TapeA' | 'TapeB', label: string) => html`<label>${label}
      ${choiceMenu(
        html,
        { label, choices: ['Legacy · after pan', 'Pre · before pan', 'Post · after Dry'] },
        modes.indexOf(project.sendModes[which]),
        n => project.setSendMode(which, modes[n]!),
      )}
    </label>`
    return html`<fieldset ?disabled=${!!this.job}>
        ${
          !this.clips || project.instruments.legacy
            ? null
            : ([0, 1] as const).map(
                slot =>
                  html`<label>Clip ${slot + 1} output ${choiceMenu(
                    html,
                    { label: 'Clip ' + (slot + 1) + ' output', choices: [...sources.slice(1), 'No Output'] },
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
        <label>Audio From ${choiceMenu(html, { label: 'Audio From', choices: sources }, selected, n => {
          this.source = ids[n - 1]
          this.refresh()
        })}</label>
        <label>Tap ${
          this.source
            ? choiceMenu(html, { label: 'Audio tap', choices: taps }, this.stage, n => {
                this.stage = n
                this.refresh()
              })
            : html`<output>Main out</output>`
        }</label>
        <label>Print to ${
          this.clips
            ? choiceMenu(
                html,
                { label: 'Print to', choices: ['Track 1', 'Track 2', 'WAV file'] },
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
