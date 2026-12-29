import type { BindingHost } from '@waterfallsim/studio/controls/profiles'
import { isList, isName, Name, show, sourceText, type Value } from '@waterfallsim/studio/scene/lisp'
import { previousTitles } from '@waterfallsim/studio/scene/config'
import { sceneCatalog } from '@waterfallsim/studio/scene/scene-search'
import type { Tour, Cue } from '@waterfallsim/studio/scene/tours'
import { appCatalog, appDirectory, findApps, canEmbed, type AppId, type EmbeddedApp } from '@waterfallsim/studio/ui/app-directory'
import { isChoice } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { fieldNamed, isNumber, isToggle } from '@waterfallsim/studio/ui/lisp-names'
import type { Shown } from '@waterfallsim/studio/ui/lisp-shown'
import { shownThing } from '@waterfallsim/studio/ui/lisp-things'

export type Panel =
  | { kind: 'native'; id: EmbeddedApp; title: string }
  | { kind: 'control'; shown: Shown; title: string }
  | { kind: 'meter' | 'plot'; field: Field; title: string }
  | { kind: 'label'; title: string }
  | { kind: 'button'; title: string; action: string }
  | { kind: 'layout'; title: string; layout: string; children: Panel[] }

export const nameOf = (item?: Value) => isName(item) ? item.text : typeof item === 'string' ? item : ''
export const containers = ['row', 'column', 'tabs', 'grid', 'split-view']
export const components = [...containers, 'slider', 'select', 'toggle', 'meter', 'plot', 'button', 'label']
export const transport = ['play', 'tour', 'edit-tour', 'pause', 'resume', 'next', 'previous', 'seek', 'stop']
const quote = (value: Value) => [new Name('quote'), value]
const unquote = (v?: Value) => v && isList(v) && nameOf(v[0]) === 'quote' ? v[1] : v

/** Store layouts as data. Nothing in a button runs until a click.
 * Definitions are kept apart from variables, even when names coincide. */
export function studioSyntax(name: string, args: readonly Value[], library: Map<string, Value>, written: Set<string>, restoring = false) {
  const [first, second] = args
  if (components.includes(name)) return [new Name('embed'), quote([new Name(name), ...args])]
  if (name !== 'defapp' && name !== 'deftour') return
  if (!isName(first) || !/^[a-z][a-z0-9-]*$/.test(first.text) || !second || (name === 'defapp' && args.length !== 2))
    throw Error(`Use a name and a definition. Try (help "${name}").`)
  const app = name === 'defapp'
  const key = name + ' ' + first.text
  // A new app can claim a saved name. Keep the old source available to rename.
  if (app && !restoring && (Object.hasOwn(appDirectory, first.text) || (!library.has(key) && nativeApp(first.text, true))))
    throw Error('That name belongs to a built-in app.')
  // Keep a saved tour available to (source) even when a cue no longer
  // resolves. Playback and editing still check every cue before starting.
  let definition: Value = app ? second : args.slice(1)
  if (!app && !restoring) {
    const { cues } = compileTour(first.text, definition)
    // A short search can match a different scene in a later catalog.
    definition = args.slice(1).map((form, i) => isList(form)
      ? [new Name('cue'), cues[i]!.scene, ...form.slice(2)] : form)
  }
  library.set(key, definition)
  if (app && !restoring) makePanel(definition, id => customLayout(library, id))
  written.add(key)
  return quote(first)
}

// Saved layouts can keep a display title, but generated commands and
// embedded panels always use the exact ID to reach a native app.
export function customLayout(library: ReadonlyMap<string, Value>, id: string) {
  return Object.hasOwn(appDirectory, id) ? undefined : library.get(`defapp ${id}`)
}

export function librarySource(key: string, value: Value) {
  const args = key.startsWith('deftour ') && isList(value) ? value : [value]
  return sourceText([...key.split(' ').map(word => new Name(word)), ...args])
}

/** By the whole name, by whole words of it, or by any part. Whole words go
 * first, so "gate" does not stop at Agate. */
