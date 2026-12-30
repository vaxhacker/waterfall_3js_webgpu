import { defaultMotion, validMotion, unitUV, nativeUV, mapUV, localMix, transitionChart, type MorphStyle } from '@waterfallsim/donut/math/deform'
import { validSweep, type Sweep } from '@waterfallsim/sdk/sweep'
import { validateSurveys, type Surveys } from '@waterfallsim/donut/math/pins'
import { DocumentHistory } from '@waterfallsim/sdk/history'
import { defineDials, readDialPatch } from '@waterfallsim/sdk/parameters'
import {
  checkTerms, hundredth, newTermId, NUMBER_LIMIT, OPENING_PRESET, presetAvailable, presetById, presetTerms,
  ringCentre, setSpreadNow, SHAPES, SHAPE_IDS, spreadNow, storedPair,
  type ShapeInfo, type Preset, type ShapeId, type Spread, type Term, type UV,
} from '@waterfallsim/donut/math'
import { cyclesAlong } from '@waterfallsim/donut/math/analyse'
import { amountPlusOne } from '@waterfallsim/donut/math/row'
import { SPREADS } from '@waterfallsim/donut/math/spreads'

export const dials = defineDials({
  azimuth: [-37.5, 'Orbit', -180, 180, 0.5, '°', 'Turn around the vertical axis'],
  elevation: [30, 'Tilt', -89, 89, 0.5, '°', 'Look down from above or up from below'],
  zoom: [1, 'Zoom', 0.4, 4, 0.01, '×', 'Magnify the surface'],
  panX: [0, 'Pan X', -100, 100, 0.1, '%', 'Horizontal offset in view widths'],
  panY: [0, 'Pan Y', -100, 100, 0.1, '%', 'Vertical offset in view heights, positive down'],
  loopSize: [0.2, 'Loop radius', 0.1, 0.6, 0.01, '', 'Radius of the small circle'],
  loopT: [0, 'Along path', 0, 1, 0.001, '', 'Trace the measured path from start to finish'],
  tangent: [0.25, 'Tangent', 0, 1, 0.001, '', 'Fraction along the selected line'],
  lower: [0, 'From', 0, 1, 0.001, '', 'Start of the signed integral'],
  upper: [0.5, 'To', 0, 1, 0.001, '', 'End of the signed integral'],
  arcStart: [0, 'Start angle', 0, 360, 1, '°', 'Bearing on the compass circle'],
  arcSweep: [90, 'Arc sweep', -360, 360, 1, '°', 'Positive turns counterclockwise in the compass diagram'],
  positions: [4, 'Samples', 1, 16, 1, '', 'Number of evenly spaced positions'],
  columns: [10, 'Columns', 5, 12, 1, '', 'Numbers per row'],
  pullK: [3, 'Test number', -99, 99, 0.01, '', 'Turn back this many times before averaging'],
})
export const paints = ['direction', 'x', 'y', 'length', 'multiplicity'] as const
export const reliefs = ['none', 'x', 'y', 'length', 'direction'] as const
export type Paint = typeof paints[number]
export type Relief = typeof reliefs[number]
export type ReliefSize = 0 | 1 | 2 | 3
export const deckKeys = ['shapeId','terms','probe','pin','probe2','paint','relief','reliefSize','spread',
  'contours','paintAll','loop','azimuth','elevation','zoom'] as const
export type Deck = Pick<Scene, typeof deckKeys[number]>
export type Slot = { title: string; preset: string; deck: Deck }
export const blends = ['Shape morph','Wave morph','Cascade morph','Soft morph'] as const
export interface Mix extends Sweep {
  a: Slot
  b: Slot
  original: Deck
  position: number
  flipped: boolean
  mode: typeof blends[number]
  motion: MorphStyle
  seconds: number
  glideMs: number
}
export interface Scene extends Record<keyof typeof dials.defaults, number> {
  surveys: Surveys
  mix: Mix | null
  showArc: boolean
  shapeId: ShapeId
  terms: Term[]
  shelf: Term[]
  component: 'x' | 'y' | 'length'
  averaging: 'every' | 'finite'
  figure: 'paper' | 'steps'
  dark: boolean
  channelX: boolean
  channelY: boolean
  trips: '1' | '2' | '4'
  paint: Paint
  relief: Relief
  reliefSize: ReliefSize
  spread: Spread
  probe: UV
  probe2: UV
  pin: UV
  labels: boolean
  contours: boolean
  paintAll: boolean
  measure: 'off' | 'between' | 'loop'
  loop: 'u' | 'v' | 'circle'
  lineAxis: 'u' | 'v'
}

