import { focusWindow } from '@waterfallsim/studio/ui/events'
import { explain, spotlight } from '@waterfallsim/studio/ui/setting-spotlight'
import type { ModulationDestination } from '@waterfallsim/studio/ui/modulation-destination'
import type { MixSourceRow } from '@waterfallsim/studio/ui/mix-source'
import type { OctopusStudio } from '@waterfallsim/studio/ui/octopus'

import type { LitElement } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { definitions } from '@waterfallsim/studio/ui/apps'
import type { Field } from '@waterfallsim/studio/ui/fields'
import type { InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
import { instrumentEntry } from '@waterfallsim/studio/ui/instrument-entry'
import { revealSetting, type Landing } from '@waterfallsim/studio/ui/reveal'
import { settingEntry, takenOver } from '@waterfallsim/studio/ui/setting-entry'
import { studiosReady } from '@waterfallsim/studio/ui/studio-loader'

/** A face with pages or a custom control may position its own keyboard
 * focus. Returning false leaves the ordinary native controls searchable. */
interface Editor extends LitElement {
  reveal?(field: Field): Promise<Landing>
}

/** Open a setting in the element the registry actually mounted. A slower
 * download or page switch must never reclaim focus from a later jump. */
export async function revealInstrument(
  view: LitElement, id: InstrumentId, field: Field, readScene: () => Settings, current: () => boolean,
): Promise<Landing | undefined> {
  const here = () => current() && view.isConnected && studiosReady()
  await view.updateComplete
  if (!here()) return
  const { element, revealFocus } = definitions[id]
  const editor = view.shadowRoot?.querySelector<Editor>(element)
  // A custom face can recognize an alias before the usual gate lookup.
  if (!revealFocus && editor?.reveal) {
    const found = await editor.reveal(field)
    if (!here()) return
    if (found) return found
  }
  // The active A/B side can change while a window is loading.
  const scene = readScene()
  const { focus, hint } = (takenOver(field, scene) ? settingEntry : instrumentEntry)(field, scene)
  // The river radio is intentionally unchecked on Direct feed.
  const option = focus === 'riverEnabled' ? 'River channel' : undefined
  const found = revealFocus && editor?.reveal ? await editor.reveal(focus) : await revealSetting(view, focus, option)
  if (here()) return found && (hint ?? found)
}

// Public jump targets for embedded Studio instruments and rack faces.
// The owner supplies a liveness check because each update can replace a view.
type Current = () => boolean
type Ready = HTMLElement & { updateComplete?: Promise<boolean> }

const editable =
  'input:not([type=hidden]),select,button,summary,[role=slider][tabindex],[role=combobox],[role=button][tabindex],face-picker'

/** Aim at the actual keyboard target. The ring surrounds the visible label
 * on rotary controls whose native input is transparent. */
export async function landOn(item: Element | null | undefined, current: Current, note?: string) {
  if (!item) return false
  await (item as Ready).updateComplete
  if (!item.isConnected || !current()) return false
  const root = item.shadowRoot ?? item
  // Embedded controls can implement focus() to select the keyboard part of their face.
  const directsFocus = item instanceof HTMLElement && item.focus !== HTMLElement.prototype.focus
  let handle =
    item.matches(editable) || directsFocus
      ? item
      : (root.querySelector('input[type=range], [aria-pressed=true], [aria-checked=true]') ??
        root.querySelector(editable))
  await (handle as Ready | null)?.updateComplete
  // A menu keeps its button to itself: a face-picker, or a dropdown or rotary
  // switch that is the only control here.
  if (!handle || handle.matches('face-picker')) {
    const menus = handle ? [handle] : [...root.querySelectorAll<Ready>('*')].filter(el => el.shadowRoot)
    handle = null
    for (const menu of menus) {
      await (menu as Ready).updateComplete
      handle ??= menu.shadowRoot?.querySelector('[role=combobox]') ?? null
    }
  }
  if (!handle?.isConnected || !item.isConnected || !current()) return false
  const box = item.closest('label') ?? item
  box.scrollIntoView({
    block: 'center',
    inline: 'nearest',
    behavior: 'instant',
  })
  if (handle instanceof HTMLElement && !handle.matches(':disabled,[disabled]')) focusWindow(handle)
  else if (handle instanceof SVGElement) handle.focus?.({ preventScroll: true })
  spotlight(box)
  if (note) explain(note)
  return true
}

// Several device banks draw their own instrument face. Only descend the
// mounted face, never the titlebar's preset pictures or a neighbouring rack.
async function faceRoots(face: Element, current: Current): Promise<ParentNode[]> {
  const roots: ParentNode[] = [face]
  for (const root of roots) {
    for (const el of root.querySelectorAll<Ready>('*')) {
      if (!el.shadowRoot || el.matches('rack-device,program-bar,face-picker,[role=combobox]')) continue
      await el.updateComplete
      if (!current()) return []
      roots.push(el.shadowRoot)
    }
  }
  return roots
}

/** Power and preset selection belong to the rack, outside its device face. */
export async function revealRackHeader(row: LitElement, key: string, current: Current) {
  if (key === 'power') return landOn(row.shadowRoot?.querySelector('button.power'), current)
  if (key === 'preset') {
    const programs = row.shadowRoot?.querySelector<LitElement>('program-bar')
    await programs?.updateComplete
    const choices = programs?.renderRoot.querySelector('face-picker, .choice[aria-pressed=true]')
    if (choices) return landOn(choices, current)
  }
  return false
}

type Sequencer = LitElement & { inspectLane(i: number, step?: number): Promise<void> }
/** Reveal the actual sequencer cell, without switching the running step. */
export async function revealSequencer(px: Sequencer | null, key: string, current: Current) {
  if (px && (key.startsWith('lane') || ['automation', 'sync', 'division'].includes(key))) {
    await px.updateComplete
    if (!current()) return false
    const lane = /^lane([AB])-(.+)$/.exec(key)
    const root = px.renderRoot
    if (!lane) {
      const item =
        key === 'automation' ? '.clock button.run' : key === 'sync' ? '.clock button[title]' : 'beat-strip'
      return landOn(root.querySelector(item), current)
    }
    const index = lane[1] === 'B' ? 1 : 0
    const field = lane[2]!
    const step = field.startsWith('step') ? Number(field.slice(4)) - 1 : undefined
    await px.inspectLane(index, step)
    if (!current()) return false
    const part: Record<string, string> = {
      target: '.map',
      muted: '.mute',
      layered: '.layer input',
      glide: '.glide panel-dial',
    }
    if (part[field]) return landOn(root.querySelectorAll('.lane')[index]?.querySelector(part[field]), current)
    const position = field === 'length' ? 0 : field === 'low' ? 1 : field === 'high' ? 2 : 4
    return landOn(root.querySelectorAll('.tools .fields panel-dial')[position], current)
  }
  return false
}

/** Look up a device parameter by its exact marker or accessible name in
 * this mounted face. The consumer never needs a reference to its internals. */
export async function revealMarkedControl(row: Element, localKey: string, name: string, current: Current) {
  const roots = await faceRoots(row, current)
  const find = (selector: string) => roots.map(root => root.querySelector(selector)).find(Boolean)
  const id = CSS.escape(localKey)
  const item = find(
    `[data-control="${id}"], [data-setting="${id}"], [data-field="${id}"], [data-key="${id}"]:not([data-control])`,
  )
  if (item) {
    // A face with alternate pages can make the parameter visible without changing its value.
    item.dispatchEvent(new CustomEvent('reveal-control', { bubbles: true, composed: true }))
    return landOn(item, current)
  }
  const addressed = find(`[aria-label="${CSS.escape(name)}"], [aria-description="${CSS.escape(name)}"]`)
  if (addressed) return landOn(addressed, current)
  for (const root of roots) {
    const custom = Array.from(root.querySelectorAll<HTMLElement & { label?: string }>('*')).find(
      el => el.localName.includes('-') && el.label === name,
    )
    if (custom) return landOn(custom, current)
  }
  return false
}

/** The patch line for a specific channel and destination. */
export async function revealPatch(view: LitElement, lane: string, field: string, current: Current) {
  const patch = view.shadowRoot?.querySelector('lfo-rack')?.shadowRoot?.querySelector('lfo-patch')
  const target = patch?.shadowRoot?.querySelector(
    `[data-lane="${CSS.escape(lane)}"][data-target="${CSS.escape(field)}"]`,
  )
  return landOn(target, current)
}

/** The matrix can move to a different row when a destination is removed. */
export function revealInputTarget(view: LitElement | undefined, target: string, current: Current) {
  const matrix = view?.renderRoot.querySelector('input-targets')
  return landOn(matrix?.shadowRoot?.querySelector('[data-edit="' + CSS.escape(target) + '"]'), current)
}

/** Route inspection must never click an arm, add a source, or turn a mix
 * into a manual assignment. The same destination can have both layouts. */
export async function revealOctopus(
  view: LitElement,
  key: string,
  current: Current,
  { source, lane, arm }: { source: boolean; lane?: string | undefined; arm: number },
) {
  const panel = view.renderRoot.querySelector<OctopusStudio>('octopus-studio')
  await panel?.updateComplete
  if (!panel || !current()) return false
  await panel.inspectRouting(!source)
  if (!current()) return false
  const root = panel.renderRoot
  if (key === 'source') return landOn(root.querySelector('button.change'), current)
  const mix = root.querySelector<LitElement>('octopus-mix')
  await mix?.updateComplete
  if (key === 'octopusInput') {
    if (mix)
      return landOn(
        mix.renderRoot.querySelector('signal-mixer')?.shadowRoot?.querySelector('.result .rail > button'),
        current,
        'The signal mix is driving this input.',
      )
    return landOn(
      root.querySelector('button.change'),
      current,
      'Select Octopus input to use the manual dial.',
    )
  }
  if (source) {
    const mixer = mix?.renderRoot.querySelector<LitElement>('signal-mixer')
    await mixer?.updateComplete
    if (!mixer || !current()) return false
    const bank = mixer.renderRoot
    if (key === 'mode') return landOn(bank.querySelector('.modes [aria-pressed=true]'), current)
    if (key === 'bypass') return landOn(bank.querySelector('.result .rail > button'), current)
    if (!lane) return false
    const track = bank.querySelectorAll<MixSourceRow>('mix-source')['ABC'.indexOf(lane)]
    if (!track) return landOn(bank.querySelector('button.add'), current)
    await track.updateComplete
    if (!current()) return false
    const target: Record<string, string> = {
      lane: '.name',
      mute: '[title=Mute]',
      solo: '[title=Solo]',
      weight: '.weight input[type=range]',
      manual: '.shape [aria-description="Level (%)"]',
      attack: '.shape [aria-description="Attack (ms)"]',
      release: '.shape [aria-description="Release (ms)"]',
    }
    const selector = target[key]
    if (!selector) return false
    if (selector.startsWith('.shape')) await track.showShape()
    return landOn(track.renderRoot.querySelector(selector), current)
  }
  if (arm < 0 || !Number.isInteger(arm)) return false
  const part = mix
    ? mix.renderRoot.querySelectorAll<LitElement>('modulation-destination')[arm]
    : root.querySelectorAll<LitElement>('macro-assignment')[arm]
  if (!part)
    return landOn(mix?.renderRoot.querySelector('button.add') ?? root.querySelectorAll('.port')[arm], current)
  await part.updateComplete
  if (!current()) return false
  const box = part.renderRoot
  const details = box.querySelector('details')
  if (details) details.open = true
  if (key === 'destination') {
    const head = box.querySelector('summary') ?? box.querySelector('.ends input')
    return landOn(head, current, 'Choose a replacement destination in Explorer.')
  }
  if (key === 'scale') return landOn(box.querySelector('select'), current)
  if (key === 'curve' && mix) {
    await (part as ModulationDestination).showCurve()
    return landOn(box.querySelector('.amount input'), current)
  }
  const fields = box.querySelectorAll('input')
  return landOn(
    fields[key === 'low' ? 0 : key === 'high' ? 1 : key === 'curve' ? 2 : fields.length - 1],
    current,
  )
}
