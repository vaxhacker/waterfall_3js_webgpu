import type { PlayerPort } from '@waterfallmusic/sdk/live-input'
import { css, html, LitElement, nothing } from 'lit'
import { pitchName } from '@waterfallmusic/sdk/scales'
import { channelTitles } from '@waterfallmusic/sdk/channel-title'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { typingKeys } from '@waterfallmusic/sdk/wf33-keys'
import type { MusicControllers } from '@waterfallmusic/sdk/controllers'
import { isNote, route, type Route } from '@waterfallsim/studio/controls/bindings'
import { sourceLabel } from '@waterfallsim/sdk/input/names'
import type { ControllerStudio } from '@waterfallsim/studio/ui/controller-studio'

type View = Parameters<NonNullable<ControllerStudio['notePanel']>>[0]
const names = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→']

/** Draw the actual assigned pitches, including a player's custom chords.
 * Audition pads never fire an unrelated command mapped to the same input. */
export class PianoKeys extends LitElement {
  static override properties = { controls: { attribute: false }, view: { attribute: false } }
  declare controls: MusicControllers
  declare view: View
  private touches = new Map<number | string, () => void>()
  static override styles = css`
    :host { display:block; min-width:0; container-type:inline-size }
    section { padding:9px 12px 11px; background:linear-gradient(#22373e,#15262d); border-bottom:1px solid var(--rim) }
    header,footer { display:flex; align-items:center; gap:6px; flex-wrap:wrap }
    header { margin-bottom:8px }
    .target { flex:1 1 220px; min-width:0; display:flex; align-items:center; gap:8px }
    .target strong { color:var(--mint); font-size:13px; white-space:nowrap }
    .target :is(select,music-dropdown) { min-width:0; flex:1; color:var(--paper); font:600 12px system-ui;
      background:#15232c; border:1px solid #56727a; border-radius:5px; padding:5px 8px; min-height:32px }
    .target :is(select,music-dropdown):focus-visible { outline:2px solid white }
    footer span { font:600 12px ui-monospace,monospace; color:var(--paper) }
    footer { margin-top:7px; color:var(--muted); font-size:12px }
    output { flex:1; min-width:0; overflow-wrap:anywhere; color:var(--amber) }
    button { background:#1b2d35; border:1px solid #56727a; border-radius:5px; padding:5px 8px;
      color:var(--paper); font:650 12px system-ui; min-height:30px; min-width:0; cursor:pointer }
    button:hover { border-color:var(--mint) }
    button:focus-visible { outline:2px solid white; outline-offset:1px }
    button:disabled, button[aria-disabled=true] { opacity:.65; cursor:default }
    .pads { min-inline-size:0; margin:0; padding:0; border:0; display:grid; gap:5px; grid-template-columns:repeat(4,minmax(0,1fr)) }
    .pads button { touch-action:none; user-select:none; display:flex; align-items:center; gap:5px;
      justify-content:space-between; padding:5px 7px; background:linear-gradient(#354a55,#263840);
      border-color:#577078; box-shadow:inset 0 1px #ffffff17,0 2px #0a151b; min-height:39px }
    .pads button.chord { grid-column:span 2 }
    .pads b { min-width:1.5em; background:#15232c; color:var(--amber); border-radius:4px; padding:3px 2px }
    .pads span { font:700 13px ui-monospace,monospace; text-align:right; overflow-wrap:anywhere }
    .pads button[data-live], .pads button:active { background:var(--mint); color:#12312e; box-shadow:0 0 8px #4fffce44 }
    .pads button:hover { border-color:var(--mint) }
    .pads.keyboard { grid-template-columns:repeat(7,minmax(0,1fr)) }
    .keyboard button { flex-direction:column; gap:2px; padding-inline:0 }
    .keyboard button.sharp { background:#101e25 }
    @container (width < 390px) {
      section { padding-inline:8px }
      .pads { gap:4px }
      .pads button { padding:4px; gap:2px }
      .pads span { font-size:11px }
      header { display:grid; grid-template-columns:minmax(0, 1fr) auto; row-gap:4px }
      .target { display:contents }
      .target strong { grid-area:1 / 1 }
      .target :is(select,music-dropdown) { grid-area:2 / 1 / 3 / -1; width:100%; box-sizing:border-box }
      header > button { grid-area:1 / 2 }
      button { padding-inline:6px }
    }
  `

