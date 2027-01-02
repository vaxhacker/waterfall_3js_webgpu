import { stereoMeters } from '@waterfallmusic/sdk/tape-meters'
import { html, render } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { signed, tapeReadHead } from '@waterfallmusic/sdk/tape-edits'
import { gesture } from '@waterfallmusic/sdk/four-controls'
import {
  RATE,
  clamp,
  db,
  parts,
  type FourConfig,
  type FourMeter,
  type FourStrip,
  type TapeMark,
  type TapeEdit,
} from '@waterfallmusic/sdk/four-model'

const colors = ['#f0bb69', '#90d8be', '#ef85ad', '#9ac3ed']

interface MotionHost {
  selecting: boolean
  mark: TapeMark | undefined
  selectRange(mark: TapeMark): void
  root: ShadowRoot
  cfg: FourConfig
  bank: FourStrip[]
  invalidate(): void
  sync(): void
  wake(): void
  buttons(): void
  tell(t: string): void
}

export function tapeMotion(host: MotionHost) {
  const { root, cfg } = host
  const el = (id: string) => root.getElementById(id) as HTMLElement
  const input = (id: string) => el(id) as HTMLInputElement
  const button = (id: string) => el(id) as HTMLButtonElement
  function bow(v: number) {
    for (const id of ['tape', 'pull']) el(id).setAttribute('d', 'M76 231Q230 ' + (243 + 64 * v) + ' 384 231')
  }
  function release() {
    cfg.hand = null
    cfg.tension = 1
    bow(0)
    host.sync()
    host.buttons()
  }
  for (const reel of root.querySelectorAll<HTMLElement>('[data-reel]')) {
    let prev = 0,
      time = 0,
      timer = 0
    function angle(e: PointerEvent) {
      const r = reel.getBoundingClientRect()
      return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2)
    }
    gesture(
      reel,
      e => {
        host.wake()
        prev = angle(e)
        time = e.timeStamp
        cfg.hand = 0
        host.sync()
        host.buttons()
      },
      e => {
        if (cfg.hand === null) return
        const a = angle(e),
          d = a - prev
        cfg.hand = clamp(
          (Math.atan2(Math.sin(d), Math.cos(d)) * 240) / Math.max(8, e.timeStamp - time),
          -3,
          3,
        )
        prev = a
        time = e.timeStamp
        host.sync()
        clearTimeout(timer)
        timer = window.setTimeout(() => {
          if (cfg.hand != null) {
            cfg.hand = 0
            host.sync()
          }
        }, 72)
      },
      () => {
        clearTimeout(timer)
        release()
      },
    )
  }
  let startY = 0
  gesture(
    el('pull'),
    e => {
      startY = e.clientY
    },
    e => {
      const v = clamp((e.clientY - startY) / 52, -0.5, 1)
      cfg.tension = 1 - 0.84 * v
      bow(v)
      host.sync()
    },
    release,
  )

  let frames = 0
  const lanes = [0, 1, 2, 3, 4]
  const rail = el('scrub')
  const legend = el('waveMode')
  function refresh() {
    const { mark, selecting } = host
    if (rail.classList.contains('selecting') !== selecting) {
      rail.classList.toggle('selecting', selecting)
      legend.textContent = selecting ? 'FULL TAPE' : 'SCRUB / DELAY'
    }
    render(
      html`${repeat(
        lanes,
        i => i,
        i =>
          tapeReadHead(
            i,
            i === 4 ? 'Master' : parts[i]!,
            cfg.delay[i]!,
            cfg.delay[4]!,
            frames,
            selecting,
            mark?.lane === i ? mark : undefined,
          ),
      )}`,
      rail,
    )
    button('syncAll').disabled = !cfg.delay.some(Boolean)
    host.invalidate()
  }
  function adjust(i: number, n: number) {
    if (!Number.isFinite(n)) return
    const v = clamp(Math.round(n * 100) / 100, -6000, 6000)
    cfg.delay[i] = v
    refresh()
    host.sync()
    host.tell(input('ms' + i).title)
  }
  refresh()
  for (const i of lanes) {
    const jog = el('jog' + i),
      field = input('ms' + i)
    let anchor = 0,
      cursor = 0,
      marking = false
    const point = (e: PointerEvent) => {
      const rect = jog.getBoundingClientRect()
      return clamp(Math.round((frames * (e.clientX - rect.left)) / Math.max(1, rect.width)), 0, frames)
    }
    const markTo = (frame: number) => {
      cursor = frame
      host.selectRange({ lane: i, start: Math.min(anchor, cursor), end: Math.max(anchor, cursor) })
      refresh()
    }
    jog.onkeydown = e => {
      if (i < 4 && host.selecting) {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        e.stopPropagation()
        const mark = host.mark
        if (mark?.lane !== i) cursor = anchor = 0
        else if (mark.start !== Math.min(anchor, cursor) || mark.end !== Math.max(anchor, cursor)) {
          // Paste changes the selection without moving the pointer.
          anchor = mark.start
          cursor = mark.end
        }
        const next =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? frames
              : clamp(cursor + (e.key === 'ArrowLeft' ? -1 : 1) * (RATE / 100), 0, frames)
        if (!e.shiftKey) anchor = next
        markTo(next)
        return
      }
      const move = e.shiftKey ? 0.1 : 1
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') adjust(i, cfg.delay[i]! + move)
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') adjust(i, cfg.delay[i]! - move)
      else if (e.key === 'Home') adjust(i, 0)
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    let start = 0,
      origin = 0,
      fine = false
    gesture(
      jog,
      e => {
        marking = host.selecting && i < 4
        if (marking) {
          jog.focus({ preventScroll: true })
          anchor = point(e)
          markTo(anchor)
          return
        }
        start = e.clientX
        origin = cfg.delay[i]!
        fine = e.shiftKey
        jog.classList.add('grabbing')
        jog.focus({ preventScroll: true })
      },
      e => {
        if (marking) {
          if (host.selecting) markTo(point(e))
        } else adjust(i, origin - ((e.clientX - start) * (fine ? 60 : 6000)) / Math.max(10, jog.clientWidth))
      },
      () => jog.classList.remove('grabbing'),
    )
    jog.ondblclick = () => {
      if (!host.selecting || i === 4) adjust(i, 0)
    }
    field.onfocus = () => field.select()
    field.onblur = () => {
      adjust(i, Number(field.value.replace('−', '-').replace(',', '.')))
      field.value = signed(cfg.delay[i]!)
    }
    field.onkeydown = e => {
      if (e.key === 'Enter') {
        field.blur()
      } else if (e.key === 'Escape') {
        field.value = signed(cfg.delay[i]!)
        field.blur()
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
        adjust(i, cfg.delay[i]! + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 0.1 : 1))
      else return
      e.preventDefault()
      e.stopPropagation()
    }
    button('sync' + i).onclick = () => adjust(i, 0)
  }
  button('syncAll').onclick = () => {
    cfg.delay.fill(0)
    refresh()
    host.sync()
    host.tell('All four tracks in sync.')
  }

  // A take owns its 10 ms peaks. Reopening it can reuse them without a
  // full PCM scan. Paste, punch, overdub and undo all patch them via redraw.
  // Count occupied bins as we scan so an unused track stays still even in
  // scrub mode. Editing its last sound back to silence restores that shortcut.
  interface Trace {
    peaks: Float32Array
    occupied: number
  }
  const cachedPeaks = new WeakMap<Float32Array, Trace>()
  let traces: Trace[] = []
  const heads = el('heads')
  const rows = colors.map((_, i) => ({
    head: heads.children[i] as HTMLElement,
    at: NaN,
    color: '',
    start: -1,
    end: -1,
    overview: undefined as Float32Array | undefined,
  }))
  let lastSelecting = false
  let lastHead = NaN
  let lastMeter: FourMeter | undefined
  let duration = 1
  const meters = stereoMeters(el)
  const effects = el('retro')
  let litTrack = -1
  const step = RATE / 100
  function scan(source: Float32Array, trace: Trace, from: number, to: number) {
    const limit = Math.ceil(to / step)
    for (let i = Math.floor(from / step); i < limit; i++) {
      let high = 0
      const end = Math.min((i + 1) * step, source.length)
      for (let k = i * step; k < end; k++) high = Math.max(high, Math.abs(source[k]!))
      if (trace.peaks[i]) trace.occupied--
      if (high) trace.occupied++
      trace.peaks[i] = high
    }
  }
  function redraw(data: Float32Array[], edits: TapeEdit[]) {
    for (const { lane, start, samples } of edits) {
      scan(data[lane]!, traces[lane]!, start, start + samples.length)
      rows[lane]!.overview = undefined
      rows[lane]!.at = NaN
    }
    host.invalidate()
  }
  function load(data: Float32Array[]) {
    frames = data[0]?.length ?? 0
    heads.hidden = !frames
    duration = frames ? frames / RATE : 1
    meters.reset()
    lastHead = NaN
    lastMeter = undefined
    for (const row of rows) {
      row.at = NaN
      row.overview = undefined
    }
    traces = data.map(source => {
      const cached = cachedPeaks.get(source)
      if (cached) return cached
      const trace = { peaks: new Float32Array(Math.ceil(source.length / step)), occupied: 0 }
      scan(source, trace, 0, source.length)
      cachedPeaks.set(source, trace)
      return trace
    })
    refresh()
  }
  function overview(trace: Float32Array, w: number) {
    return Float32Array.from({ length: w }, (_, x) => {
      let high = 0
      const end = Math.ceil(((x + 1) / w) * trace.length)
      for (let k = Math.floor((x / w) * trace.length); k < end; k++) high = Math.max(high, trace[k]!)
      return high
    })
  }
  const c = el('waves') as HTMLCanvasElement
  function drawWaves(head: number, met: FourMeter) {
    const w = c.clientWidth,
      h = c.clientHeight
    if (!w || !h) return
    const { selecting, mark, bank } = host
    const resized = c.width !== w * 2 || c.height !== h * 2
    const all = resized || selecting !== lastSelecting
    lastSelecting = selecting
    if (resized) {
      c.width = w * 2
      c.height = h * 2
    }
    let g: CanvasRenderingContext2D | undefined
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!
      const at = 100 * head - (met.lag[i]! + met.lag[4]!) / 10
      const color = bank[i]!.mute ? '#384b54' : colors[i]!
      const range = selecting && mark?.lane === i ? mark : undefined
      const start = range?.start ?? -1
      const end = range?.end ?? -1
      // Full tape is stationary. Move the four delayed heads independently
      // without repainting the peaks and the selection under them.
      const trace = traces[i]
      const moved = row.at !== at
      const repaint = all || Number.isNaN(row.at) || (!selecting && moved && !!trace?.occupied)
      if (selecting && (all || moved))
        row.head.style.transform = `translateX(${(w * at) / (duration * 100)}px)`
      row.at = at
      if (!repaint && row.color === color && row.start === start && row.end === end) continue
      row.color = color
      row.start = start
      row.end = end
      if (!g) {
        g = c.getContext('2d')!
        g.setTransform(2, 0, 0, 2, 0, 0)
      }
      // A row owns its upper divider and its own slice of the centre line.
      // Clearing it never disturbs the pixels of either neighbour.
      const top = (i * h) / 4
      const y = top + h / 8
      g.clearRect(0, top, w, h / 4)
      if (i) {
        g.fillStyle = '#ffffff20'
        g.fillRect(0, top, w, 1)
      }
      g.fillStyle = trace && !trace.occupied ? color : '#223342'
      g.fillRect(0, y, w, 1)
      if (trace?.occupied) {
        g.fillStyle = color
        let peaks = trace.peaks
        if (selecting) {
          if (row.overview?.length !== w) row.overview = overview(peaks, w)
          peaks = row.overview
        }
        // A single rectangle covers adjacent columns of exactly equal
        // height, including silent passages and the gaps outside the take.
        let from = 0
        let height = 0
        for (let x = 0; x < w; x++) {
          const j = selecting ? x : Math.round(at + 600 * (x / w - 0.5))
          const peak = peaks[j] ?? 0
          const z = Math.min(h / 8 - 2, (Math.sqrt(peak) * h) / 6)
          if (z === height) continue
          if (x > from) g.fillRect(from, y - height, x - from, Math.max(1, height * 2))
          from = x
          height = z
        }
        g.fillRect(from, y - height, w - from, Math.max(1, height * 2))
      }
      if (range && frames) {
        const left = (w * start) / frames,
          right = (w * end) / frames
        g.fillStyle = '#ffd48745'
        g.fillRect(left, top, right - left, h / 4)
        g.fillStyle = '#ffd487'
        g.fillRect(Math.min(w - 2, left), top, 2, h / 4)
        g.fillRect(Math.min(w - 2, right), top, 2, h / 4)
      }
      if (!selecting) {
        g.fillStyle = '#fffce0'
        g.fillRect(w / 2, top, 1.5, h / 4)
      }
    }
  }
  function draw(t: number, head: number, met: FourMeter) {
    drawWaves(head, met)
    if (met !== lastMeter) {
      lastMeter = met
      for (let i = 0; i < 7; i++) {
        const cover = 1 - clamp((db(met.bar[i]!) + 54) / 54, 0, 1)
        el('m' + i).style.transform = 'scaleY(' + cover + ')'
        el('gr' + i).style.transform = 'scaleX(' + clamp(met.gr[i]! * 0.06, 0, 1) + ')'
      }
    }
    if (lastHead !== head) {
      lastHead = head
      el('lcdpos').textContent = Math.max(0, head).toFixed(2).padStart(5, '0') + ' s'
      for (const side of ['L', 'R']) {
        const f = clamp(head / duration, 0, 1),
          r = Math.sqrt(40 ** 2 + (side === 'L' ? 1 - f : f) * 4200)
        el('pack' + side).setAttribute('r', String(r))
        el('wheel' + side).setAttribute('transform', 'rotate(' + (side === 'L' ? -1 : 1) * r * 48 + ')')
      }
    }
    const picked = cfg.mods && cfg.selector ? met.picked : -1
    if (picked !== litTrack) {
      litTrack = picked
      effects.dataset.step = String(picked)
    }
    return meters.draw(t, met)
  }
  return { load, draw, release, redraw, mode: refresh }
}
