import type { BindingHost } from '@waterfallsim/studio/controls/profiles'
import type { simulatorCommands } from '@waterfallsim/studio/automation/tools'
import { Part, ScriptFunction } from '@waterfallsim/studio/scene/waterfall-script'
import { previousTitles } from '@waterfallsim/studio/scene/config'
import { sceneCatalog } from '@waterfallsim/studio/scene/scene-search'
import type { Tour } from '@waterfallsim/studio/scene/tours'
import { appCatalog, appDirectory, findApps, canEmbed, type AppId, type EmbeddedApp } from '@waterfallsim/studio/ui/app-directory'
import { isChoice } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { fieldNamed, isNonNumeric, isToggle } from '@waterfallsim/studio/ui/script-names'
import type { Shown } from '@waterfallsim/studio/ui/script-shown'

export type Panel =
  | { kind: 'native'; id: EmbeddedApp; title: string }
  | { kind: 'control'; shown: Shown; title: string }
  | { kind: 'meter' | 'plot'; field: Field; title: string }
  | { kind: 'label'; title: string }
  | { kind: 'launch'; title: string; id: AppId }
  | { kind: 'button'; title: string; action: ScriptFunction }
  | { kind: 'layout'; title: string; layout: string; children: Panel[] }

export const containers = ['row', 'column', 'tabs', 'grid', 'split-view']
export const components = [...containers, 'slider', 'select', 'toggle', 'meter', 'plot', 'button', 'label']
export const transport = ['play', 'tour', 'edit-tour', 'pause', 'resume', 'next', 'previous', 'seek', 'stop']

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
  if (found.length !== 1) throw Error(`Choose one app with apps(${JSON.stringify(name)}).`)
  return found[0]!
}

export function makePanel(root: Part, canSelect: (key: Field) => boolean = isChoice): Panel {
  let count = 0
  function build(value: Part, depth: number): Panel {
    if (++count > 48 || depth > 10) throw Error('A panel can have 48 parts and 10 levels.')
    const { kind, args } = value
    const [first, second] = args
    if (containers.includes(kind) && args.length && (kind !== 'split-view' || args.length === 2)) {
      const children = args.map(item => {
        if (!(item instanceof Part)) throw Error('Use a control such as slider("flow") in a layout.')
        return build(item, depth + 1)
      })
      return { kind: 'layout', layout: kind, title: kind, children }
    }
    if (typeof first !== 'string' || !first.trim()) throw Error(`${kind} needs a name.`)
    const title = first
    if (kind === 'button' && args.length === 2 && second instanceof ScriptFunction)
      return { kind, title, action: second }
    if (kind === 'button') throw Error('Pass a function to button(), for example button("Surge", () => flow(17)).')
    if (args.length !== 1) throw Error(`${kind} takes one name.`)
    if (kind === 'label') return { kind, title }
    if (kind === 'embed') {
      const id = nativeApp(title)
      if (id === 'timeline' || id === 'onair') return { kind: 'launch', title: 'Open ' + appDirectory[id].title, id }
      if (!id || !canEmbed(id)) throw Error(`Use open(${JSON.stringify(title)}) for that app.`)
      return { kind: 'native', id, title: appDirectory[id].title }
    }
    const field = fieldNamed(title)
    if (field && (kind === 'meter' || kind === 'plot') && !isNonNumeric(field)) return { kind, title, field }
    if (field && (kind === 'slider' && !isNonNumeric(field) && !isToggle(field)
      || kind === 'toggle' && isToggle(field) || kind === 'select' && canSelect(field)))
      return { kind: 'control', shown: { kind: 'setting', field }, title }
    throw Error(`Check ${kind}(${JSON.stringify(title)}) with help("layouts").`)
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

export interface StudioHost {
  /** Present when the terminal is connected to a running simulator. */
  automation?: ReturnType<typeof simulatorCommands>
  session: import('@waterfallsim/studio/ui/script-terminals').ScriptSession
  bindings: BindingHost
  render: (id: EmbeddedApp) => unknown
  clock: () => Clock
  tours: () => Tour[]
  playback: (request: Playback) => void
}