export function loops(id: ShapeId): Scene['loop'][] {
  const { u, v } = SHAPES[id]
  const choices: Scene['loop'][] = []
  if (u.wraps) choices.push('u')
  if (v.wraps) choices.push('v')
  return [...choices, 'circle']
}

export function position(id: ShapeId, probe = SHAPES[id].start, loop = loops(id)[0]!) {
  const step = SHAPES[id].u.unit ? 30 : 0.1
  const u = probe.u + step > SHAPES[id].u.max ? probe.u - step : probe.u + step
  return { shapeId: id, probe: { ...probe }, pin: { ...probe }, probe2: { u, v: probe.v },
    loop: loops(id).includes(loop) ? loop : loops(id)[0]!, loopT: 0 }
}

export function opening(): Scene {
  return {
    ...dials.defaults, ...position('horn'), terms: presetTerms(presetById(OPENING_PRESET)!),
    surveys: {}, mix: null, showArc: false, shelf: [], component: 'y', averaging: 'every', figure: 'paper', dark: true,
    channelX: true, channelY: true, trips: '1',
    paint: 'direction', relief: 'none', reliefSize: 1, spread: 'stripes',
    labels: true, contours: false, paintAll: false, measure: 'off', lineAxis: 'u',
  }
}

/** A list leaves the view alone. A scene additionally recalls the authored surface. */
export function recall(s: Scene, preset: Preset): Scene {
  const terms = presetTerms(preset)
  const { scene, relief } = preset
  if (!scene) return { ...s, mix: null, terms, ...(relief ? { relief: relief.kind, reliefSize: relief.size } : {}) }
  const changed = scene.shape !== s.shapeId
  const start = SHAPES[scene.shape].start
  const probe = scene.probe ?? (changed ? start : s.probe)
  const spread = scene.spread ?? 'stripes'
  const pin = spread === 'stripes' ? (changed ? start : s.pin) : probe
  return { ...s, ...(changed ? { ...position(scene.shape, probe, s.loop), loopT: s.measure === 'between' ? 1 : 0 } : {}),
    terms, mix: null, probe: { ...probe }, pin: { ...pin }, paint: scene.paint ?? 'direction',
    relief: scene.relief ?? 'none', reliefSize: scene.reliefSize ?? s.reliefSize,
    spread, contours: !!scene.contours, paintAll: !!scene.paintAll }
}

/** Resolve restricted lists such as the Möbius half number before preview, recall or assignment. */
export function presetScene(s: Scene, p: Preset): Scene {
  if (presetAvailable(p,s.shapeId)) return recall(s,p)
  const target = SHAPE_IDS.find(id => presetAvailable(p,id))
  if (!target) throw RangeError('No compatible surface for ' + p.id)
  return recall({ ...s, ...position(target,SHAPES[target].start,s.loop), loopT:s.measure==='between' ? 1 : 0 },p)
}

export function addNumber(terms: Term[], value: number): Term[] {
  if (!Number.isFinite(value) || Math.abs(value) > NUMBER_LIMIT) throw RangeError('Choose a number from −99 to 99.')
  const n = hundredth(value)
  const existing = terms.find(t => t.n === n && t.m === 0)
  if (!existing) return [...terms, { id: newTermId(), n, m: 0, amount: { x: 1, y: 0 } }]
  const amount = amountPlusOne(existing.amount)
  return amount === existing.amount ? terms : terms.map(t => t === existing ? { ...t, amount } : t)
}

/** The original surface functions sample their current spread synchronously.
 * Scope that selection to a calculation, even for nested reads of two documents. */
export function sample<T>(s: Pick<Scene,'spread'|'pin'>, calculate: () => T): T {
  const prior = spreadNow()
  const centre = ringCentre()
  setSpreadNow(s.spread, s.pin)
  try { return calculate() } finally { setSpreadNow(prior, centre) }
}

/** Canonicalize once so swapping the fader does not change correspondence
 * or reverse a spatial delay. Exact endpoints use the original native chart. */
