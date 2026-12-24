import { isList, isName, Name, Pair, show, UnknownName, type Place, type Spend, type Value } from '../sim/lisp'
import { mixerBuses, mixKey, type Strip } from '../sim/mixer'
import { assignable, channels, editMapping, fittingScale, type Channel, type Wiring } from '../sim/modulation'
import { once } from '../sim/once'
import { slideRest } from '../sim/rock-slide'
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
  /** The settings that fit in its list, this many parentheses deep. */
  inside?(scene: Settings, deep: number): readonly Field[]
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
const percent = (amount: number) => Number((amount * 100).toPrecision(12))
const short = (value: number) => Number(value.toPrecision(6))
/** 100% unless someone changed it. An amount and a range stay when a setting
 * is disconnected, and count again once it is connected. */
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
/** A setting that an LFO can move. New connections follow the sockets of the app. */
function target(id: Channel, value: Value | undefined, scene: Settings): Parameter {
  const name = isName(value) ? value.text : typeof value === 'string' ? value : undefined
  if (name === undefined) throw refused(`An LFO moves settings, and ${show(value ?? null)} is none.`)
  const key = fieldNamed(name) ?? sliders().get(name)
  if (!key) throw new UnknownName(name)
  if (!isNumber(key) || !assignable(key)) throw refused(`An LFO can’t move ${lispName(key)}.`)
  const rests = (scene.routes[key] ?? 0) & bitOf(id) ? '' : slideRest(key, scene)
  if (rests) throw refused(`An LFO can’t move ${lispName(key)} now. ${rests}`)
  return key
}
/** One entry alone can stand for a list of one. */
function entries(value: Value, single: (value: Value) => boolean, word: string, example: string): readonly Value[] {
  if (isNothing(value)) return []
  if (single(value)) return [value]
  if (isList(value)) return value
  throw refused(`${word} takes a list, such as ${example}.`)
}

/** The list is the whole list: a setting that is not in it is disconnected
 * from this LFO. Its other sources stay, and so do its amount and range. */
const drives = (id: Channel): Part => ({
  read: (bench) => movedBy(id, bench.scene()).map((key) => new Name(lispName(key))),
  write: (bench, value) => {
    const scene = bench.scene(), bit = bitOf(id)
    const all = entries(value, (item) => isName(item) || typeof item === 'string', ':drives', "'(flow mist)")
    bench.spend(all.length)
    const wanted = new Set(all.map((item) => target(id, item, scene)))
    const routes: Settings['routes'] = {}
    for (const key of new Set([...Object.keys(scene.routes) as Parameter[], ...wanted])) {
      const mask = ((scene.routes[key] ?? 0) & ~bit) | (wanted.has(key) ? bit : 0)
      if (mask) routes[key] = mask
    }
    rewire(bench, id, { routes })
  },
  glides: false,
  now: (scene) => moves(id, scene, 4),
  takes: "a list such as '(flow mist)",
  inside: (_, deep) => deep === 1 ? allFields().filter((key) => isNumber(key) && assignable(key)) : [],
})
/** Changes only the ones in its list, and connects them if need be, like the
 * amount in the app. With nil every amount is 100% again. */
const amounts = (id: Channel): Part => ({
  read: (bench) => movedBy(id, bench.scene()).map((key) => new Pair(new Name(lispName(key)), amountOf(id, bench.scene(), key))),
  write: (bench, value) => {
    const scene = bench.scene()
    if (isNothing(value)) return remap(bench, id, movedBy(id, scene).map((key) => ({ key, amount: 100 })))
    const all = entries(value, (item) => item instanceof Pair || (isList(item) && isName(item[0])), ':amounts', "'((flow . 40))")
    remap(bench, id, all.map((entry) => {
      // (flow 40) says the same as (flow . 40).
      const [name, amount] = entry instanceof Pair ? [entry.car, entry.cdr] : isList(entry) ? entry : [entry]
      const key = target(id, name, scene)
      if (typeof amount !== 'number' || !(Math.abs(amount) <= 100)) throw refused(`${lispName(key)} takes an amount from -100 to 100%, such as (${lispName(key)} . 40).`)
      return { key, amount }
    }))
  },
  glides: false,
  now: (scene) => moves(id, scene, 4),
  takes: "a list such as '((flow . 40))",
  inside: (scene, deep) => deep === 2 ? movedBy(id, scene) : [],
})
const rangeWords = ['min', 'max', 'scale', 'curve'] as const
/** Changes only the ones in its list, like :amounts. A name alone has no
 * range, and with nil none of them has. */
