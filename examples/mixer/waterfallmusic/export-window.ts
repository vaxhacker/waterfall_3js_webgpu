import { css, html, LitElement, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { checkField } from '@waterfallsim/studio/ui/preference-fields'
import { readDither } from '@waterfallmusic/sdk/dither'
import { readProfiles, waveDepths, type WaveFormat } from '@waterfallmusic/sdk/wave-format'
import type { MusicKey } from '@waterfallmusic/sdk/key'
import '@waterfallmusic/sdk/key'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { waitForRender } from '@waterfallmusic/sdk/render-pauses'
import { renderLimit, renderSong } from '@waterfallmusic/sdk/transport'
import { peakLevel, wave, waveAsync } from '@waterfallmusic/sdk/wave'

export interface ExportChoices extends WaveFormat {
  /** Raise the highest peak of the mix to full scale. */
  normalize: boolean
  /** Add what rings after the end to the beginning, without changing the length. */
  loop: boolean
}
const usual: ExportChoices = { bits: 16, dither: 'auto', normalize: false, loop: false }
// Avoid amplifying near-silence when normalizing the mix.
const normalizationFloor = 1e-5
export interface TapeSource {
  name: string
  render: (signal: AbortSignal, progress: (fraction: number) => void) => Promise<AudioBuffer>
}

export function exportStereo(
  { name, buffer }: { name: string; buffer: AudioBuffer },
  { bits, normalize, dither = 'auto' }: Omit<ExportChoices, 'loop'>,
) {
  const peak = normalize ? peakLevel(buffer) : 0
  const { blob, clipped, silent } = wave(buffer, 0, {
    bits,
    dither,
    ...(peak >= normalizationFloor && { full: peak }),
  })
  return { name, blob, silent, clipped }
}

// The clock's bar length includes the selected number of sixteenths.
function timing({ sequence }: MusicProject) {
  const bar = sequence.seconds / sequence.bars
  return { bar, max: Math.floor(renderLimit / bar + 1e-9) }
}

/** Render exactly this many bars from the first downbeat into a single stereo file. */
export async function exportAudio(
  project: MusicProject,
  choices: ExportChoices,
  bars: number,
  { signal, progress }: { signal?: AbortSignal; progress?: (done: number) => void } = {},
) {
  const { bar, max } = timing(project)
  if (!Number.isSafeInteger(bars) || bars < 1 || bars > max)
    throw new RangeError('Enter a whole number of bars from 1 to ' + max + '.')
  return encodeMix(
    'waterfallmusic.wav',
    report =>
      renderSong(project, Math.min(renderLimit, bars * bar), undefined, {
        wrap: choices.loop,
        ...(signal && { signal }),
        progress: report,
      }),
    choices,
    signal,
    progress,
  )
}

// Both sources render in floating point. The same cancellable encoder owns
// the last ten percent, with one normalization and quantization pass.
async function encodeMix(
  name: string,
  render: (report: (done: number) => void) => Promise<AudioBuffer>,
  { bits, normalize, dither = 'auto' }: ExportChoices,
  signal?: AbortSignal,
  progress?: (done: number) => void,
) {
  const buffer = await render(done => progress?.(0.9 * done))
  let last = 0
  const encoded = await waveAsync(
    buffer,
    bits,
    normalize ? normalizationFloor : undefined,
    signal,
    progress &&
      (done => {
        // Limit window updates on a long file, even when the worker returns hundreds of blocks.
        if (done < 1 && done - last < 0.01) return
        last = done
        progress(0.9 + 0.1 * done)
      }),
    dither,
  )
  return { name, ...encoded }
}

const memory = 'waterfallmusic.export.v1'
/** Read only format preferences. Old sessions could remember a strip selection. */
function recall(): ExportChoices {
  try {
    const { bits, dither, profiles, normalize, loop } = JSON.parse(localStorage.getItem(memory) ?? '{}')
    return {
      bits: waveDepths.includes(bits) ? bits : 16,
      dither: readDither(dither),
      profiles: readProfiles(profiles),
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
      progress { flex:1 1 90px; min-width:0; height:12px; accent-color:#24574e }
      .row.actions { align-items:center }
      p { margin:0; font-weight:bold; overflow-wrap:anywhere }
      p:empty { display:none }
      @media (pointer:coarse) {
        music-key, input[type=number], summary, .checks label { min-height:44px }
        summary { line-height:44px }
      }
    `,
  ]
  declare project: MusicProject
  /** Receives the finished file and a name for it. */
  declare save: (blob: Blob, name: string) => void
  private choices = recall()
  private tape: TapeSource | undefined
  async source(tape?: TapeSource) {
    if (this.job) return
    this.tape = tape
    this.notice = ''
    this.failed = false
    this.requestUpdate()
    await this.updateComplete
  }
  private song?: object
  private count: string | undefined
  private readonly input = createRef<HTMLInputElement>()
  private job: AbortController | undefined
  private done = 0
  private notice = ''
  private failed = false
  private scope: AbortController | undefined
  private readonly action = createRef<MusicKey>()
  private readonly stopper = createRef<MusicKey>()

  /** The selected count can be replaced immediately by typing. */
  focusExport() {
    if (!this.input.value) return this.action.value?.focus()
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
    this.tape = undefined
    this.cancel()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('project') && this.isConnected) this.listen()
    const { project } = this
    if (this.song !== project.scene) {
      if (this.song) {
        this.cancel()
        this.tape = undefined
      }
      this.song = project.scene
      this.count = undefined
      this.notice = ''
      this.failed = false
    }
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
  private cancel = () => this.job?.abort()
  private export = async () => {
    if (this.job) return
    const input = this.input.value
    const tape = this.tape
    if (!tape && !input?.reportValidity()) return
    const bars = input?.valueAsNumber ?? 0
    const scene = this.project.scene
    const job = new AbortController()
    this.job = job
    this.done = 0
    this.notice = ''
    this.failed = false
    // The pressed button is disabled now. Keep the keyboard in the window.
    const held = this.action.value?.matches(':focus') || input?.matches(':focus')
    this.requestUpdate()
    void this.updateComplete.then(() => held && this.job === job && this.stopper.value?.focus())
    try {
      // The controls stay open for the next export. This one keeps its own choices.
      const choices = this.choices
      const progress = (done: number) => {
        if (job.signal.aborted || this.job !== job) return
        this.done = done
        this.requestUpdate()
      }
      const pending = tape
        ? encodeMix(tape.name, report => tape.render(job.signal, report), choices, job.signal, progress)
        : exportAudio(this.project, choices, bars, { signal: job.signal, progress })
      // A tape source can ignore cancellation or a codec can stay pending.
      // Let Cancel release the window even if that work never settles.
      const result = await waitForRender(pending, job.signal)
      // The render can finish before a queued Lit update reports a song change.
      if (this.project.scene !== scene) job.abort()
      job.signal.throwIfAborted()
      this.save(result.blob, result.name)
      if (job.signal.aborted || this.project.scene !== scene) return
      this.notice =
        'Exported ' +
        result.name +
        '.' +
        (result.silent ? ' It is silent.' : result.clipped ? ' It clips.' : '')
      if (typeof choices.dither === 'object' && choices.bits !== 32) {
        const channels =
          result.left && result.right ? 'L + R' : result.left ? 'L only' : result.right ? 'R only' : 'Silent'
        this.notice += ' ' + channels + ' input.'
        if (result.blacked) this.notice += ' Auto Black engaged.'
        if (result.saturated) this.notice += ' PCM peaks limited.'
      }
    } catch (error) {
      if (this.project.scene === scene) {
        this.failed = !job.signal.aborted
        const reason = typeof error === 'string' ? error : (error as Error)?.message
        this.notice = this.failed ? reason || 'Audio export failed.' : 'Cancelled. No file was saved.'
      }
    } finally {
      const waiting = this.stopper.value?.matches(':focus')
      this.job = undefined
      this.requestUpdate()
      void this.updateComplete.then(() => waiting && !this.job && this.isConnected && this.focusExport())
    }
  }
  private check(label: string, key: 'loop' | 'normalize') {
    return checkField(label, this.choices[key], checked => this.choose({ [key]: checked }))
  }

  protected override render() {
    const { project, job } = this
    const { bar, max } = timing(project)
    const count = this.count ?? String(Math.min(project.sequence.bars, max))
    const bars = Number(count)
    const valid = !!this.tape || (Number.isSafeInteger(bars) && bars >= 1 && bars <= max)
    return html`
      ${
        this.tape
          ? html`
      <div class="row">
        <strong style="overflow-wrap:anywhere">Four · ${this.tape.name}</strong>
        <music-key label="Switch to song" ?disabled=${!!job} @click=${async () => {
          await this.source()
          this.focusExport()
        }}>Song</music-key>
      </div>`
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
        <summary>Options</summary>
        <div class="fields options">
          <music-wave-format .bits=${this.choices.bits} .dither=${this.choices.dither} .profiles=${this.choices.profiles}
            @format-change=${(event: CustomEvent<Partial<WaveFormat>>) => this.choose(event.detail)}></music-wave-format>
          <div class="checks">
            ${this.tape ? null : this.check('Render as loop', 'loop')}
            ${this.check('Normalize', 'normalize')}
          </div>
        </div>
      </details>
      <div class="row actions">
        <music-key class="export" label="Export" ${ref(this.action)} ?disabled=${!!job || !valid} @click=${this.export}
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
  return {
    app,
    focus: async (current = () => true, tape?: TapeSource) => {
      if (!current()) return
      await panel.value?.source(tape)
      if (current()) panel.value?.focusExport()
    },
  }
}
