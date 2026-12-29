import { shapes } from '@waterfallsim/studio/controls/bindings'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { sources } from '@waterfallsim/studio/scene/event-log'
import { once } from '@waterfallsim/studio/scene/once'
import { sceneCatalog } from '@waterfallsim/studio/scene/scene-search'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { appCatalog, canEmbed } from '@waterfallsim/studio/ui/app-directory'
import { choices, isChoice, settingLabel } from '@waterfallsim/studio/ui/catalog'
import { completion, nothingNext, type Candidate, type Completion } from '@waterfallsim/studio/ui/completion'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { bindingChoices } from '@waterfallsim/studio/ui/script-bindings'
import { operations } from '@waterfallsim/studio/ui/script-automation'
import { accepts, allFields, fieldNamed, isNumber, isToggle, valueWords } from '@waterfallsim/studio/ui/script-names'
import { things } from '@waterfallsim/studio/ui/script-things'
import type { AppView } from '@waterfallsim/studio/ui/scene-script'
import { examples, topics } from '@waterfallsim/studio/ui/script-help'

const limit = 8192
const open = '([{', close = ')]}'
interface Token {
  from: number
  to: number
  text: string
  kind: 'word' | 'punctuation' | 'string' | 'comment'
  unfinished?: boolean
}

/** The prompt often contains half a program. Pair delimiters without parsing,
 * evaluating, or adding any of the ghost text to the source. */
function scan(line: string) {
  const tokens: Token[] = []
  const partners = new Map<number, number>()
  const stack: { at: number; end: string; interpolation: boolean }[] = []
  let ending = '', invalid = false, template = false
  let i = 0
  while (i < line.length || template) {
    const from = i
    const char: string = template ? '`' : line[i++]!
    if (/\s/.test(char)) continue
    if (char === '/' && (line[i] === '/' || line[i] === '*')) {
      const block = line[i++] === '*'
      const end = block ? line.indexOf('*/', i) : line.indexOf('\n', i)
      i = end < 0 ? line.length : end + (block ? 2 : 0)
      if (end < 0) ending = block ? '*/' : stack.length ? '\n' : ''
      tokens.push({ from, to: i, text: '', kind: 'comment', unfinished: !block || end < 0 })
      continue
    }
    if (char === '"' || char === "'" || char === '`') {
      const continued = template
      template = false
      let escaped = false
      while (i < line.length && line[i] !== char && !(char === '`' && line.startsWith('${', i))) {
        if (line[i++] === '\\') {
          if (i === line.length) escaped = true
          else i++
        }
      }
      const unfinished = i === line.length
      const text = line.slice(from, i)
      if (unfinished) ending = (escaped ? '\\' : '') + char
      else i++
      tokens.push({ from, to: i, text, kind: continued || char === '`' ? 'comment' : 'string', unfinished })
      if (!unfinished && line[i - 1] === '$') {
        stack.push({ at: i, end: '}', interpolation: true })
        tokens.push({ from: i, to: ++i, text: '{', kind: 'punctuation' })
      }
      continue
    }
    if (/[\w$]/.test(char)) {
      while (i < line.length && /[\w$]/.test(line[i]!)) i++
      tokens.push({ from, to: i, text: line.slice(from, i), kind: 'word' })
      continue
    }
    if (open.includes(char)) stack.push({ at: from, end: close[open.indexOf(char)]!, interpolation: false })
    if (close.includes(char)) {
      const top = stack.pop()
      if (!top || top.end !== char) invalid = true
      else {
        partners.set(from, top.at).set(top.at, from)
        template = top.interpolation
      }
    }
    tokens.push({ from, to: i, text: char, kind: 'punctuation' })
  }
  // A mismatched pair needs an edit, even if there are other open calls.
  if (invalid) ending = ''
  else for (const { at, end, interpolation } of stack.reverse()) {
    const to = line.length + ending.length
    partners.set(at, to)
    ending += end + (interpolation ? '`' : '')
  }
  return { line, tokens, partners, ending }
}

let cached = scan('')
function read(line: string) {
  if (line.length > limit) return scan('')
  if (cached.line !== line) cached = scan(line)
  return cached
}

export const closers = (line: string) => read(line).ending

