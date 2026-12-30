import { css, html, type PropertyValues } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { channelRouting, routingStyles } from '@waterfallmusic/sdk/midi-routing'
import '@waterfallsim/studio/ui/step-values'
import type { StepEdit } from '@waterfallsim/studio/ui/step-values'
import '@waterfallsim/studio/ui/wf33-studio'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import { channelNumbers, patternSlots, type Step } from '@waterfallmusic/sdk/sequence'
import '@waterfallsim/studio/ui/px24-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { Wf33Receiver } from '@waterfallmusic/sdk/receiver'

const styles = [
  ...foundation,
  routingStyles,
  css`
  :host{display:block;container-type:inline-size;font:12px Arial,sans-serif}
  article{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;color:#eaf7fc;--mint:#86f7dc;--amber:#ffbe86}
  article *{box-sizing:border-box;min-width:0}
  header,.tools,.row,footer{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
  header,.row,.tools{background:#0a1b29da;border-block:1px solid #86a7b64a;padding:5px}
  header{align-items:end}
  header label,.row label{display:grid;gap:3px;color:#c6d9de;font:bold 11px/1.2 Arial,sans-serif}
  header .routing{flex:1 1 110px;max-width:155px}
  .readout{margin-left:auto;align-self:center;display:grid;gap:3px;color:var(--mint);font:600 11px var(--mono);text-align:right}
  .readout output{color:var(--amber)}
  button,select,input{border:1px solid #06111a;box-shadow:inset 0 1px #ffffff30,inset 0 -2px #0004;
    font:bold 12px Arial,sans-serif;color:#e7f2f5;background:linear-gradient(#36495a,#1c2c38);
    border-radius:4px;min-height:30px;padding:3px 7px;cursor:pointer;color-scheme:dark}
  header :is(select,button){height:32px}
  select{background:#152733;border-color:#465967}
  button:enabled:hover,select:hover{border-color:var(--mint)}
  button[aria-pressed=true],button.add{color:#0a222b;background:var(--mint)}
  button:disabled{opacity:.53;cursor:default}
  .bank,.strip,.steps{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px}
  .bank button,.strip :is(select,button),.steps button{padding:0;font:600 12px var(--mono)}
  .strip{background:#081525;padding:4px;gap:3px}
  .track{display:grid;gap:2px}
  .track button{border-radius:2px;min-height:22px}
  .track select{color:var(--amber);text-align:center;min-height:25px;border-radius:2px;font-size:13px}
  .track:nth-child(4n+1){border-left:1px solid #7ca3ac}
  .tools label,.tools b,.strip b{display:flex;align-items:center;gap:5px;font:600 11px var(--mono);color:#d1e4eb}
  .tools .status{color:var(--amber);margin-right:auto;font:bold 12px var(--mono)}
  .tools .copy{margin-left:auto}
  .tools .launch{background:#ffbf8b;color:#192533}
  .bank button{position:relative;background:#102331;color:#c9d5dd;border-color:#506c7c;padding-bottom:2px}
  .bank button[data-saved]::after{content:"";position:absolute;bottom:3px;left:28%;right:28%;height:2px;background:currentColor}
  .bank [data-live]{background:var(--mint);color:#082228}
  .bank [aria-pressed=true]:not([data-live]){background:var(--amber);color:#192733}
  .velocity{min-width:0;overflow-x:auto;overscroll-behavior-x:contain;background:#0a1926e6;scrollbar-color:#90c8ca #102330}
  .grid{display:grid;gap:2px;grid-template-columns:56px repeat(var(--steps),minmax(0,1fr));min-width:calc(56px + var(--steps) * 35px)}
  .grid :is(step-values,.steps){grid-column:2 / -1}
  .grid strong,.grid .reset{position:sticky;z-index:1;left:0;display:grid;align-items:center;text-align:left;padding:0 4px;color:#e2eff5;background:#1b3242;font:bold 11px var(--mono);border-radius:1px;min-height:24px}
  .grid .reset{box-shadow:inset 0 1px #fff3}
  step-values{height:86px;--tone:var(--mint);--step-band:#233948;--step-field:#182b39}
  .steps button{border-radius:2px;min-height:24px}
  .steps [data-hit]{color:var(--mint);background:#244c54}
  .steps [aria-pressed=true]{color:#171b21;background:var(--amber)}
  article input{background:#0d202e;color:#d8e8ef;border-color:#405768;box-shadow:inset 0 1px 3px #0006;cursor:text;text-align:center;font:600 12px var(--mono);padding:2px;width:100%}
  .grid input{appearance:textfield;min-height:24px;border-radius:1px}
  .grid input::-webkit-inner-spin-button{appearance:none}
  .grid .cell.beat input{border-left-color:#85a2ab}
  .grid .selected input{border-color:#e4a876}
  .grid .accent input{color:#7dfad9;background:#183b43}
  .grid .cell{display:grid}
  .grid input:focus{outline:2px solid white;outline-offset:-2px}
  .row label{flex:1 1 72px;text-align:center}
  .row .add{align-self:end}
  .row input{color:#ffe0b6}
  .warning{padding:6px;background:#412315;color:#ffe0ac}
  footer [role=status]{background:#0e2030d9;padding:5px}
  @container(max-width:800px){
    .strip{grid-auto-flow:row;grid-template-columns:repeat(8,minmax(0,1fr))}
    .bank{grid-auto-flow:row;grid-template-columns:repeat(9,minmax(0,1fr))}
    .tools .copy{margin:0}
    header .routing{min-width:90px}
    .grid{min-width:calc(56px + var(--steps) * 45px)}
    article :is(input,select,button,.grid .reset,.grid input,.steps button,header .routing select){min-height:38px}
    .row label{flex-basis:64px}
  }
  @container(max-width:550px){
    header,.row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
    header .routing{min-width:0;max-width:none}
    header .readout{margin:0;text-align:center;font-size:10px}
    .strip{display:none}
    .row .add{grid-column:span 2}
    .tools .status{flex-basis:100%}
    .tools>*{flex:auto}
    .tools .copy{flex:1 0 auto}
    .tools .copy select{flex:auto}
    .bank{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:42px;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#90c8ca #102330}
    .tools .status{justify-content:center}
    .strip+.tools{row-gap:4px}
  }
  `,
]
function port(label: string, value: number, change: (n: number) => void) {
  return indexedSelect(
    { label },
    channelNumbers.map(n => 'CH ' + String(n).padStart(2, '0')),
    value,
    change,
    1,
  )
}
const pad = (n: number) => String(n).padStart(2, '0')
const rows = [
  ['Bar', 'bar', 1, 16, 1, 'Repeat every N bars'],
  ['Shift', 'shift', 0, 16, 0, 'Offset in bars, starting at zero'],
  ['Pitch', 'note', -60, 67, 0, 'Semitones from the base note'],
  ['Time', 'time', 1, 31, 1, 'Duration multiplier'],
  ['N.Dly', 'delayMs', 0, 499, 0, 'Note delay in milliseconds'],
  ['Vel', 'velocity', 0, 127, 0, 'MIDI velocity, zero for a rest'],
  ['Gate %', 'gate', 1, 100, 85, 'Percentage of the step when duration is zero'],
] as const

