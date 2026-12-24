import { isList, isName, Name, show, UnknownName, type Place, type Spend, type Value } from '../sim/lisp'
import { mixerBuses, mixKey, type Strip } from '../sim/mixer'
import { assignable, channels, editMapping, fittingScale, type Channel, type Wiring } from '../sim/modulation'
import { once } from '../sim/once'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { controls, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { toneKeys } from '../sim/strip-eq'
import { choices, isChoice, settingLabel } from './catalog'
import type { Line } from './command-log'
import { completion, nothingNext, type Candidate, type Completion } from './completion'
import type { Field } from './fields'
import { accepts, allFields, fieldNamed, isNumber, lispName, valueWords } from './lisp-names'

/** The running line, as a thing sees it. It collects what to do. Nothing has
 * happened yet, and nothing will if the line fails. */
export interface Bench {
  readonly spend: Spend
  /** The scene as the line has made it so far. */
  scene(): Settings
  /** What a setting is, or is on its way to. */
  read(key: Field): Value
  write(key: Field, value: Value, seconds: number): void
  /** Changes what has no setting of its own, such as connections. */
  alter(patch: Partial<Settings>): void
  /** A line of the answer, about the scene as the whole line leaves it. The
   * last one with the same `about` counts. */
  tell(about: string, line: (scene: Settings) => Line): void
  /** Lines to show in place of the value, when this is the whole command. */
  list(lines: readonly Line[]): void
}
/** What one keyword of a thing reads and changes. */
interface Part {
  read(bench: Bench): Value
  write(bench: Bench, value: Value, seconds: number): void
  /** Whether :over can move it. */
  readonly glides: boolean
  /** What it is now, in words. */
  now(scene: Settings): string
  readonly takes: string
  /** What fits after the keyword. Texts go in quotes. */
  readonly texts?: readonly string[]
  readonly words?: readonly string[]
  /** It takes a list of connections, such as (flow (mist :amount -40)). */
  readonly connects?: true
}
interface One {
  readonly name: string
  /** What else it is called in the app. */
  readonly also: string
  readonly parts: ReadonlyMap<string, Part>
  about(scene: Settings): string
}
interface Thing {
  readonly noun: string
  readonly example: string
  /** For the help. */
  readonly note: string
  readonly all: () => readonly One[]
}

const isKeyword = (value: Value | undefined): value is Name => isName(value) && value.text.startsWith(':')
const isNothing = (value: Value) => value === null || (isList(value) && !value.length)
const and = new Intl.ListFormat('en')
const refused = (why: string) => Error(`${why} Nothing changed.`)
/** The first few, and how many there are besides. */
const some = (all: readonly string[], few = 4) => all.slice(0, few).join(', ') + (all.length > few ? ` and ${all.length - few} more` : '')

/** A part that is one setting. */
const setting = (key: Field): Part => ({
  read: (bench) => bench.read(key),
  write: (bench, value, seconds) => bench.write(key, value, seconds),
  glides: isNumber(key),
  now: (scene) => valueWords(key, scene[key]),
  takes: accepts(key),
  ...(isChoice(key) ? { texts: choices[key][1] } : isNumber(key) ? {} : { words: ['t', 'nil'] }),
})
/** The switches of the mixer are numbers, 0 or 1. Here they are t or nil. */
const gate = (key: Parameter): Part => {
  const on = (value: Value) => typeof value === 'number' && value >= .5
  return {
    read: (bench) => on(bench.read(key)) || null,
    write: (bench, value) => {
      if (value !== true && !isNothing(value)) throw refused(`${lispName(key)} takes t or nil.`)
      bench.write(key, value === true ? 1 : 0, 0)
    },
    glides: false,
    now: (scene) => on(scene[key]) ? 'on' : 'off',
    takes: 't or nil',
    words: ['t', 'nil'],
  }
}

const bitOf = (id: Channel) => 1 << channels.indexOf(id)
/** The settings an LFO moves. */
const movedBy = (id: Channel, { routes }: Wiring) => (Object.keys(routes) as Parameter[]).filter((key) => (routes[key] ?? 0) & bitOf(id))
// Without the last digit, so that 0.07 is 7% and 7% is 0.07 again.
const percent = (amount: number) => Number((amount * 100).toPrecision(15))
const share = (amount: number) => Number((amount / 100).toPrecision(15))
const short = (value: number) => Number(value.toPrecision(6))
/** 100% unless someone changed it. The app keeps it, and the range, also for a
 * setting that is disconnected. */
const amountOf = (id: Channel, scene: Wiring, key: Parameter) => percent(scene.routeAmounts[key]?.[bitOf(id)] ?? 1)
const rangeOf = (id: Channel, scene: Wiring, key: Parameter) => scene.routeRanges[key]?.[bitOf(id)]
/** Such as "flow, mist (40%, 10 to 60)". */
function moves(id: Channel, scene: Settings, few = 8) {
  const names = movedBy(id, scene).map((key) => {
    const amount = amountOf(id, scene, key), range = rangeOf(id, scene, key)
    const how = [...amount === 100 ? [] : [`${short(amount)}%`], ...range ? [`${short(range.min)} to ${short(range.max)}`] : []]
    return lispName(key) + (how.length ? ` (${how.join(', ')})` : '')
  })
  return some(names, few) || 'nothing'
}

/** Every slider. A few old ones have no name at the prompt, but a scene can
 * still connect them and a copy has to name them. */
const sliders = once(() => new Map((Object.keys(controls) as Parameter[]).map((key) => [lispName(key), key])))
function target(value: Value): Parameter {
  if (isKeyword(value)) throw refused(`${value.text} goes in a list with its setting, such as '((mist :amount -40)).`)
  const name = isName(value) ? value.text : value
  if (typeof name !== 'string') throw refused(`An LFO moves settings, and ${show(value)} is none.`)
  const key = fieldNamed(name) ?? sliders().get(name)
  if (!key) throw new UnknownName(name)
  if (!isNumber(key) || !assignable(key)) throw refused(`An LFO can’t move ${lispName(key)}.`)
  return key
}

/** What can stand after a setting in :drives, and from where to where. */
const linkWords = (key: Parameter): ReadonlyMap<string, readonly [number, number]> => {
  const [, low, high] = controls[key]
  return new Map([[':amount', [-100, 100]], [':min', [low, high]], [':max', [low, high]], [':curve', [.1, 5]], [':scale', [0, 100]]])
}
interface Link {
  /** In percent. */
  readonly amount: number
  readonly range: RouteRange | null
}
/** A plain name for 100% and no range of its own, and otherwise all of it. */
function written(id: Channel, scene: Wiring, key: Parameter): Value {
  const name = new Name(lispName(key)), amount = amountOf(id, scene, key), range = rangeOf(id, scene, key)
  if (amount === 100 && !range) return name
  const { min, max, curve, scale } = range ?? {}
  return [name, ...Object.entries({ amount, min, max, curve, scale }).flatMap(([word, value]) => value === undefined ? [] : [new Name(`:${word}`), value])]
}
/** The other way round. Where a range leaves something out, it is as in a new
 * range of the app: from end to end, with the scale that fits the depth. */
function linked(entry: Value, depth: number): readonly [Parameter, Link] {
  const [name = null, ...given] = isList(entry) ? entry : [entry]
  const key = target(name), words = linkWords(key), said = new Map<string, number>()
  for (let i = 0; i < given.length; i += 2) {
    const word = show(given[i] ?? null), value = given[i + 1]
    const [low, high] = words.get(word) ?? []
    if (low === undefined || high === undefined) throw refused(`After ${lispName(key)} come ${and.format(words.keys())} with their values, such as (${lispName(key)} :amount -40).`)
    if (typeof value !== 'number' || !(value >= low && value <= high)) throw refused(`${word} takes ${low} to ${high} for ${lispName(key)}.`)
    said.set(word, value)
  }
  const amount = said.get(':amount') ?? 100
  said.delete(':amount')
  if (!said.size) return [key, { amount, range: null }]
  const [, low, high] = controls[key]
  const range = { min: said.get(':min') ?? low, max: said.get(':max') ?? high, curve: said.get(':curve') ?? 1, scale: said.get(':scale') ?? fittingScale(depth) }
  if (range.min > range.max) throw refused(`:min can’t be above :max for ${lispName(key)}. A negative :amount turns the direction round.`)
  return [key, { amount, range }]
}
const sameRange = (a: RouteRange | null, b: RouteRange | undefined) => a && b ? a.min === b.min && a.max === b.max && a.curve === b.curve && a.scale === b.scale : !a && !b

/** The list says everything: a setting that is not in it is disconnected from
 * this LFO. The other LFOs and the sound input keep what they have. */
const drives = (id: Channel): Part => ({
  read: (bench) => movedBy(id, bench.scene()).map((key) => written(id, bench.scene(), key)),
  write: (bench, value) => {
    const scene = bench.scene(), bit = bitOf(id), depth = Number(bench.read(`depth${id}`))
    const all = isNothing(value) ? [] : isList(value) ? value : [value]
    bench.spend(all.length)
    const links = new Map(all.map((entry) => linked(entry, depth)))
    const { routeAmounts, routeRanges, chainLanes } = scene, routes = { ...scene.routes }
    for (const key of movedBy(id, scene)) {
      if (links.has(key)) continue
      const others = (routes[key] ?? 0) & ~bit
      if (others) routes[key] = others
      else delete routes[key]
    }
    for (const key of links.keys()) routes[key] = (routes[key] ?? 0) | bit
    let wiring: Wiring = { routes, routeAmounts, routeRanges, chainLanes }
    const size = Object.keys(routes).length
    for (const [key, { amount, range }] of links) {
      if (amount === amountOf(id, wiring, key) && sameRange(range, rangeOf(id, wiring, key))) continue
      // The app's own edit copies all connections.
      bench.spend(size)
      wiring = { ...wiring, ...editMapping(wiring, { key, bit, amount: share(amount), range }) }
    }
    bench.alter(wiring)
    bench.tell(`LFO ${id}`, (last) => {
      const rest = movedBy(id, last).filter((key) => slideHolds(key, last) || slideIdles(key, last)).map(lispName)
      return { text: `LFO ${id} moves ${moves(id, last)}`, ...rest.length && { note: `${and.format(rest)} ${rest.length > 1 ? 'rest' : 'rests'} while the water runs down rock` } }
    })
  },
  glides: false,
  now: (scene) => moves(id, scene, 4),
  takes: "a list such as '(flow (mist :amount -40))",
  connects: true,
})

const lfoParts = ['rate', 'depth', 'phase', 'division', 'shape', 'sync', 'envelope', 'attack', 'decay', 'sustain', 'hold', 'release', 'loop'] as const
const lfo = (id: Channel): One => ({
  name: id.toLowerCase(),
  also: '',
  parts: new Map([...lfoParts.map((part) => [`:${part}`, setting(`${part}${id}`)] as const), [':drives', drives(id)]]),
  about: (scene) => [
    scene[`shape${id}`], scene[`sync${id}`] ? `a cycle in ${scene[`division${id}`]} beats` : valueWords(`rate${id}`, scene[`rate${id}`]),
    `depth ${valueWords(`depth${id}`, scene[`depth${id}`])}`, `moves ${moves(id, scene, 4)}`,
  ].join(', '),
})

type Dial = Parameters<typeof mixKey>[1]
const trackParts: readonly (readonly [string, Dial])[] = [
  ['level', 'Dry'], ['pan', 'Pan'], ['mute', 'Mute'], ['solo', 'Solo'], ['echo', 'TapeA'], ['reverb', 'TapeB'],
  ...toneKeys.map((dial) => [lispName(dial), dial] as const),
]
const gates: ReadonlySet<Dial> = new Set<Dial>(['Mute', 'Solo', 'Bypass'])
const track = ({ id, name, sources }: Strip): One => ({
  name: lispName(id),
  also: name,
  parts: new Map(trackParts.map(([word, dial]) => [`:${word}`, (gates.has(dial) ? gate : setting)(mixKey(id, dial))])),
  about: (scene) => {
    const on = (dial: Dial) => scene[mixKey(id, dial)] >= .5
    return [name, valueWords(mixKey(id, 'Dry'), scene[mixKey(id, 'Dry')]), ...on('Mute') ? ['muted'] : [], ...on('Solo') ? ['solo'] : [],
      ...sources.some((key) => scene[key] > 0) ? [] : ['source off']].join(', ')
  },
})

/** What the prompt knows besides settings and commands, by name. */
export const things: Readonly<Record<string, Thing>> = {
  lfo: {
    noun: 'LFO',
    example: "(lfo 'a :rate 2 :drives '(flow mist))",
    note: 'Set up an LFO, a to d, and what it moves. (lfo) lists them',
    all: once(() => channels.map(lfo)),
  },
  track: {
    noun: 'track',
    example: "(track 'drone :level -12 :pan 30)",
    note: 'Set a track of the mixer. (track) lists them',
    all: once(() => mixerBuses.map(track)),
  },
}
const thingNamed = (kind: string | undefined) => kind !== undefined && Object.hasOwn(things, kind) ? things[kind] : undefined

const bare = (name: string) => name.normalize('NFD').toLowerCase().replace(/[^a-z\d]/g, '')
const named = ({ all }: Thing, name: string) => bare(name) ? all().find((one) => [one.name, one.also].some((own) => bare(own) === bare(name))) : undefined
function find(kind: string, thing: Thing, who: Value) {
  const name = isName(who) ? who.text : typeof who === 'string' || typeof who === 'number' ? String(who) : ''
  if (!bare(name) || isKeyword(who)) throw Error(`Say which ${thing.noun} first: ${thing.example}`)
  const one = named(thing, name)
  if (!one) throw Error(`There is no ${thing.noun} ${name}. (${kind}) lists them.`)
  return one
}
function partOf(thing: Thing, one: One, word: Value | undefined) {
  if (!isKeyword(word)) throw Error(`After '${one.name} come words with a colon and their values: ${thing.example}`)
  const part = one.parts.get(word.text)
  if (!part) throw Error(`There is no ${word.text} here. '${one.name} has ${and.format(one.parts.keys())}.`)
  return part
}

/** (lfo) lists them, (lfo 'a) reads all of one, (lfo 'a :rate) reads a part
 * and (lfo 'a :rate 2 :depth 40) changes parts. All that (lfo 'a) reads can
 * go into another one, as (lfo 'b (lfo 'a)) or with (apply). */
export function useThing(kind: string, [who, ...rest]: readonly Value[], bench: Bench): Value {
  const thing = thingNamed(kind)
  if (!thing) throw new UnknownName(kind)
  if (who === undefined) {
    bench.list(thing.all().map((one) => ({ text: `(${kind} '${one.name})`, note: one.about(bench.scene()), fill: `(${kind} '${one.name} ` })))
    return thing.all().map(({ name }) => new Name(name))
  }
  const one = find(kind, thing, who)
  const [first, ...more] = rest
  const given = first !== undefined && isList(first) ? [...first, ...more] : rest
  if (given.length > 1) return change(thing, one, given, bench)
  if (rest.length) return partOf(thing, one, given[0]).read(bench)
  const all = [...one.parts].flatMap(([word, part]): Value[] => [new Name(word), part.read(bench)])
  const typed = all.map((value) => isList(value) && value.length ? `'${show(value)}` : show(value))
  bench.list([{ text: show(all), fill: `(${kind} '${one.name} ${typed.join(' ')})` }])
  return all
}
function change(thing: Thing, one: One, given: readonly Value[], bench: Bench): Value {
  const wanted: { word: string; part: Part; value: Value }[] = []
  let seconds = 0
  for (let i = 0; i < given.length; i += 2) {
    const said = given[i], value = given[i + 1]
    const over = isKeyword(said) && said.text === ':over'
    const part = over ? undefined : partOf(thing, one, said)
    if (value === undefined || isKeyword(value)) throw Error(`${show(said ?? null)} needs a value: ${thing.example}`)
    if (part) wanted.push({ word: show(said ?? null), part, value })
    else if (typeof value === 'number' && value >= 0 && value <= 600) seconds = value
    else throw refused(':over takes a time in seconds, up to 600.')
  }
  const [first] = wanted
  if (!first) throw Error(`Say what should move: ${thing.example.replace(/\)$/, ' :over 4)')}`)
  if (seconds && !wanted.some(({ part }) => part.glides)) throw refused(`${first.word} can’t move gradually. Leave out :over.`)
  const atOnce: string[] = []
  let last: Value = null
  for (const { word, part, value } of wanted) {
    const waits = seconds > 0 && !part.glides
    const before = waits ? show(part.read(bench)) : ''
    part.write(bench, value, part.glides ? seconds : 0)
    last = part.read(bench)
    if (waits && show(last) !== before) atOnce.push(word)
  }
  if (atOnce.length) bench.tell(`${thing.noun} ${one.name} at once`, () => ({ text: `${and.format(atOnce)} can’t move gradually, so ${atOnce.length > 1 ? 'they change' : 'it changes'} at once` }))
  return last
}

/** The call of a thing up to the caret. */
interface Call {
  readonly thing: Thing
  /** Undefined while nothing says which one. */
  readonly who: string | undefined
  readonly one: One | undefined
  readonly parts: ReadonlyMap<string, Part>
  /** The keywords and values so far, without a list of all of them in front. */
  readonly given: readonly string[]
}
function callOf([kind, who, ...rest]: readonly string[]): Call | undefined {
  const thing = thingNamed(kind)
  if (!thing) return
  const one = who === undefined ? undefined : named(thing, who)
  // For (lfo x …) the words are known, and only not what they are now.
  return { thing, who, one, parts: (one ?? thing.all()[0])?.parts ?? new Map(), given: rest[0] === '()' ? rest.slice(1) : rest }
}
/** The part whose value comes next. */
const partAt = ({ parts, given }: Call) => given.length % 2 ? parts.get(given.at(-1) ?? '') : undefined
const movable = once(() => allFields().filter((key) => isNumber(key) && assignable(key)))
/** Where the caret is in the list of a :drives: the words of one entry before
 * it, or none, and the other entries. */
function linkAt({ before, outer }: Place): { readonly entry: readonly string[]; readonly others: readonly string[] } | undefined {
  const start = outer.findIndex(({ quoted }) => quoted), call = callOf(outer[start]?.before ?? [])
  if (!call || !partAt(call)?.connects) return
  const deep = outer.length - start
  return deep === 1 ? { entry: [], others: before } : deep === 2 ? { entry: before, others: outer.at(-1)?.before ?? [] } : undefined
}
/** The words of an entry, once it has its setting. */
function wordsAfter(name: string) {
  const key = fieldNamed(name)
  return key && isNumber(key) && assignable(key) ? linkWords(key) : undefined
}

/** What can come next in the call of a thing, or in its list of connections.
 * Undefined where any value can stand. */
export function completeThing(place: Place, scene: Settings, space: string): Completion | undefined {
  if (place.quoted) return completeLink(place, scene, space)
  const call = callOf(place.before)
  if (!call) return
  const { thing, who, one, parts, given } = call, { text } = place
  if (who === undefined) {
    if (text) return nothingNext
    return completion(place, thing.all().map((each) => ({ text: each.name, note: () => each.about(scene), words: each.also })), place.marked ? '' : "'", space)
  }
  if (given.length % 2) {
    const { texts, words } = partAt(call) ?? {}
    if (texts) return completion(place, texts.map((each) => ({ text: each })), text ? '' : '"', text === 'closed' ? '' : '"')
    return words && !text ? completion(place, words.map((each) => ({ text: each })), '', space) : undefined
  }
  if (text || place.marked) return nothingNext
  const next = [...parts].filter(([word]) => !given.includes(word)).map(([word, part]): Candidate => ({ text: word, note: () => one ? part.now(scene) : '' }))
  if (given.some((word) => parts.get(word)?.glides) && !given.includes(':over')) next.push({ text: ':over', note: () => 'then a time in seconds' })
  return completion(place, next, '', space)
}
function completeLink(place: Place, scene: Settings, space: string): Completion | undefined {
  const link = linkAt(place)
  if (!link) return
  const { entry: [name, ...given], others } = link
  if (place.text || given.length % 2) return nothingNext
  if (name === undefined) {
    const free = movable().map((key): Candidate => ({ text: lispName(key), note: () => valueWords(key, scene[key]), words: settingLabel(key) })).filter(({ text }) => !others.includes(text))
    return completion(place, free, '', space)
  }
  const words = [...wordsAfter(name) ?? []].filter(([word]) => !given.includes(word))
  return completion(place, words.map(([text, [low, high]]) => ({ text, note: () => `${low} to ${high}` })), '', space)
}
/** What fits after a whole word in the call of a thing. */
export function hintThing(place: Place, scene: Settings): string {
  const { before, typed, text, marked, quoted } = place
  if (typed || text || marked) return ''
  if (quoted) {
    const [name = '', ...given] = linkAt(place)?.entry ?? [], words = wordsAfter(name)
    if (!given.length) return some([...words?.keys() ?? []], 5)
    const limits = given.length % 2 ? words?.get(given.at(-1) ?? '') : undefined
    return limits ? `takes ${limits[0]} to ${limits[1]}` : ''
  }
  const call = callOf(before)
  if (!call) return ''
  const { thing, who, one, parts, given } = call
  if (who === undefined) return some(thing.all().map(({ name }) => `'${name}`))
  if (!given.length) return before.length > 2 ? '' : some([...parts.keys()])
  if (given.length % 2 && given.at(-1) === ':over') return 'seconds, up to 600'
  const part = partAt(call)
  return part ? `${one ? `${part.now(scene)} now, ` : ''}takes ${part.takes}` : ''
}