  private refresh = () => this.requestUpdate()
  private titles: ReadonlyMap<number, string> | undefined
  private updateTracks = () => {
    this.titles = undefined
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.controls.keys?.addEventListener('change', this.refresh)
    this.controls.keys?.project.addEventListener('change', this.updateTracks)
    this.controls.keys?.project.addEventListener('tracks', this.updateTracks)
    window.addEventListener('blur', this.cancel)
  }
  override disconnectedCallback() {
    this.controls.keys?.removeEventListener('change', this.refresh)
    this.controls.keys?.project.removeEventListener('change', this.updateTracks)
    this.controls.keys?.project.removeEventListener('tracks', this.updateTracks)
    window.removeEventListener('blur', this.cancel)
    this.cancel()
    super.disconnectedCallback()
  }
  private cancel = () => {
    for (const release of this.touches.values()) release()
    this.touches.clear()
  }
  private up(id: string | number) {
    this.touches.get(id)?.()
    this.touches.delete(id)
  }

  /** The shared preview follows the first player still using that layout.
   * Select a numbered pad to see or change a different player's octave. */
  private get port(): PlayerPort | undefined {
    const { devices, keys } = this.controls
    const { keyboard, midi, port } = this.view
    if (midi) return `midi:${midi}`
    if (keyboard) return undefined
    return (
      port ??
      [...devices.ports.connected.keys()].find(i => !devices.book.slots.has(i) && keys?.sharesTarget(i))
    )
  }

  /** A button that is disabled while it is held gets no pointerup in Firefox, and no
   * keyup anywhere. Its note would hang and the same pointer could not play again. */
  protected override willUpdate() {
    if (this.touches.size && (this.view.disabled || this.controls.keys?.reason(this.port))) this.cancel()
  }

  private pad(id: string, label: string, links: readonly Route[], port?: PlayerPort) {
    const keys = this.controls.keys
    if (!keys) return nothing
    const notes = links.flatMap(link => (isNote(link.target) && link.amount ? [link.target] : []))
    const values = notes.map(id => Number(id.slice(5)) + 12 * keys.octave(port))
    const pitches = values.map(p => (p >= 0 && p <= 127 ? pitchName(p) : '–')).join(' ')
    const active = values.every(pitch =>
      [...keys.held.values()].some(v => v.port === port && v.pitch === pitch),
    )
    const down = (touch: number | string) => {
      if (this.view.disabled || this.touches.has(touch) || keys.reason(port)) return
      const releases = links.flatMap(link =>
        isNote(link.target) && link.amount
          ? [keys.press(link.target, Math.round(1.27 * link.amount), port)]
          : [],
      )
      this.touches.set(touch, () => {
        for (const release of releases) release()
      })
    }
    const up = (e: PointerEvent) => this.up(e.pointerId)
    return html`<button class=${notes.length > 1 ? 'chord' : pitches.includes('♯') ? 'sharp' : ''}
      aria-label=${`Play ${pitches} · ${label}`} ?disabled=${this.view.disabled} ?data-live=${active}
      @pointerdown=${(e: PointerEvent) => {
        if (e.button) return
        const button = e.currentTarget as HTMLButtonElement
        button.setPointerCapture(e.pointerId)
        down(e.pointerId)
      }}
      @pointerup=${up} @pointercancel=${up} @lostpointercapture=${up}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        if (!e.repeat) down(id)
      }}
      @keyup=${(e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') this.up(id)
      }}
      @blur=${() => this.up(id)}
      @click=${(e: MouseEvent) => {
        if (e.detail || (e instanceof PointerEvent && e.pointerType)) return
        down(id)
        this.up(id)
      }}><b>${label}</b><span>${pitches}</span></button>`
  }

