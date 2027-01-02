// A rack slot owns its modulation cables independently of its preset. Re-read
// the slot at gesture time so a menu left open cannot undo a later connection.
import { sidechainRows } from '@waterfallmusic/sdk/audio-routing'
import { stripHeading, stripTitles } from '@waterfallmusic/sdk/channel-title'
import {
  destinations,
  devices,
  feedbackTargets,
  rhythms,
  sources,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import { deviceDefaults } from '@waterfallmusic/sdk/constellation/parameters'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import type { SongControl, SongValue } from '@waterfallmusic/sdk/explorer-controls'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'
import { html } from 'lit'

/** Check an occupied socket and the receiver's current mode, including
 * dormant assignments to a processor that is off. */
function unavailable(rack: Rack, id: string) {
  const blocked = feedbackTargets(rack, id)
  const occupied = new Set<string>()
  for (const [owner, slot] of Object.entries(rack)) {
    if (owner === id) continue
    for (const name of slot?.destinations ?? []) if (name) occupied.add(name)
  }
  const patches = new Map<string, Record<string, number>>()
  return (name: string) => {
    if (occupied.has(name)) return 'Already assigned'
    const target = destinations.get(name)
    if (!target) return 'Unknown destination'
    if (blocked.has(target.id)) return 'Would create a feedback loop'
    const spec = devices[target.id]!
    if (!spec.active) return false
    let patch = patches.get(target.id)
    if (!patch) {
      patch = rack[target.id]?.patch ?? deviceDefaults(spec)
      patches.set(target.id, patch)
    }
    return spec.active(target.dial.key, patch) ? false : 'Inactive in the current mode'
  }
}

const targetName = (value: SongValue) => destinations.get(String(value))?.name ?? 'Unassigned'

function menu(
  label: string,
  value: string,
  text: string,
  rows: () => DropRow[],
  choose: (value: string) => void,
) {
  return html`<label><span>${label}</span>
    <music-dropdown .label=${label} .rows=${rows} .value=${value} .text=${text}
      @drop-choose=${(event: CustomEvent<string>) => choose(event.detail)}></music-dropdown></label>`
}

export function rackControls(
  project: MusicProject,
  id: string,
  slot: Slot,
  resolve: () => unknown,
  copy?: string,
): SongControl[] {
  const spec = devices[id]!
  const result: SongControl[] = []
  const edit = (change: (now: Slot, rack: Rack) => Partial<Slot> | undefined) => {
    if (!resolve()) return
    const rack = project.constellation
    const update = <T extends Slot>(now: T) => {
      const patch = change(now, rack)
      if (!patch) return now
      const next = { ...now, ...patch }
      if (patch.rhythm === 0) delete next.rhythm
      return next
    }
    if (copy) {
      project.editCopy(copy, current =>
        'module' in current && current.module === id ? update(current) : current,
      )
      return
    }
    const now = rack[id]
    if (!now) return
    const next = update(now)
    if (next !== now) project.setConstellation({ ...rack, [id]: next })
  }
  if (spec.sense && slot.source) {
    const label = 'Input strip'
    const titles = stripTitles(project)
    const rows = sources.map(id => ({
      id,
      label: stripHeading(project, id, titles.get(id)),
    }))
    const format = (v: SongValue) => rows.find(row => row.id === v)?.label ?? String(v)
    const restore = (v: SongValue) => {
      const source = sources.find(id => v === id)
      if (source) edit(() => ({ source }))
    }
    result.push({
      key: 'input-strip',
      label,
      value: slot.source,
      initial: 'Wf33',
      format,
      restore,
      choices: rows.map(row => row.label),
      hint: 'The audio strip this device listens to.',
      view: () => menu(label, slot.source!, format(slot.source!), () => rows, restore),
    })
  }
  if (spec.sidechain && slot.strip) {
    const { strip } = slot
    const rows = () => sidechainRows(project, strip)
    const format = (v: SongValue) => rows().find(row => row.id === v)?.label ?? 'Self'
    const restore = (v: SongValue) => {
      const row = rows().find(row => row.id === v)
      if (resolve() && row && !row.blocked) project.listenWith(copy ?? id, v ? (v as Bus) : undefined)
    }
    const value = slot.sidechain ?? ''
    result.push({
      key: 'sidechain',
      label: 'Sidechain',
      value,
      initial: '',
      format,
      restore,
      choices: rows().map(row => row.label),
      hint: 'The audio strip this device listens to. Self is the strip it is on.',
      view: () => menu('Sidechain', value, format(value), rows, restore),
    })
  }
  const rhythm = slot.rhythm ?? 0
  const choose = (v: SongValue) => {
    const index = Number(v)
    if (rhythms[index]) edit(() => ({ rhythm: index }))
  }
  const beat = (v: SongValue) => rhythms[Number(v)]?.name ?? 'Continuous'
  const rows = () => rhythms.map(({ name }, index) => ({ id: String(index), label: name }))
  result.push({
    key: 'slot-rhythm',
    label: 'Rhythm',
    value: rhythm,
    initial: 0,
    format: beat,
    restore: choose,
    choices: rhythms.map(r => r.name),
    hint: 'A repeating level pattern for this slot. Continuous keeps its full level.',
    view: () => menu('Rhythm', String(rhythm), beat(rhythm), rows, choose),
  })
  if (!spec.modulate) return result

  // Hundreds of destinations can be available. A closed menu shows only
  // its current destination. Build the list on opening, once for this rack.
  let list: DropRow[] | undefined
  let listed: Rack | undefined
  const targets = () => {
    const rack = project.constellation
    if (list && listed === rack) return list
    const blocked = unavailable(rack, id)
    listed = rack
    list = [
      { id: '', label: 'Unassigned' },
      ...Array.from(destinations, ([key, target]) => ({
        id: key,
        label: target.name,
        blocked: blocked(key),
      })),
    ]
    return list
  }
  slot.destinations?.forEach((value, index) => {
    const label = 'Output ' + (index + 1)
    const key = 'output-' + (index + 1)
    const restore = (target: SongValue) => {
      if (typeof target !== 'string') return
      edit((now, rack) => {
        if (!now.destinations || (target && unavailable(rack, id)(target))) return
        const next = now.destinations.map(name => (name === target ? '' : name))
        next[index] = target
        return { destinations: next }
      })
    }
    result.push({
      key,
      label,
      value,
      initial: '',
      format: targetName,
      restore,
      choices: [targetName(value)],
      hint: 'Choose the control this modulation output moves. Unassigned disconnects it.',
      view: () => menu(label, value, targetName(value), targets, restore),
    })
  })
  return result
}
