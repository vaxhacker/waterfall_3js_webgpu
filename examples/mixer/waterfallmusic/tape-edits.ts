import { css, html, LitElement } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { lcdDigits } from '@waterfallsim/studio/ui/route-digits'
import '@waterfallmusic/sdk/frame-range'
import { tapeKeys } from '@waterfallmusic/sdk/tape-panel'
import { clamp, RATE, type TapeMark } from '@waterfallmusic/sdk/four-model'

const keys = ['select', 'copy', 'paste', 'undo', 'overdub'] as const
const selectionKeys = [...keys, 'punch'] as const
export type TapeAction = (typeof selectionKeys)[number]
const seconds = (frame: number) => (frame / RATE).toFixed(3)

/** A selection toolbar. The host owns audio, transport, clipboard and undo.
 * @fires tape-edit The key that was pressed, scoped to this toolbar.
 */
export class TapeEdits extends LitElement {
  static override properties = {
    selecting: { type: Boolean },
    frames: { type: Number },
    source: { attribute: false },
    busy: { type: Boolean },
    empty: { type: Boolean },
    canUndo: { type: Boolean },
    canLayer: { type: Boolean },
    mark: { attribute: false },
    clipFrames: { type: Number },
    notice: { attribute: false },
  }
  declare selecting: boolean
  declare frames: number
  declare source: string
  declare busy: boolean
  declare empty: boolean
  declare canUndo: boolean
  declare canLayer: boolean
  declare mark: TapeMark | undefined
  declare clipFrames: number
  declare notice: string
  static override styles = [
    css`
    :host { display:block; margin-top:6px; container-type:inline-size }
    div { display:flex; flex-wrap:wrap; gap:4px }
    music-key { flex:1; box-sizing:border-box; font:bold 11px monospace; min-height:30px;
      display:grid; place-items:center; padding:5px 6px; cursor:pointer;
      border:1px solid #151c22; border-radius:4px; background:linear-gradient(#485662,#273440);
      box-shadow:0 2px 2px #111b,inset 0 1px #fff3; color:#eef2f3 }
    music-key[aria-pressed=true],music-key:active { background:#ffe4a5; color:#1b2732 }
    #punch { background:#fe548e; color:#270914 }
    music-frame-range { margin-top:7px; --range-ink:#96f9d0; --range-face:#0a2022; color:#fbd898 }
    @container(max-width:415px) { div { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)) } }
    #overdub { background:#ff9888; color:#360d12 }
    music-key[disabled] { opacity:.48; cursor:default }
    music-key:not([disabled]):hover { filter:brightness(1.18) }
    output { display:block; font:11px/1.4 monospace; color:#ffdc9e; letter-spacing:0; padding-top:4px }
    @media(pointer:coarse) { music-key { min-height:44px } }
  `,
    tapeKeys,
  ]
  private key(id: TapeAction) {
    const { busy, mark, selecting } = this
    const disabled =
      busy ||
      this.empty ||
      (id === 'copy' && (!mark || mark.start === mark.end)) ||
      (id === 'paste' && (!mark || !this.clipFrames)) ||
      (id === 'punch' && (!mark || mark.start === mark.end || !this.source)) ||
      (id === 'overdub' && !this.canLayer) ||
      (id === 'undo' && !this.canUndo)
    const title = id.charAt(0).toUpperCase() + id.slice(1)
    return guard(
      [id, disabled, selecting],
      () => html`
      <music-key id=${id} .label=${id === 'undo' ? 'Undo tape edit' : title} .disabled=${disabled}
        .pressed=${id === 'select' ? !!selecting : undefined}
        .hint=${
          id === 'punch'
            ? 'Record the armed input over the marked range'
            : id === 'overdub'
              ? 'Layer the armed inputs onto tape'
              : undefined
        }
        @click=${() => this.dispatchEvent(new CustomEvent<TapeAction>('tape-edit', { detail: id, bubbles: true, composed: true }))}>${title}</music-key>`,
    )
  }
  protected override render() {
    const { mark, clipFrames, notice } = this
    const range = !mark
      ? 'Drag one waveform to set IN and OUT.'
      : 'T' +
        (mark.lane + 1) +
        ' · ' +
        (mark.end === mark.start
          ? 'Set OUT to punch'
          : this.source
            ? this.source + ' · Punch replaces · Overdub adds'
            : 'Route with Tape To and arm this track')
    return html`<div role="group" aria-label="Tape edits">${repeat(
      this.selecting ? selectionKeys : keys,
      id => id,
      id => this.key(id),
    )}</div>
      ${
        this.selecting && mark
          ? html`<music-frame-range .range=${mark} .rate=${RATE}
        .frames=${this.frames} .disabled=${this.busy}></music-frame-range>`
          : null
      }
      <output aria-live="polite">${this.selecting ? notice || range + (clipFrames ? '  ·  Copy ' + seconds(clipFrames) + ' s' : '') : ''}</output>`
  }
}
customElements.define('music-tape-edits', TapeEdits)