  private destination(keys: NonNullable<MusicControllers['keys']>) {
    const { disabled, midi } = this.view
    const port: PlayerPort | undefined = midi ? `midi:${midi}` : this.view.port
    const { project } = keys
    this.titles ??= channelTitles(project)
    const titles = this.titles
    const label = (n: number) => {
      const title = titles.get(n)
      return title && title !== 'MIDI ' + n ? `MIDI ${n} · ${title}` : `MIDI ${n}`
    }
    const selected = project.sequence.selectedChannel
    const names = {
      selected: project.tracks.midi.includes(selected)
        ? 'Selected track · ' + label(selected)
        : 'Selected track',
      preview: 'WF-33 preview',
    }
    const shared = keys.target()
    const sharedName =
      typeof shared === 'number'
        ? keys.channel() === undefined
          ? 'Track removed'
          : label(shared)
        : names[shared]
    const rows = [
      ...(port === undefined ? [] : [{ id: 'shared', label: 'Shared · ' + sharedName }]),
      { id: 'selected', label: names.selected },
      ...project.tracks.midi.map(n => ({ id: project.trackId(n), label: label(n) })),
      { id: 'preview', label: names.preview },
    ]
    const target = keys.target(port)
    const value =
      port !== undefined && keys.sharesTarget(port)
        ? 'shared'
        : typeof target === 'number'
          ? keys.channel(port) === undefined
            ? ''
            : project.trackId(target)
          : target
    return html`<div class="target"><strong>Play into</strong>
      ${rowMenu(html, { label: 'Play into', disabled, placeholder: 'Track removed' }, rows, value, id => {
        if (id === 'preview' || id === 'selected' || id === 'shared') keys.setTarget(id, port)
        else {
          // An open menu may outlive a removed track and its replacement.
          const n = project.tracks.midi.find(track => project.trackId(track) === id)
          if (n !== undefined) keys.setTarget(n, port)
        }
      })}
    </div>`
  }

  protected override render() {
    const { keys, devices, mapKeys, freeKeys } = this.controls
    if (!keys) return nothing
    const { disabled, keyboard, buttons, midi } = this.view
    const { port } = this
    const entries = Object.entries(devices.program(this.view.port).routes).filter(
      ([id, links]) => /^(pad|raw):/.test(id) && links.some(l => isNote(l.target) && l.amount),
    )
    if (!keyboard && !midi && !entries.length) return nothing
    const octave = keys.octave(port)
    const sounding = [...keys.held.values()].map(
      ({ pitch, port: slot }) =>
        (slot === undefined ? '' : typeof slot === 'string' ? `MIDI ${slot.slice(5)} ` : `P${slot + 1} `) +
        pitchName(pitch),
    )
    const free = freeKeys().length
    const gesture = keys.gesture(port)
    const speaker = typeof port === 'number' ? keys.speakers.get(port) : undefined
    const preview = keys.target(port) === 'preview'
    const blocked = keys.reason(port)
    return html`<section aria-label="Play notes">
      <header>${this.destination(keys)}
        <button @click=${keys.stop}>All notes off</button>
      </header>
      ${
        midi
          ? nothing
          : html`<fieldset ?disabled=${!!blocked} title=${blocked || nothing} class=${keyboard ? 'pads keyboard' : 'pads'}>
        ${
          keyboard
            ? [...typingKeys].map((_, i) => {
                const target = `note:${60 + i}` as const
                return this.pad(target, devices.shortcut(target) || '·', [route(target)])
              })
            : entries.map(([id, links]) => {
                const n = id.startsWith('pad:b') ? Number(id.slice(5)) : -1
                return this.pad(id, buttons?.[n] ?? names[n] ?? sourceLabel(id), links, port)
              })
        }
      </fieldset>`
      }
      <footer>
        <button aria-label="Octave down" ?disabled=${disabled || octave <= -4} @click=${() => keys.shift(-1, port)}>−</button>
        <span>${typeof port === 'number' ? `P${port + 1} · ` : ''}Oct ${octave > 0 ? '+' : ''}${octave}</span>
        <button aria-label="Octave up" ?disabled=${disabled || octave >= 4} @click=${() => keys.shift(1, port)}>+</button>
        <output>${gesture ? gesture + ' · ' : ''}${
          keys.status(port) ||
          sounding.join(' · ') ||
          (midi
            ? `MIDI input ${midi}`
            : keyboard
              ? 'Keyboard'
              : this.view.port === undefined
                ? 'Shared layout'
                : `Controller ${this.view.port + 1}`)
        }</output>
        ${speaker?.notes ? html`<small>${preview ? `USB · P${speaker.port + 1}${speaker.muted ? ' muted' : ''}` : 'USB monitors preview only'}</small>` : nothing}
        ${
          keyboard
            ? html`<button ?disabled=${disabled} aria-disabled=${!free} @click=${mapKeys}>
          ${free ? `Map ${free} free keys` : 'Keys assigned'}</button>`
            : nothing
        }
      </footer>
      ${
        !preview && !keys.project.tracks.midi.length
          ? html`<small>Add a track in MIDI Mixer or choose WF-33 preview.</small>`
          : nothing
      }
    </section>`
  }
}
customElements.define('music-piano-keys', PianoKeys)