export function called<T>(all: readonly T[], title: (item: T) => string, wanted: string) {
  const name = wanted.trim().toLowerCase()
  const exact = all.find((item) => title(item).toLowerCase() === name)
  if (exact !== undefined) return [exact]
  const whole = all.filter((item) => ` ${title(item).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(` ${name} `))
  return whole.length ? whole : all.filter((item) => title(item).toLowerCase().includes(name))
}
const byTitle = new Map<string, AppId>(appCatalog.map(({ name, id }) => [name.toLowerCase(), id]))
export function nativeApp(name: string, exact = false) {
  const lower = name.trim().toLowerCase()
  if (Object.hasOwn(appDirectory, lower)) return lower as AppId
  const match = byTitle.get(lower)
  if (match || exact) return match
  const found = findApps(name).ids
  if (found.length !== 1) throw Error(`Choose one app with (apps ${show(name)}).`)
  return found[0]!
}

export function makePanel(root: Value, custom: (name: string) => Value | undefined): Panel {
  let count = 0
  function build(value: Value, depth: number): Panel {
    if (++count > 48 || depth > 10) throw Error('A panel can have 48 parts and 10 levels. Check for a circular embed.')
    const [head, ...args] = isList(value) ? value : [value]
    const op = nameOf(head), [first, second] = args
    const title = nameOf(unquote(first))
    if (op === 'embed' && args.length === 1 && title) {
      const own = custom(title.toLowerCase())
      if (own !== undefined) return { kind: 'layout', layout: 'column', children: [build(own, depth + 1)], title }
      const id = nativeApp(title)
      // Keep older saved layouts usable without mounting another draft or preview.
      if (id === 'timeline' || id === 'onair') {
        const name = appDirectory[id].title
        return { kind: 'button', title: 'Open ' + name, action: '(open ' + show(id) + ')' }
      }
      if (!id || !canEmbed(id)) throw Error(`Use (open ${show(title)}) for that app.`)
      return { kind: 'native', id, title: appDirectory[id].title }
    }
    if (containers.includes(op) && args.length && (op !== 'split-view' || args.length === 2))
      return { kind: 'layout', layout: op, title: op, children: args.map(item => build(item, depth + 1)) }
    if (op === 'label' && args.length === 1 && typeof first === 'string') return { kind: 'label', title }
    if (op === 'button' && args.length === 2 && title && second && isList(second) && second.length) {
      const action = nameOf(second[0]) === 'function' ? [new Name('funcall'), second] : second
      return { kind: 'button', title, action: sourceText(action) }
    }
    const field = fieldNamed(args.length ? title : op)
    if (field && args.length === 1 && (op === 'meter' || op === 'plot') && isNumber(field)) return { kind: op, title, field }
    if (field && (!args.length || (args.length === 1 && (op === 'slider' && isNumber(field) && !isToggle(field)
      || op === 'toggle' && isToggle(field) || op === 'select' && isChoice(field)))))
      return { kind: 'control', shown: { kind: 'setting', field }, title: title || op }
    const shown = args.length === 1 && title && shownThing(op, title)
    if (shown) return { kind: 'control', shown, title: op + ' ' + title }
    throw Error(`Unknown panel component ${show(value)}. Try (help "layouts").`)
  }
  return build(root, 0)
}

export type Playback = { action: string; tour?: Tour; seconds?: number }
export interface Clock {
  tour?: Tour | undefined
  owner?: object | undefined
  cue: number
  time: number
}
const earlierTitles = new Map([...previousTitles].map(([before, after]) => [before.toLowerCase(), after]))
export function scenesCalled(wanted: string) {
  const title = earlierTitles.get(wanted.trim().toLowerCase()) ?? wanted
  return called(sceneCatalog(), scene => scene.name, title)
}

export function compileTour(name: string, value: Value): Tour {
  if (!isList(value) || !value.length || value.length > 100) throw Error('Give a tour 1 to 100 cues.')
  const cues = value.map((form): Cue => {
    if (!isList(form) || nameOf(form[0]) !== 'cue' || typeof form[1] !== 'string' || form.length % 2)
      throw Error('Try (cue "Lamp Street" :hold 10).')
    const matches = scenesCalled(form[1])
    if (matches.length > 1) throw Error('More than one scene matches ' + form[1] + '. Try (scenes ' + show(form[1]) + ').')
    const scene = matches[0]?.name
    if (!scene) throw Error(`No scene called ${form[1]}.`)
    const cue: Cue = { scene, hold: 10, mode: 'Soft morph', out: 1, in: 1 }
    for (let i = 2; i < form.length; i += 2) {
      const key = nameOf(form[i]), arg = form[i + 1]!
      if (key === ':hold' && typeof arg === 'number' && arg >= 1 && arg <= 180) cue.hold = arg
      else if (key === ':transition' && [':fade', ':morph', ':cut'].includes(nameOf(arg))) {
        cue.mode = nameOf(arg) === ':fade' ? 'Fade' : nameOf(arg) === ':cut' ? 'Cut' : 'Soft morph'
        cue.in = cue.out = cue.mode === 'Cut' ? 0 : 1
      } else throw Error(`Check ${key} in (help "deftour"). Holds run from 1 to 180 seconds.`)
    }
    return cue
  })
  return { name, cues, loop: false }
}

export interface StudioHost {
  bindings: BindingHost
  render: (id: EmbeddedApp) => unknown
  clock: () => Clock
  tours: () => Tour[]
  playback: (request: Playback) => void
}
