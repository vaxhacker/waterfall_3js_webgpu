import { gesture } from '@waterfallmusic/sdk/four-controls'
import {
  RATE,
  clamp,
  db,
  parts,
  type FourConfig,
  type FourMeter,
  type FourStrip,
} from '@waterfallmusic/sdk/four-model'

const colors = ['#f0bb69', '#90d8be', '#ef85ad', '#9ac3ed']
const signed = (v: number) => (v === 0 ? '0' : (v > 0 ? '+' : '') + Number(v.toFixed(2)))
const nice = (v: number) => (v < -85 ? '−∞' : v.toFixed(1))

interface MotionHost {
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

  function refresh() {
    cfg.delay.forEach((value, i) => {
      const field = input('ms' + i),
        row = el('jog' + i)
      field.value = signed(value)
      field.parentElement!.classList.toggle('shifted', !!value)
      row.ariaValueNow = String(value)
      row.setAttribute(
        'aria-valuetext',
        value === 0 ? 'In sync' : Math.abs(value) + ' milliseconds ' + (value < 0 ? 'early' : 'late'),
      )
      row.style.setProperty('--mark', clamp(50 - (50 * value) / 6000, 0, 100) + '%')
      button('sync' + i).disabled = !value
      field.title =
        (i === 4 ? 'Master' : parts[i]) +
        ' · ' +
        signed(value) +
        ' ms' +
        (i === 4 ? '' : ' · with Master ' + signed(value + cfg.delay[4]!) + ' ms')
    })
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
  for (let i = 0; i < 5; i++) {
    const label = i === 4 ? 'Master' : parts[i]!
    const group = document.createElement('div')
    group.className = 'readhead' + (i === 4 ? ' mainhead' : '')
    group.innerHTML = `<b>${i === 4 ? 'ALL' : '0' + (i + 1)}</b><div class="jog" id="jog${i}" role="slider" aria-label="${label} scrub" aria-valuemin="-6000" aria-valuemax="6000" tabindex="0">${i === 4 ? '<strong>◀ &nbsp; MASTER SCRUB &nbsp; ▶</strong>' : ''}</div><label><input type="text" inputmode="decimal" autocomplete="off" id="ms${i}" aria-label="${label} delay in milliseconds"><span>ms</span></label><button id="sync${i}" aria-label="Reset ${label} delay">Sync</button>`
    el('scrub').append(group)
    const jog = el('jog' + i),
      field = input('ms' + i)
    jog.title = label + ' · Left delays, right advances. Shift for fine scrub. Double-click to sync.'
    jog.onkeydown = e => {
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
        start = e.clientX
        origin = cfg.delay[i]!
        fine = e.shiftKey
        jog.classList.add('grabbing')
        jog.focus({ preventScroll: true })
      },
      e => adjust(i, origin - ((e.clientX - start) * (fine ? 60 : 6000)) / Math.max(10, jog.clientWidth)),
      () => jog.classList.remove('grabbing'),
    )
    jog.ondblclick = () => adjust(i, 0)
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
  let duration = 1
  const hold = [0, 0],
    until = [0, 0]
  let last = 0
  function load(data: Float32Array[]) {
    duration = data.length ? data[0]!.length / RATE : 1
    hold.fill(0)
    until.fill(0)
    const step = RATE / 100
    peaks = data.map(lane => {
      const trace = new Float32Array(Math.ceil(lane.length / step))
      for (let i = 0; i < trace.length; i++) {
        let high = 0
        const end = Math.min((i + 1) * step, lane.length)
        for (let k = i * step; k < end; k++) high = Math.max(high, Math.abs(lane[k]!))
        trace[i] = high
      }
      return trace
    })
    refresh()
  }
  function canvas(id: string) {
    const c = el(id) as HTMLCanvasElement,
      w = c.clientWidth,
      h = c.clientHeight,
      g = c.getContext('2d')!
    if (c.width !== w * 2 || c.height !== h * 2) {
      c.width = w * 2
      c.height = h * 2
    }
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.clearRect(0, 0, w, h)
    g.font = '10px monospace'
    return { g, w, h }
  }
  function draw(t: number, head: number, met: FourMeter) {
    const { g, w, h } = canvas('waves')
    const a = Math.round(cfg.a * 100),
      b = Math.round(cfg.b * 100)
    for (let i = 0; i < 4; i++) {
      const y = ((i + 0.5) * h) / 4
      g.fillStyle = '#223342'
      g.fillRect(0, y, w, 1)
      const color = host.bank[i]!.mute ? '#384b54' : colors[i]!
      g.fillStyle = color
      const at = 100 * head - (met.lag[i]! + met.lag[4]!) / 10
      const trace = peaks[i]
      if (trace)
        for (let x = 0; x < w; x++) {
          let j = Math.round(at + 600 * (x / w - 0.5))
          if (cfg.loop && b > a) {
            j = a + ((((j - a) % (b - a)) + (b - a)) % (b - a))
            if (j === a) {
              g.fillStyle = '#ffd487'
              g.fillRect(x, y - h / 8, 1, h / 4)
              g.fillStyle = color
            }
          }
          const z = Math.min(h / 8 - 2, (Math.sqrt(trace[j] ?? 0) * h) / 6)
          g.fillRect(x, y - z, 1, Math.max(1, z * 2))
        }
      g.fillStyle = '#ffffff20'
      g.fillRect(0, y + h / 8, w, 1)
    }
    g.fillStyle = '#fffce0'
    g.fillRect(w / 2, 0, 1.5, h)
    for (let i = 0; i < 7; i++) {
      el('m' + i).style.height = 100 - clamp((db(met.bar[i]!) + 54) / 54, 0, 1) * 100 + '%'
      el('gr' + i).style.width = clamp(met.gr[i]! * 6, 0, 100) + '%'
    }
    el('lcdpos').textContent = Math.max(0, head).toFixed(2).padStart(5, '0') + ' s'
    for (const side of ['L', 'R']) {
      const f = clamp(head / duration, 0, 1),
        r = Math.sqrt(40 ** 2 + (side === 'L' ? 1 - f : f) * 4200)
      el('pack' + side).setAttribute('r', String(r))
      el('wheel' + side).setAttribute('transform', 'rotate(' + (side === 'L' ? -1 : 1) * r * 48 + ')')
    }
    const { g: u, w: W, h: H } = canvas('vu'),
      X = (v: number) => 18 + clamp((v + 54) / 54, 0, 1) * (W - 27)
    for (let k = 0; k < 2; k++) {
      if (t > until[k]!) hold[k] = hold[k]! * 10 ** ((-24 * Math.min(t - last, t - until[k]!)) / 20000)
      if (met.peak[k]! > hold[k]!) {
        hold[k] = met.peak[k]!
        until[k] = t + 1500
      }
      const y = 6 + 16 * k
      u.fillStyle = '#f4c578'
      u.fillText(k ? 'R' : 'L', 0, y + 8)
      for (let x = 18; x < W - 10; x += 5) {
        u.fillStyle =
          db(met.rms[k]!) < -54 + ((x - 18) * 54) / (W - 27)
            ? '#21323b'
            : x > X(-6)
              ? '#ff6b57'
              : x > X(-16)
                ? '#ffbc62'
                : '#87dabe'
        u.fillRect(x, y, 4, 10)
      }
      if (met.peak[k]! > 0.001) {
        u.fillStyle = '#fffce9'
        u.fillRect(X(db(met.peak[k]!)), y, 2, 10)
      }
      if (hold[k]! > 0.001) {
        u.fillStyle = '#ff9c61'
        u.fillRect(X(db(hold[k]!)), y - 1, 2, 12)
      }
    }
    last = t
    u.fillStyle = '#9bb2b9'
    for (const j of [-54, -42, -30, -24, -18, -12, -6, 0]) u.fillText(String(j), X(j) - 8, H - 5)
    el('level').textContent =
      nice(db(Math.max(...met.rms))) + ' RMS  ' + nice(db(Math.max(...met.peak))) + ' PK'
    el('bp').textContent = 'PARALLEL GR ' + met.parallel.toFixed(1) + ' dB'
    el('sp').textContent = 'LIMIT GR ' + met.limit.toFixed(1) + ' dB'
    el('tp').textContent = nice(db(met.tp)) + ' dBTP'
    root.querySelectorAll('#pins i').forEach((p, i) => {
      p.classList.toggle('lampOn', cfg.mods && cfg.selector && met.picked === i)
    })
  }
  return { load, draw, release }
}