abstract class MusicPanel extends SequencePanel {
  static override styles = styles
  static override properties = {
    ...SequencePanel.properties,
    receiver: { attribute: false },
    print: { attribute: false },
    project: { attribute: false },
    transport: { attribute: false },
  }
  declare receiver: Wf33Receiver
  declare project: MusicProject
  declare transport: MusicTransport
  declare print: () => void
  private message = ''
  private updateVoice = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.receiver?.addEventListener('change', this.updateVoice)
  }
  override disconnectedCallback() {
    this.receiver?.removeEventListener('change', this.updateVoice)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('receiver')) {
      changed.get('receiver')?.removeEventListener('change', this.updateVoice)
      this.receiver.addEventListener('change', this.updateVoice)
    }
  }
  protected footer() {
    return html`<footer><button class="print" @click=${() => {
      try {
        this.print()
        this.message = 'Track 1 updated.'
      } catch (e) {
        this.message = (e as Error).message
      }
      this.requestUpdate()
    }}>Print WF-33 to Track 1</button><span role="status">${this.message || 'Printing captures a copy of the current part.'}</span></footer>`
  }
}

export class MidiSteps extends MusicPanel {
  private track = 1
  private readonly visits = channelNumbers.map(() => ({}))
  private step = 1
  private pinned = new Map<number, number>()
  private destination = 2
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
  protected override firstUpdated() {
    // The automation preset strip scrolls its selected tile into view on
    // mount. Start this taller Music editor at the track and pattern controls.
    requestAnimationFrame(() => {
      if (this.isConnected && this.getClientRects().length)
        this.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' })
    })
  }
  private readTime = () => this.transport.position
  private readTick = () => (this.sequence.barTime(this.readTime()) * this.sequence.tempo) / 15
  private mark = () => {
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
        this.sequence.enabled(this.track) &&
        (this.pinned.get(this.track) ?? this.sequence.playingSlot(this.track)) ===
          this.sequence.playingSlot(this.track)
          ? this.project.sequence.playhead(this.track, this.transport.position)
          : -1
  }
  protected override render() {
    const song = this.sequence,
      t = this.track
    const route = song.track(t)
    const playing = song.playingSlot(t)
    const slot = this.pinned.get(t) ?? playing
    const follow = !this.pinned.has(t)
    const pattern = song.notePattern(t, slot)
    const row = pattern.steps.slice(0, song.length)
    const set = (j: number, patch: Partial<Step>) => this.edit(() => song.setStep(t, j, patch, slot))
    const write = (steps: Step[]) => this.edit(() => song.setNotePattern(t, slot, { steps }))
    const jump = (track: number, target: number) => this.edit(() => song.launch(track, target))
    const select = (track: number) => {
      this.track = track
      this.warning = ''
      this.requestUpdate()
    }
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
    const i = Math.min(this.step, song.length)
    const selected = row[i - 1]!
    const focus = (index: number) => {
      this.step = index + 1
      this.requestUpdate()
    }
    const values = row.map(s => Math.round((s.velocity * 100) / 127))
    const engine = this.project.sequence
    const active = this.transport.playing || this.transport.starting
    const state = this.transport.describe().state
    return html`<px24-studio model="PX-24XXL" subtitle="16 tracks · 24 steps" .editVisit=${this.visits[t - 1]} .running=${this.transport.playing && song.enabled(t)}
 .readTime=${this.readTime} .readTick=${this.readTick}
 .settings=${{ ...this.project.settings, px24: engine.pattern(t) }} @tune=${(
   e: CustomEvent<Partial<Settings>>,
 ) => {
   e.stopPropagation()
   if (e.detail.px24) engine.setPattern(t, e.detail.px24)
   else this.project.tune(e.detail)
 }}>
 <article slot="performance">
 <header>
 <label>Track ${indexedSelect({ label: 'Sequencer track' }, channelNumbers.map(pad), t, select, 1)}</label>
 <label>Send ${port('Send channel', route.channel, channel => song.setTrack(t, { channel }))}</label>
 ${channelRouting(this.project, route.channel, 'PX-24XXL channel ' + route.channel)}
 <label>WF-33 in ${port('WF-33 input', this.receiver.channel, n => this.receiver.receive(n))}</label>
 <button aria-pressed=${route.mute} @click=${() => song.setTrack(t, { mute: !route.mute })}>Mute</button>
 <button aria-pressed=${route.solo} @click=${() => song.setTrack(t, { solo: !route.solo })}>Solo</button>
 <button title="Play or pause the whole mix" @click=${() => this.transport.togglePlayback()}>${active ? 'Pause' : 'Play'}</button>
 <div class="readout"><span role="status" aria-label="Mix transport">${state[0]!.toUpperCase() + state.slice(1)}${song.enabled(t) ? '' : ' · Track silent'}</span>
 <output aria-label="Current bar"></output></div>
 </header>
 <section class="strip" aria-label="Tracks and running patterns">
 ${channelNumbers.map(
   n => html`<div class="track"><button aria-label=${'Edit track ' + n} aria-pressed=${n === t} @click=${() => select(n)}>T${pad(n)}</button>
 ${indexedSelect({ label: 'Track ' + n + ' playing pattern' }, patternSlots.map(pad), song.playingSlot(n), target => jump(n, target), 0)}</div>`,
 )}
 </section>
 <div class="tools">
 <b class="status">T${pad(t)} · PLAY ${pad(playing)} · EDIT ${pad(slot)}</b>
 <button aria-pressed=${follow} title="Follow the playing pattern" @click=${() => {
   if (follow) this.pinned.set(t, playing)
   else this.pinned.delete(t)
   this.requestUpdate()
 }}>Follow</button>
 <button class="launch" ?disabled=${playing === slot} @click=${() => jump(t, slot)}>Launch ${pad(slot)}</button>
 <label class="copy">Copy to ${indexedSelect(
   { label: 'Copy destination' },
   patternSlots.map(pad),
   this.destination,
   n => {
     this.destination = n
     this.requestUpdate()
   },
   0,
 )}</label>
 <button ?disabled=${this.destination === slot} @click=${() =>
   this.edit(() => {
     song.copyPattern(t, slot, this.destination)
     this.pinned.set(t, this.destination)
   })}>${song.occupied(t, this.destination) ? 'Overwrite' : 'Copy'}</button>
 <button aria-label="Rotate left" title="Rotate left" @click=${() => this.edit(() => song.rotatePattern(t, slot, -1))}>◀</button>
 <button aria-label="Rotate right" title="Rotate right" @click=${() => this.edit(() => song.rotatePattern(t, slot, 1))}>▶</button>
 </div>
 <section class="bank" aria-label="Note patterns">${patternSlots.map(
   n => html`
 <button aria-label=${'Pattern ' + n} title=${(follow ? 'Play and edit ' : 'Edit ') + pad(n)} aria-pressed=${slot === n}
 ?data-live=${playing === n} ?data-saved=${song.occupied(t, n)} @click=${() => {
   if (follow) jump(t, n)
   else this.edit(() => this.pinned.set(t, n))
 }}>${pad(n)}</button>`,
 )}
 </section>
 ${this.warning ? html`<div class="warning" role="alert">${this.warning}</div>` : null}
 ${generator.active && !generator.layer ? html`<div class="warning">Track ${t} is playing ${generator.active} only.</div>` : null}
 <section class="velocity" aria-label="Step velocity and selection" style=${'--steps:' + song.length}>
 <div class="grid"><strong>VEL</strong>
 <step-values label="Velocity" .length=${song.length} .values=${values} .selected=${i - 1}
 @step-select=${(e: CustomEvent<number>) => focus(e.detail)}
 @step-edit=${(e: CustomEvent<StepEdit>) => {
   write(
     pattern.steps.map((s, j) =>
       j < song.length && e.detail.values[j] !== values[j]
         ? { ...s, velocity: Math.round((e.detail.values[j]! * 127) / 100) }
         : s,
     ),
   )
 }}></step-values>
 <strong>STEP</strong><div class="steps">${row.map((s, j) => html`<button aria-label=${'Step ' + (j + 1)} aria-pressed=${i === j + 1} ?data-hit=${s.velocity} @click=${() => focus(j)}>${j + 1}</button>`)}</div>
 ${rows.map(([label, key, min, max, initial, tip]) => {
   const offset = key === 'note' ? 60 : 0
   return html`<button class="reset" title=${'Reset ' + label + ' · ' + tip} aria-label=${'Reset ' + label}
   @click=${() => write(pattern.steps.map((s, j) => (j < song.length ? { ...s, [key]: initial + offset } : s)))}>${label}</button>
   ${row.map((s, j) => {
     const value = (s[key] ?? initial) - offset
     return html`<span class=${'cell' + (j % 4 === 0 ? ' beat' : '') + (i === j + 1 ? ' selected' : '') + (value !== initial ? ' accent' : '')} title=${tip}
     @focusin=${() => focus(j)}>${number(label + ' step ' + (j + 1), value, min, max, tip, v => song.setStep(t, j + 1, { [key]: v + offset }, slot))}</span>`
   })}`
 })}
 </div></section>
 <div class="row">
 ${field('Length', song.length, 1, 24, 'Steps per bar', n => song.clock(song.tempo, n))}
 ${field('Base note', pattern.baseNote, 0, 127, 'MIDI note at pitch zero', baseNote => song.setNotePattern(t, slot, { baseNote }))}
 ${field('Dur. ms', pattern.durationMs, 0, 9999, 'Base duration in milliseconds. Zero uses Gate %.', durationMs => song.setNotePattern(t, slot, { durationMs }))}
 ${field('Delay ms', song.trackDelay(t), 0, 127, 'Track delay in milliseconds', ms => song.setTrackDelay(t, ms))}
 ${field('Transpose', route.transpose, -48, 48, 'Track transpose in semitones', transpose => song.setTrack(t, { transpose }))}
 ${field('Velocity %', route.velocityScale, 0, 200, 'Track velocity scale', velocityScale => song.setTrack(t, { velocityScale }))}
 <button class="add" title=${'Step ' + i + ' · MIDI note ' + (selected.note + pattern.baseNote - 60 + route.transpose)} @click=${() => set(i, { velocity: selected.velocity ? 0 : 100 })}>${selected.velocity ? 'Rest' : 'Add note'}</button>
 </div>
 ${this.footer()}</article></px24-studio>`
  }
}

customElements.define('midi-step-editor', MidiSteps)
