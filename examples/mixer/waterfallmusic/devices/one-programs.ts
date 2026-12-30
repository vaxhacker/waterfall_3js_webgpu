import { createRef, ref } from 'lit/directives/ref.js'
import { html, nothing, type LitElement } from 'lit'
import { isFavorite, setFavorite, readEdits } from '@waterfallmusic/sdk/devices/one-history'
import { loadWave } from '@waterfallmusic/sdk/devices/one-assets'
import { patchForSound, idFor, type WaveAudio, type WaveRow } from '@waterfallmusic/sdk/devices/one-model'
import { WavePreview } from '@waterfallmusic/sdk/devices/one-preview'
import type { WaveState } from '@waterfallmusic/sdk/devices/one-state'

const pageSize = 8
const modes = ['Sample', 'Loop', 'Wavetable']
const distinct = (items: string[]) => Array.from(new Set(items.filter(Boolean))).sort()
const miniatures = new Map<string, string>()
function outline(audio: WaveAudio) {
  const bins = new Float32Array(60)
  for (const channel of audio) {
    for (let i = 0; i < channel.length; i++) {
      const k = Math.floor((i * 60) / channel.length)
      bins[k] = Math.max(bins[k]!, Math.abs(channel[i]!))
    }
  }
  const scale = 10 / Math.max(0.001, ...bins)
  return Array.from(bins, (b, i) => {
    const h = Math.max(0.4, scale * b)
    return 'M' + (i + 0.5) + ' ' + (11 - h).toFixed(1) + 'V' + (11 + h).toFixed(1)
  }).join('')
}

