import { mirrorSweep } from '@waterfallsim/sdk/sweep'
import { deckKeys, position, recall, type Deck, type Mix, type Scene, type Slot } from '@waterfallsim/donut/scene'
import { betweenMove, PRESETS, presetAvailable, presetById, SHAPES, SHAPE_IDS, wrapPosition, type Term, type UV } from '@waterfallsim/donut/math'

export function capture(s: Scene): Deck {
  return Object.fromEntries(deckKeys.map(key => [key,s[key]])) as Deck
}

export function presetSlot(s: Scene, id: string): Slot {
  const p = presetById(id)
  if (!p) throw RangeError('Unknown preset')
  const support = presetAvailable(p,s.shapeId) ? s.shapeId : SHAPE_IDS.find(key => presetAvailable(p,key))
  if (!support) throw RangeError('No compatible surface')
  const scene = support === s.shapeId ? s : { ...s, ...position(support) }
  return { title: p.name, preset: id, deck: capture(recall(scene,p)) }
}

export function startMix(s: Scene): Mix {
  const original = capture(s)
  return { original, a: { title: 'Current surface', preset: '', deck: original },
    b: presetSlot(s, presetById('octaves')?.id ?? PRESETS[0]!.id), position: 0, flipped: false,
    mode: 'Wave morph', seconds: 4, glideMs: 110, delay: 0, from: 0, to: 1000, pattern: 'Ping-pong' }
}

export function swapMix(m: Mix): Mix {
  return { ...m, a: m.b, b: m.a, position: 1 - m.position, flipped: !m.flipped,
    ...mirrorSweep(m) }
}

const lerp = (a: number, b: number, t: number) => a + (b-a)*t
const smooth = (t: number) => t*t*(3-2*t)
const clamp = (t: number) => Math.min(1,Math.max(0,t))

/** Match by frequency and occurrence. A silent partner fades unmatched
 * rows in or out. Stable slot identities keep the Explorer rows in place. */
export function blendRows(a: Term[], b: Term[], t: number, cascade = false) {
  if (!Number.isFinite(t) || t < 0 || t > 1) throw RangeError('Position must be in [0,1]')
  if (t === 0) return a
  if (t === 1) return b
  const free = new Map<number,number[]>()
  b.forEach((row, i) => {
    const indexes = free.get(row.n) ?? []
    indexes.push(i)
    free.set(row.n,indexes)
  })
  const used = new Set<number>()
  const pairs: [Term | undefined, Term | undefined][] = a.map(row => {
    const i = free.get(row.n)?.shift()
    if (i === undefined) return [row,undefined]
    used.add(i)
    return [row,b[i]]
  })
  b.forEach((row,i) => { if (!used.has(i)) pairs.push([undefined,row]) })
  const ids = new Set(a.map(row => row.id))
  return pairs.map(([left,right], i) => {
    const row = (left ?? right)!
    const f = cascade ? smooth(clamp((t - .4*i/Math.max(1,pairs.length-1))/.6)) : t
    let id = row.id
    if (!left) {
      let attempt = 0
      while (ids.has(id)) id = 'mix-' + i + '-' + attempt++
      ids.add(id)
    }
    return { ...row, id, amount: {
      x: lerp(left?.amount.x ?? 0, right?.amount.x ?? 0, f),
      y: lerp(left?.amount.y ?? 0, right?.amount.y ?? 0, f),
    } }
  })
}

/** Reverse the rail, keeping the two physical surfaces in the same order. */
export function mixLayers(m: Mix) {
  const a = (m.flipped ? m.b : m.a).deck
  const b = (m.flipped ? m.a : m.b).deck
  const t = m.flipped ? 1-m.position : m.position
  const dual = m.mode === 'Soft morph' || a.terms.length + b.terms.length > 512 ||
    (['shapeId','paint','spread','relief','reliefSize','contours','paintAll'] as const).some(k => a[k] !== b[k])
  return { a,b,t,dual,opacity: smooth(t) }
}

/** A continuous field has one mathematical reading. With two distinct
 * geometries, both surfaces remain intact and instruments read the nearer one. */
export function mixScene(s: Scene, mix: Mix): Scene {
  const {a,b,t,dual} = mixLayers(mix)
  const near = t < .5 ? a : b
  if (dual || t === 0 || t === 1) return { ...s, ...near, mix }
  const sh = SHAPES[a.shapeId]
  const move = (p: UV, q: UV) => {
    const { du, dv } = betweenMove(sh,p,q)
    return wrapPosition(sh,{u:p.u + du*t, v:p.v + dv*t})
  }
  const angle = (b.azimuth - a.azimuth + 540) % 360 - 180
  return { ...s, ...near, mix,
    probe: move(a.probe,b.probe), probe2: move(a.probe2,b.probe2), pin: move(a.pin,b.pin),
    zoom: lerp(a.zoom,b.zoom,t), elevation: lerp(a.elevation,b.elevation,t),
    azimuth: (a.azimuth + angle*t + 540) % 360 - 180,
    terms: blendRows(a.terms,b.terms,t,mix.mode === 'Cascade morph') }
}
