import { css, html, LitElement, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { checkField } from '@waterfallsim/studio/ui/preference-fields'
import { channelTitle, channelTitles } from '@waterfallmusic/sdk/channel-title'
import { choiceMenu, rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import type { MusicKey } from '@waterfallmusic/sdk/key'
import '@waterfallmusic/sdk/key'
import { clipBytes } from '@waterfallmusic/sdk/generators/clip'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { renderLimit, renderSong } from '@waterfallmusic/sdk/transport'
import { peakLevel, wave, type WaveBits } from '@waterfallmusic/sdk/wave'

export interface ExportChoices {
  bits: WaveBits
  /** Raise the highest peak of the mix to full scale. */
  normalize: boolean
  /** Add what rings after the end to the beginning, without changing the length. */
  loop: boolean
}
const usual: ExportChoices = { bits: 16, normalize: false, loop: false }
const depths: readonly WaveBits[] = [16, 24, 32]
// Avoid amplifying near-silence when normalizing the mix.
const normalizationFloor = 1e-5

const midiName = (label: string) =>
  label
    .replaceAll(' · ', ' - ')
    // biome-ignore lint/suspicious/noControlCharactersInRegex: file systems refuse them.
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') + '.mid'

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
  return { name: midiName(label), blob: new Blob([bytes], { type: 'audio/midi' }) }
}

// The clock's bar length includes the selected number of sixteenths.
function timing({ sequence }: MusicProject) {
  const bar = sequence.seconds / sequence.bars
  return { bar, max: Math.floor(renderLimit / bar + 1e-9) }
}

/** Render exactly this many bars from the first downbeat into a single stereo file. */
export async function exportAudio(
  project: MusicProject,
  { bits, normalize, loop }: ExportChoices,
  bars: number,
  { signal, progress }: { signal?: AbortSignal; progress?: (done: number) => void } = {},
) {
  const { bar, max } = timing(project)
  if (!Number.isSafeInteger(bars) || bars < 1 || bars > max)
    throw new RangeError('Enter a whole number of bars from 1 to ' + max + '.')
  const buffer = await renderSong(project, Math.min(renderLimit, bars * bar), undefined, {
    wrap: loop,
    ...(signal && { signal }),
    ...(progress && { progress }),
  })
  signal?.throwIfAborted()
  const peak = normalize ? peakLevel(buffer) : 0
  const { blob, clipped, silent } = wave(buffer, 0, { bits, full: peak >= normalizationFloor ? peak : 1 })
  return { name: 'waterfallmusic.wav', blob, silent, clipped }
}

const memory = 'waterfallmusic.export.v1'
/** Read only format preferences. Old sessions could remember a strip selection. */
function recall(): ExportChoices {
  try {
    const { bits, normalize, loop } = JSON.parse(localStorage.getItem(memory) ?? '{}')
    return {
      bits: depths.includes(bits) ? bits : 16,
      normalize: normalize === true,
      loop: loop === true,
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
      .fields label { min-width:0 }
      .options { display:grid; gap:8px; padding-top:8px }
      summary { cursor:pointer; font-weight:bold; min-height:28px; line-height:28px }
      input[type=number] { width:102px; box-sizing:border-box; min-height:36px; padding:4px 8px; font:600 16px monospace;
        color:#1c2229; background:white; border:1px solid #656872; border-radius:4px }
      input:invalid { border-color:#9d2929 }
      .fields output { align-self:center; margin-top:18px; font:600 13px monospace }
      music-dropdown { min-height:34px; min-width:0; width:100%; padding:4px 8px; color:#1c2229; background:white;
        border:1px solid #656872; border-radius:4px; font:13px Arial,sans-serif }
      music-dropdown { cursor:pointer; --drop-focus:#24574e }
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
      music-dropdown:focus { background:#dcf5ea }
      progress { flex:1 1 90px; min-width:0; height:12px; accent-color:#24574e }
      .row.actions { align-items:center }
      p { margin:0; font-weight:bold; overflow-wrap:anywhere }
      p:empty { display:none }
      @media (pointer:coarse) {
        music-key, music-dropdown, input[type=number], summary, .checks label { min-height:44px }
        summary { line-height:44px }
      }
    `,
  ]
  declare project: MusicProject
  /** Receives the finished file and a name for it. */
  declare save: (blob: Blob, name: string) => void
  private choices = recall()
  private song?: object
  private count: string | undefined
  private readonly input = createRef<HTMLInputElement>()
  private owner: string | undefined
  /** The MIDI track to save as notes, in place of the sound above. */
  private midi: number | undefined
  private job: AbortController | undefined
  private done = 0
  private notice = ''
  private failed = false
  private scope: AbortController | undefined
  private readonly action = createRef<MusicKey>()
  private readonly stopper = createRef<MusicKey>()

  /** The toolbar asks for a WAV even if this window last saved a MIDI track. */
  async focusWav(current: () => boolean) {
    if (this.midi) {
      this.chooseFile('wav')
      await this.updateComplete
    }
    if (current()) this.focusExport()
  }

  /** The selected count can be replaced immediately by typing. */
  focusExport() {
    if (this.midi || !this.input.value) return this.action.value?.focus()
    this.input.value.focus()
    this.input.value.select()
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
      this.count = undefined
      this.midi = undefined
      this.notice = ''
      this.failed = false
    }
    if (this.midi && this.owner !== project.trackId(this.midi)) this.midi = undefined
  }

  private choose(change: Partial<ExportChoices>) {
    this.choices = { ...this.choices, ...change }
    try {
      localStorage.setItem(memory, JSON.stringify(this.choices))
    } catch {
      // A browser without storage starts from the usual choices next time.
    }
    this.requestUpdate()
  }
  private chooseFile(id: string) {
    this.midi = this.project.tracks.midi.find(n => 'midi' + n === id)
    this.owner = this.midi ? this.project.trackId(this.midi) : undefined
    this.notice = ''
    this.requestUpdate()
  }

  private cancel = () => this.job?.abort()
  private saveMidi(channel: number) {
    try {
      const { name, blob } = exportMidi(this.project, channel)
      this.save(blob, name)
      this.failed = false
      this.notice = 'Exported ' + name + '.'
    } catch (error) {
      this.failed = true
      this.notice = (error as Error).message
    }
    this.requestUpdate()
  }
  private export = async () => {
    if (this.job) return
    if (this.midi) return this.saveMidi(this.midi)
    const input = this.input.value
    if (!input?.reportValidity()) return
    const bars = input.valueAsNumber
    const job = new AbortController()
    this.job = job
    this.done = 0
    this.notice = ''
    this.failed = false
    // The pressed button is disabled now. Keep the keyboard in the window.
    const held = this.action.value?.matches(':focus') || input.matches(':focus')
    this.requestUpdate()
    void this.updateComplete.then(() => held && this.stopper.value?.focus())
    try {
      // The controls stay open for the next export. This one keeps its own choices.
      const result = await exportAudio(this.project, this.choices, bars, {
        signal: job.signal,
        progress: done => {
          this.done = done
          this.requestUpdate()
        },
      })
      job.signal.throwIfAborted()
      this.save(result.blob, result.name)
      this.notice =
        'Exported ' +
        result.name +
        '.' +
        (result.silent ? ' It is silent.' : result.clipped ? ' It clips.' : '')
    } catch (error) {
      this.failed = !job.signal.aborted
      this.notice = this.failed ? (error as Error).message : 'Cancelled. No file was saved.'
    }
    const waiting = this.stopper.value?.matches(':focus')
    this.job = undefined
    this.requestUpdate()
    void this.updateComplete.then(() => waiting && this.focusExport())
  }
  private check(label: string, key: 'loop' | 'normalize') {
    return checkField(label, this.choices[key], checked => this.choose({ [key]: checked }))
  }

  protected override render() {
    const { project, job, midi } = this
    const { bar, max } = timing(project)
    const count = this.count ?? String(Math.min(project.sequence.bars, max))
    const bars = Number(count)
    const valid = Number.isSafeInteger(bars) && bars >= 1 && bars <= max
    const files = [
      { id: 'wav', label: 'WAV' },
      ...[...channelTitles(project)]
        .filter(([n]) => project.tracks.midi.includes(n))
        .map(([n, title]) => ({ id: 'midi' + n, label: title, detail: 'MIDI file', group: 'midi' })),
    ]
    return html`
      ${
        midi
          ? nothing
          : html`<div class="row fields">
        <label>Bars<input ${ref(this.input)} type="number" inputmode="numeric" min="1" max=${max}
          step="1" required .value=${count} ?disabled=${!!job}
          @input=${(e: Event) => {
            this.count = (e.currentTarget as HTMLInputElement).value
            this.notice = ''
            this.requestUpdate()
          }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            e.stopPropagation()
            if (!e.repeat) void this.export()
          }} /></label>
        <output aria-label="Length in seconds">${valid ? (bars * bar).toFixed(2) + ' s' : 'Enter 1–' + max + ' bars'}</output>
      </div>`
      }
      <details>
        <summary>${midi ? 'MIDI · ' + channelTitle(project, midi) : 'Options'}</summary>
        <div class="fields options">
          ${
            files.length > 1
              ? html`<label>File${rowMenu(html, { label: 'File' }, files, midi ? 'midi' + midi : 'wav', id =>
                  this.chooseFile(id),
                )}</label>`
              : nothing
          }
          ${
            midi
              ? nothing
              : html`
            <label>Bit depth${choiceMenu(
              html,
              {
                label: 'Bit depth',
                choices: depths.map(n => n + ' bit' + (n === 32 ? ' float' : '')),
              },
              depths.indexOf(this.choices.bits),
              index => this.choose({ bits: depths[index]! }),
            )}</label>
            <div class="checks">
              ${this.check('Render as loop', 'loop')}
              ${this.check('Normalize', 'normalize')}
            </div>`
          }
        </div>
      </details>
      <div class="row actions">
        <music-key class="export" label="Export" ${ref(this.action)} ?disabled=${!!job || (!midi && !valid)} @click=${this.export}
          @keydown=${(e: KeyboardEvent) => {
            // The Enter that opened this window may still be held down.
            if (e.repeat && e.key === 'Enter') e.preventDefault()
          }}>Export</music-key>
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

/** The window and the way to open it with the bar count selected. */
export function exportApp(project: MusicProject, save: (blob: Blob, name: string) => void) {
  const panel = createRef<MusicExport>()
  const app: DesktopApp = {
    id: 'export',
    title: 'Export',
    description: 'Enter a bar count to save one stereo WAV.',
    icon: 'audioExport',
    width: 380,
    view: () => html`<music-export ${ref(panel)} .project=${project} .save=${save}></music-export>`,
  }
  return { app, focus: (current = () => true) => panel.value?.focusWav(current) }
}
