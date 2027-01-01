import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

// All distances are in field units and all times are in straight sixteenths.
const width = 360
const height = 192
const ink = ['#65e7ec', '#b8eb6c', '#ffae70', '#e4a4ff']
const launchers: [number, number, number][] = [
  [197, 65, 137],
  [302, 151, -146],
  [61, 130, -29],
  [251, 37, 117],
]
const banks = [
  [45, 150, 144, 119],
  [168, 26, 210, 117],
  [235, 93, 321, 47],
  [150, 163, 247, 164],
  [43, 65, 100, 30],
  [277, 135, 340, 152],
]
const scales = [
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 3, 7, 10],
  [0, 7],
]
const sources = ['Height', 'Width', 'Incidence', 'Speed', 'Hit count', 'Launcher']
const field = (
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  hidden = false,
): Dial => ({ key, label, min, max, step: 1, value, hidden })
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...field(key, label, 0, choices.length - 1, value),
  choices,
})

// Motion and ball memory are patch data. A new patch starts in manual mode, with both empty.
const steps = Array.from({ length: 24 }, (_, i) => i)
const slots = [1, 2]
const balls = Array.from({ length: launchers.length * steps.length }, (_, i) => i)
const motionKey = (source: number, step: number) => `path${source}_${step}`
const internal = (key: string, label: string, max: number): Dial => field(key, label, 0, max, 0, true)

// Two safe integers per ball. The largest possible launch speed is 94 * 1.325.
const positionScale = 131072
const velocityScale = 65536
const rows = height * positionScale + 1
const speeds = 250 * velocityScale + 1
const memory = [
  internal('motion', 'Motion mode', 2),
  internal('span', 'Motion steps', steps.length),
  internal('punch', 'Write step', steps.length),
  internal('resume', 'Start from snapshot', slots.length),
  ...launchers.flatMap((_, i) =>
    steps.map(s => internal(motionKey(i, s), `Launcher ${i + 1} step ${s + 1}`, 361 * height * width - 1)),
  ),
  ...slots.flatMap(slot =>
    balls.flatMap(i => [
      internal(
        `pos${slot}_${i}`,
        `Snapshot ${slot} position ${i + 1}`,
        (width * positionScale + 1) * rows * 4,
      ),
      internal(`vel${slot}_${i}`, `Snapshot ${slot} velocity ${i + 1}`, speeds * speeds * 16 - 1),
    ]),
  ),
]

