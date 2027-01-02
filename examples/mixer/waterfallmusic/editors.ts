import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { css, html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallmusic/sdk/dropdown'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import '@waterfallsim/studio/ui/step-values'
import type { StepEdit } from '@waterfallsim/studio/ui/step-values'
import '@waterfallsim/studio/ui/wf33-studio'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { channelHeading } from '@waterfallmusic/sdk/channel-title'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { editedPattern, heldPattern, holdPattern } from '@waterfallmusic/sdk/pattern-slot'
import { beatSteps } from '@waterfallmusic/sdk/time-signature'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import { patternSlots, type Step } from '@waterfallmusic/sdk/sequence'
import '@waterfallsim/studio/ui/px24-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

const styles = [
  ...foundation,
  css`
  :host{display:block;container:device-column / inline-size;font:12px Arial,sans-serif;overflow-wrap:normal}
  article{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;color:#eaf7fc;--mint:#86f7dc;--amber:#ffbe86}
  article *{box-sizing:border-box;min-width:0}
  .tools,.row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
  .row,.tools{background:#0a1b29da;border-block:1px solid #86a7b64a;padding:5px}
  .row label{display:grid;gap:3px;color:#c6d9de;font:bold 11px/1.2 Arial,sans-serif}
  button,music-dropdown,input{border:1px solid #06111a;box-shadow:inset 0 1px #ffffff30,inset 0 -2px #0004;
    font:bold 12px Arial,sans-serif;color:#e7f2f5;background:linear-gradient(#36495a,#1c2c38);
    border-radius:4px;min-height:30px;padding:3px 7px;cursor:pointer;color-scheme:dark}
  music-dropdown{background:#152733;border-color:#465967;--drop-focus:var(--mint)}
  button:enabled:hover,music-dropdown:hover{border-color:var(--mint)}
  button[aria-pressed=true],button.add{color:#0a222b;background:var(--mint)}
  button:disabled{opacity:.53;cursor:default}
  .bank,.steps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px}
  .bank button,.steps button{padding:0;font:600 12px var(--mono)}
  .tools label,.tools b{display:flex;align-items:center;gap:5px;font:600 11px var(--mono);color:#d1e4eb}
  .tools .status{color:var(--amber);margin-right:auto;font:bold 12px var(--mono)}
  .tools output{color:var(--mint)}
  .tools .copy{margin-left:auto}
  .tools .launch{background:#ffbf8b;color:#192533}
  .bank button{position:relative;background:#102331;color:#c9d5dd;border-color:#506c7c;padding-bottom:2px}
  .bank button[data-saved]::after{content:"";position:absolute;bottom:3px;left:28%;right:28%;height:2px;background:currentColor}
  .bank [data-live]{background:var(--mint);color:#082228}
  .bank [aria-pressed=true]:not([data-live]){background:var(--amber);color:#192733}
  .velocity{container:notes / inline-size;min-width:0;overflow-x:auto;overscroll-behavior-x:contain;background:#0a1926e6;scrollbar-color:#90c8ca #102330}
  /* Allow 26 px per number plus its gap. Even after the rack and plate
     padding, a 560 px device fits the label and sixteen steps. */
  .grid{--step-columns:var(--steps);display:grid;gap:2px 1px;grid-template-columns:48px repeat(var(--step-columns),minmax(0,1fr));min-width:calc(48px + var(--step-columns) * 27px)}
  .grid :is(step-values,.steps){grid-column:2 / -1}
  .grid .steps{grid-auto-flow:row;grid-template-columns:repeat(var(--step-columns),minmax(0,1fr));column-gap:1px}
  .grid strong,.grid .reset{position:sticky;z-index:1;left:0;display:grid;align-items:center;text-align:left;padding:0 2px;color:#e2eff5;background:#1b3242;font:bold 11px var(--mono);border-radius:1px;min-height:24px}
  .grid .reset{box-shadow:inset 0 1px #fff3}
  step-values{height:86px;--tone:var(--mint);--step-band:#233948;--step-field:#182b39}
  .steps button{border-radius:2px;min-height:24px}
  .steps [data-hit]{color:var(--mint);background:#244c54}
  .steps [aria-pressed=true]{color:#171b21;background:var(--amber)}
  article input{background:#0d202e;color:#d8e8ef;border-color:#405768;box-shadow:inset 0 1px 3px #0006;cursor:text;text-align:center;font:600 12px var(--mono);padding:2px;width:100%}
  .grid input{appearance:textfield;min-height:26px;border-radius:1px;padding-inline:0;font-size:11px}
  .grid input::-webkit-inner-spin-button{appearance:none}
  .grid .cell.beat input{border-left-color:#85a2ab}
  .grid .selected input{border-color:#e4a876}
  .grid .accent input{color:#7dfad9;background:#183b43}
  .grid .cell{display:grid}
  .grid input:focus{outline:2px solid white;outline-offset:-2px}
  .row label{flex:1 1 72px;text-align:center}
  .row .add{align-self:end}
  .row input{color:#ffe0b6}
  .tools .warning{flex-basis:100%;color:var(--amber);overflow-wrap:anywhere}
  @container(max-width:800px){
    .tools .copy{margin:0}
    .row label{flex-basis:64px}
  }
  @container(max-width:550px){
    .row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
    .row .add{grid-column:span 2}
    .tools .status{flex-basis:100%}
    .tools>*{flex:auto}
    .tools .copy{flex:1 0 auto}
    .tools .copy music-dropdown{flex:auto}
    .bank{grid-auto-flow:row;grid-template-columns:repeat(9,minmax(0,1fr))}
    .tools .status{justify-content:center}
  }
  @media (pointer:coarse){
    article :is(input,music-dropdown,button,.grid .reset,.grid input,.steps button){min-height:44px;min-width:44px}
    .grid{min-width:calc(48px + var(--step-columns) * 45px)}
    .bank{grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(44px,1fr))}
    /* Two lines per parameter between 8 and 16 finger widths. Keep a
       single velocity editor, with the same step indices and playhead. */
    @container notes (408px <= width < 768px) {
      .grid[data-pair]{--step-columns:8}
      .grid[data-pair] step-values{height:128px}
      .grid[data-pair] .reset{grid-column:1;grid-row:span 2}
      .grid[data-pair] :is(.cell,.steps button)[data-second]{border-top:2px solid #83cbd5}
    }
  }
  .parameters{display:contents}
  /* In the chain, keep the steps and their velocity bars in matching rows.
     The values below them belong to the selected step. */
  [data-compact] .grid{
    --step-columns:min(var(--steps),var(--capacity,24));
    --lines:round(up,var(--steps) / var(--step-columns),1);
    min-width:0;grid-template-columns:minmax(0,1fr);row-gap:4px;
  }
  [data-compact] .grid strong{display:none}
  [data-compact] .grid :is(step-values,.steps){grid-column:1}
  [data-compact] .grid step-values{height:calc(48px * var(--lines))}
  [data-compact] .grid .steps{gap:2px}
  [data-compact] .grid .steps button{min-height:var(--face-key,26px)}
  [data-compact] .parameters{display:grid;grid-auto-flow:column;grid-template-rows:auto auto;grid-auto-columns:minmax(0,1fr);gap:2px}
  [data-compact] .grid .reset{position:static;grid-area:auto;text-align:center;padding:0}
  [data-compact] .grid .cell:not(.selected){display:none}
  [data-compact] .grid .add{grid-row:span 2;padding-inline:2px}
  @container notes (width < 648px){[data-compact] .grid{--capacity:16}}
  @container notes (width < 432px){[data-compact] .grid{--capacity:8}}
  /* Two lines of four values, and the key for the note beside both. */
  @container notes (width < 464px){[data-compact] .parameters{grid-template-rows:repeat(4,auto)} [data-compact] .grid .add{grid-row:span 4}}
  @media (pointer:coarse){
    [data-compact] .grid .steps button{min-height:44px}
    @container notes (width < 1104px){[data-compact] .grid{--capacity:16}}
    @container notes (width < 736px){[data-compact] .grid{--capacity:8}}
    @container notes (width < 368px){[data-compact] .grid{--capacity:6}}
    @container notes (width < 276px){[data-compact] .grid{--capacity:4}}
  }
  `,
]
const pad = (n: number) => String(n).padStart(2, '0')
const rows = [
  ['Bar', 'bar', 1, 16, 1, 'Repeat every N bars'],
  ['Shift', 'shift', 0, 16, 0, 'Offset in bars, starting at zero'],
  ['Pitch', 'note', -60, 67, 0, 'Semitones from the base note'],
  ['Time', 'time', 1, 31, 1, 'Duration multiplier'],
  ['N.Dly', 'delayMs', 0, 499, 0, 'Note delay in milliseconds'],
  ['Vel', 'velocity', 0, 127, 0, 'MIDI velocity, zero for a rest'],
  [
    'Lift',
    'releaseVelocity',
    -1,
    127,
    -1,
    'Key-up velocity. Use −1 for the device fallback. Zero is an explicit soft release.',
  ],
  ['Gate %', 'gate', 1, 100, 85, 'Percentage of the step when duration is zero'],
] as const

// Opening the full table replaces the element, not the pattern or its cursor.
type Cursor = { owner: string; step: number; destination: number }
const cursors = new WeakMap<MusicProject, Map<number, Cursor>>()
function cursorFor(project: MusicProject, t: number) {
  const tracks = cursors.get(project) ?? new Map<number, Cursor>()
  const owner = project.trackId(t)
  const old = tracks.get(t)
  if (old?.owner === owner) return old
  const cursor = { owner, step: 1, destination: 2 }
  tracks.set(t, cursor)
  cursors.set(project, tracks)
  return cursor
}

export class MidiSteps extends SequencePanel {
  get sequencer() {
    return this.renderRoot.querySelector<
      import('lit').LitElement & { inspectLane(i: number, step?: number): Promise<void> }
    >('px24-studio')
  }
  static override styles = styles
  static override properties = {
    ...SequencePanel.properties,
    project: { attribute: false },
    transport: { attribute: false },
    channel: { attribute: false },
    track: { attribute: false },
  }
  declare project: MusicProject
  declare transport: MusicTransport
  /** Stay on this MIDI channel. Without one the editor follows the selected channel. */
  declare channel?: number | undefined
  /** The PX track to show, when more than one plays on the channel. */
  declare track?: number | undefined
  private get source() {
    return this.track ?? this.sequence.sourceOn(this.channel ?? this.sequence.selectedChannel)
  }
  private warning = ''
  private edit(action: () => void) {
    this.warning = ''
    try {
      action()
    } catch (e) {
      this.warning = (e as Error).message
    }
    this.requestUpdate()
    return this.warning
  }
  constructor() {
    super()
    bindTransportDisplay(this, () => this.mark())
  }
  // Once the detached table has a width, reveal the step carried over
  // from the chain. Keep scrolling local to the table, then leave it alone.
  protected override firstUpdated() {
    const table = this.renderRoot.querySelector<HTMLElement>('article:not([data-compact]) .velocity')
    if (!table) return
    this.ownerDocument.defaultView?.requestAnimationFrame?.(() => {
      const key = table.querySelector('.steps [aria-pressed=true]')
      if (!table.isConnected || !key || table.scrollWidth <= table.clientWidth) return
      const right = key.getBoundingClientRect().right - table.getBoundingClientRect().right
      if (right > 0) table.scrollLeft += Math.ceil(right)
    })
  }
  private readTime = () => this.transport.position
  private readTick = () => (this.sequence.barTime(this.readTime()) * this.sequence.tempo) / 15
  private mark = () => {
    const t = this.source
    if (!t) return
    const bar =
      this.renderRoot.querySelector<import('@waterfallsim/studio/ui/step-values').StepValues>('step-values')
    const counter = this.renderRoot.querySelector('output')
    if (counter) {
      const text =
        'BAR ' + pad(this.sequence.barNumber(this.transport.position)) + ' / ' + pad(this.sequence.bars)
      if (text !== counter.textContent) counter.textContent = text
    }
    if (bar)
      bar.playhead =
        this.transport.playing &&
        this.sequence.enabled(t) &&
        editedPattern(this.sequence, t) === this.sequence.playingSlot(t)
          ? this.project.sequence.playhead(t, this.transport.position)
          : -1
  }
  protected override render() {
    const song = this.sequence
    const t = this.source
    const channel = this.channel ?? song.selectedChannel
    if (!t) return html`<p>MIDI ${pad(channel)} · Unassigned</p>`
    const route = song.track(t)
    const playing = song.playingSlot(t)
    const slot = editedPattern(song, t)
    const follow = heldPattern(song, t) === undefined
    const pattern = song.notePattern(t, slot)
    const row = pattern.steps.slice(0, song.length)
    const set = (j: number, patch: Partial<Step>) => this.edit(() => song.setStep(t, j, patch, slot))
    const write = (steps: Step[]) => this.edit(() => song.setNotePattern(t, slot, { steps }))
    const jump = (track: number, target: number) => this.edit(() => song.launch(track, target))
    const number = (
      name: string,
      value: number,
      min: number,
      max: number,
      tip: string,
      save: (n: number) => void,
    ) =>
      numberInput({
        name,
        value,
        min,
        max,
        tip,
        integer: true,
        validate: n => this.edit(() => save(n)),
        change: () => {},
      })
    const field = (
      name: string,
      value: number,
      min: number,
      max: number,
      tip: string,
      save: (n: number) => void,
    ) => html`<label title=${tip}>${name}${number(name, value, min, max, tip, save)}</label>`
    const generator = song.generator(t)
    const cursor = cursorFor(this.project, t)
    // A native number draft belongs to the edited slot, even when its
    // saved value is identical in the pattern that starts playing.
    const patternKey = cursor.owner + '/' + t + '/' + slot
    const i = Math.min(cursor.step, song.length)
    const selected = row[i - 1]!
    const focus = (index: number) => {
      cursor.step = index + 1
      this.requestUpdate()
    }
    const values = row.map(s => Math.round((s.velocity * 100) / 127))
    const engine = this.project.sequence
    // PX reads the song clock and lane targets by key. Override just its
    // track pattern without copying every Studio setting on a fader move.
    const settings = draftFrame(this.project.settings)
    settings.px24 = engine.pattern(t)
    // The chain can break this device out. Its own window has the full table.
    const compact = this.closest<HTMLElement & { brokenOut?: boolean }>('rack-device')?.brokenOut === false
    const add = html`<button class="add" title=${'Step ' + i + ' · MIDI note ' + (selected.note + pattern.baseNote - 60 + route.transpose)} @click=${() => set(i, { velocity: selected.velocity ? 0 : 100 })}>${selected.velocity ? 'Rest' : 'Add note'}</button>`
    // The chain opens on the notes. What acts on whole patterns follows them.
    const patterns = html`<div class="tools">
 ${this.warning ? html`<div class="warning" role="alert">${this.warning}</div>` : null}
 <b class="status">ACTIVE ${pad(playing)} · EDIT ${pad(slot)} <output aria-label="Current bar"></output></b>
 <button aria-pressed=${follow} title="Follow the playing pattern"
   @click=${() => holdPattern(song, t, follow ? playing : undefined)}>Follow</button>
 <button class="launch" ?disabled=${playing === slot} @click=${() => jump(t, slot)}>Launch ${pad(slot)}</button>
 <label class="copy">Copy to ${choiceMenu(
   html,
   { label: 'Copy destination', choices: patternSlots.map(pad) },
   cursor.destination,
   n => {
     cursor.destination = n
     this.requestUpdate()
   },
 )}</label>
 <button ?disabled=${cursor.destination === slot} @click=${() =>
   this.edit(() => {
     song.copyPattern(t, slot, cursor.destination)
     holdPattern(song, t, cursor.destination)
   })}>${song.occupied(t, cursor.destination) ? 'Overwrite' : 'Copy'}</button>
 <button aria-label="Rotate left" title="Rotate left" @click=${() => this.edit(() => song.rotatePattern(t, slot, -1))}>◀</button>
 <button aria-label="Rotate right" title="Rotate right" @click=${() => this.edit(() => song.rotatePattern(t, slot, 1))}>▶</button>
 </div>
 <section class="bank" aria-label="Note patterns">${patternSlots.map(
   n => html`
 <button aria-label=${'Pattern ' + n} title=${(follow ? 'Activate and edit ' : 'Edit ') + pad(n)} aria-pressed=${slot === n}
 data-control=${playing === n ? 'playingSlot' : nothing} ?data-live=${playing === n} ?data-saved=${song.occupied(t, n)} @click=${() => {
   if (follow) jump(t, n)
   else this.edit(() => holdPattern(song, t, n))
 }}>${pad(n)}</button>`,
 )}
 </section>`
    const notes = html`<section class="velocity" aria-label="Step velocity and selection" style=${'--steps:' + song.length}>
 <div class="grid" ?data-pair=${song.length > 8 && song.length <= 16}><strong>VEL</strong>
 ${keyed(
   patternKey + '/' + song.length,
   html`<step-values wrap label="Velocity" .length=${song.length} .values=${values} .selected=${i - 1}
 @step-select=${(e: CustomEvent<number>) => focus(e.detail)}
 @step-edit=${(e: CustomEvent<StepEdit>) => {
   focus(e.detail.index)
   write(
     pattern.steps.map((s, j) =>
       j < song.length && e.detail.values[j] !== values[j]
         ? { ...s, velocity: Math.round((e.detail.values[j]! * 127) / 100) }
         : s,
     ),
   )
 }}></step-values>`,
 )}
 <strong>STEP</strong><div class="steps">${row.map((s, j) => html`<button aria-label=${'Step ' + (j + 1)} aria-pressed=${i === j + 1} ?data-hit=${s.velocity} ?data-second=${j >= 8} @click=${() => focus(j)}>${j + 1}</button>`)}</div>
 ${keyed(
   patternKey,
   html`<div class="parameters">
 ${rows.map(([label, key, min, max, initial, tip]) => {
   const offset = key === 'note' ? 60 : 0
   const beat = beatSteps(song.signature.unit)
   const reset = 'Reset ' + label + (compact ? ' for step ' + i : ' for all steps')
   return html`<button class="reset" title=${reset + ' · ' + tip} aria-label=${reset}
   @click=${() => {
     if (compact) set(i, { [key]: initial + offset })
     else write(pattern.steps.map((s, j) => (j < song.length ? { ...s, [key]: initial + offset } : s)))
   }}>${label}</button>
   ${row.map((s, j) => {
     const value = (s[key] ?? initial) - offset
     return html`<span data-control=${key + (j + 1)} class=${'cell' + (j % beat === 0 ? ' beat' : '') + (i === j + 1 ? ' selected' : '') + (value !== initial ? ' accent' : '')} title=${tip} ?data-second=${j >= 8}
     @focusin=${() => focus(j)}>${number(label + ' step ' + (j + 1), value, min, max, tip, v => song.setStep(t, j + 1, { [key]: v + offset }, slot))}</span>`
   })}`
 })}
 ${compact ? add : nothing}</div>`,
 )}
 </div></section>`
    return html`<px24-studio ?data-compact=${compact} model="PX-24XXL" .subtitle=${channelHeading(this.project, channel)} externalTransport .editVisit=${cursor} .running=${this.transport.playing && song.enabled(t)}
 .readTime=${this.readTime} .readTick=${this.readTick}
 .settings=${settings} @tune=${(e: CustomEvent<Partial<Settings>>) => {
   e.stopPropagation()
   if (e.detail.px24) engine.setPattern(t, e.detail.px24)
   else this.project.tune(e.detail)
 }}>
 <article slot="performance" ?data-compact=${compact}>
 ${generator.active && !generator.layer ? html`<b>Generator active</b>` : null}
 ${compact ? [notes, patterns] : [patterns, notes]}
 <div class="row">
 <button data-control="trackMute" aria-pressed=${route.mute} @click=${() => song.setTrack(t, { mute: !song.track(t).mute })}>Track mute</button>
 <button data-control="trackSolo" aria-pressed=${route.solo} @click=${() => song.setTrack(t, { solo: !song.track(t).solo })}>Track solo</button>
 <span class="measure">${song.length} steps · ${song.signature.beats}/${song.signature.unit}</span>
 ${keyed(
   patternKey,
   field('Base note', pattern.baseNote, 0, 127, 'MIDI note at pitch zero', baseNote =>
     song.setNotePattern(t, slot, { baseNote }),
   ),
 )}
 ${keyed(
   patternKey,
   field(
     'Dur. ms',
     pattern.durationMs,
     0,
     9999,
     'Base duration in milliseconds. Zero uses Gate %.',
     durationMs => song.setNotePattern(t, slot, { durationMs }),
   ),
 )}
 ${field('Delay ms', song.trackDelay(t), 0, 127, 'Note delay for this channel in milliseconds', ms => song.setTrackDelay(t, ms))}
 ${field('Transpose', route.transpose, -48, 48, 'Transpose notes in semitones', transpose => song.setTrack(t, { transpose }))}
 ${field('Velocity %', route.velocityScale, 0, 200, 'Scale note velocities', velocityScale => song.setTrack(t, { velocityScale }))}
 ${compact ? nothing : add}
 </div>
 </article></px24-studio>`
  }
}

customElements.define('midi-step-editor', MidiSteps)