export function transition(m: Mix | null) {
  if (!m || m.position<=0 || m.position>=1 || m.mode==='Soft morph') return null
  const a = (m.flipped?m.b:m.a).deck, b = (m.flipped?m.a:m.b).deck
  if (a.shapeId===b.shapeId && m.mode!=='Shape morph') return null
  return { source:a.shapeId,target:b.shapeId,a,b,t:m.flipped?1-m.position:m.position,style:m.motion }
}
export function sceneShape(s:Scene):ShapeInfo {
  const m = transition(s.mix)
  if (!m) return SHAPES[s.shapeId]
  const [a,b] = ([[m.source,m.a],[m.target,m.b]] as const).map(([id,deck]) => sample(deck,() => ({
    u:cyclesAlong(SHAPES[id],deck.terms,'u'),v:cyclesAlong(SHAPES[id],deck.terms,'v') }))) as [UV,UV]
  const swap = m.style.match==='Swap axes'
  return {...transitionChart(m),fieldAt:(u,v)=>readPoint(s,{u,v}),
    cycles:{u:Math.max(a.u,swap?b.v:b.u),v:Math.max(a.v,swap?b.u:b.v)}}
}

/** Complete native readings and their local weights at a material point. */
export function morphReading(s: Scene, at=s.probe) {
  const m = transition(s.mix)
  if (!m) return null
  const p = unitUV(m.source,at), q = nativeUV(m.target,mapUV(p,m.style.match))
  const f = localMix(m.style,m.t,p.u,p.v)
  const a = sample(m.a,() => storedPair(SHAPES[m.source],m.a.terms,at.u,at.v))
  const b = sample(m.b,() => storedPair(SHAPES[m.target],m.b.terms,q.u,q.v))
  return {a,b,f,q,source:m.source,target:m.target}
}

export function readPoint(s:Scene, at=s.probe) {
  const reading=morphReading(s,at)
  if (!reading) return sample(s,()=>storedPair(SHAPES[s.shapeId],s.terms,at.u,at.v))
  const {a,b,f}=reading
  return {x:a.x*(1-f)+b.x*f,y:a.y*(1-f)+b.y*f}
}

function valid(ok: boolean): asserts ok {
  if (!ok) throw TypeError('Invalid Donut Simulator scene.')
}

function validate(s: Scene) {
  validateSurveys(s.surveys)
  valid(!!s && SHAPE_IDS.includes(s.shapeId) && paints.includes(s.paint) && reliefs.includes(s.relief)
    && [0, 1, 2, 3].includes(s.reliefSize) && SPREADS.some(p => p.id === s.spread)
    && (s.spread === 'stripes' || s.paint !== 'multiplicity') && loops(s.shapeId).includes(s.loop)
    && ['off', 'between', 'loop'].includes(s.measure) && ['u', 'v'].includes(s.lineAxis)
    && ['x','y','length'].includes(s.component) && ['every','finite'].includes(s.averaging)
    && ['paper','steps'].includes(s.figure) && ['1','2','4'].includes(s.trips)
    && Number.isInteger(s.columns) && Number.isInteger(s.positions)
    && [s.showArc, s.labels, s.contours, s.paintAll, s.dark, s.channelX, s.channelY].every(v => typeof v === 'boolean'))
  readDialPatch(dials, Object.fromEntries((Object.keys(dials.defaults) as (keyof typeof dials.defaults)[]).map(k => [k, s[k]])))
  for (const at of [s.probe, s.probe2, s.pin]) {
    for (const axis of ['u', 'v'] as const) {
      const c = SHAPES[s.shapeId][axis]
      valid(!!at && Number.isFinite(at[axis]) && at[axis] >= c.min && at[axis] <= c.max)
    }
  }
  valid(Array.isArray(s.terms) && Array.isArray(s.shelf))
  if (s.mix !== null) {
    const m = s.mix
    valid(!!m && validMotion(m.motion) && typeof m.flipped === 'boolean' && blends.includes(m.mode) && validSweep(m)
      && [m.position,m.seconds].every(Number.isFinite)
      && Number.isInteger(m.glideMs) && m.glideMs >= 0 && m.glideMs <= 500
      && m.position >= 0 && m.position <= 1 && m.seconds >= .25 && m.seconds <= 60)
    for (const slot of [m.a,m.b]) {
      valid(!!slot && typeof slot.title === 'string' && slot.title.length <= 200 &&
        typeof slot.preset === 'string' && (slot.preset === '' || !!presetById(slot.preset)))
    }
    for (const deck of [m.a.deck,m.b.deck,m.original]) {
      valid(!!deck && Object.keys(deck).length === deckKeys.length && deckKeys.every(key => Object.hasOwn(deck,key)))
      validate({ ...s, ...deck, mix: null })
    }
  }
  const terms = validateTerms(s.terms)
  const shelf = validateTerms(s.shelf)
  return terms === s.terms && shelf === s.shelf ? s : { ...s, terms, shelf }
}

