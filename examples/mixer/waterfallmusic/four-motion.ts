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

  let peaks: Float32Array[] = []
  // Mark mode sees the whole tape. Reduce it once per edit or width change,
  // instead of rescanning every sample bucket as the four cursors move.
  let overview: Float32Array[] = []
  let lastWave = ''
  let lastHead = NaN
  let lastMeter: FourMeter | undefined
  let duration = 1
  const meters = stereoMeters(el)
  const effects = el('retro')
  let litTrack = -1
  const step = RATE / 100
  function redraw(data: Float32Array[], edits: TapeEdit[]) {
    overview = []
    lastWave = ''
    for (const { lane, start, samples } of edits) {
      const trace = peaks[lane]!
      const source = data[lane]!
      for (let i = Math.floor(start / step); i < Math.ceil((start + samples.length) / step); i++) {
        let high = 0
        const end = Math.min((i + 1) * step, source.length)
        for (let k = i * step; k < end; k++) high = Math.max(high, Math.abs(source[k]!))
        trace[i] = high
      }
    }
  }
  function load(data: Float32Array[]) {
    frames = data[0]?.length ?? 0
    duration = frames ? frames / RATE : 1
    meters.reset()
    lastHead = NaN
    lastMeter = undefined
    peaks = data.map(() => new Float32Array(Math.ceil(frames / step)))
    redraw(
      data,
      data.map((samples, lane) => ({ lane, start: 0, samples })),
    )
    refresh()
  }
  const c = el('waves') as HTMLCanvasElement
  function drawWaves(head: number, met: FourMeter) {
    const w = c.clientWidth,
      h = c.clientHeight
    if (!w || !h) return
    const { selecting, mark } = host
    const muted = host.bank.reduce((mask, s, i) => (s.mute ? mask | (1 << i) : mask), 0)
    const wave = [w, h, head, ...met.lag, muted, selecting, mark?.lane, mark?.start, mark?.end].join('/')
    if (wave === lastWave) return
    lastWave = wave
    if (selecting && overview[0]?.length !== w) {
      overview = peaks.map(trace =>
        Float32Array.from({ length: w }, (_, x) => {
          let high = 0
          const end = Math.ceil(((x + 1) / w) * trace.length)
          for (let k = Math.floor((x / w) * trace.length); k < end; k++) high = Math.max(high, trace[k]!)
          return high
        }),
      )
    }
    const g = c.getContext('2d')!
    if (c.width !== w * 2 || c.height !== h * 2) {
      c.width = w * 2
      c.height = h * 2
    }
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.clearRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) {
      const y = ((i + 0.5) * h) / 4
      g.fillStyle = '#223342'
      g.fillRect(0, y, w, 1)
      const color = host.bank[i]!.mute ? '#384b54' : colors[i]!
      g.fillStyle = color
      const at = 100 * head - (met.lag[i]! + met.lag[4]!) / 10
      const trace = selecting ? overview[i] : peaks[i]
      if (trace)
        for (let x = 0; x < w; x++) {
          const j = selecting ? x : Math.round(at + 600 * (x / w - 0.5))
          const peak = trace[j] ?? 0
          const z = Math.min(h / 8 - 2, (Math.sqrt(peak) * h) / 6)
          g.fillRect(x, y - z, 1, Math.max(1, z * 2))
        }
      if (host.selecting && frames) {
        const mark = host.mark
        if (mark?.lane === i) {
          const left = (w * mark.start) / frames,
            right = (w * mark.end) / frames
          g.fillStyle = '#ffd48745'
          g.fillRect(left, y - h / 8, right - left, h / 4)
          g.fillStyle = '#ffd487'
          for (const edge of [left, right]) g.fillRect(Math.min(w - 2, edge), y - h / 8, 2, h / 4)
        }
        g.fillStyle = '#fffce0'
        g.fillRect((w * at) / (duration * 100), y - h / 8, 1, h / 4)
      }
      g.fillStyle = '#ffffff20'
      g.fillRect(0, y + h / 8, w, 1)
    }
    g.fillStyle = '#fffce0'
    if (!selecting) g.fillRect(w / 2, 0, 1.5, h)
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
    meters.draw(t, met)
    const picked = cfg.mods && cfg.selector ? met.picked : -1
    if (picked !== litTrack) {
      litTrack = picked
      effects.dataset.step = String(picked)
    }
  }
  return { load, draw, release, redraw, mode: refresh }
}
