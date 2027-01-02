import { stereoMeters } from '@waterfallmusic/sdk/tape-meters'
import { html, render } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { signed, tapeReadHead, tapeReadout } from '@waterfallmusic/sdk/tape-edits'
import { tapeArc, tapeFeel, tapeSensitivity } from '@waterfallsim/studio/ui/tape-feel'
import { gesture } from '@waterfallmusic/sdk/four-controls'
import {
  RATE,
  magneticDelay,
  tapePeaks,
  clamp,
  db,
  parts,
  type FourConfig,
  type FourMeter,
  type FourStrip,
  type TapeMark,
  type TapeEdit,
} from '@waterfallmusic/sdk/four-model'

const colors = ['#302b17', '#10362b', '#412534', '#172f40']

interface MotionHost {
  selecting: boolean
  mark: TapeMark | undefined
  selectRange(mark: TapeMark): void
  root: ShadowRoot
  cfg: FourConfig
  bank: FourStrip[]
  requestPaint(): void
  readonly headMs: number
  readonly beatMs: number
  sync(lane?: number, from?: number): void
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
    const orbit = { angle: NaN, radius: 0 }
    let cx = 0,
      cy = 0,
      time = 0,
      timer = 0
    gesture(
      reel,
      e => {
        host.wake()
        const r = reel.getBoundingClientRect()
        cx = r.left + r.width / 2
        cy = r.top + r.height / 2
        orbit.radius = r.width / 2
        tapeArc(orbit, e.clientX - cx, e.clientY - cy)
        time = e.timeStamp
        cfg.hand = 0
        host.sync()
        host.buttons()
      },
      e => {
        if (cfg.hand === null) return
        const arc = tapeArc(orbit, e.clientX - cx, e.clientY - cy)
        const feel = tapeFeel()
        const speed =
          (arc * (e.shiftKey ? 24 : 240) * tapeSensitivity(feel)) / Math.max(8, e.timeStamp - time)
        const next = clamp(speed, -3, 3)
        const response = clamp(1 + (feel.torque - 50) / 100 - (feel.inertia - 24) / 125, 0.12, 1)
        time = e.timeStamp
        if (next !== cfg.hand) {
          cfg.hand += (next - cfg.hand) * response
          host.sync()
        }
        clearTimeout(timer)
        timer = window.setTimeout(
          () => {
            if (cfg.hand != null) {
              cfg.hand = 0
              host.sync()
            }
          },
          clamp(72 + (feel.inertia - 24) * 0.8 - (feel.brake - 65) * 0.6, 20, 160),
        )
      },
      () => {
        clearTimeout(timer)
        release()
      },
      false, // A reel springs back on release.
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
    false, // Release restores normal tension.
  )