const dials: Dial[] = [
  field('emitters', 'Launchers', 1, 4, 2),
  menu('launch', 'Launch', ['Rotate', 'Together', 'First only']),
  menu('interval', 'Launch every', ['1/16', '1/8', '1/4', '1/2', 'Once'], 2),
  field('speed', 'Speed', 12, 94, 46),
  field('scatter', 'Spread °', 0, 65, 7),
  menu('edge', 'Edges', ['Bounce', 'Wrap', 'Exit']),
  menu('edgeNotes', 'Edge notes', ['Silent', 'Play'], 1),
  field('bounces', 'Hit limit', 1, 16, 6),
  menu('grid', 'Grid', ['Free', '1/32', '1/16', '1/8 triplet'], 1),
  field('root', 'Base note', 24, 84, 48),
  menu('scale', 'Scale', ['Major pent.', 'Minor pent.', 'Dorian', 'Minor 7', 'Fifths'], 1),
  menu('pitch', 'Pitch from', sources),
  menu('accent', 'Velocity from', sources, 2),
  menu('duration', 'Length from', sources, 4),
  field('seed', 'Seed', 1, 999, 43),
  field('tool', 'Selected point', 0, 15, 0, true),
  ...launchers.flatMap(([x, y, a], i) => [
    field(`x${i}`, `Launcher ${i + 1} X`, 1, width - 1, x, true),
    field(`y${i}`, `Launcher ${i + 1} Y`, 1, height - 1, y, true),
    field(`a${i}`, `Launcher ${i + 1} angle`, -180, 180, a, true),
  ]),
  ...banks.flatMap((points, i) => [
    field(`on${i}`, `Wall ${i + 1} active`, 0, 1, i < 3 ? 1 : 0, true),
    ...points.map((v, j) =>
      field(`p${i}_${j}`, `Wall ${i + 1} coordinate ${j + 1}`, 0, j % 2 ? height : width, v, true),
    ),
  ]),
  ...memory,
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
type Point = { x: number; y: number }
type Segment = { start: Point; end: Point }
type Aim = Point & { a: number }
type Ball = Point & { source: number; hits: number; vx: number; vy: number }
type Flight = Segment & Omit<Ball, 'x' | 'y'> & { begin: number; finish: number; impact: boolean }
const motionSpan = (p: Patch, length: number) => Math.min(p.span || length, length)
const writeStep = (p: Patch, tick: number, length: number) =>
  (p.punch ? p.punch - 1 : Math.floor(tick)) % motionSpan(p, length)

function keyframe(p: Patch, source: number, step: number): Aim | undefined {
  const value = p[motionKey(source, step)]
  if (!value) return
  const row = Math.floor(value / width)
  return { x: Math.max(1, value % width), y: Math.max(1, row % height), a: Math.floor(row / height) - 180 }
}

// Sparse edits interpolate over the seam, taking the shorter arc between angles.
export function motionAt(p: Patch, source: number, tick: number, length: number): Aim {
  const manual = { x: p[`x${source}`]!, y: p[`y${source}`]!, a: p[`a${source}`]! }
  if (!p.motion) return manual
  const span = motionSpan(p, length)
  const phase = tick % span
  const step = Math.floor(phase)
  for (let back = 0; back < span; back++) {
    const from = keyframe(p, source, (step - back + span) % span)
    if (!from) continue
    if (!back && phase === step) return from
    for (let ahead = 1; ahead < span - back; ahead++) {
      const to = keyframe(p, source, (step + ahead) % span)
      if (!to) continue
      const t = (phase - step + back) / (ahead + back)
      const turn = ((to.a - from.a + 540) % 360) - 180
      return {
        x: from.x + t * (to.x - from.x),
        y: from.y + t * (to.y - from.y),
        a: ((from.a + t * turn + 540) % 360) - 180,
      }
    }
    return from
  }
  return manual
}

export function recordMotion(
  p: Patch,
  source: number,
  tick: number,
  length: number,
  edit: Partial<Aim>,
): Patch {
  const step = writeStep(p, tick, length)
  const { x, y, a } = { ...motionAt(p, source, step, length), ...edit }
  const value = ((Math.round(a) + 180) * height + Math.round(y)) * width + Math.round(x)
  return { [motionKey(source, step)]: value }
}

export function clearMotion(source: number): Patch {
  return Object.fromEntries(steps.map(s => [motionKey(source, s), 0]))
}

const flying = (flights: Flight[], at: number) => flights.filter(f => f.begin <= at && at < f.finish)

export function saveBalls(flights: Flight[], at: number, slot: number): Patch {
  const active = flying(flights, at)
  if (!active.length) return {}
  const edits: Patch = {}
  for (const i of balls) {
    const pos = `pos${slot}_${i}`
    const vel = `vel${slot}_${i}`
    const f = active[i]
    if (!f) {
      edits[pos] = 0
      edits[vel] = 0
      continue
    }
    const dt = at - f.begin
    const x = Math.round((f.start.x + dt * f.vx) * positionScale)
    const y = Math.round((f.start.y + dt * f.vy) * positionScale)
    const vx = Math.round((f.vx + 125) * velocityScale)
    const vy = Math.round((f.vy + 125) * velocityScale)
    edits[pos] = (x * rows + y) * 4 + f.source + 1
    edits[vel] = (vx * speeds + vy) * 16 + f.hits
  }
  return edits
}

export function recallBalls(p: Patch, slot: number): Ball[] {
  const active: Ball[] = []
  for (const i of balls) {
    const pos = p[`pos${slot}_${i}`]
    const vel = p[`vel${slot}_${i}`]
    if (!pos || vel === undefined) break
    const xy = Math.floor((pos - 1) / 4)
    const v = Math.floor(vel / 16)
    const vx = Math.floor(v / speeds) / velocityScale - 125
    const vy = (v % speeds) / velocityScale - 125
    const speed = Math.hypot(vx, vy)
    if (speed < 1 || speed > 125) continue
    active.push({
      x: Math.floor(xy / rows) / positionScale,
      y: (xy % rows) / positionScale,
      source: (pos - 1) % 4,
      hits: vel % 16,
      vx,
      vy,
    })
  }
  return active
}

// If rounding puts an outgoing ball exactly on the rim, its hit is still pending.
function resumeCoordinate(value: number, speed: number, limit: number) {
  if (speed < 0 && value === 0) return 1 / positionScale
  if (speed > 0 && value === limit) return limit - 1 / positionScale
  return value
}

const wall = (p: Patch, i: number): Segment => ({
  start: { x: p[`p${i}_0`]!, y: p[`p${i}_1`]! },
  end: { x: p[`p${i}_2`]!, y: p[`p${i}_3`]! },
})
const rim = [
  { x: 0, y: 0 },
  { x: width, y: 0 },
  { x: width, y: height },
  { x: 0, y: height },
]
const frame = rim.map((start, i) => ({ start, end: rim[(i + 1) % 4]! }))
const epsilon = 1e-6

// Intersect a ray with the full line segment. This still detects a thin wall at high speed.
function contact(from: Point, dx: number, dy: number, walls: Segment[], resumed: boolean) {
  let distance = Infinity,
    nx = 0,
    ny = 0,
    edge = false
  for (const [i, { start, end }] of walls.entries()) {
    const sx = end.x - start.x,
      sy = end.y - start.y,
      determinant = dx * sy - dy * sx
    if (Math.abs(determinant) < epsilon) continue
    const x = start.x - from.x,
      y = start.y - from.y
    const t = (x * sy - y * sx) / determinant
    if (t <= epsilon || t >= distance) continue
    const u = (x * dy - y * dx) / determinant
    if (u < 0 || u > 1) continue
    const size = Math.hypot(sx, sy)
    // Rounding a restored contact can place it fractionally behind a sloped wall.
    if (resumed && i >= 4 && (t * Math.abs(determinant)) / size <= 1 / positionScale) continue
    distance = t
    nx = -sy / size
    ny = sx / size
    edge = i < 4
  }
  return { distance, nx, ny, edge }
}

export function trace(p: Patch, length: number) {
  const walls = [...frame, ...banks.flatMap((_, i) => (p[`on${i}`] ? [wall(p, i)] : []))]
  const flights: Flight[] = []
  const events: Hit[] = []
  const interval = [1, 2, 4, 8, length][p.interval!]!
  const grid = [0, 0.5, 1, 4 / 3][p.grid!]!
  const scale = scales[p.scale!]!
  let seed = p.seed!
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const restored = p.resume ? recallBalls(p, p.resume) : []
  function fly(
    source: number,
    time: number,
    pos: Point,
    dx: number,
    dy: number,
    speed: number,
    hits: number,
  ) {
    for (let n = hits; n < p.bounces! && time < length; n++) {
      const { distance, nx, ny, edge } = contact(pos, dx, dy, walls, restored.length > 0 && n === hits)
      const span = Math.min(distance, (length - time) * speed)
      const end = { x: pos.x + span * dx, y: pos.y + span * dy }
      const finish = time + span / speed
      const impact = finish < length - epsilon && (!edge || !!p.edgeNotes)
      flights.push({
        start: pos,
        end,
        begin: time,
        finish,
        source,
        impact,
        vx: dx * speed,
        vy: dy * speed,
        hits: n,
      })
      if (finish >= length - epsilon) break
      time = finish
      const dot = dx * nx + dy * ny
      if (impact) {
        const values = [
          1 - end.y / height,
          end.x / width,
          Math.abs(dot),
          speed / 125,
          (n + 1) / p.bounces!,
          source / 3,
        ]
        const degree = Math.round(values[p.pitch!]! * scale.length * 2)
        const at = grid ? Math.round(time / grid) * grid : time
        if (at < length - 0.01)
          events.push({
            at,
            note: p.root! + 12 * Math.floor(degree / scale.length) + scale[degree % scale.length]!,
            velocity: Math.round(38 + 85 * values[p.accent!]!),
            length: Math.min(length - at, 0.22 + 1.3 * values[p.duration!]!),
          })
      }
      if (edge && p.edge === 2) break
      const vertical = Math.abs(end.x) < epsilon || Math.abs(end.x - width) < epsilon
      const horizontal = Math.abs(end.y) < epsilon || Math.abs(end.y - height) < epsilon
      if (edge && p.edge === 1) {
        pos = { x: vertical ? width - end.x : end.x, y: horizontal ? height - end.y : end.y }
      } else {
        if (vertical && horizontal) {
          dx = -dx
          dy = -dy
        } else {
          dx -= 2 * dot * nx
          dy -= 2 * dot * ny
        }
        pos = end
      }
    }
  }
  if (restored.length) {
    for (const { source, x, y, vx, vy, hits } of restored) {
      const speed = Math.hypot(vx, vy)
      const pos = { x: resumeCoordinate(x, vx, width), y: resumeCoordinate(y, vy, height) }
      fly(source, 0, pos, vx / speed, vy / speed, speed, hits)
    }
  } else {
    for (let start = 0; start < length; start += interval) {
      for (let source = 0; source < p.emitters!; source++) {
        if (p.launch === 0 && source !== (start / interval) % p.emitters!) continue
        if (p.launch === 2 && source !== 0) continue
        const { x, y, a } = motionAt(p, source, start, length)
        const angle = ((a + (2 * random() - 1) * p.scatter!) * Math.PI) / 180
        const speed = p.speed! * (1 + ((random() - 0.5) * p.scatter!) / 100)
        fly(source, start, { x, y }, Math.cos(angle), Math.sin(angle), speed, 0)
      }
    }
  }
  // Merge simultaneous unisons and release a pitch before it retriggers.
  events.sort((a, b) => a.at - b.at || b.velocity - a.velocity)
  const previous = new Map<number, Hit>()
  const notes: Hit[] = []
  for (const hit of events) {
    const last = previous.get(hit.note)
    if (last && hit.at - last.at < 0.04) continue
    if (last) last.length = Math.min(last.length, hit.at - last.at)
    previous.set(hit.note, hit)
    notes.push(hit)
  }
  // Preserve the first and last impacts. Dense launches should thin over
  // the whole phrase rather than exhaust the budget in its first few beats.
  const limit = 96
  if (notes.length > limit) {
    const stride = (notes.length - 1) / (limit - 1)
    return { flights, notes: Array.from({ length: limit }, (_, i) => notes[Math.round(i * stride)]!) }
  }
  return { flights, notes }
}

function face({ html, svg, patch: p, length, tick, change }: Face) {
  const tool = p.tool!
  const source = tool < 4
  const selected = source ? tool : Math.floor((tool - 4) / 2)
  const offset = (tool % 2) * 2
  const keyX = source ? `x${tool}` : `p${selected}_${offset}`
  const keyY = source ? `y${tool}` : `p${selected}_${offset + 1}`
  const color = source ? ink[tool]! : '#f4e4c9'
  const launcherOpacity = (i: number) => (i < p.emitters! && (p.launch !== 2 || !i) ? 1 : 0.42)
  const at = Math.max(0, tick % length)
  const { flights } = trace(p, length)
  const count = flying(flights, at).length
  const span = motionSpan(p, length)
  const step = writeStep(p, at, length)
  const recording = p.motion === 2
  const locked = source && (!!p.resume || p.motion === 1)
  const markers = launchers.map((_, i) => motionAt(p, i, recording && tool === i ? step : at, length))
  const display: Patch = source
    ? { [keyX]: markers[tool]!.x, [keyY]: markers[tool]!.y, [`a${tool}`]: markers[tool]!.a }
    : p
  function edit(values: Patch) {
    if (locked) return
    if (!source || !recording) return change(values)
    const updates: Partial<Aim> = {}
    if (keyX in values) updates.x = values[keyX]!
    if (keyY in values) updates.y = values[keyY]!
    if (`a${tool}` in values) updates.a = values[`a${tool}`]!
    change(recordMotion(p, tool, at, length, updates))
  }
  const select = (key: 'span' | 'punch', label: string, zero: string, max: number) => html`
    <label>${label}
      ${choiceMenu(
        html,
        {
          label,
          style:
            'background:#222831;color:#f2f3f4;font:inherit;border:1px solid #52606c;border-radius:5px;padding:5px',
          choices: Array.from({ length: max + 1 }, (_, i) => String(i || zero)),
        },
        key === 'punch' && p.punch ? step + 1 : Math.min(max, p[key]!),
        n => change({ [key]: n }),
      )}
    </label>`
  const range = (name: string, key: string, min: number, max: number) => html`
    <label style="display:grid;gap:3px;min-width:0;font:12px monospace">
      <span>${name} <b style="color:${color}">${Math.round(display[key]!)}</b></span>
      <input style="width:100%;min-width:0;accent-color:${color};margin:0;height:26px" type="range"
        min=${min} max=${max} .value=${String(Math.round(display[key]!))} ?disabled=${locked} aria-label=${name}
        @input=${(event: Event) => edit({ [key]: (event.currentTarget as HTMLInputElement).valueAsNumber })}>
    </label>`
  function aim(event: PointerEvent) {
    if (locked) return
    const field = event.currentTarget as SVGSVGElement
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      field.setPointerCapture(event.pointerId)
    } else if (!field.hasPointerCapture(event.pointerId)) return
    const rect = field.getBoundingClientRect()
    const limit = (v: number, size: number) => Math.min(size - 1, Math.max(1, Math.round(v * size)))
    edit({
      [keyX]: limit((event.clientX - rect.left) / rect.width, width),
      [keyY]: limit((event.clientY - rect.top) / rect.height, height),
    })
  }
  return html`
    <div style="display:grid;gap:8px;color:#f2f3f4;font:12px system-ui">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
        <label>Position
          ${choiceMenu(
            html,
            {
              label: 'Point to move',
              style: `font:inherit;background:#222831;color:${color};border:1px solid #52606c;border-radius:5px;padding:6px`,
              choices: Array.from({ length: 16 }, (_, i) =>
                i < 4 ? `Launcher ${i + 1}` : `Wall ${Math.floor(i / 2) - 1} · ${i % 2 ? 'end' : 'start'}`,
              ),
            },
            tool!,
            n => change({ tool: n }),
          )}
        </label>
        ${
          source
            ? selected >= p.emitters!
              ? html`<button @click=${() => change({ emitters: selected + 1 })}>Enable through ${selected + 1}</button>`
              : p.launch === 2 && tool !== 0
                ? html`<span style="color:${color}">First only</span>`
                : null
            : html`<button @click=${() => change({ [`on${selected}`]: p[`on${selected}`] ? 0 : 1 })}>${p[`on${selected}`] ? 'Remove' : 'Add'} wall ${selected + 1}</button>`
        }
        <span style="font:12px monospace;color:#b7c3ce">${count} in flight</span>
      </div>
      <svg viewBox="0 0 360 192" style="display:block;width:100%;background:#0b0d11;cursor:${locked ? 'default' : 'crosshair'};touch-action:${locked ? 'auto' : 'none'};border-radius:6px"
        role="img" aria-label="Launchers, walls and projected impacts"
        @pointerdown=${aim} @pointermove=${aim}>
        <path stroke="#20252e" stroke-width=".7" d=${Array.from({ length: 14 }, (_, i) => `M${(i + 1) * 24} 0v192${i < 7 ? `M0 ${(i + 1) * 24}h360` : ''}`).join('')}/>
        <rect x="1" y="1" width="358" height="190" rx="5" fill="none" stroke="#7f8a94" stroke-dasharray=${p.edge === 0 ? 'none' : p.edge === 1 ? '6 4' : '1 6'}/>
        ${ink.map(
          (c, i) => svg`
          <path stroke=${c} opacity=".46" stroke-width="1.25" fill="none" stroke-dasharray="3 4"
            d=${flights
              .filter(f => f.source === i)
              .map(f => `M${f.start.x} ${f.start.y}L${f.end.x} ${f.end.y}`)
              .join('')}/>`,
        )}
        ${banks.map((_, i) => {
          if (!p[`on${i}`] && (source || i !== selected)) return null
          const { start, end } = wall(p, i)
          const active = !source && i === selected
          return svg`<g stroke=${active ? color : '#a3aebd'} fill="#101418" opacity=${p[`on${i}`] ? 1 : 0.45}>
            <path stroke-width=${active ? 3 : 2} d=${`M${start.x} ${start.y}L${end.x} ${end.y}`}/>
            <circle cx=${start.x} cy=${start.y} r="3"/><circle cx=${end.x} cy=${end.y} r="3"/>
            <text x=${Math.max(7, Math.min(width - 7, (start.x + end.x) / 2))}
              y=${Math.max(12, (start.y + end.y) / 2 - 5)} font-size="12" text-anchor="middle"
              fill="#e0e6eb" stroke="#0b0d11" stroke-width="3" paint-order="stroke">${i + 1}</text>
          </g>`
        })}
        ${ink.map((c, i) => {
          if (i >= p.emitters! && i !== tool) return null
          const { x, y } = markers[i]!
          return svg`<g transform=${`translate(${x},${y})`} opacity=${launcherOpacity(i)}>
            <path d="M7 -2L19 0L7 2Z" fill=${c} transform=${`rotate(${markers[i]!.a})`}/>
            <circle r="7" fill=${c}/>
          </g>`
        })}
        ${flights
          .filter(f => f.begin <= at && at < f.finish + 0.32)
          .map(f => {
            const t = (at - f.begin) / (f.finish - f.begin)
            if (t >= 1)
              return f.impact
                ? svg`<circle cx=${f.end.x} cy=${f.end.y} r=${4 + (at - f.finish) * 36}
            fill="none" stroke=${ink[f.source]} stroke-width="2" opacity=${1 - (at - f.finish) / 0.32}/>`
                : null
            const x = f.start.x + (f.end.x - f.start.x) * t,
              y = f.start.y + (f.end.y - f.start.y) * t
            return svg`<g fill=${ink[f.source]}><circle cx=${x} cy=${y} r="8" opacity=".17"/><circle cx=${x} cy=${y} r="3.6" stroke="#fff"/></g>`
          })}
        ${ink.map((c, i) => {
          if (i >= p.emitters! && i !== tool) return null
          const { x, y } = markers[i]!
          return svg`<text x=${x} y=${y + 3.5} opacity=${launcherOpacity(i)} font-size="10" font-weight="bold" text-anchor="middle"
            fill="#0c1720" stroke=${c} stroke-width="1.5" paint-order="stroke">${i + 1}</text>`
        })}
        <circle cx=${display[keyX]} cy=${display[keyY]} r="11" stroke=${color} stroke-width="1.5" fill="none" stroke-dasharray="3 2"/>
      </svg>
      <div style="display:grid;gap:10px;grid-template-columns:repeat(${source ? 3 : 2},minmax(0,1fr))">
        ${range('Across', keyX, source ? 1 : 0, source ? width - 1 : width)}
        ${range('Down', keyY, source ? 1 : 0, source ? height - 1 : height)}
        ${source ? range('Angle °', `a${tool}`, -180, 180) : null}
      </div>
      ${
        source
          ? html`
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          <strong style="color:${color}">Motion</strong>
          ${['Manual', 'Follow path', 'Write path'].map(
            (name, mode) => html`
            <button aria-pressed=${!p.resume && p.motion === mode} @click=${() => change({ motion: mode, resume: 0 })}>${name}</button>`,
          )}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          ${select('span', 'Path steps', 'Track', length)}
          ${recording ? select('punch', 'Write at', 'Live', span) : null}
          <button @click=${() => change(clearMotion(tool))}>Clear path ${tool + 1}</button>
        </div>
        <svg viewBox="0 0 360 12" style="display:block;width:100%" role="img" aria-label=${`Launcher ${tool + 1} recorded steps`}>
          ${steps.slice(0, span).map(
            s => svg`<rect x=${(s * width) / span + 1} y="1" rx="2"
            width=${width / span - 2} height="10" fill=${p[motionKey(tool, s)] ? color : '#333e49'}
            stroke=${s === (recording ? step : Math.floor(at) % span) ? '#fff' : 'none'} stroke-width="2"/>`,
          )}
        </svg>
        ${recording ? html`<span>Move or aim launcher ${tool + 1} to record step ${step + 1}. Choose Follow path to finish.</span>` : null}
      `
          : null
      }
      <div style="display:grid;gap:5px;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid #46515d;padding-top:8px">
        ${slots.map(slot => {
          const name = slot === 1 ? 'A' : 'B'
          const saved = recallBalls(p, slot).length
          return html`<button ?disabled=${!count} @click=${() => change(saveBalls(flights, at, slot))}>Save ${name}</button>
            <button aria-pressed=${p.resume === slot} ?disabled=${!saved}
              @click=${() => change({ resume: slot, motion: recording ? 1 : p.motion! })}>
              Recall ${name}${saved ? ` · ${saved}` : ''}
            </button>`
        })}
      </div>
      <span>${p.resume ? `Snapshot ${p.resume === 1 ? 'A' : 'B'} replaces launches at loop start.` : 'Save balls in flight. Recall starts them at the loop boundary.'}</span>
      <button ?disabled=${!p.resume} @click=${() => change({ resume: 0 })}>Reset to launchers</button>
    </div>`
}

export const generator: Generator = {
  id: 'ricochet',
  title: 'Rock Skip',
  accent: ink[0]!,
  help: 'Ball impacts on angled walls set the timing, pitch and strength of each note.',
  dials,
  sound: dials.filter(d => !/^(pos|vel)\d_/.test(d.key)).map(d => d.key),
  presets: [
    { name: 'Slate shelf', patch: { ...defaults } },
    {
      name: 'Crossing wakes',
      patch: {
        ...defaults,
        launch: 1,
        emitters: 3,
        edge: 1,
        edgeNotes: 0,
        speed: 62,
        interval: 3,
        scatter: 23,
        grid: 0,
        scale: 2,
        pitch: 1,
        bounces: 9,
        on3: 1,
        on4: 1,
      },
    },
    {
      name: 'Pebble kick',
      patch: {
        ...defaults,
        launch: 2,
        interval: 1,
        speed: 83,
        scatter: 2,
        edge: 2,
        x0: 47,
        y0: 44,
        a0: 71,
        on1: 0,
        on2: 0,
        root: 36,
        scale: 4,
        pitch: 5,
        grid: 2,
        accent: 0,
        duration: 2,
        bounces: 3,
      },
    },
    {
      name: 'Lanterns',
      patch: {
        ...defaults,
        launch: 1,
        emitters: 4,
        interval: 4,
        speed: 69,
        scatter: 29,
        on3: 1,
        on5: 1,
        grid: 3,
        scale: 3,
        pitch: 4,
        duration: 1,
        root: 58,
      },
    },
  ],
  generate: (patch, length) => trace(patch, length).notes,
  face,
}
