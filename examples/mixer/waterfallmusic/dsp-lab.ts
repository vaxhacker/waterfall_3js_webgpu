import { finishAudioRender, RenderPage } from '@waterfallsim/sdk/audio/render'
import { LitElement, css, html, svg, nothing } from 'lit'
import mixerStyles from './midi-mixer.css'
import { effectOrder } from '@waterfallsim/studio/scene/effect-chains'
import { soundLibrary } from '@waterfallsim/studio/scene/sound-studio'
import type { SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'
import { readyToMove } from '@waterfallsim/sdk/audio/eq/moving-path'
import { rackEQs } from '@waterfallsim/studio/scene/insert-path'
import { avenueNext, avenueTuning, type AvenueTuning } from '@waterfallsim/studio/scene/avenue-tuning'
import { tunedAvenueInsert } from '@waterfallsim/studio/scene/avenue-insert'
import '@waterfallmusic/sdk/dsp-tuning'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { placeLabel } from '@waterfallmusic/sdk/chain-place'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { keyButton, rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/key'
import '@waterfallmusic/sdk/device-browser'
import type { DeviceFitting } from '@waterfallmusic/sdk/device-fit'
import type { DeviceChoice } from '@waterfallmusic/sdk/device-browser'
import {
  addableDevices,
  addStripDevice,
  catalog,
  stripDevices,
  type CatalogEntry,
} from '@waterfallmusic/sdk/track-devices'
import { StripProcessors } from '@waterfallmusic/sdk/constellation/inserts'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { musicProcessing, MusicProject } from '@waterfallmusic/sdk/project'
import { renderSong } from '@waterfallmusic/sdk/transport'
import { analyzeSignal, compareLevels, type StereoSignal } from '@waterfallmusic/sdk/dsp-analysis'
import {
  response,
  bursts,
  impulses,
  modulation,
  isolatedLimiter,
  type OfflinePath,
} from '@waterfallmusic/sdk/dsp-probes'

const tests = { response, bursts, impulses, modulation }
const modes = {
  response: 'Stepped tones',
  bursts: 'Level steps',
  impulses: 'Stereo impulses',
  modulation: 'Steady tone',
}
type Mode = keyof typeof modes
type Source = TrackId | 'output' | 'factory' | 'limiter'
// Hosted effects are inserts too. Use the same list as the chain editor.
const isolated = new Set(addableDevices('strip').map(entry => entry.key))
const measurementFit: DeviceFitting = key =>
  isolated.has(key) || key === 'master:limiter' ? undefined : { state: 'idle', reason: 'Main mix only' }

const devices = (): readonly CatalogEntry[] => [
  ...catalog().map(entry =>
    entry.key === 'strip:EQ' ? { ...entry, words: [...(entry.words ?? []), 'Tideglass'] } : entry,
  ),
  {
    key: 'master:limiter',
    title: 'Master Limiter',
    kind: 'effect',
    folder: 'Main output',
    help: 'Main limiter with the current settings, isolated from the mix.',
    tags: ['Dynamics', 'Limiter'],
    scope: 'song',
  },
]

// Known, symmetric test settings keep a bypassed module from hiding an edit.
// These live only on the lab's temporary strip.
const eqBands = {
  ToneOn: 1,
  Lgain0: 3,
  Rgain0: 3,
  Lgain1: -2,
  Rgain1: -2,
  Lgain2: 2,
  Rgain2: 2,
  Lgain3: 3,
  Rgain3: 3,
}
const detector = { LimiterOn: 1, Lmix: 100, Rmix: 100, Lratio: 75, Rratio: 75 }
const setups = [
  { id: 'program', label: 'Factory program', patch: {} },
  { id: 'rounded', label: 'Rounded Tone', patch: { ...eqBands, rounded: 1 } },
  { id: 'classic', label: 'Classic Tone', patch: eqBands },
  { id: 'original', label: 'Original · 75', patch: { ...detector, style: 0 } },
  { id: 'modern', label: 'Modern · 75', patch: { ...detector, style: 1 } },
  { id: 'limit', label: 'Limit · 75', patch: { ...detector, style: 2 } },
  {
    id: 'filter',
    label: 'Filter · presence',
    patch: {
      FilterOn: 1,
      LhighPass: 2,
      RhighPass: 2,
      LlowPass: 2,
      RlowPass: 2,
      Llift: 3,
      Rlift: 3,
    },
  },
  { id: 'tape', label: 'Tape · 7½', patch: { InputOn: 1, Ltape: 0, Rtape: 0 } },
]

// Use the regular add and patch paths. Closing this temporary project leaves
// just the strip snapshot, with no link back to playback or the user's song.
export function factoryStrip(key: string, program = '', setupId = 'program') {
  const setup = setups.find(item => item.id === setupId)
  if (!setup || (setup.id !== 'program' && key !== 'strip:Avenue')) throw Error('Unknown test setup.')
  const test = new MusicProject()
  try {
    const id = addStripDevice(test, 'Master', key)
    const row = stripDevices(test, 'Master').find(d => d.uid === id)
    if (!row || row.bypassed) throw Error('Cannot prepare the insert.')
    const model = key.startsWith('strip:EQ+:') ? key.split(':')[2] : undefined
    const bank = (row.settings?.factory ?? []).filter(
      p => !model || (p.name !== 'Default' && p.patch.model === model),
    )
    if (model && !bank.length) throw Error('Cannot find the matching EQ+ example.')
    if (key === 'strip:Avenue' && setup.id !== 'program') {
      row.settings!.write(setup.patch)
    } else if (program) {
      const preset = bank.find(p => p.name === program)
      if (!preset) throw Error('Unknown factory program.')
      row.settings!.write(preset.patch)
    }
    return {
      key,
      title: catalog().find(device => device.key === key)?.title ?? row.entry.title,
      names: bank.map(p => p.name),
      program,
      setup,
      path: snapshot(test, 'Master'),
    }
  } finally {
    test.close()
  }
}
type Reading = ReturnType<typeof analyzeSignal> & {
  name: string
  detail: string
  probe?: Awaited<ReturnType<(typeof tests)[keyof typeof tests]>>
}
const read = (v: number | null, unit = '', digits = 2) => (v === null ? '—' : v.toFixed(digits) + unit)
// Hide numerical cancellation below the display floor. A dash remains
// reserved for an unmeasured product (for example above Nyquist).
const distortion = (db: number | null) => (db !== null && db < -140 ? '< −140' : read(db, '', 1))
function decayTable(decays: Awaited<ReturnType<typeof impulses>>['decays']) {
  return html`
    <div class="note">Quiet impulses · both output channels · arrival includes dry sound and latency</div>
    <div class="rows"><table>
      <thead><tr><th>Input</th><th>Arrival ms</th><th>Center ms</th><th>T20 s</th></tr></thead>
      <tbody>${decays.map(
        c => html`<tr><td>${c.source === 'left' ? 'L' : 'R'}</td><td>${read(c.arrivalMs)}</td>
          <td>${read(c.centerMs)}</td><td>${read(c.t20Seconds)}</td></tr>`,
      )}</tbody>
    </table></div>
    <div class="note">Center measures captured energy from arrival. T20 estimates a 60 dB decay.
      A dash means the response was too short, uneven or cut off.</div>`
}

const stereo = (buffer: AudioBuffer): StereoSignal => ({
  left: buffer.getChannelData(0),
  right: buffer.getChannelData(buffer.numberOfChannels > 1 ? 1 : 0),
  rate: buffer.sampleRate,
})

// Snapshot only the strip. Never schedule the song, change a route or connect
// to an output device. Each stimulus enters a new graph with fresh history.
export function isolatedStrip(project: MusicProject, id: TrackId, cancel: AbortSignal): OfflinePath {
  return snapshot(project, id)(cancel)
}

// The five stereo probes need the same room, even when the room itself
// comes from noise. Use playback's room loader and reject a missing recording
// instead of comparing the substitute impulse with the selected room.
function measurementRooms(cancel: AbortSignal) {
  const cache = new Map<number, SpaceLibrary>()
  let missing = false
  let failed = false
  return {
    check() {
      if (failed) throw Error('Room processor unavailable.')
      if (missing) throw Error('Room recording unavailable.')
    },
    forRate({ sampleRate }: OfflineAudioContext) {
      const shared = cache.get(sampleRate)
      if (shared) return shared
      // The first probe is gone when the next one reads. Decode in this page.
      const library = soundLibrary(new OfflineAudioContext(1, 1, sampleRate))
      cancel.addEventListener('abort', library.close, { once: true })
      const spaces: SpaceLibrary = {
        gorge: library.gorge,
        rooms: library.rooms,
        onProcessorFailure() {
          failed = true
        },
        async read(file) {
          try {
            return await library.read(file)
          } catch (error) {
            missing = true
            throw error
          }
        },
      }
      cache.set(sampleRate, spaces)
      return spaces
    },
  }
}

// Playback can continue over a dry route if a processor fails. An offline
// transfer reading must not report that route as the effect's response.
function checkInsertWorklets(rack: ReturnType<typeof createInsert>) {
  if (
    rack.gate?.unavailable ||
    rack.warmth?.unavailable ||
    rack.dub?.unavailable ||
    rack.resonator?.unavailable ||
    rack.rotor?.unavailable ||
    rack.flight?.unavailable ||
    rack.hole?.read().state === 'unavailable' ||
    rack.vent?.read().state === 'unavailable' ||
    (['RIPTIDE', 'MISTBANK', 'UNDERTOW'] as const).some(name => rack.studioEffect(name)?.unavailable)
  )
    throw Error('Insert processor unavailable.')
}

function snapshot(
  project: MusicProject,
  id: TrackId,
): (cancel: AbortSignal, warn?: (text: string) => void, tuning?: AvenueTuning) => OfflinePath {
  // Snapshot hosted slots separately. Their audio factories close over the
  // rack, so never share the live clock or copy the callbacks themselves.
  const settings = structuredClone(project.settings)
  const copies = structuredClone(project.copies)
  const slots = structuredClone(project.constellation)
  const scene = project.scene
  const processors = new StripProcessors(
    () => slots,
    undefined,
    () => scene,
    () => copies,
  )
  const frame = { ...settings, ...musicProcessing, hostedChains: processors.order }
  const root = settings.audioRoot * (project.receiver.tuning / standardA)
  const { tempo, length: barSteps, bars } = project.sequence
  const swing = settings.audioSwing / 100
  // Match the song scheduler's sixteenths, including the restart at each bar.
  // Only the isolated processors hear them. No instrument notes or song events.
  const at = (step: number) => (step + ((step % barSteps) % 2) * swing) * (15 / tempo)
  const plans = rackEQs(frame, [id])
  const hasRoom =
    effectOrder(settings, id).includes('Reverb') ||
    Object.values(copies).some(copy => copy.strip === id && 'effect' in copy && copy.effect === 'Reverb')
  return (cancel, warn, tuning) => {
    const mount = tuning && tuning !== avenueTuning.defaults ? tunedAvenueInsert(tuning) : undefined
    const spaces = hasRoom ? measurementRooms(cancel) : undefined
    const measure = async ({ left, right, rate }: StereoSignal, page: RenderPage) => {
      cancel.throwIfAborted()
      const ctx = await page.open(2, left.length, rate)
      cancel.throwIfAborted()
      // As in export, a moving band must be ready at the first sample.
      // A live EQ can rest while loading, which would skew an offline reading.
      if (plans.length) {
        await readyToMove(ctx, () => plans)
        cancel.throwIfAborted()
      }
      const source = ctx.createBufferSource()
      const buffer = ctx.createBuffer(2, left.length, rate)
      buffer.getChannelData(0).set(left)
      buffer.getChannelData(1).set(right)
      source.buffer = buffer
      const clock = processors.clock(ctx)
      clock.update({}, root, tempo)
      clock.begin(0)
      // The isolated Master owns the final insert, just like the shared
      // output of the two playback decks. A deck alone skips Avenue.
      const rack = createInsert(
        id,
        source,
        ctx.destination,
        undefined,
        undefined,
        spaces?.forRate(ctx),
        id === 'Master',
        mount,
      )
      function checkEffects() {
        clock.check()
        if (frame.avenue?.[id]?.patch.power && !rack.avenue?.processing)
          throw Error('Avenue did not start. Check AudioWorklet support and try again.')
        // A live rack can fall back to dry audio. Measuring that fallback
        // would give a valid-looking response for a processor that failed.
        for (const [name, meter] of [
          ['Converter', rack.converter],
          ['Glue', rack.glue],
          ['Tape', rack.tape],
        ] as const) {
          if (meter?.state === 'unavailable')
            throw Error(`${name} failed. Check AudioWorklet support and try again.`)
        }
      }
      try {
        rack.update(frame)
        // Offline worklets collect their initial commands during construction.
        if (frame.hostedChains[id]?.length) {
          for (let step = 0, time = 0; time < left.length / rate; step++) {
            const next = at(step + 1)
            clock.pulse(
              { step, time, seconds: next - time, barSteps, loopSteps: barSteps * bars, swing, root },
              {},
              0,
            )
            time = next
          }
        }
        await rack.ready
        cancel.throwIfAborted()
        spaces?.check()
        checkInsertWorklets(rack)
        checkEffects()
        if (rack.glue?.state === 'waiting') warn?.('No external key. Glue passes dry audio.')
        source.start()
        const result = await page.during(ctx.startRendering())
        cancel.throwIfAborted()
        spaces?.check()
        checkInsertWorklets(rack)
        checkEffects()
        await finishAudioRender(ctx, cancel)
        // Copy the channels out of the frame that is about to go.
        const heard = stereo(result)
        return {
          left: new Float32Array(heard.left),
          right: new Float32Array(heard.right),
          rate: heard.rate,
          latencyFrames: Math.round(rack.seconds * rate),
        }
      } finally {
        rack.close()
        clock.stop()
        source.disconnect()
      }
    }
    return async input => {
      const page = new RenderPage()
      try {
        return await measure(input, page)
      } finally {
        page.close()
      }
    }
  }
}

const series = (values: (number | null)[], min: number, max: number, bridge = false) => {
  let path = '',
    open = false
  for (const [i, y] of values.entries()) {
    if (y === null) {
      if (!bridge) open = false
      continue
    }
    const x = (i * 640) / Math.max(1, values.length - 1)
    const v = 160 * Math.min(1, Math.max(0, (max - y) / (max - min)))
    // A lone bucket between two silent intervals would be an invisible move.
    if (!bridge && !open && values[i + 1] == null) {
      path += `M${Math.max(0, x - 1.5).toFixed(1)} ${v.toFixed(1)}H${Math.min(640, x + 1.5).toFixed(1)}`
      continue
    }
    path += `${(open ? 'L' : 'M') + x.toFixed(1)} ${v.toFixed(1)}`
    open = true
  }
  return path
}

export class MusicDspLab extends LitElement {
  static override properties = { project: { attribute: false } }
  static override styles = [
    ...foundation,
    mixerStyles,
    css`
    :host{background:var(--case);font:13px/1.4 system-ui,sans-serif;font-variant-numeric:tabular-nums;min-width:0}
    dsp-tuning-editor[hidden]{display:none}
    .lab{display:grid;gap:10px;padding:12px;min-width:0;grid-template-columns:minmax(0,1fr)}
    .controls,.bar,nav,.key{display:flex;flex-wrap:wrap;align-items:end;gap:7px}
    label{display:grid;flex:1 1 142px;min-width:0;font-weight:bold;gap:3px}
    dsp-tuning-editor::part(key),dsp-tuning-editor::part(menu),
    :is(button,music-key,music-dropdown){min-height:36px;min-width:0}
    dsp-tuning-editor::part(key):focus-visible,dsp-tuning-editor::part(menu):focus-within,
    :is(button:focus-visible,music-key[data-ring],music-dropdown:focus-within){background:var(--lit);color:var(--ink)}
    .views music-key[aria-pressed=true][data-ring]{background:var(--accent);box-shadow:inset 0 0 0 2px var(--ink)}
    .source{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
    .source span{color:var(--ui-muted);font-size:12px}
    .screen{background:#102027;border:1px solid #071216;border-radius:6px;box-shadow:inset 0 1px 5px #0007,0 1px #fff9;
      color:#d8e6e6;padding:12px;display:grid;gap:12px;min-width:0;font-family:ui-monospace,monospace}
    .meters{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px}
    .meters span{color:#a1b9c2;font-size:11px}
    strong{display:block;color:#80ead8;font-size:17px;line-height:1.35}
    .key{justify-content:space-between;overflow-wrap:anywhere;color:#83ead6}
    .key span{color:#ffca81}
    .chart{display:grid;grid-template-columns:35px 1fr;gap:5px;font-size:11px;color:#adc0c8}
    .scale,.ticks{display:flex;justify-content:space-between}
    .scale{flex-direction:column;text-align:right}
    .ticks{grid-column:2}
    svg{display:block;width:100%;height:clamp(125px,25cqw,195px);background:#0a171e}
    .note{color:#bfd2d8;font-size:12px;overflow-wrap:anywhere}
    .rows{overflow-x:auto}
    table{border-collapse:collapse;width:100%;font-size:12px;text-align:right;white-space:nowrap}
    th,td{padding:5px;border-bottom:1px solid #2b414b}
    th{font-weight:400;color:#a0bdc7}
    th:first-child,td:first-child{text-align:left}
    .bar{align-items:center;justify-content:flex-end}
    .source [role=alert]{color:var(--accent);font-weight:bold}
    nav :is(button,music-key){flex:1;white-space:nowrap}
    @container(max-width:460px){
      .lab{padding:8px;gap:8px}.screen{padding:9px}.controls .primary{width:100%}
      dsp-tuning-editor::part(key),dsp-tuning-editor::part(menu),
      :is(button,music-key,music-dropdown){min-height:44px;padding-inline:8px}
      .meters{grid-template-columns:repeat(2,minmax(0,1fr))}
      strong{font-size:15px}.meters span{font-size:10px}
    }
  `,
  ]
  declare project: MusicProject
  private source: Source = 'Master'
  private factory?: ReturnType<typeof factoryStrip>
  private tuning = avenueTuning.defaults
  // Keep the last edit aboard when ye switch to Stock or Next to
  // compare them. A pinned reading already owns its label and signal.
  private edited?: AvenueTuning
  private revision = 0
  private editing = false
  private get avenue() {
    return this.source === 'factory' && this.factory?.key === 'strip:Avenue'
  }
  private readonly entries = devices()
  private mode: Mode = 'response'
  private current: Reading | undefined
  private pinned: Reading | undefined
  private page: 'Probe' | 'Spectrum' | 'Envelope' = 'Probe'
  private job: AbortController | undefined
  private notice = ''
  private failed = false
  private readonly refresh = () => {
    if (
      this.source !== 'Master' &&
      this.source !== 'factory' &&
      this.source !== 'limiter' &&
      this.source !== 'output' &&
      !this.project.hasStrip(this.source)
    )
      this.source = 'Master'
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.project?.addEventListener('tracks', this.refresh)
    this.project?.addEventListener('audio-name', this.refresh)
  }
  override disconnectedCallback() {
    this.project?.removeEventListener('tracks', this.refresh)
    this.project?.removeEventListener('audio-name', this.refresh)
    this.cancel()
    super.disconnectedCallback()
  }
  private cancel() {
    this.job?.abort()
    this.job = undefined
    this.notice = ''
    this.requestUpdate()
  }
  private fail(error: unknown, fallback: string) {
    // Keep the pinned comparison, but never offer the last reading as a new result.
    this.current = undefined
    this.failed = true
    this.notice = error instanceof Error ? error.message : fallback
  }
  private async run() {
    if (this.job) return
    const { project, source, mode } = this
    const job = new AbortController()
    this.job = job
    this.notice = 'Measuring offline…'
    this.editing = false
    this.failed = false
    this.requestUpdate()
    try {
      const name =
        source === 'factory'
          ? this.factory!.title +
            ' · ' +
            (this.factory!.setup.id === 'program'
              ? this.factory!.program || 'As added'
              : this.factory!.setup.label) +
            (this.avenue ? ' · ' + this.profileLabel() : '')
          : source === 'output'
            ? 'Main mix'
            : source === 'Master'
              ? 'Main inserts'
              : source === 'limiter'
                ? 'Main limiter (on)'
                : placeLabel(project, source)
      let warning = ''
      const warn = (text: string) => {
        warning = text
      }
      let next: Reading
      if (source === 'output') {
        const duration = Math.min(12, project.sequence.seconds)
        if (!(duration > 0)) throw Error('The song is empty.')
        const buffer = await renderSong(project, duration, undefined, { signal: job.signal, wrap: false })
        next = { name, detail: 'From the song start', ...analyzeSignal(stereo(buffer)) }
      } else {
        const strip =
          source === 'factory'
            ? this.factory!.path(job.signal, warn, this.avenue ? this.tuning : undefined)
            : source === 'limiter'
              ? isolatedLimiter({ ...project.settings, ...musicProcessing }, job.signal)
              : snapshot(project, source)(job.signal, warn)
        const probe = await tests[mode](strip)
        next = { name, detail: modes[mode], ...analyzeSignal(probe.signal), probe }
      }
      if (this.job !== job) return
      if (warning) next.detail += ` · ${warning}`
      this.current = next
      this.page = next.probe ? 'Probe' : 'Spectrum'
      this.notice = next.stats.peakDb === null ? 'Silent capture' : ''
    } catch (e) {
      if (this.job !== job) return
      this.fail(e, 'Could not measure this source.')
    } finally {
      if (this.job === job) {
        job.abort()
        this.job = undefined
        this.requestUpdate()
      }
    }
  }

  private chart(values: (number | null)[], other: (number | null)[], ticks: string[], lo = -90, hi = 10) {
    return html`<div class="chart">
      <div class="scale">${[0, 1, 2, 3, 4].map(i => html`<span>${hi - ((hi - lo) * i) / 4}</span>`)}</div>
      <svg viewBox="0 0 640 160" preserveAspectRatio="none" role="img" aria-label=${`${this.page} measurement plot`}>
        ${[0, 1, 2, 3, 4].map(i => svg`<path stroke="#243842" d=${`M0 ${i * 40}h640 M${i * 160} 0v160`}/>`)}
        <path fill="none" stroke="#ffca81" stroke-width="1.6" vector-effect="non-scaling-stroke" d=${series(other, lo, hi, this.page === 'Spectrum')}/>
        <path fill="none" stroke="#80ead8" stroke-width="2" vector-effect="non-scaling-stroke" d=${series(values, lo, hi, this.page === 'Spectrum')}/>
      </svg><div class="ticks">${ticks.map(t => html`<span>${t}</span>`)}</div>
    </div>`
  }
  private probe(p: NonNullable<Reading['probe']>) {
    if ('grid' in p)
      return html`
      <div class="note">Gain dB · input dBFS · H2/H3 in dBc at −6 dBFS · ${p.latencyFrames} frames of ${p.estimated ? 'estimated' : 'reported'} delay removed</div>
      <div class="rows"><table><thead><tr><th>Hz</th>${p.inputs.map(v => html`<th>${v}</th>`)}<th>H2</th><th>H3</th></tr></thead>
      <tbody>${p.grid
        .filter(cell => cell.db === -6)
        .map(
          cell => html`<tr><td>${cell.hz}</td>
      ${p.grid.filter(c => c.hz === cell.hz).map(c => html`<td style=${`background:rgba(${c.gain !== null && c.gain < 0 ? '30,124,186' : '190,104,35'},${Math.min(0.78, Math.abs(c.gain ?? 0) / 12)})`}>${read(c.gain, '', 1)}</td>`)}
      <td>${distortion(cell.h2)}</td><td>${distortion(cell.h3)}</td></tr>`,
        )}</tbody></table></div>
      <div class="note">700 + 1900 Hz · intermodulation in dBc</div>
      <div>${p.intermodulation.map(c => distortion(c.imd)).join(' / ')}</div>`
    if ('paths' in p)
      return html`
      <div class="note">2 s · input first · meters for quiet L impulse</div>
      <div class="rows"><table><thead><tr><th>Path</th><th>Peak dB</th><th>At ms</th><th>After 80 ms</th><th>Scale Δ dB</th></tr></thead>
      <tbody>${p.paths.map(
        c => html`<tr><td>${c.source === 'left' ? 'L' : 'R'}${c.dest === 'left' ? 'L' : 'R'}</td>
      <td>${read(c.peak)}</td><td>${read(c.peakMs)}</td><td>${read(c.latePercent, '%', 1)}</td><td>${read(c.scaleError, '', 1)}</td></tr>`,
      )}</tbody></table></div>
      <div class="note">Scale Δ · level dependence in dB
      ${p.paths.some(c => c.unfinished) ? '· tail beyond 2 s possible' : ''}</div>
      ${decayTable(p.decays)}`
    if ('changes' in p)
      return html`<div class="note">Gain dB · 1 ms · ${p.latencyFrames} frames of ${p.estimated ? 'estimated' : 'reported'} delay removed · negative attack for lookahead</div>
      ${this.chart(p.gain, [], ['0', '0.75', '1.5', '2.25', '3 s'], -48, 16)}
      <div class="rows"><table><thead><tr><th>Burst</th><th>Cut dB</th><th>Attack 50%</th><th>Recovery 50%</th></tr></thead>
      <tbody>${p.changes.map(c => html`<tr><td>${c.duration} ms</td><td>${read(c.cut)}</td><td>${read(c.attack, ' ms', 0)}</td><td>${c.unfinished ? '≥900 ms' : read(c.recovery, ' ms', 0)}</td></tr>`)}</tbody></table></div>`
    const [l, r] = p.channels
    return html`<div class="note">1 kHz drift in Hz · 10 ms · L mint · R amber</div>
    ${this.chart(
      l.trace.map(c => c.hz),
      r.trace.map(c => c.hz),
      ['0', '1.25', '2.5', '3.75', '5 s'],
      -10,
      10,
    )}
    <div>Span L ${read(l.range, ' Hz')} · R ${read(r.range, ' Hz')}</div>`
  }
  private screen(result: Reading) {
    const { stats, probe } = result
    const ref = this.pinned
    const diff = ref && compareLevels(stats, ref.stats)
    const seconds = stats.frames / stats.rate
    const plot = this.page === 'Spectrum'
    const chart = (r: Reading) => (plot ? r.spectrum : r.envelope).map(v => v.db)
    const overlay = ref && (plot || ref.stats.frames / ref.stats.rate === seconds)
    const label = (r: Reading) => `${r.name} · ${r.detail}`
    return html`
    <nav aria-label="View">${(['Probe', 'Spectrum', 'Envelope'] as const).map(page =>
      page === 'Probe' && !probe
        ? nothing
        : keyButton(html, { label: page, pressed: this.page === page }, page, () => {
            this.page = page
            this.requestUpdate()
          }),
    )}</nav>
    <div class="screen">
      <div class="key"><b>${label(result)}</b>${ref ? html`<span>Ref · ${label(ref)}</span>` : nothing}</div>
      <div class="meters">${[
        ['Sample dBFS', read(stats.peakDb)],
        ['True peak dBTP', read(stats.truePeakDb)],
        ['Integrated LUFS', read(stats.lufs)],
        ['RMS dBFS', read(stats.rmsDb)],
        ['Crest dB', read(stats.crestDb)],
        ['Correlation', read(stats.correlation)],
        ['Side', read(stats.sidePercent, '%', 1)],
        ['Over ±1', String(stats.overs)],
      ].map(([k, v]) => html`<span>${k}<strong>${v}</strong></span>`)}</div>
      ${stats.truePeakDb !== null && stats.truePeakDb > -1 ? html`<div class="key"><span>Trim to −1 dBTP · −${read(Math.ceil((stats.truePeakDb + 1) * 10) / 10, ' dB', 1)}</span></div>` : nothing}
      ${diff ? html`<div class="note">Current − reference · RMS ${read(diff.gain, ' dB')} · peak ${read(diff.peak, ' dB')} · suggested trim ${read(diff.trim === null ? null : Math.floor(diff.trim * 100) / 100, ' dB')} capped at −1 dBTP</div>` : nothing}
      ${
        this.page === 'Probe' && probe
          ? this.probe(probe)
          : html`
        <div class="note">${plot ? 'Averaged spectrum · dBFS' : 'Window RMS · dBFS'}
          ${ref && !overlay ? ' · reference length differs' : ''}</div>
        ${this.chart(chart(result), overlay ? chart(ref) : [], plot ? ['20', '112', '632', '3.56k', '20k Hz'] : Array.from({ length: 5 }, (_, i) => read((seconds * i) / 4, ' s', 2)))}
      `
      }
      <div class="note">${stats.rate / 1000} kHz · ${read(seconds, ' s')} · ${stats.frames.toLocaleString()} frames</div>
    </div>`
  }

  private profileLabel() {
    if (this.tuning === avenueNext) return 'Next'
    return this.tuning === avenueTuning.defaults ? 'Stock' : 'Edit ' + this.revision
  }

  private calibration() {
    const row = this.factory!
    const profiles = [
      { id: 'stock', label: 'Stock', values: avenueTuning.defaults },
      { id: 'next', label: 'Next', values: avenueNext },
    ]
    if (this.edited) profiles.push({ id: 'edit', label: 'Edit ' + this.revision, values: this.edited })
    return html`<div class="controls views">
      <label>Avenue setup${rowMenu(
        html,
        { label: 'Avenue setup', disabled: !!this.job },
        setups,
        row.setup.id,
        id => this.chooseDevice(row.key, row.program, id),
      )}</label>
      <label>Tuning profile${rowMenu(
        html,
        { label: 'Tuning profile', disabled: !!this.job },
        profiles,
        profiles.find(profile => profile.values === this.tuning)!.id,
        id => {
          if (this.job) return
          this.tuning = profiles.find(profile => profile.id === id)!.values
          this.requestUpdate()
        },
      )}</label>
      ${(['Results', 'Tuning'] as const).map(view =>
        keyButton(
          html,
          { label: view, pressed: this.editing === (view === 'Tuning'), disabled: !!this.job },
          view,
          () => {
            this.editing = view === 'Tuning'
            this.requestUpdate()
          },
        ),
      )}
    </div>
    <dsp-tuning-editor ?hidden=${!this.editing} .schema=${avenueTuning} .values=${this.tuning}
      .group=${row.setup.id === 'program' ? undefined : row.setup.id}
      @tuning-change=${(e: CustomEvent<AvenueTuning>) => {
        if (this.job) return
        const next = avenueTuning.create(e.detail)
        if (next === this.tuning) return
        this.tuning = next
        if (next !== avenueTuning.defaults) {
          this.edited = next
          this.revision++
        }
        this.requestUpdate()
      }}></dsp-tuning-editor>`
  }

  private chooseDevice(key: string, program = '', setup = 'program') {
    try {
      if (isolated.has(key)) {
        this.factory = factoryStrip(key, program, setup)
        this.source = 'factory'
      } else {
        this.source = key === 'master:limiter' ? 'limiter' : 'output'
      }
      this.notice = ''
      this.failed = false
    } catch (error) {
      this.fail(error, 'Cannot open this device.')
    }
    this.requestUpdate()
  }

  protected override render() {
    const { source, mode, current, job } = this
    const showResult = current && !(this.avenue && this.editing)
    const reference = this.pinned ? 'Replace reference' : 'Pin reference'
    const tracks = new Set([
      ...this.project.tracks.audio,
      ...this.project.returns.map(id => this.project.returnChannel(id)),
    ])
    const sources = [
      { id: 'Master', label: 'Main inserts' },
      ...(this.factory ? [{ id: 'factory', label: this.factory.title }] : []),
      ...Array.from(tracks, id => ({ id, label: `${placeLabel(this.project, id)} inserts` })),
      { id: 'limiter', label: 'Main limiter (on)' },
      { id: 'output', label: 'Main mix' },
    ]
    return html`<div class="lab">
      <div class="controls">
        <label>Source${rowMenu(html, { label: 'Source', disabled: !!job }, sources, source, id => {
          this.source = id as Source
          this.failed = false
          this.notice = ''
          this.requestUpdate()
        })}</label>
        ${
          source === 'output'
            ? nothing
            : html`<label>Signal${rowMenu(
                html,
                { label: 'Signal', disabled: !!job },
                Object.entries(modes).map(([id, label]) => ({ id, label })),
                mode,
                id => {
                  this.mode = id as Mode
                  this.requestUpdate()
                },
              )}</label>`
        }
        ${
          source === 'factory' && this.factory?.names.length && this.factory.setup.id === 'program'
            ? html`
          <label>Factory program${rowMenu(
            html,
            { label: 'Factory program', disabled: !!job },
            [{ id: '', label: 'As added' }, ...this.factory.names.map(name => ({ id: name, label: name }))],
            this.factory.program,
            name => this.chooseDevice(this.factory!.key, name),
          )}</label>`
            : nothing
        }
        ${
          job
            ? keyButton(html, { label: 'Cancel', class: 'primary' }, 'Cancel', () => this.cancel())
            : keyButton(html, { label: 'Measure', class: 'primary' }, 'Measure', () => void this.run())
        }
      </div>
      <div class="source">
        <music-add-device .entries=${this.entries} .fit=${measurementFit} target="DSP Lab" .label=${'Browse devices · ' + this.entries.length}
          ?inert=${!!job} @add-device=${(event: CustomEvent<DeviceChoice>) => {
            event.stopPropagation()
            if (!this.job) this.chooseDevice(event.detail.key)
          }}></music-add-device>
        <span role=${this.failed ? 'alert' : 'status'}>${
          this.notice ||
          (source === 'factory'
            ? 'Isolated insert'
            : source === 'output'
              ? 'Main mix · up to 12 s'
              : source === 'limiter'
                ? 'Isolated main limiter'
                : 'Inserts · pre-fader')
        }</span>
      </div>
      ${this.avenue ? this.calibration() : nothing}
      ${showResult ? this.screen(current) : nothing}
      ${
        showResult
          ? html`<div class="bar">
        ${keyButton(
          html,
          {
            label: reference,
            disabled: !!job || current === this.pinned,
          },
          reference,
          () => {
            if (this.job || this.current !== current) return
            this.pinned = current
            this.requestUpdate()
          },
        )}
        ${
          this.pinned
            ? keyButton(html, { label: 'Clear reference', disabled: !!job }, 'Clear reference', () => {
                this.pinned = undefined
                this.requestUpdate()
              })
            : nothing
        }
      </div>`
          : nothing
      }
    </div>`
  }
}
customElements.define('music-dsp-lab', MusicDspLab)
export function dspLabApp(project: MusicProject): DesktopApp {
  return {
    id: 'dsp-lab',
    title: 'DSP Lab',
    icon: 'meter',
    description: 'Measure frequency response, dynamics and stereo levels offline.',
    width: 700,
    view: () => html`<music-dsp-lab .project=${project}></music-dsp-lab>`,
  }
}