  let frames = 0
  const lanes = [0, 1, 2, 3, 4]
  const rail = el('scrub')
  const legend = el('waveMode')
  let live:
    | {
        start: number
        head: number
        traces: readonly (Float32Array | undefined)[]
        lane: number | undefined
        overdub: boolean
      }
    | undefined
  function refresh() {
    const { mark } = host
    const selecting = host.selecting && !live
    if (rail.classList.contains('selecting') !== selecting) {
      rail.classList.toggle('selecting', selecting)
    }
    const title = live ? 'INPUT' : selecting ? 'FULL TAPE' : 'SCRUB / DELAY'
    if (legend.textContent !== title) legend.textContent = title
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
    host.requestPaint()
  }
  function adjust(i: number, n: number, drag = false) {
    if (!Number.isFinite(n)) return
    const v = clamp(Math.round(n * 100) / 100, -6000, 6000)
    const from = cfg.delay[i]!
    if (from === v) return
    cfg.delay[i] = v
    refresh()
    host.sync(drag ? i : undefined, from)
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
      if (i < 4 && host.selecting && !live) {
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
      width = 0,
      head = 0,
      origin = 0,
      fine = false,
      delays = cfg.delay
    gesture(
      jog,
      e => {
        delays = cfg.delay
        marking = host.selecting && !live && i < 4
        if (marking) {
          jog.focus({ preventScroll: true })
          anchor = point(e)
          markTo(anchor)
          return
        }
        start = e.clientX
        head = host.headMs
        width = Math.max(10, jog.clientWidth)
        origin = cfg.delay[i]!
        fine = e.shiftKey
        jog.classList.add('grabbing')
        jog.focus({ preventScroll: true })
      },
      e => {
        // Another cassette brings its own delays. This drag began on the last one.
        if (delays !== cfg.delay) return
        if (marking) {
          if (host.selecting) markTo(point(e))
        } else {
          const raw = origin - ((e.clientX - start) * (fine ? 60 : 6000)) / width
          const value =
            fine || e.altKey || live ? raw : magneticDelay(i, raw, head, host.beatMs, cfg.delay, traces)
          jog.classList.toggle('snap', raw !== value)
          adjust(i, value, true)
        }
      },
      () => jog.classList.remove('grabbing', 'snap'),
    )
    jog.ondblclick = () => {
      if (!host.selecting || live || i === 4) adjust(i, 0)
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

  // Recording and editing keep the shared peaks current. Check for an
  // empty lane only on load or edit, never as the tape scrolls.
  let traces: { peaks: Float32Array; occupied: boolean; source: Float32Array }[] = []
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
  function recordingChanged() {
    rail.classList.toggle('recording', !!live)
    el('state').toggleAttribute('data-record', !!live)
    lastHead = NaN
    for (const row of rows) row.at = NaN
    refresh()
  }
  // The recorder owns these small envelopes until commit or cancellation.
  // A preview must never write to a cassette, including during a punch.
  function record(
    start: number,
    elapsed: number,
    incoming: readonly (Float32Array | undefined)[],
    lane: number | undefined,
    overdub: boolean,
  ) {
    if (!live) {
      live = { start, head: start + elapsed, traces: incoming, lane, overdub }
      recordingChanged()
    } else {
      live.head = start + elapsed
      live.traces = incoming
      host.requestPaint()
    }
  }
  function endRecording() {
    if (!live) return
    live = undefined
    recordingChanged()
  }
  function redraw(edits: TapeEdit[]) {
    for (const { lane } of edits) {
      const trace = traces[lane]!
      trace.occupied = trace.peaks.some(Boolean)
      rows[lane]!.overview = undefined
      rows[lane]!.at = NaN
    }
    host.requestPaint()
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
      const peaks = tapePeaks(source)
      return { peaks, occupied: peaks.some(Boolean), source }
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
    const { mark, bank } = host
    const selecting = host.selecting && !live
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
      const incoming = live && (live.lane === undefined || live.lane === i) ? live.traces[i] : undefined
      const at = 100 * head - (incoming ? 0 : (met.lag[i]! + met.lag[4]!) / 10)
      const color = incoming ? '#772619' : bank[i]!.mute ? '#5c6954' : colors[i]!
      const range = selecting && mark?.lane === i ? mark : undefined
      const start = range?.start ?? -1
      const end = range?.end ?? -1
      // Full tape is stationary. Move the four delayed heads independently
      // without repainting the peaks and the selection under them.
      const trace = traces[i]
      const moved = row.at !== at
      const repaint = all || Number.isNaN(row.at) || (!selecting && moved && (incoming || trace?.occupied))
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
        g.fillStyle = '#172e2750'
        g.fillRect(0, top, w, 1)
      }
      g.fillStyle = '#22342a70'
      g.fillRect(0, y, w, 1)
      if (trace?.occupied || incoming) {
        g.fillStyle = color
        let peaks = trace?.peaks
        if (selecting && peaks) {
          if (row.overview?.length !== w) row.overview = overview(peaks, w)
          peaks = row.overview
        }
        // A single rectangle covers adjacent columns of exactly equal
        // height, including silent passages and the gaps outside the take.
        let from = 0
        let height = 0
        const origin = live ? Math.round(live.start * 100) : 0
        // Preserve short attacks on narrow screens. Adjacent columns
        // share a boundary, so each of the 600 bins is visited once.
        let first = selecting ? 0 : Math.round(at - 300)
        for (let x = 0; x < w; x++) {
          const next = selecting ? x + 1 : Math.round(at + 600 * ((x + 1) / w - 0.5))
          let peak = 0
          for (let j = first; j < Math.max(next, first + 1); j++) {
            let value = peaks?.[j] ?? 0
            if (incoming && j >= origin && j < at) {
              const captured = incoming[j - origin] ?? 0
              value = live!.overdub ? Math.max(value, captured) : captured
            }
            peak = Math.max(peak, value)
          }
          first = next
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
        g.fillStyle = '#90531445'
        g.fillRect(left, top, right - left, h / 4)
        g.fillStyle = '#712f11'
        g.fillRect(Math.min(w - 2, left), top, 2, h / 4)
        g.fillRect(Math.min(w - 2, right), top, 2, h / 4)
      }
      if (!selecting) {
        g.fillStyle = incoming ? '#bd2617' : '#131e18'
        g.fillRect(w / 2, top, 1.5, h / 4)
      }
    }
  }
  function draw(t: number, head: number, met: FourMeter) {
    head = live?.head ?? head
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
      const clock = el('lcdpos')
      const seconds = Math.max(0, head).toFixed(2).padStart(5, '0')
      render(tapeReadout(seconds, 's'), clock)
      clock.setAttribute('aria-label', seconds + ' seconds')
      for (const side of ['L', 'R']) {
        const f = clamp(head / (live ? 120 : duration), 0, 1),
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
  return {
    load,
    draw,
    release,
    redraw,
    record,
    endRecording,
    get recording() {
      return !!live
    },
    mode: refresh,
  }
}