function validateTerms(terms: Term[]) {
  valid(terms.length <= 512)
  const ids = new Set<string>()
  for (const t of terms) {
    valid(!!t && typeof t.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(t.id) && !ids.has(t.id)
      && [t.n, t.m, t.amount?.x, t.amount?.y].every(Number.isFinite) && t.m === 0)
    ids.add(t.id)
  }
  const checked = checkTerms(terms)
  if (!checked.ok) throw RangeError(checked.why)
  return checked.terms
}

export function readDeck(data: unknown): Deck {
  valid(!!data && typeof data === 'object' && Object.keys(data).length === deckKeys.length &&
    deckKeys.every(key => Object.hasOwn(data,key)))
  const scene = validate({ ...opening(), ...data })
  const deck = Object.fromEntries(deckKeys.map(key => [key,scene[key]])) as Deck
  deck.terms = deck.terms.map(({n,m,amount}) => ({id:newTermId(),n,m,amount:{...amount}}))
  return deck
}

export function encodeScene(scene: Scene) {
  return JSON.stringify({ format: 'waterfallsim.donut', version: 1, scene: validate(scene) })
}
export function decodeScene(json: string): Scene {
  const data = JSON.parse(json)
  valid(data?.format === 'waterfallsim.donut' && data.version === 1)
  if (data.scene?.mix && !Object.hasOwn(data.scene.mix,'motion')) data.scene.mix.motion = {...defaultMotion}
  const scene = validate({ surveys:{}, panX:0, panY:0, mix: null, showArc: false, arcStart: 0, arcSweep: 90, ...data.scene })
  const fields = Object.keys(opening())
  valid(Object.keys(scene).every(key => fields.includes(key)))
  // File-local identities never collide with rows added after reopening.
  const rows = (terms: Term[]) => terms.map(({ n, m, amount }) => ({ id: newTermId(), n, m, amount }))
  if (scene.mix) {
    for (const deck of [scene.mix.original, scene.mix.a.deck, scene.mix.b.deck]) deck.terms = rows(deck.terms)
  }
  return { ...scene, terms: rows(scene.terms), shelf: rows(scene.shelf) }
}

/** Applications share a history, never window-local copies of the settings. */
export class DonutDocument {
  private readonly history: DocumentHistory<Scene>
  private readonly listeners = new Set<() => void>()
  constructor(scene = opening()) { this.history = new DocumentHistory(validate(scene)) }
  get value() { return this.history.value }
  get canUndo() { return this.history.canUndo }
  get canRedo() { return this.history.canRedo }
  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  private notify() { for (const listener of this.listeners) listener() }
  edit(patch: Partial<Scene>, gesture?: string) {
    if (Object.entries(patch).every(([key, value]) => this.value[key as keyof Scene] === value)) return
    // Turning the view while comparing two scenes keeps the pair. Share
    // the new camera axes between the two layers. Cancel still restores the original deck.
    const mix = this.value.mix
    if (mix && !('mix' in patch) && Object.keys(patch).every(k =>
      ['azimuth','elevation','zoom','panX','panY'].includes(k))) {
      const {azimuth,elevation,zoom} = {...this.value,...patch}
      const view = {azimuth,elevation,zoom}
      const a = {...mix.a,deck:{...mix.a.deck,...view}}
      const b = {...mix.b,deck:{...mix.b.deck,...view}}
      patch = { ...patch, mix:{...mix,a,b} }
    }
    // A probe or ruler must be movable without leaving the morphed surface.
    if (mix && transition(mix) && !('mix' in patch) && Object.keys(patch).every(k =>
      !deckKeys.includes(k as keyof Deck) || ['probe','probe2','loop','pin'].includes(k))) {
      const side = mix.flipped ? 'b' : 'a'
      const {probe,probe2,loop,pin} = {...this.value,...patch}
      const slot = mix[side]
      if (patch.probe || patch.probe2 || patch.loop || patch.pin)
        patch = {...patch,mix:{...mix,[side]:{...slot,deck:{...slot.deck,probe,probe2,loop,pin}}}}
    }
    // An edit to a mixed surface takes the current reading as a new scene.
    const detach = this.value.mix && !('mix' in patch) && deckKeys.some(key => key in patch)
    this.history.edit(validate({ ...this.value, ...(detach ? { mix: null } : {}), ...patch }), gesture)
    this.notify()
  }
  commit() { this.history.commit() }
  undo() { if (this.canUndo) { this.history.undo(); this.notify() } }
  redo() { if (this.canRedo) { this.history.redo(); this.notify() } }
  open(json: string) { this.edit(decodeScene(json)) }
  save() { return encodeScene(this.value) }
}
