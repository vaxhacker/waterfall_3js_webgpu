import type { Place } from '@waterfallsim/studio/ui/lisp-place'
import { analogKeys, analogModels } from '@waterfallsim/studio/scene/analog-design'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { isEmpty, isList, isName, Name, show, sourceText, UnknownName, type Spend, type Value } from '@waterfallsim/studio/scene/lisp'
import { mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'
import { assignable, channels, fittingScale, type Channel, type Wiring } from '@waterfallsim/studio/scene/modulation'
import { editRoute } from '@waterfallsim/studio/scene/routing'
import { once } from '@waterfallsim/studio/scene/once'
import { slideHolds, slideIdles } from '@waterfallsim/studio/scene/rock-slide'
import { controls, type Parameter, type RouteRange, type Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey, tapeReturns } from '@waterfallsim/studio/scene/tape-design'
import { choices, isChoice, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Line } from '@waterfallsim/studio/ui/command-log'
import { completion, nothingNext, type Candidate, type Completion } from '@waterfallsim/studio/ui/completion'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { depthFor } from '@waterfallsim/studio/ui/input-routing'
import { accepts, allFields, asValue, fieldNamed, isNumber, lispName, valueWords } from '@waterfallsim/studio/ui/lisp-names'
import type { Shown } from '@waterfallsim/studio/ui/lisp-shown'

/** What a thing calls one of its settings in an answer, such as "drone :mute t". */
export interface Alias {
  readonly name: string
  words(value: unknown): string
}
interface Reads {
  /** The scene as the line has made it so far. */
  scene(): Settings
  /** What a setting is, or is on its way to. */
  read(key: Field): Value
}
/** The running line, as a thing sees it. It collects what to do. Nothing has
 * happened yet, and nothing will if the line fails. */
export interface Bench extends Reads {
  readonly spend: Spend
  /** Without another name, the answer uses the setting's own. */
  write(key: Field, value: Value, seconds: number, alias?: Alias): void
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
  read(from: Reads): Value
  write(bench: Bench, value: Value, seconds: number): void
  /** Whether :over can move it. */
  readonly glides: boolean
  /** What it is now, in words. */
  now(scene: Settings): string
  readonly takes: string
  /** What fits after the keyword. Texts go in quotes. */
  readonly texts?: readonly string[]
  readonly words?: readonly string[]
  /** It takes a list of connections, such as '(flow (mist :amount -40)). */
  readonly connects?: true
}
interface One {
  readonly name: string
  /** What else it is called in the app. */
  readonly also: string
  readonly parts: ReadonlyMap<string, Part>
  /** The app has a control for all of it. */
  readonly shown?: Shown
  about(scene: Settings): string
}
interface Thing {
  readonly noun: string
  readonly example: string
  /** For the help. */
  readonly note: string
  readonly all: () => readonly One[]
  /** For what is no thing with parts, but something to do with one. */
  use?(args: readonly Value[], bench: Bench): Value
}
/** What can move a setting: one of the five switches beside it in the app. */
interface Source extends One {
  readonly title: string
  readonly bit: number
  /** How far it swings, for the scale of a new range. */
  depth(bench: Bench, key: Parameter): number
}

const isKeyword = (value: Value | undefined): value is Name => isName(value) && value.text.startsWith(':')
const and = new Intl.ListFormat('en')
const refused = (why: string) => Error(`${why} Nothing changed.`)
/** The first few, and how many there are besides. */
const some = (all: readonly string[], few = 4) => all.slice(0, few).join(', ') + (all.length > few ? ` and ${all.length - few} more` : '')

/** A part that is one setting. */
const setting = (key: Field, name?: string): Part => ({
  read: (bench) => bench.read(key),
  write: (bench, value, seconds) => bench.write(key, value, seconds, name === undefined ? undefined : { name, words: (now) => valueWords(key, now) }),
  glides: isNumber(key),
  now: (scene) => valueWords(key, scene[key]),
  takes: accepts(key),
  ...(isChoice(key) ? { texts: choices[key][1] } : isNumber(key) ? {} : { words: ['t', 'nil'] }),
})
/** The mixer keeps its switches and models as numbers. Here each number has a
 * value of its own, at its place in this list. */
const numbered = (values: readonly (string | true | null)[]) => (key: Parameter, name: string): Part => {
  const meant = (now: unknown) => values[Math.round(Number(now))] ?? null
  const texts = values.filter((value) => typeof value === 'string'), takes = texts.map(show).join(', ') || 't or nil'
  return {
    read: (bench) => meant(bench.read(key)),
    write: (bench, value) => {
      // A switch also takes 1 and 0, as everywhere.
      const plain = texts.length ? value : value === 1 ? true : value === 0 ? null : value
      const said = isEmpty(plain) ? null : isName(plain) ? plain.text : plain
      const index = values.findIndex((each) => each === said || (typeof said === 'string' && typeof each === 'string' && each.toLowerCase() === said.toLowerCase()))
      if (index < 0) throw refused(`${name} takes ${takes}.`)
      bench.write(key, index, 0, { name, words: (now) => show(meant(now)) })
    },
    glides: false,
    now: (scene) => {
      const value = meant(scene[key])
      return typeof value === 'string' ? value : value ? 'on' : 'off'
    },
    takes,
    ...texts.length ? { texts } : { words: ['t', 'nil'] },
  }
}

/** The settings a source moves. */
const movedBy = (bit: number, { routes }: Wiring) => (Object.keys(routes) as Parameter[]).filter((key) => (routes[key] ?? 0) & bit)
// Without the last digit, so that 0.07 is 7% and 7% is 0.07 again.
const percent = (amount: number) => Number((amount * 100).toPrecision(15))
const share = (amount: number) => Number((amount / 100).toPrecision(15))
const short = (value: number) => Number(value.toPrecision(6))
interface Link {
  /** In percent. */
  readonly amount: number
  readonly range: RouteRange | null
}
const fresh: Link = { amount: 100, range: null }
/** The app keeps this also for a setting that is disconnected. */
const linkOf = (bit: number, scene: Wiring, key: Parameter): Link =>
  ({ amount: percent(scene.routeAmounts[key]?.[bit] ?? 1), range: scene.routeRanges[key]?.[bit] ?? null })
const isLinked = (bit: number, { routes }: Wiring, key: Parameter) => !!((routes[key] ?? 0) & bit)
/** Such as "flow, mist (40%, 10 to 60)". */
function moves(bit: number, scene: Settings, few = 12) {
  const names = movedBy(bit, scene).map((key) => {
    const { amount, range } = linkOf(bit, scene, key)
    const how = [...amount === 100 ? [] : [`${short(amount)}%`], ...range ? [`${short(range.min)} to ${short(range.max)}`] : []]
    return lispName(key) + (how.length ? ` (${how.join(', ')})` : '')
  })
  return some(names, few) || 'nothing'
}
const source = (name: string, title: string, bit: number, depth: Source['depth']): Source =>
  ({ name, title, bit, depth, also: '', parts: new Map(), about: (scene) => `${title} moves ${moves(bit, scene, 4)}` })
const lfoSource = (id: Channel) => source(id.toLowerCase(), `LFO ${id}`, 1 << channels.indexOf(id), (bench) => Number(bench.read(`depth${id}`)))
const allSources: readonly Source[] = [...channels.map(lfoSource),
  source('sidechain', 'The sidechain', 16, (bench, key) => depthFor(bench.scene(), bench.scene().chainLanes[key] ?? 0))]

/** Every slider. A few old ones have no name at the prompt, but a scene can
 * still connect them and a copy has to name them. */
const sliders = once(() => new Map((Object.keys(controls) as Parameter[]).map((key) => [lispName(key), key])))
function target({ title }: Source, value: Value): Parameter {
  if (isKeyword(value)) throw refused(`${value.text} goes in a list with its setting, such as '((mist :amount -40)).`)
  const name = isName(value) ? value.text : value
  if (typeof name !== 'string') throw refused(`${title} moves settings, and ${show(value)} is none.`)
  const key = fieldNamed(name) ?? sliders().get(name)
  if (!key) throw new UnknownName(name)
  if (!isNumber(key) || !assignable(key)) throw refused(`${title} can’t move ${lispName(key)}.`)
  return key
}
/** A single one can stand for a list of one. */
function several(bench: Bench, value: Value): readonly Value[] {
  const all = isEmpty(value) ? [] : isList(value) ? value : [value]
  bench.spend(all.length)
  return all
}

const rangeParts = ['min', 'max', 'curve', 'scale'] as const
const sourceWords = [':source-min', ':source-max'] as const
/** What can stand after a setting, and from where to where. */
const linkWords = (key: Parameter, bit?: number): ReadonlyMap<string, readonly [number, number]> => {
  const [, low, high] = controls[key]
  const words = new Map<string, [number, number]>([[':amount', [-100, 100]], [':min', [low, high]], [':max', [low, high]], [':curve', [.1, 5]], [':scale', [0, 100]]])
  if (bit === 16) for (const word of sourceWords) words.set(word, [0, 100])
  return words
}
/** What these words make of a connection. A new range is as in the app: from
 * end to end, with the scale that fits the depth. */
function linked(key: Parameter, given: readonly Value[], was: Link, depth: number, bit: number): Link {
  const words = linkWords(key, bit), said = new Map<string, number>()
  for (let i = 0; i < given.length; i += 2) {
    const word = show(given[i] ?? null), value = given[i + 1]
    const [low, high] = words.get(word) ?? []
    if (low === undefined || high === undefined) throw refused(`After ${lispName(key)} come ${and.format(words.keys())} with their values, such as (${lispName(key)} :amount -40).`)
    if (typeof value !== 'number' || !(value >= low && value <= high)) throw refused(`${word === ':amount' ? 'The amount' : word} goes from ${low} to ${high} for ${lispName(key)}.`)
    said.set(word, value)
  }
  const amount = said.get(':amount') ?? was.amount
  if (!said.size || (said.size === 1 && said.has(':amount'))) return { amount, range: was.range }
  const [, low, high] = controls[key]
  const range = { ...was.range ?? { min: low, max: high, curve: 1, scale: fittingScale(depth) } }
  for (const part of rangeParts) range[part] = said.get(`:${part}`) ?? range[part]
  if (sourceWords.some(word => said.has(word))) {
    range.sourceMin = said.get(':source-min') ?? range.sourceMin ?? 0
    range.sourceMax = said.get(':source-max') ?? range.sourceMax ?? 100
    if (range.sourceMin >= range.sourceMax) throw refused(':source-min must be below :source-max.')
  }
  if (range.min > range.max) throw refused(`:min can’t be above :max for ${lispName(key)}. A negative amount turns the direction round.`)
  return { amount, range }
}
const written = ({ amount, range }: Link): readonly Value[] => [amount,
  ...range ? rangeParts.flatMap((part) => [new Name(`:${part}`), range[part]]) : [],
  ...range?.sourceMin === undefined ? [] : [new Name(':source-min'), range.sourceMin, new Name(':source-max'), range.sourceMax!]]
const sameLink = (a: Link, b: Link) => a.amount === b.amount && (a.range && b.range ?
  rangeParts.every((part) => a.range?.[part] === b.range?.[part]) && a.range.sourceMin === b.range.sourceMin &&
  a.range.sourceMax === b.range.sourceMax : a.range === b.range)

/** Makes connections of one source, and takes others away. The other sources
 * keep what they have, and the sidechain what it listens to. */
function plug(bench: Bench, { title, bit }: Source, links: ReadonlyMap<Parameter, Link>, gone: readonly Parameter[]) {
  const { routes: before, routeAmounts, routeRanges, chainLanes } = bench.scene(), routes = { ...before }
  for (const key of gone) {
    const others = (routes[key] ?? 0) & ~bit
    if (others) routes[key] = others
    else delete routes[key]
  }
  for (const key of links.keys()) routes[key] = (routes[key] ?? 0) | bit
  let wiring: Wiring = { routes, routeAmounts, routeRanges, chainLanes }
  const size = Object.keys(routes).length
  for (const [key, link] of links) {
    if (sameLink(link, linkOf(bit, wiring, key))) continue
    // The app's own edit copies all connections.
    bench.spend(size)
    wiring = { ...wiring, ...editRoute(wiring, { key, bit, amount: share(link.amount), range: link.range }) }
  }
  bench.alter(wiring)
  bench.tell(title, (last) => {
    const rest = movedBy(bit, last).filter((key) => slideHolds(key, last) || slideIdles(key, last)).map(lispName)
    return { text: `${title} moves ${moves(bit, last)}`, ...rest.length && { note: `${and.format(rest)} ${rest.length > 1 ? 'rest' : 'rests'} while the water runs down rock` } }
  })
}

/** All that a source moves. A setting that is not in the list is disconnected
 * from it, and a plain name is 100% over no range of its own. */
const connections = (from: Source): Part => ({
  read: (bench) => movedBy(from.bit, bench.scene()).map((key) => {
    const name = new Name(lispName(key)), link = linkOf(from.bit, bench.scene(), key)
    return sameLink(link, fresh) ? name : [name, new Name(':amount'), ...written(link)]
  }),
  write: (bench, value) => {
    const links = new Map(several(bench, value).map((entry) => {
      const [name = null, ...given] = isList(entry) ? entry : [entry]
      const key = target(from, name)
      return [key, linked(key, given, fresh, from.depth(bench, key), from.bit)] as const
    }))
    plug(bench, from, links, movedBy(from.bit, bench.scene()).filter((key) => !links.has(key)))
  },
  glides: false,
  now: (scene) => moves(from.bit, scene, 4),
  takes: "a list such as '(flow (mist :amount -40))",
  connects: true,
})

const bay = {
  noun: 'source',
  example: "(connect 'a 'mist -40)",
  note: 'LFO a to d or the sidechain moves a setting. (connect) lists all, (disconnect) ends one',
  all: () => allSources,
}
const unplug = { ...bay, example: "(disconnect 'a 'mist)", note: "The source no longer moves this setting. (disconnect 'a) unplugs everything from A" }
/** Every connection of these sources. The value has what (connect) takes to
 * make each of them again. */
function listLinks(bench: Bench, from: readonly Source[]): Value {
  const scene = bench.scene()
  const all = from.flatMap(({ name, title, bit }) => movedBy(bit, scene).map((key) => ({ name, title, key, link: written(linkOf(bit, scene, key)) })))
  bench.spend(all.length)
  bench.list(all.length ? all.map(({ name, title, key, link }) => {
    const text = `(connect '${name} '${lispName(key)} ${link.map(show).join(' ')})`
    return { text, note: `${title} moves ${settingLabel(key)}`, fill: text }
  }) : [{ text: from.length > 1 ? 'Nothing is connected' : `${from[0]?.title} moves nothing`, note: `Try ${bay.example}`, fill: bay.example }])
  return all.map(({ name, key, link }) => [new Name(name), new Name(lispName(key)), ...link])
}
/** What is not said stays as it is, or is as in a new connection. */
function connect([who, what, ...given]: readonly Value[], bench: Bench): Value {
  if (who === undefined) return listLinks(bench, allSources)
  const from = find('connect', bay, who), scene = bench.scene(), counted = typeof given[0] === 'number'
  if (what === undefined) return listLinks(bench, [from])
  const words = given.slice(counted ? 1 : 0).filter((_, i) => !(i % 2)).map(show)
  if (words.includes(':over')) throw refused('A connection can’t move gradually. Leave out :over.')
  if (words.some((word) => !rangeParts.some((part) => word === `:${part}`) && !(from.bit === 16 && sourceWords.some(name => name === word))))
    throw refused("After the setting can come an amount and a range, as in (connect 'a 'flow 40 :min 2 :max 9). Several settings go in a list: '(flow mist).")
  const said = counted ? [new Name(':amount'), ...given] : given
  plug(bench, from, new Map(several(bench, what).map((name) => {
    const key = target(from, name)
    return [key, linked(key, said, isLinked(from.bit, scene, key) ? linkOf(from.bit, scene, key) : fresh, from.depth(bench, key), from.bit)] as const
  })), [])
  return null
}
/** Without a setting, everything goes. */
function disconnect([who = null, what, ...more]: readonly Value[], bench: Bench): Value {
  const from = find('disconnect', unplug, who), scene = bench.scene(), all = movedBy(from.bit, scene)
  if (more.length) throw Error("Several settings go in a list: (disconnect 'a '(flow mist)).")
  const keys = what === undefined ? all : [...new Set(several(bench, what).map((name) => target(from, name)))]
  const gone = keys.filter((key) => all.includes(key)), never = keys.filter((key) => !gone.includes(key)).map(lispName)
  const none = never.length || (what === undefined && !gone.length)
  // The line edits its own copy in place. Remember the old connections first.
  const were = what === undefined && !none ? moves(from.bit, scene) : ''
  if (gone.length || !none) plug(bench, from, new Map(), gone)
  // Without a change the line would show a value.
  else bench.alter({})
  const text = `${from.title} wasn’t connected to ${never.length ? and.format(never) : 'anything'}`
  if (none) bench.tell(text, () => ({ text }))
  else if (what === undefined) bench.tell(from.title, () => ({ text: `${from.title} no longer moves ${were}` }))
  return null
}

export const lfoParts = ['rate', 'depth', 'phase', 'division', 'shape', 'sync', 'envelope', 'attack', 'decay', 'sustain', 'hold', 'release', 'loop'] as const
function lfo(id: Channel): One {
  const from = lfoSource(id)
  return {
    name: from.name,
    also: '',
    shown: { kind: 'lfo', id },
    parts: new Map([...lfoParts.map((part) => [`:${part}`, setting(`${part}${id}`)] as const), [':moves', connections(from)]]),
    about: (scene) => [
      scene[`shape${id}`], scene[`sync${id}`] ? `a cycle in ${scene[`division${id}`]} beats` : valueWords(`rate${id}`, scene[`rate${id}`]),
      `depth ${valueWords(`depth${id}`, scene[`depth${id}`])}`, `moves ${moves(from.bit, scene, 4)}`,
    ].join(', '),
  }
}

const gate = numbered([null, true])
type Knob = readonly [word: string, key: Parameter, part?: (key: Parameter, name: string) => Part]
/** The knobs on a strip of the mixer, by the words beside them. The Equalizer
 * in the rack has bands of its own and is not among them. */
function knobs(id: TrackId): readonly Knob[] {
  const { Bypass, Model, Low, Mid, Hz, High } = analogKeys(id)
  // The Tone button is lit while nothing is bypassed.
  const tone: readonly Knob[] = [['tone', Bypass, numbered([true, null])], ['model', Model, numbered(analogModels)], ['low', Low], ['mid', Mid], ['hz', Hz], ['high', High]]
  if (id === 'Master') return [['volume', 'audioLevel'], ...tone]
  if (id === 'TapeA' || id === 'TapeB') return [['level', auxKey(id, 'Level')], ['pan', auxKey(id, 'Pan')], ['mute', auxKey(id, 'Mute'), gate], ['solo', auxKey(id, 'Solo'), gate], ...tone]
  return [['dry', mixKey(id, 'Dry')], ['pan', mixKey(id, 'Pan')], ['echo', mixKey(id, 'TapeA')], ['reverb', mixKey(id, 'TapeB')], ['mute', mixKey(id, 'Mute'), gate], ['solo', mixKey(id, 'Solo'), gate], ...tone]
}
function channel(id: TrackId, name: string, title: string, sources: readonly Parameter[] = []): One {
  const parts = new Map<string, Part>(knobs(id).map(([word, key, part = setting]) => [`:${word}`, part(key, `${name} :${word}`)])), [fader] = parts.values()
  const lit = (scene: Settings, word: string) => parts.get(word)?.now(scene) === 'on'
  return {
    name,
    also: title,
    shown: { kind: 'channel', id },
    parts,
    about: (scene) => [title, fader?.now(scene), ...lit(scene, ':mute') ? ['muted'] : [], ...lit(scene, ':solo') ? ['solo'] : [],
      ...!sources.length || sources.some((key) => scene[key] > 0) ? [] : ['source off']].join(', '),
  }
}

/** What the prompt knows besides settings and commands, by name. */
export const things: Readonly<Record<string, Thing>> = {
  lfo: {
    noun: 'LFO',
    example: "(lfo 'a :rate 2 :depth 40)",
    note: 'Set up an LFO, a to d. (lfo) lists them',
    all: once(() => channels.map(lfo)),
  },
  connect: { ...bay, use: connect },
  disconnect: { ...unplug, use: disconnect },
  channel: {
    noun: 'channel',
    example: "(channel 'drone :dry -12 :pan 30)",
    note: 'Set a channel of the mixer. (channel) lists them',
    all: once(() => [...mixerBuses.map(({ id, name, sources }) => channel(id, lispName(id), name, sources)),
      ...tapeReturns.map((id) => channel(id, id === 'TapeA' ? 'return-a' : 'return-b', id === 'TapeA' ? 'Echo' : 'Reverb')), channel('Master', 'master', 'Master')]),
  },
}
const thingNamed = (kind: string | undefined) => kind !== undefined && Object.hasOwn(things, kind) ? things[kind] : undefined

const bare = (name: string) => name.normalize('NFD').toLowerCase().replace(/[^a-z\d]/g, '')
const named = <T extends One>({ all }: { all: () => readonly T[] }, name: string) => bare(name) ? all().find((one) => [one.name, one.also].some((own) => bare(own) === bare(name))) : undefined
function find<T extends One>(kind: string, thing: { readonly noun: string; readonly example: string; readonly all: () => readonly T[] }, who: Value): T {
  const name = isName(who) ? who.text : typeof who === 'string' || typeof who === 'number' ? String(who) : ''
  if (!bare(name) || isKeyword(who)) throw Error(`Say which ${thing.noun} first: ${thing.example}`)
  const one = named(thing, name)
  const all = thing.all().map((each) => `'${each.name}`)
  if (!one) throw Error(`There is no ${thing.noun} ${name}. ${all.length > 5 ? `(${kind}) lists them.` : `There are ${and.format(all)}.`}`)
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
export function useThing(kind: string, args: readonly Value[], bench: Bench): Value {
  const thing = thingNamed(kind), [who, ...rest] = args
  if (!thing) throw new UnknownName(kind)
  if (thing.use) return thing.use(args, bench)
  if (who === undefined) {
    bench.list(thing.all().map((one) => ({ text: `(${kind} '${one.name})`, note: one.about(bench.scene()), fill: `(${kind} '${one.name} ` })))
    return thing.all().map(({ name }) => new Name(name))
  }
  const one = find(kind, thing, who)
  const [first, ...more] = rest
  const given = first !== undefined && isList(first) ? [...first, ...more] : rest
  if (given.length > 1) return change(thing, one, given, bench)
  if (rest.length) return partOf(thing, one, given[0]).read(bench)
  const all = everything(one, bench)
  bench.list([{ text: show(all), fill: callWith(kind, one, all), ...one.shown && { shown: one.shown } }])
  return all
}
/** All parts with their values, as one list. */
const everything = ({ parts }: One, from: Reads) => [...parts].flatMap(([word, part]): Value[] => [new Name(word), part.read(from)])
/** The call that sets these parts. */
const callWith = (kind: string, { name }: One, values: readonly Value[]) =>
  `(${kind} '${name} ${values.map((value) => isList(value) && value.length ? `'${sourceText(value)}` : sourceText(value)).join(' ')})`

/** What an answer shows, in the words of the prompt. */
export interface Wording {
  /** Such as "lfo a". */
  readonly name: string
  /** The call that makes it as it is now, with all its parts or with one. */
  call(scene: Settings, word?: string): string
}
/** What a part reads. It says itself which of its numbers are on and off. */
export const valueInPart = (key: Field, value: unknown) => typeof value === 'number' ? value : asValue(key, value)
const tag = (shown: Shown) => 'id' in shown ? `${shown.kind} ${shown.id}` : ''
const wordings = once(() => new Map(Object.entries(things).flatMap(([kind, thing]) => thing.all().flatMap((one) => {
  if (!one.shown) return []
  const call = (scene: Settings, word?: string) => {
    const from: Reads = { scene: () => scene, read: (key) => valueInPart(key, scene[key]) }
    const part = word && one.parts.get(word)
    return callWith(kind, one, part ? [new Name(word), part.read(from)] : everything(one, from))
  }
  return [[tag(one.shown), { name: `${kind} ${one.name}`, call }] as const]
}))))
export const wordingOf = (shown: Shown): Wording | undefined => wordings().get(tag(shown))
/** The one of a kind, such as lfo and a. Both come from a list someone wrote. */
export function shownThing(kind: string, name: string): Shown | undefined {
  const thing = thingNamed(kind)
  return thing && named(thing, name)?.shown
}
/** The settings an LFO moves, in a few words. */
export const movedByLfo = (id: Channel, scene: Settings) => moves(1 << channels.indexOf(id), scene, 4)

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
const none: readonly string[] = []
/** The caret among connections, in (connect) or in the list after :moves: the
 * setting it is at with the words after it, the other settings, what fits in
 * place of a setting, and a hint for that. */
function linkAt({ before, outer, typed }: Place, scene: Settings) {
  const start = outer.findIndex(({ quoted }) => quoted), deep = start < 0 ? 0 : outer.length - start
  const around = outer[start]?.before ?? before, call = callOf(around)
  if (!call) return
  if (!call.thing.use) {
    if (!deep || deep > 2 || !partAt(call)?.connects) return
    return { entry: deep > 1 ? before : none, others: deep > 1 ? outer.at(-1)?.before ?? none : before, ends: movable(), from: undefined, hint: '' }
  }
  const [kind, who = '', what, ...given] = around, from = named(bay, who), fits = kind === 'connect'
  const ends = fits ? movable() : movedBy(from?.bit ?? 31, scene)
  const hint = fits ? "a setting, or several as '(flow mist)" : ends.length ? `all, or ${some(ends.map((key) => `'${lispName(key)}`))}` : 'nothing is connected'
  if (what === undefined) return deep < 2 ? { entry: none, others: deep ? before : none, ends, from, hint: deep ? '' : hint } : undefined
  if (deep || !fits) return
  // (connect 'a 'flow 40 :min 2) is the entry (flow :amount 40 :min 2).
  const skipped = given[0]?.startsWith(':') ?? !!typed
  return { entry: [what, ':amount', ...skipped ? [''] : [], ...given], others: none, ends, from, hint }
}
/** The words that fit after a setting. */
function wordsAfter(name: string, bit?: number) {
  const key = fieldNamed(name)
  return key && isNumber(key) && assignable(key) ? linkWords(key, bit) : undefined
}

/** What can come next in the call of a thing, or in its list of connections.
 * Undefined where any value can stand. */
export function completeThing(place: Place, scene: Settings, space: string): Completion | undefined {
  const call = callOf(place.before)
  if (place.quoted || (call?.thing.use && call.who !== undefined)) return completeLink(place, scene, space)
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
  const link = linkAt(place, scene)
  if (!link) return
  const { entry: [name, ...given], others, ends } = link
  if (place.text || given.length % 2) return nothingNext
  if (name !== undefined) {
    const words = [...wordsAfter(name, link.from?.bit) ?? []].filter(([word]) => !given.includes(word))
    return completion(place, words.map(([text, [low, high]]) => ({ text, note: () => `${low} to ${high}` })), '', space)
  }
  const free = ends.map((key): Candidate => ({ text: lispName(key), note: () => valueWords(key, scene[key]), words: settingLabel(key) }))
  return completion(place, free.filter(({ text }) => !others.includes(text)), place.quoted || place.marked ? '' : "'", space)
}
/** What fits after a whole word in the call of a thing. */
export function hintThing(place: Place, scene: Settings): string {
  const { before, typed, text, marked, quoted } = place
  if (typed || text || marked) return ''
  const call = callOf(before)
  if (quoted || (call?.thing.use && call.who !== undefined)) return hintLink(place, scene)
  if (!call) return ''
  const { thing, who, one, parts, given } = call
  if (who === undefined) return some(thing.all().map(({ name }) => `'${name}`), 5)
  if (!given.length) return before.length > 2 ? '' : some([...parts.keys()])
  if (given.length % 2 && given.at(-1) === ':over') return 'seconds, up to 600'
  const part = partAt(call)
  return part ? `${one ? `${part.now(scene)} now, ` : ''}takes ${part.takes}` : ''
}
function hintLink(place: Place, scene: Settings): string {
  const link = linkAt(place, scene)
  if (!link) return ''
  const { entry: [name, ...given], from, hint } = link
  if (name === undefined) return hint
  const words = wordsAfter(name, from?.bit), word = given.at(-1) ?? '', key = fieldNamed(name)
  if (!given.length) return some([...words?.keys() ?? []], 5)
  const limits = given.length % 2 ? words?.get(word) ?? (word === ':amount' ? [-100, 100] : undefined) : undefined
  const now = from && word === ':amount' && key && isNumber(key) && isLinked(from.bit, scene, key) ? `${short(linkOf(from.bit, scene, key).amount)}% now, ` : ''
  return limits ? `${now}takes ${limits[0]} to ${limits[1]}` : ''
}
