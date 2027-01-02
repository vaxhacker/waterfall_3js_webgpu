import { shapes } from '@waterfallsim/studio/controls/bindings'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { sources } from '@waterfallsim/studio/scene/event-log'
import { once } from '@waterfallsim/studio/scene/once'
import { sceneCatalog } from '@waterfallsim/studio/scene/scene-search'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { appCatalog, canEmbed } from '@waterfallsim/studio/ui/app-directory'
import { choices, isChoice, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Candidate, Completion } from '@waterfallsim/studio/ui/completion'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { bindingChoices } from '@waterfallsim/studio/ui/script-bindings'
import { operations } from '@waterfallsim/studio/ui/script-automation'
import { accepts, allFields, fieldNamed, isNonNumeric, isToggle, valueWords } from '@waterfallsim/studio/ui/script-names'
import { things } from '@waterfallsim/studio/ui/script-things'
import type { AppView } from '@waterfallsim/studio/ui/scene-script'
import { examples, topics } from '@waterfallsim/studio/ui/script-help'
import { completeScript, maximum, names, placeAt, type Place } from '@waterfallsim/studio/ui/script-syntax'
export { closers, pairAt } from '@waterfallsim/studio/ui/script-syntax'

const fields = once(() => allFields().map(key => ({ key, lower: key.toLowerCase() })))
function matchingFields(typed: string, settings: Settings, kind = '') {
  const matches: Candidate[] = []
  const prefix = typed.toLowerCase()
  for (const { key, lower } of fields()) {
    if (!lower.startsWith(prefix)) continue
    if (kind === 'toggle' && !isToggle(key) || kind === 'select' && !isChoice(key)) continue
    if (['slider', 'meter', 'plot'].includes(kind) && (isNonNumeric(key) || (kind === 'slider' && isToggle(key)))) continue
    if ((kind === 'connect' || kind === 'disconnect') && (isNonNumeric(key) || !assignable(key))) continue
    matches.push({ text: key, note: () => `${settingLabel(key)} · ${valueWords(key, settings[key])}` })
    if (matches.length > maximum) break
  }
  return matches
}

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
  return completeScript(line, caret, own, {
    commands: commands(),
    fields: typed => matchingFields(typed, settings),
    strings: place => strings(place, settings, app, own),
    keys(parent, typed) {
      const operation = operations.get(parent)
      if (operation) return names(Object.keys(operation.inputSchema.properties))
      if (parent === 'set') return matchingFields(typed, settings)
      if (parent === 'bindInput') return names(['amount', 'shape', 'attack', 'release', 'mode'])
      if (parent === 'gamepads') return names(['enabled', 'deadZone'])
      if (parent === 'bindingPreview') return names(['holdMs', 'releaseMs'])
      return undefined
    },
  })
}

export function scriptHint(line: string, settings: Settings): string {
  const place = placeAt(line, line.length)
  if (!place || place.quote || place.typed || place.arg || !place.head) return ''
  const { head, args } = place
  const key = fieldAt(place)
  if (key) {
    const position = args.length - Number(head === 'set')
    if (position === 0) return `${valueWords(key, settings[key])} now, takes ${accepts(key)}`
    if (position === 1 && !isNonNumeric(key) && !isToggle(key)) return 'glide in seconds, 0 to 600'
    return ''
  }
  if (args.length && args.length % 2 === 0 && Object.hasOwn(things, head)) {
    const one = things[head]!.all().find(item => item.name.toLowerCase() === literal(args[0]).toLowerCase())
    const part = one?.parts.get(literal(args.at(-1)))
    if (part) return `${part.now(settings)} now, takes ${part.takes}`
  }
  return Object.hasOwn(examples, head) ? examples[head]! : ''
}