/** A temporary picker. Only the selected sound enters the song and its undo history. */
export class Programs {
  private bank = ''
  private query = ''
  private pack = ''
  private page = 0
  private generation = 0
  private ticket = 0
  private playing = ''
  private problem = ''
  private player = new WavePreview()
  private timer = 0
  private open = false
  private state?: WaveState
  private tuning = 440
  private tempo = 120
  constructor(
    private host: LitElement,
    private select: (row: WaveRow) => void,
    private enabled: () => boolean,
  ) {}
  private readonly dialog = createRef<HTMLElement>()
  private readonly button = createRef<HTMLElement>()
  private get popup() {
    return this.dialog.value!
  }
  private get trigger() {
    return this.button.value!
  }
  private refresh = () => this.host.requestUpdate()
  private position = () => {
    if (!this.open) return
    const popup = this.popup
    const box = this.trigger.getBoundingClientRect()
    const width = Math.min(638, innerWidth - 20)
    const below = innerHeight - box.bottom - 12
    const above = box.top - 12
    const up = below < 360 && above > below
    const available = up ? above : below
    const floating = available < 265
    popup.style.width = width + 'px'
    popup.style.maxHeight = (floating ? innerHeight - 24 : available) + 'px'
    popup.style.left =
      Math.max(10, Math.min(innerWidth - width - 10, box.left + box.width / 2 - width / 2)) + 'px'
    popup.style.top = floating ? '12px' : up ? 'auto' : box.bottom + 4 + 'px'
    popup.style.bottom = !floating && up ? innerHeight - box.top + 4 + 'px' : 'auto'
  }
  private toggle = () => {
    const wasOpen = this.open
    this.open = this.popup.matches(':popover-open')
    if (this.open) {
      this.problem = ''
      this.position()
      window.addEventListener('resize', this.position)
      window.addEventListener('scroll', this.position, true)
      this.popup.querySelector('input')?.focus({ preventScroll: true })
      this.updateList()
    } else {
      this.cleanup()
      if (wasOpen) this.refresh()
    }
  }
  private close = () => {
    if (this.popup?.matches(':popover-open')) this.popup.hidePopover()
    this.cleanup()
    this.trigger?.focus({ preventScroll: true })
    this.refresh()
  }
  private cleanup() {
    this.open = false
    ++this.generation
    this.silence()
    window.removeEventListener('resize', this.position)
    window.removeEventListener('scroll', this.position, true)
  }
  dispose() {
    this.cleanup()
    this.player.close()
  }
  silence() {
    ++this.ticket
    window.clearTimeout(this.timer)
    this.player.stop()
    this.playing = ''
  }
  cancel() {
    this.silence()
    if (this.popup?.matches(':popover-open')) this.close()
  }
  private audition = async (row: WaveRow) => {
    const same = this.playing === row.id
    this.silence()
    this.problem = ''
    if (!same && this.enabled()) {
      this.playing = row.id
      const ticket = this.ticket
      this.refresh()
      try {
        const audio = await loadWave(row.id)
        if (ticket !== this.ticket || !this.open || !this.enabled()) return
        const patch = readEdits(row.id) ?? patchForSound(row)
        this.player.load(patch, audio, this.tuning, this.tempo)
        this.player.down('preview', patch.root!, 98)
        this.timer = window.setTimeout(() => {
          this.silence()
          this.refresh()
        }, 1150)
      } catch {
        if (ticket === this.ticket) {
          this.problem = 'Preview unavailable'
          this.silence()
        }
      }
    }
    this.refresh()
  }
  private matches() {
    const tokens = this.query.toLowerCase().split(/\s+/).filter(Boolean)
    return (this.state?.rows ?? []).filter(
      r =>
        (!this.pack || r.pack === this.pack) &&
        (!this.bank || (this.bank === 'stars' ? isFavorite(r.id) : r.bank === this.bank)) &&
        tokens.every(t =>
          [r.title, r.pack, r.family, r.bank, modes[r.program?.mode ?? 2]]
            .join(' ')
            .toLowerCase()
            .includes(t),
        ),
    )
  }
  private updateList(reset = false) {
    if (reset) this.page = 0
    this.silence()
    this.problem = ''
    this.refresh()
    const rows = this.matches(),
      generation = ++this.generation
    this.page = Math.min(this.page, Math.max(0, Math.ceil(rows.length / pageSize) - 1))
    const visible = rows.slice(this.page * pageSize, (this.page + 1) * pageSize)
    // Only decode the visible page. Yield to explicit selection between rows.
    void (async () => {
      for (const r of visible) {
        if (!this.open || generation !== this.generation) return
        if (miniatures.has(r.id)) continue
        try {
          const audio = await loadWave(r.id)
          if (miniatures.size >= 256) miniatures.delete(miniatures.keys().next().value!)
          miniatures.set(r.id, outline(audio))
          if (generation === this.generation) this.refresh()
        } catch {
          /* the individual preview reports missing recordings */
        }
      }
    })()
  }
  private pick(row?: WaveRow) {
    if (!row) return
    if (this.open) this.close()
    this.select(row)
  }
  private keyboard = (event: KeyboardEvent) => {
    event.stopPropagation()
    if (event.key === 'Escape') {
      event.preventDefault()
      this.close()
      return
    }
    if (event.target instanceof HTMLSelectElement) return
    const list = Array.from(this.popup.querySelectorAll<HTMLButtonElement>('button[data-id]'))
    const ix = list.indexOf(event.target as HTMLButtonElement)
    if (event.key === 'Enter' && (ix >= 0 || event.target instanceof HTMLInputElement)) {
      event.preventDefault()
      if (!event.repeat) list[Math.max(0, ix)]?.click()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      list[
        ix === -1 ? 0 : Math.min(list.length - 1, Math.max(0, ix + (event.key === 'ArrowUp' ? -1 : 1)))
      ]?.focus()
    }
  }
  bar(s: WaveState, concertA: number, tempo: number) {
    this.state = s
    this.tuning = concertA
    this.tempo = tempo
    const { row, rows, patch } = s
    const id = idFor(patch),
      all = this.matches()
    const i = all.findIndex(r => r.id === id),
      total = all.length
    const page = Math.min(this.page, Math.max(0, Math.ceil(total / pageSize) - 1))
    const visible = all.slice(page * pageSize, (page + 1) * pageSize)
    const go = (n: number) => {
      this.page = Math.floor(n / pageSize)
      this.pick(all[n])
    }
    const star = isFavorite(id)
    const favorite = () => {
      setFavorite(id, !star)
      this.updateList()
    }
    const group = (v: string, label: string) =>
      html`<button type="button" aria-pressed=${this.bank === v} @click=${() => {
        this.bank = v
        this.updateList(true)
      }}>${label}</button>`
    return html`<header class="head">
     <div class="mark" aria-label="One Wave"><i></i>ONE<span>WAVE</span><small>LW · 32</small></div>
     <div class="program">
      <button class="prev" aria-label="Previous sound" ?disabled=${!total || i === 0} @click=${() => go(i < 0 ? total - 1 : i - 1)}>◀</button>
      <button ${ref(this.button)} class="selector" aria-label="Browse presets" aria-haspopup="dialog" aria-expanded=${this.open} aria-controls="programs"
        popovertarget="programs" title="Browse and preview presets" data-active=${s.audio ? id : nothing}>
        <span class="number">${String(rows.findIndex(r => r.id === id) + 1).padStart(2, '0')}</span>
        <span class="title"><b>${row?.title ?? (s.busy ? 'Loading…' : id)}</b><small>${row?.bank} · ${row?.pack}</small></span>
        <span class="chevron">▾</span>
      </button>
      <button class="next" aria-label="Next sound" ?disabled=${!total || i === total - 1} @click=${() => go(i + 1)}>▶</button>
      <button class="star" aria-label="Favorite" ?disabled=${!row} aria-pressed=${star} @click=${favorite}>${star ? '★' : '☆'}</button>
     </div>
     <div class="tools">
       <button aria-label="Undo" ?disabled=${!s.history.canUndo || s.busy} @click=${() => s.undo()}>Undo</button>
       <button aria-label="Redo" ?disabled=${!s.history.canRedo || s.busy} @click=${() => s.redo()}>Redo</button>
       <button aria-label="Reset" ?disabled=${!s.audio} @click=${() => s.reset()}>Reset</button>
     </div>
     <div ${ref(this.dialog)} popover="auto" role="dialog" aria-label="Preset browser" class="library" id="programs" @toggle=${this.toggle} @keydown=${this.keyboard}>
      <div class="find"><strong>Legowelt</strong><small class="count" aria-live="polite">${total} ${total === 1 ? 'sound' : 'sounds'}</small>
       <input type="search" aria-label="Search presets" placeholder="Search sounds…" .value=${this.query} @input=${(
         e: Event,
       ) => {
         this.query = (e.currentTarget as HTMLInputElement).value
         this.updateList(true)
       }}>
       <select aria-label="Pack" @change=${(e: Event) => {
         this.pack = (e.currentTarget as HTMLSelectElement).value
         this.updateList(true)
       }}>
        <option value="">All packs</option>${distinct(rows.map(r => r.pack)).map(x => html`<option value=${x} .selected=${this.pack === x}>${x}</option>`)}
       </select>
       <button aria-label="Close presets" @click=${this.close}>×</button>
      </div>
      <div class="banks" role="group" aria-label="Bank">${group('', 'All')}${distinct(rows.map(r => r.bank ?? '')).map(x => group(x, x))}${group('stars', '★')}</div>
      <div class="sounds">${visible.map(
        r => html`<div class="item" ?data-picked=${id === r.id}>
        <button class="listen" data-preview=${r.id} aria-label=${'Preview ' + r.title} title="Preview without loading" ?disabled=${!this.enabled()} aria-pressed=${r.id === this.playing} @click=${() => this.audition(r)}>${this.playing === r.id ? '■' : '▶'}</button>
        <button data-id=${r.id} aria-pressed=${r.id === id} @click=${() => this.pick(r)}>
          <span><b>${isFavorite(r.id) ? '★ ' : ''}${r.title}</b><small>${modes[r.program?.mode ?? 2]} · ${r.seconds.toFixed(1)} s</small></span>
          <svg viewBox="0 0 60 22" aria-hidden="true"><path d=${miniatures.get(r.id) ?? 'M0 11H60'} stroke="currentColor" stroke-width=".78" fill="none"/></svg>
        </button>
      </div>`,
      )}</div>
      ${!total ? html`<p>No matching sounds</p>` : nothing}
      <div class="pages"><button @click=${() => {
        this.bank = this.pack = this.query = ''
        this.updateList(true)
      }}>Clear filters</button><small role="status">${this.problem || '▶ Preview'}</small>
       <button aria-label="Previous page" ?disabled=${!page} @click=${() => {
         this.page = page - 1
         this.updateList()
       }}>‹</button>
       <span>${total ? page + 1 : 0} / ${Math.ceil(total / pageSize)}</span>
       <button aria-label="Next page" ?disabled=${page + 1 >= Math.ceil(total / pageSize)} @click=${() => {
         this.page = page + 1
         this.updateList()
       }}>›</button>
      </div>
     </div>
    </header>`
  }
}