export function pairAt(line: string, caret: number): readonly number[] {
  if (caret < 0 || caret > line.length) return []
  const { partners } = read(line)
  // Between two delimiters prefer the pair outside the caret, then the left.
  const left = partners.get(caret - 1), right = partners.get(caret)
  if (left !== undefined && (left < caret || right === undefined || right > caret)) return [caret - 1, left]
  return right === undefined ? [] : [caret, right]
}

interface Frame {
  head: string
  args: string[]
  start: number
  locals: string[]
  object: boolean
  signature?: boolean
  parameters?: string[] | undefined
}

function placeAt(line: string, caret: number) {
  if (caret < 0 || caret > line.length || line.length > limit) return
  const stack: Frame[] = [{ head: '', args: [], start: 0, locals: [], object: false }]
  let previous = '', before = '', annotation = false
  let from = caret, to = caret, quote = '', closed = false
  for (const token of read(line).tokens) {
    if (token.from >= caret) break
    const { text, kind } = token
    const frame = stack.at(-1)!
    if (kind === 'comment') {
      if (caret < token.to || (caret === token.to && token.unfinished)) return
      if (!line.slice(frame.start, token.from).trim()) frame.start = token.to
      continue
    }
    if (kind === 'string' && (caret < token.to || (caret === token.to && token.unfinished))) {
      from = token.from + 1
      closed = !token.unfinished
      to = token.to - Number(closed)
      // A missing quote can otherwise turn the rest of a pasted program into
      // the token to replace. Keep the following arguments and statements.
      if (!closed) to = caret + line.slice(caret).split(/[,);\n]/, 1)[0]!.length
      quote = text[0]!
      break
    }
    if (kind === 'word') {
      if (caret <= token.to) {
        if (/^\d/.test(text)) return
        from = token.from
        to = token.to
        break
      }
      if (['let', 'const', 'function'].includes(previous)) frame.locals.push(text)
    }
    if (kind === 'punctuation') {
      if (text === ':') annotation = previous === ')' || before === 'const' || before === 'let' ||
        (!frame.object && (before === '(' || before === ','))
      if (open.includes(text)) {
        const object = text === '{'
        stack.push({
          head: text === '(' && before !== '.' ? previous : '',
          args: [], start: token.to, object, locals: object ? frame.parameters ?? [] : [],
          signature: text === '(' && (before === 'function' || previous === 'function'),
        })
        if (object) frame.parameters = undefined
      } else if (close.includes(text)) {
        if (stack.length === 1) return
        stack.pop()
        // A parameter is visible in the body, including an expression arrow.
        if (text === ')' && (frame.signature || /^\s*(?::\s*\w+(?:\[\])*\s*)?=>/.test(line.slice(token.to)))) {
          const args = [...frame.args, line.slice(frame.start, token.from)]
          stack.at(-1)!.parameters = args.flatMap(arg => arg.trim().match(/^[a-zA-Z_$][\w$]*/)?.[0] ?? [])
        }
      } else if (text === '>' && previous === '=' && !frame.parameters && /^[a-zA-Z_$][\w$]*$/.test(before)) {
        frame.parameters = [before]
      } else if (text === ',' || text === ';') {
        frame.parameters = undefined
        if (text === ',') frame.args.push(line.slice(frame.start, token.from).trim())
        frame.start = token.to
      }
    }
    before = previous
    previous = kind === 'string' ? text.slice(1) : text
  }
  const frame = stack.at(-1)!
  const arg = line.slice(frame.start, from - quote.length).trim()
  const parent = frame.object ? stack.at(-2)?.head : undefined
  return { from, to, typed: line.slice(from, caret), quote, closed, previous, before, arg, parent, annotation,
    head: frame.head, args: frame.args, locals: stack.flatMap(f => f.parameters ? [...f.locals, ...f.parameters] : f.locals) }
}
type Place = NonNullable<ReturnType<typeof placeAt>>

// Keep matching independent of changing values. In particular, a one-letter
// prefix must not format readings or mount menus for thousands of settings.
const maximum = 48
const fields = once(() => allFields().map(key => ({ key, lower: key.toLowerCase() })))
function matchingFields(typed: string, settings: Settings, kind = '') {
  const matches: Candidate[] = []
  const prefix = typed.toLowerCase()
  for (const { key, lower } of fields()) {
    if (!lower.startsWith(prefix)) continue
    if (kind === 'toggle' && !isToggle(key) || kind === 'select' && !isChoice(key)) continue
    if (['slider', 'meter', 'plot'].includes(kind) && (!isNumber(key) || (kind === 'slider' && isToggle(key)))) continue
    if ((kind === 'connect' || kind === 'disconnect') && (!isNumber(key) || !assignable(key))) continue
    matches.push({ text: key, note: () => `${settingLabel(key)} · ${valueWords(key, settings[key])}` })
    if (matches.length > maximum) break
  }
  return matches
}