export const signed = (v: number) => (v === 0 ? '0' : (v > 0 ? '+' : '') + Number(v.toFixed(2)))

export function tapeReadout(value: string, unit: 'ms' | 's') {
  return html`<span class="reading" aria-hidden="true">${lcdDigits(value, unit === 'ms' ? 7 : 5)}<small>${unit}</small></span>`
}

/** A single keyboard and pointer target for a track or a master read head.
 * Preserve pointer capture, input focus and typed delays through a drag. */
export function tapeReadHead(
  i: number,
  name: string,
  value: number,
  master: number,
  frames: number,
  selecting: boolean,
  mark?: TapeMark,
) {
  const all = i === 4
  const select = selecting && !all
  return guard([i, name, value, master, frames, select, mark], () => {
    const title =
      name + ' · ' + signed(value) + ' ms' + (all ? '' : ' · with Master ' + signed(value + master) + ' ms')
    const hint = select
      ? 'Tap for a cursor or drag to mark. Shift + arrows extends the mark.'
      : name + ' · Left delays, right advances. Shift for fine scrub without snapping. Double-click to sync.'
    const delay =
      value === 0 ? 'In sync' : Math.abs(value) + ' milliseconds ' + (value < 0 ? 'early' : 'late')
    const range = mark ? 'In ' + seconds(mark.start) + ' s. Out ' + seconds(mark.end) + ' s.' : 'No selection'
    return html`<div class=${all ? 'readhead mainhead' : 'readhead'}>
      ${
        all
          ? html`<b>ALL</b>`
          : html`<button type="button" class="arm" id=${'arm' + i}
        aria-label=${'Arm track ' + (i + 1)} aria-pressed="false">0${i + 1}</button>`
      }
      <div class="jog" id=${'jog' + i} title=${hint} role="slider" tabindex="0"
        style=${'--mark:' + clamp(50 - (50 * value) / 6000, 0, 100) + '%'}
        aria-label=${name + (select ? ' selection' : ' scrub')} aria-valuemin=${select ? 0 : -6000}
        aria-valuemax=${select ? frames : 6000} aria-valuenow=${select ? (mark?.end ?? 0) : value}
        aria-valuetext=${select ? range : delay}>${all ? html`<strong>◀ &nbsp; MASTER SCRUB &nbsp; ▶</strong>` : null}</div>
      <label class=${value ? 'lcd shifted' : 'lcd'}>${tapeReadout((value > 0 ? '+' : '') + value.toFixed(2), 'ms')}
        <input type="text" inputmode="decimal" autocomplete="off" id=${'ms' + i}
        .value=${signed(value)} title=${title} aria-label=${name + ' delay in milliseconds'}></label>
      <button type="button" id=${'sync' + i} aria-label=${'Reset ' + name + ' delay'} ?disabled=${!value}>Sync</button>
    </div>`
  })
}
