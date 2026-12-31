import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { checkField } from '@waterfallsim/studio/ui/preference-fields'
import { channelTitle, channelTitles } from '@waterfallmusic/sdk/channel-title'
import { choiceMenu, rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import type { MusicKey } from '@waterfallmusic/sdk/key'
import '@waterfallmusic/sdk/key'
import { generatorParts } from '@waterfallmusic/sdk/generators/bank'
import { clipBytes, partsBytes } from '@waterfallmusic/sdk/generators/clip'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { renderLimit, renderSong, renderStrips } from '@waterfallmusic/sdk/transport'
import { peakLevel, wave, type WaveBits } from '@waterfallmusic/sdk/wave'
import { zip, zipLimit, type ZipEntry } from '@waterfallmusic/sdk/zip'

export interface ExportChoices {
  /** Main, every strip with something routed to it, or one strip. */
  track: 'main' | 'all' | Bus
  bits: WaveBits
  /** Raise the highest peak of each file to full scale. */
  normalize: boolean
  /** Add what rings after the end to the beginning, without changing the length. */
  loop: boolean
  /** Play each strip alone through the returns and the main effects. */
  mixed: boolean
}
const usual: ExportChoices = { track: 'main', bits: 16, normalize: false, loop: false, mixed: false }
const depths: readonly WaveBits[] = [16, 24, 32]
// Below −100 dBFS. No bit depth offered here makes that worth a file.
const silence = 1e-5

const fileName = (label: string, type: 'wav' | 'mid' = 'wav') =>
  label
    .replaceAll(' · ', ' - ')
    // biome-ignore lint/suspicious/noControlCharactersInRegex: file systems refuse them.
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') +
  '.' +
  type

/** The notes of one MIDI track as they reach its instrument, after every note
 * device. The file holds the pattern once, at the tempo of the song. */
export function exportMidi(project: MusicProject, channel: number, controllers = true) {
  const { sequence } = project
  const { length, bars, tempo } = sequence
  const label = channelTitle(project, channel)
  // Steps are sixteenths here and seconds in the sequence.
  const step = 15 / tempo
  const steps = length * bars
  const notes = sequence.tap(channel, 'channel').map(({ start, end, note, velocity, releaseVelocity }) => ({
    // A note that was delayed past the end sounds at the start of the next round.
    at: (start / step) % steps,
    length: (end - start) / step,
    note,
    velocity,
    ...(releaseVelocity !== undefined && { releaseVelocity }),
  }))
  // Export performance gestures, never a hardware choice or strip setup.
  const moves = controllers
    ? sequence.messages().filter(e => e.automation && (e.bytes[0] & 15) === channel - 1)
    : []
  if (!notes.length && !moves.length) throw Error(label + ' is silent here. No file was saved.')
  const bytes = clipBytes(notes, steps, tempo, channel, moves)
  return { name: fileName(label, 'mid'), blob: new Blob([bytes], { type: 'audio/midi' }) }
}

/** Render one WAV, or an archive with one per strip. The song is copied before
 * this first waits, and aborting the signal rejects without a file. */
export async function exportAudio(
  project: MusicProject,
  { track, bits, normalize, loop, mixed }: ExportChoices,
  { start = 0, seconds = project.sequence.seconds - start }: { start?: number; seconds?: number } = {},
  { signal, progress }: { signal?: AbortSignal; progress?: (done: number) => void } = {},
) {
  const files: ZipEntry[] = []
  const silent: string[] = []
  const clipped: string[] = []
  const options = {
    start,
    wrap: loop,
    ...(signal && { signal }),
    ...(progress && { progress }),
  }
  const add = (label: string, name: string, buffer: AudioBuffer) => {
    const peak = peakLevel(buffer)
    const quiet = peak < silence
    if (quiet) silent.push(label)
    if (quiet && track !== 'main') return
    const file = wave(buffer, 0, { bits, full: normalize && !quiet ? peak : 1 })
    if (file.clipped) clipped.push(label)
    files.push({ name, blob: file.blob })
  }
  if (track === 'main')
    add('Main', 'waterfallmusic.wav', await renderSong(project, seconds, undefined, options))
  else {
    const routed = project.routedStrips()
    const strips = track === 'all' ? project.tracks.audio.filter(bus => routed.includes(bus)) : [track]
    if (!strips.length) throw Error('Nothing plays into an audio track yet. No file was saved.')
    if (strips.length > 1 && (strips.length * seconds * 48000 * bits) / 4 > zipLimit)
      throw RangeError('These tracks need over 4 GB. Choose a shorter length or fewer bits.')
    // A track can be renamed while it renders.
    const labels = new Map(strips.map(bus => [bus, project.audioLabel(bus)]))
    await renderStrips(project, strips, seconds, { ...options, mixed }, (bus, buffer) => {
      const label = labels.get(bus)!
      add(label, fileName(label), buffer)
    })
    if (!files.length)
      throw Error((track === 'all' ? 'Every track' : silent[0]) + ' is silent here. No file was saved.')
  }
  const only = files.length === 1 ? files[0] : undefined
  const { name, blob } = only ?? {
    name: 'waterfallmusic-tracks.zip',
    blob: await zip(files, undefined, signal),
  }
  signal?.throwIfAborted()
  return { name, blob, silent, clipped }
}

const memory = 'waterfallmusic.export.v1'
/** The last choices made in this browser. A single strip belongs to its song. */
function recall(): ExportChoices {
  try {
    const { track, bits, normalize, loop, mixed } = JSON.parse(localStorage.getItem(memory) ?? '{}')
    return {
      track: track === 'all' ? 'all' : 'main',
      bits: depths.includes(bits) ? bits : 16,
      normalize: normalize === true,
      loop: loop === true,
      mixed: mixed === true,
    }
  } catch {
    return { ...usual }
  }
}

export class MusicExport extends LitElement {
  static override properties = { project: { attribute: false } }
  static override styles = [
    ...foundation,
    css`
      :host { display:grid; gap:12px; padding:12px; color:#21242a; background:#d6d7db; color-scheme:light;
        font:13px/1.4 Arial,sans-serif; container-type:inline-size }
      .row { display:flex; flex-wrap:wrap; align-items:end; gap:8px 12px }
      .fields label { display:grid; gap:3px; font-weight:bold }
      .fields label:first-child { flex:1 1 100% }
      .fields output { align-self:center; margin-top:18px; font:600 13px monospace }
      music-dropdown, input[type=number] { min-height:34px; min-width:0; width:100%; padding:4px 8px; color:#1c2229; background:white;
        border:1px solid #656872; border-radius:4px; font:13px Arial,sans-serif }
      music-dropdown { cursor:pointer; --drop-focus:#24574e }
      input[type=number] { width:84px }
      .checks { display:grid; justify-items:start }
      .checks label { display:flex; align-items:center; gap:8px; min-height:32px }
      .checks label:has(:disabled) { color:#4c515a }
      input[type=checkbox] { width:18px; height:18px; margin:0; accent-color:#24574e }
      music-key { display:inline-grid; place-items:center; box-sizing:border-box; min-height:36px; font:bold 13px Arial,sans-serif; cursor:pointer; padding:4px 16px; border-radius:4px; color:#1c2229;
        background:linear-gradient(#fff,#bcbfc7); box-shadow:inset 0 1px white,0 1px 1px #2224;
        border:1px solid #656872 }
      music-key:hover { background:white; color:#12171d }
      .export { background:#24574e; color:white; box-shadow:inset 0 1px #458879; border-color:#0c302a }
      .export:hover { background:#143c37; color:white }
      music-key:disabled { opacity:.55; pointer-events:none }
      music-key[data-ring], .checks label:has(:focus-visible) { text-decoration:underline; text-underline-offset:3px }
      :is(music-dropdown,input[type=number]):focus { background:#dcf5ea }
      progress { flex:1 1 90px; min-width:0; height:12px; accent-color:#24574e }
      .row.actions { align-items:center }
      p { margin:0; font-weight:bold; overflow-wrap:anywhere }
      p:empty { display:none }
      @media (pointer:coarse) {
        music-key, music-dropdown, input[type=number], .checks label { min-height:44px }
      }
    `,
  ]
  declare project: MusicProject
  /** Receives the finished file and a name for it. */
  declare save: (blob: Blob, name: string) => void
  private choices = recall()
  // Bars counted from zero. Until a length is chosen, export to the end of the song.
  private song?: object
  private owner: string | undefined
  /** The MIDI track to save as notes, in place of the sound above. */
  private midi: number | undefined
  private controllers = true
  private destination = 'file'
  private start = 0
  private bars: number | undefined
  private job: AbortController | undefined
  private done = 0
  private notice = ''
  private failed = false
  private scope: AbortController | undefined
  private readonly action = createRef<MusicKey>()
  private readonly stopper = createRef<MusicKey>()

  /** Put the keyboard on Export, so that Enter saves the whole song. */
  focusExport() {
    this.action.value?.focus()
  }

  private listen() {
    this.scope?.abort()
    this.scope = new AbortController()
    const refresh = () => this.requestUpdate()
    for (const type of ['change', 'tracks', 'audio-name'])
      this.project.addEventListener(type, refresh, { signal: this.scope.signal })
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.project) this.listen()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.scope?.abort()
    this.cancel()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('project') && this.isConnected) this.listen()
    const { project } = this
    if (this.song !== project.scene) {
      this.song = project.scene
      this.start = 0
      this.bars = undefined
      this.midi = undefined
      this.notice = ''
      this.failed = false
    }
    if (this.midi && this.owner !== project.trackId(this.midi)) this.midi = undefined
    const { track } = this.choices
    if (track !== 'main' && track !== 'all' && this.owner !== project.trackId(track))
      this.choices = { ...this.choices, track: 'main' }
  }

  private choose(change: Partial<ExportChoices>) {
    this.choices = { ...this.choices, ...change }
    const { track } = this.choices
    if (change.track && track !== 'main' && track !== 'all') this.owner = this.project.trackId(track)
    try {
      localStorage.setItem(memory, JSON.stringify(this.choices))
    } catch {
      // A browser without storage starts from the usual choices next time.
    }
    this.requestUpdate()
  }
  /** Read the span against the song as it is now. An edit can shorten it. */
  private span() {
    const { sequence } = this.project
    const bar = sequence.seconds / sequence.bars
    const song = sequence.bars
    const start = Math.min(this.start, song - 1)
    return { bar, song, start, bars: this.bars ?? song - start }
  }
  private get track() {
    const { track } = this.choices
    return track === 'main' || track === 'all' || this.project.tracks.audio.includes(track) ? track : 'main'
  }

  /** The rows of the menu are sounds first and then MIDI tracks. */
  private chooseTrack(id: string) {
    this.destination = 'file'
    this.notice = ''
    this.failed = false
    this.midi = this.project.tracks.midi.find(n => 'midi' + n === id)
    if (!this.midi) return this.choose({ track: id as ExportChoices['track'] })
    this.owner = this.project.trackId(this.midi)
    this.requestUpdate()
  }

  private partSource(channel: number) {
    const s = this.project.sequence
    const track = s.rollTrack(channel)
    if (!track) return
    const parts = generatorParts(s.generator(track), s.length)
    return parts && { track, parts }
  }

  private cancel = () => this.job?.abort()
  private saveMidi(channel: number) {
    try {
      const { project, destination } = this
      const { sequence } = project
      if (destination === 'file') {
        const { name, blob } = exportMidi(project, channel, this.controllers)
        this.save(blob, name)
        this.notice = 'Exported ' + name + '.'
      } else {
        const source = destination === 'notes' ? undefined : this.partSource(channel)
        if (destination !== 'notes' && !source) throw Error('Choose a track with separate parts.')
        if (destination === 'file-parts' && source) {
          const bytes = partsBytes(source.parts, sequence.length, sequence.tempo, channel)
          const name = fileName(channelTitle(project, channel) + ' - parts', 'mid')
          this.save(new Blob([bytes], { type: 'audio/midi' }), name)
          this.notice = 'Exported ' + name + '.'
        } else {
          const part = destination.startsWith('part-') ? Number(destination.slice(5)) : undefined
          const added = project.printMidi(channel, source?.track, part)
          this.notice =
            'Created muted MIDI ' + (added.length === 1 ? 'track ' : 'tracks ') + added.join(', ') + '.'
        }
      }
      this.failed = false
    } catch (error) {
      this.failed = true
      this.notice = (error as Error).message
    }
    this.requestUpdate()
  }
  private export = async () => {
    if (this.job) return
    if (this.midi) return this.saveMidi(this.midi)
    const job = new AbortController()
    const { bar, start, bars } = this.span()
    this.job = job
    this.done = 0
    this.notice = ''
    this.failed = false
    // The pressed button is disabled now. Keep the keyboard in the window.
    const held = this.action.value?.matches(':focus')
    this.requestUpdate()
    void this.updateComplete.then(() => held && this.stopper.value?.focus())
    try {
      // The controls stay open for the next export. This one keeps its own choices.
      const choices = { ...this.choices, track: this.track }
      const result = await exportAudio(
        this.project,
        choices,
        { start: start * bar, seconds: bars * bar },
        {
          signal: job.signal,
          progress: done => {
            this.done = done
            this.requestUpdate()
          },
        },
      )
      this.save(result.blob, result.name)
      this.notice = this.describe(choices, result)
    } catch (error) {
      this.failed = !job.signal.aborted
      this.notice = this.failed ? (error as Error).message : 'Cancelled. No file was saved.'
    }
    const waiting = this.stopper.value?.matches(':focus')
    this.job = undefined
    this.requestUpdate()
    void this.updateComplete.then(() => waiting && this.focusExport())
  }
  private describe({ track }: ExportChoices, result: Awaited<ReturnType<typeof exportAudio>>) {
    const { name, silent, clipped } = result
    const notes = ['Exported ' + name + '.']
    if (track === 'main') {
      if (silent.length) notes.push('It is silent.')
      if (clipped.length) notes.push('It clips.')
    } else {
      if (silent.length) notes.push('Silent: ' + silent.join(', ') + '.')
      if (clipped.length) notes.push('Clipping: ' + clipped.join(', ') + '.')
    }
    return notes.join(' ')
  }

  private check(label: string, key: 'loop' | 'normalize' | 'mixed') {
    return checkField(label, this.choices[key], checked => this.choose({ [key]: checked }))
  }

  protected override render() {
    const { project, track, job, midi } = this
    const { bar, song, start, bars } = this.span()
    const parts = midi && this.partSource(midi)?.parts
    const targets = [
      { id: 'file', label: 'MIDI file' },
      ...(parts ? [{ id: 'file-parts', label: 'MIDI file with separate parts' }] : []),
      { id: 'notes', label: 'Muted track after MIDI effects' },
      ...(parts
        ? [
            { id: 'parts', label: 'Muted tracks for all parts' },
            ...parts.flatMap((hits, i) =>
              hits.length ? [{ id: 'part-' + (i + 1), label: 'Muted track for part ' + (i + 1) }] : [],
            ),
          ]
        : []),
    ]
    if (!targets.some(t => t.id === this.destination)) this.destination = 'file'
    const copy = midi && !this.destination.startsWith('file')
    const action = copy ? (this.destination === 'parts' ? 'Create tracks' : 'Create track') : 'Export'
    const tracks = [
      { id: 'main', label: 'Main' },
      { id: 'all', label: 'All individual tracks' },
      ...project.tracks.audio.map(id => ({ id, label: project.audioLabel(id) })),
      ...[...channelTitles(project)]
        .filter(([n]) => project.tracks.midi.includes(n))
        .map(([n, title]) => ({ id: 'midi' + n, label: title, detail: 'MIDI file', group: 'midi' })),
    ]
    return html`
      <div class="row fields">
        <label>Track${rowMenu(html, { label: 'Track' }, tracks, midi ? 'midi' + midi : track, id =>
          this.chooseTrack(id),
        )}</label>
        ${
          midi
            ? html`<label>Destination${rowMenu(
                html,
                { label: 'MIDI destination' },
                targets,
                this.destination,
                id => {
                  this.destination = id
                  this.notice = ''
                  this.failed = false
                  this.requestUpdate()
                },
              )}</label>`
            : html`${numberField(
                'Start bar',
                start + 1,
                1,
                song,
                'Start bar',
                n => {
                  this.start = n - 1
                  this.requestUpdate()
                },
                true,
              )}
        ${numberField(
          'Length in bars',
          bars,
          1,
          Math.floor(renderLimit / bar + 1e-9),
          'Length in bars',
          n => {
            this.bars = n
            this.requestUpdate()
          },
          true,
        )}
        <output aria-label="Length in seconds">${(bars * bar).toFixed(2)} s</output>
        <label>Bit depth${choiceMenu(
          html,
          {
            label: 'Bit depth',
            choices: depths.map(n => n + ' bit' + (n === 32 ? ' float' : '')),
          },
          depths.indexOf(this.choices.bits),
          index => this.choose({ bits: depths[index]! }),
        )}</label>`
        }
      </div>
      ${
        midi
          ? copy
            ? html`<p>Assign an instrument and unmute the copy to hear it. The source keeps playing.</p>`
            : this.destination === 'file-parts'
              ? html`<p>One track per generator part, before channel effects.</p>`
              : html`<div class="checks">${checkField(
                  'Include MIDI expression and controllers',
                  this.controllers,
                  value => {
                    this.controllers = value
                    this.requestUpdate()
                  },
                )}</div>`
          : html`<div class="checks">
        ${this.check('Render as loop', 'loop')}
        ${this.check('Normalize', 'normalize')}
        ${track === 'main' ? nothing : this.check('Include returns and main effects', 'mixed')}
      </div>`
      }
      <div class="row actions">
        <music-key class="export" label=${action} ${ref(this.action)} ?disabled=${!!job} @click=${this.export}
          @keydown=${(e: KeyboardEvent) => {
            // The Enter that opened this window may still be held down.
            if (e.repeat && e.key === 'Enter') e.preventDefault()
          }}>${action}</music-key>
        ${
          job
            ? html`<progress max="1" .value=${this.done} aria-label="Export progress"></progress>
          <music-key label="Cancel" ${ref(this.stopper)} @click=${this.cancel}>Cancel</music-key>`
            : null
        }
      </div>
      <p role=${this.failed ? 'alert' : 'status'}>${this.notice}</p>
    `
  }
}
customElements.define('music-export', MusicExport)

/** The window and the way to open it with the keyboard on Export. */
export function exportApp(project: MusicProject, save: (blob: Blob, name: string) => void) {
  const panel = createRef<MusicExport>()
  const app: DesktopApp = {
    id: 'export',
    title: 'Export',
    description: 'Save the song or its tracks as WAV or MIDI files.',
    icon: 'audioExport',
    width: 380,
    view: () => html`<music-export ${ref(panel)} .project=${project} .save=${save}></music-export>`,
  }
  return { app, focus: () => panel.value?.focusExport() }
}