const names = (words: readonly string[]): Candidate[] => words.map(text => ({ text }))
function suggest(place: Place, rows: readonly Candidate[], asString = false): Completion {
  const { typed, quote, closed, to, from } = place
  const delimiter = asString ? quote || '"' : ''
  const start = typed.toLowerCase()
  if (!rows.length || typed.length > 512) return nothingNext
  const matching = rows.filter(row => row.text.toLowerCase().startsWith(start))
  // If a prefix is too broad the omitted options may disagree with the first
  // page. Do not invent a longer common prefix.
  const broad = matching.length > maximum
  const entries = broad ? matching.slice(0, maximum) : rows
  const found = completion({ typed, from, to }, entries, quote ? '' : delimiter, closed ? '' : delimiter)
  const options = found.options.slice(0, maximum).map(option => {
    if (!asString) return option
    const content = delimiter === '"' ? JSON.stringify(option.text).slice(1, -1) :
      option.text.replace(/['\\]/g, '\\$&').replaceAll('\n', '\\n').replaceAll('\r', '\\r')
    return { ...option, insert: (quote ? '' : delimiter) + content + (closed ? '' : delimiter) }
  })
  const single = options.length === 1 ? options[0] : undefined
  let agreed = broad ? '' : found.agreed
  if (single && !found.loose) agreed = single.insert
  else if (to > from + typed.length || (asString && /['"\\]/.test(agreed.slice(quote ? 0 : 1)))) agreed = ''
  return { ...found, options, agreed }
}

const math = names(['PI', 'E', 'abs', 'ceil', 'floor', 'round', 'trunc', 'min', 'max', 'pow', 'sqrt', 'sign',
  'sin', 'cos', 'tan', 'atan2', 'log', 'exp'])
const array = names(['length', 'slice', 'at', 'includes', 'concat', 'reduce', 'map', 'filter', 'forEach', 'some', 'every', 'find'])
const keywords = names(['Math', 'console', 'const', 'let', 'function', 'return', 'if', 'else', 'for', 'of', 'while',
  'break', 'continue', 'true', 'false', 'null', 'undefined'])
const types = names(['string', 'number', 'boolean', 'void', 'null', 'undefined'])
const commands = once(() => Object.entries(examples).map(([text, example]) => ({ text, note: () => example })))
const scenes = once(() => sceneCatalog().map(({ name, description }) => ({ text: name, words: description, note: () => description })))
const literal = (value = '') => /^(['"]).*\1$/s.test(value) ? value.slice(1, -1) : ''
const fieldAt = ({ head, args }: Place): Field | undefined => head === 'set' ? fieldNamed(literal(args[0])) : fieldNamed(head)

function strings(place: Place, settings: Settings, app: AppView, own: readonly string[]): Candidate[] {
  const { head, args, typed, parent, previous, before } = place
  if (parent && operations.has(parent)) {
    if (previous !== ':') return names(Object.keys(operations.get(parent)!.inputSchema.properties))
    const spec = operations.get(parent)!.inputSchema.properties[before]
    return spec && 'enum' in spec && Array.isArray(spec.enum) ? names(spec.enum.filter(s => typeof s === 'string')) : []
  }
  if (parent === 'set') {
    if (previous === ':') {
      const key = fieldNamed(before)
      return key && isChoice(key) ? names(choices[key][1]) : []
    }
    return matchingFields(typed, settings)
  }
  if (parent === 'bindInput' && previous === ':') {
    if (before === 'shape') return names(shapes)
    if (before === 'mode') return names(['Hold', 'Adjust'])
    return []
  }
  if (place.arg) return []
  if (args.length === 0) {
    switch (head) {
      case 'help': return [...names(topics), ...matchingFields(typed, settings)]
      case 'forget': case 'source': return names(own)
      case 'describe': return [...names(own), ...commands(), ...matchingFields(typed, settings)]
      case 'get': case 'set': case 'slider': case 'meter': case 'plot': case 'toggle': case 'select':
        return matchingFields(typed, settings, head)
      case 'scene': return scenes()
      case 'events': return names(sources)
      case 'tour': case 'play': case 'editTour': return names(app.tours?.().map(t => t.name) ?? [])
      case 'open': case 'close': case 'embed': case 'describeApp':
        return appCatalog
          .filter(({ id }) => (head !== 'embed' || canEmbed(id)) && (head !== 'close' || app.openApps?.has(id)))
          .map(({ id, name, group }) => ({ text: name, words: id, note: () => group }))
    }
  }
  if (app.bindings && (args.length === 0 && ['bindings', 'bindInput', 'unbindInput', 'bindingPreview', 'showBinding', 'moveBindings'].includes(head)
    || args.length === 1 && ['bindInput', 'unbindInput', 'moveBindings'].includes(head))) {
    return bindingChoices(head, args.map(arg => literal(arg)), app.bindings, settings, typed)
  }
  const thing = Object.hasOwn(things, head) ? things[head] : undefined
  if (thing) {
    if (!args.length) return thing.all().map(one => ({ text: one.name, words: one.also, note: () => one.about(settings) }))
    if (thing.use) return args.length === 1 ? matchingFields(typed, settings, head) : []
    const who = literal(args[0]).toLowerCase()
    const one = thing.all().find(item => item.name.toLowerCase() === who)
    if (!one) return []
    if (args.length % 2) return [...one.parts].map(([text, part]) => ({ text, note: () => part.now(settings) }))
    return names(one.parts.get(literal(args.at(-1)))?.texts ?? [])
  }
  const key = fieldAt(place)
  return key && isChoice(key) && args.length === Number(head === 'set') ? names(choices[key][1]) : []
}

export function scriptCompletion(line: string, caret: number, settings: Settings, app: AppView, own: readonly string[]): Completion {
  const place = placeAt(line, caret)
  if (!place) return nothingNext
  const { typed, quote, previous, before, parent, arg, locals } = place
  if (quote) return suggest(place, strings(place, settings, app, own), true)
  if (previous === '.') {
    if (before === 'Math') return suggest(place, math)
    if (before === 'console') return suggest(place, names(['log']))
    if (before === ']') return suggest(place, array)
    return nothingNext
  }
  if (parent && !arg) {
    const operation = operations.get(parent)
    if (operation) return suggest(place, names(Object.keys(operation.inputSchema.properties)))
    if (parent === 'set') return suggest(place, matchingFields(typed, settings))
    if (parent === 'bindInput') return suggest(place, names(['amount', 'shape', 'attack', 'release', 'mode']))
    if (parent === 'gamepads') return suggest(place, names(['enabled', 'deadZone']))
    if (parent === 'bindingPreview') return suggest(place, names(['holdMs', 'releaseMs']))
  }
  if (previous === ':' && place.annotation) return suggest(place, types)
  if (!typed) return place.head && !arg ? suggest(place, strings(place, settings, app, own), true) : nothingNext
  if (['let', 'const', 'function'].includes(previous)) return nothingNext
  const declared = [...new Set([...locals, ...own])].map(text => ({ text, note: () => 'yours' }))
  const candidates = [...declared, ...commands(), ...keywords, ...matchingFields(typed, settings)]
  const seen = new Set<string>()
  return suggest(place, candidates.filter(({ text }) => {
    if (seen.has(text)) return false
    seen.add(text)
    return true
  }))
}

export function scriptHint(line: string, settings: Settings): string {
  const place = placeAt(line, line.length)
  if (!place || place.quote || place.typed || place.arg || !place.head) return ''
  const { head, args } = place
  const key = fieldAt(place)
  if (key) {
    const position = args.length - Number(head === 'set')
    if (position === 0) return `${valueWords(key, settings[key])} now, takes ${accepts(key)}`
    if (position === 1 && isNumber(key) && !isToggle(key)) return 'glide in seconds, 0 to 600'
    return ''
  }
  if (args.length && args.length % 2 === 0 && Object.hasOwn(things, head)) {
    const one = things[head]!.all().find(item => item.name.toLowerCase() === literal(args[0]).toLowerCase())
    const part = one?.parts.get(literal(args.at(-1)))
    if (part) return `${part.now(settings)} now, takes ${part.takes}`
  }
  return Object.hasOwn(examples, head) ? examples[head]! : ''
}