const ranges = (id: Channel): Part => ({
  read: (bench) => {
    const scene = bench.scene(), all = movedBy(id, scene).map((key) => ({ key, range: rangeOf(id, scene, key) }))
    if (!all.some(({ range }) => range)) return null
    return all.map(({ key, range }) => [new Name(lispName(key)), ...range ? rangeWords.flatMap((word) => [new Name(`:${word}`), range[word]]) : []])
  },
  write: (bench, value) => {
    const scene = bench.scene()
    if (isNothing(value)) return remap(bench, id, movedBy(id, scene).map((key) => ({ key, range: null })))
    const all = entries(value, (item) => isList(item) && isName(item[0]), ':ranges', "'((flow :min 2 :max 9))")
    remap(bench, id, all.map((entry) => {
      const [name, ...given] = isList(entry) ? entry : [entry]
      const key = target(id, name, scene)
      return { key, range: given.length ? ranged(bench, id, key, given) : null }
    }))
  },
  glides: false,
  now: (scene) => moves(id, scene, 4),
  takes: "a list such as '((flow :min 2 :max 9))",
  inside: (scene, deep) => deep === 2 ? movedBy(id, scene) : [],
})
/** The range these words make of the one it has, or of the one the app begins with. */
function ranged(bench: Bench, id: Channel, key: Parameter, given: readonly Value[]): RouteRange {
  const [, low, high] = controls[key], depth = Number(bench.read(`depth${id}`))
  const range = { min: low, max: high, curve: 1, scale: fittingScale(depth), ...rangeOf(id, bench.scene(), key) }
  const limits = { min: [low, high], max: [low, high], scale: [0, 100], curve: [.1, 5] } as const
  for (let i = 0; i < given.length; i += 2) {
    const said = given[i], value = given[i + 1]
    const word = rangeWords.find((one) => isName(said) && said.text === `:${one}`)
    if (!word) throw refused(`A range has ${and.format(rangeWords.map((one) => `:${one}`))}, such as (${lispName(key)} :min ${low} :max ${high}).`)
    const [least, most] = limits[word]
    if (typeof value !== 'number' || !(value >= least && value <= most)) throw refused(`:${word} takes ${least} to ${most} for ${lispName(key)}.`)
    range[word] = value
  }
  if (range.min > range.max) throw refused(`:min can’t be above :max for ${lispName(key)}. A negative amount turns the direction round.`)
  return range
}
const sameRange = (a: RouteRange | null, b: RouteRange | undefined) => a && b ? rangeWords.every((word) => a[word] === b[word]) : !a && !b
interface Remap {
  readonly key: Parameter
  readonly amount?: number
  readonly range?: RouteRange | null
}
/** Changes amounts and ranges with the app's own edit, which connects them as
 * well. What is so already stays untouched. */
function remap(bench: Bench, id: Channel, edits: readonly Remap[]) {
  const bit = bitOf(id)
  let wiring: Wiring = bench.scene()
  // Each edit copies all connections.
  bench.spend(edits.length * Object.keys(wiring.routes).length)
  for (const { key, amount = amountOf(id, wiring, key), range } of edits) {
    const same = (wiring.routes[key] ?? 0) & bit && amount === amountOf(id, wiring, key)
    if (same && (range === undefined || sameRange(range, rangeOf(id, wiring, key)))) continue
    const next = editMapping(wiring, { key, bit, amount: Number((amount / 100).toPrecision(12)), ...range !== undefined && { range } })
    wiring = { ...next, chainLanes: wiring.chainLanes }
  }
  const { routes, routeAmounts, routeRanges } = wiring
  rewire(bench, id, { routes, routeAmounts, routeRanges })
}
function rewire(bench: Bench, id: Channel, patch: Partial<Wiring>) {
  bench.alter(patch)
  bench.tell(`LFO ${id}`, (scene) => ({ text: `LFO ${id} moves ${moves(id, scene)}` }))
}

const lfoParts = ['rate', 'depth', 'phase', 'division', 'shape', 'sync', 'envelope', 'attack', 'decay', 'sustain', 'hold', 'release', 'loop'] as const
const lfo = (id: Channel): One => ({
  name: id.toLowerCase(),
  also: '',
  // A copy sets them in this order: first the connections, then how strong they are.
  parts: new Map([...lfoParts.map((part) => [`:${part}`, setting(`${part}${id}`)] as const),
    [':drives', drives(id)], [':amounts', amounts(id)], [':ranges', ranges(id)]]),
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
const candidate = (key: Field, scene: Settings): Candidate => ({ text: lispName(key), note: () => valueWords(key, scene[key]), words: settingLabel(key) })
/** What can come next in the call of a thing, or in a list in it. Undefined
 * where any value can stand. */
export function completeThing(place: Place, scene: Settings, space: string): Completion | undefined {
  const call = callOf(place.before)
  if (!call) return completeList(place, scene, space)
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
/** In a list such as '(flow mist) after :drives. */
function completeList(place: Place, scene: Settings, space: string): Completion | undefined {
  for (const deep of [1, 2]) {
    const around = place.outer.at(-deep), call = around?.quoted && callOf(around.before)
    if (!call) continue
    // Deeper in, only the first word is a name.
    const keys = place.text || (deep > 1 && place.before.length) ? [] : partAt(call)?.inside?.(scene, deep) ?? []
    return keys.length ? completion(place, keys.map((key) => candidate(key, scene)).filter(({ text }) => !place.before.includes(text)), '', space) : undefined
  }
}
/** What fits after a whole word in the call of a thing. */
export function hintThing({ before, typed, text, marked }: Place, scene: Settings): string {
  const call = callOf(before)
  if (!call || typed || text || marked) return ''
  const { thing, who, one, parts, given } = call
  if (who === undefined) return some(thing.all().map(({ name }) => `'${name}`))
  if (!given.length) return before.length > 2 ? '' : some([...parts.keys()])
  if (given.length % 2 && given.at(-1) === ':over') return 'seconds, up to 600'
  const part = partAt(call)
  return part ? `${one ? `${part.now(scene)} now, ` : ''}takes ${part.takes}` : ''
}
