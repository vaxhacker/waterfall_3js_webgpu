import { command, type AppCommand } from '@waterfallsim/sdk/automation'
import { byte, channel, integer, pageOf, paging, read, text } from '@waterfallmusic/sdk/automation-input'
import { kitTitles, padLabel, pads } from '@waterfallmusic/sdk/devices/legowelt-pads'
import {
  cutBounds,
  cuts,
  fieldFor,
  moveCut,
  padDials,
  padNote,
  padsFor,
  padSettings,
} from '@waterfallmusic/sdk/devices/pad-voice'
import { padEdit, sampleBounds } from '@waterfallmusic/sdk/devices/sample-edits'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { trackDevices } from '@waterfallmusic/sdk/track-devices'

const uid = { ...text, description: 'Instance uid from devices. Required for repeated devices.' }
const pad = integer(1, 16, 'Pad number, starting at one.')
const drumFields = padDials.flatMap(d => (d.key.startsWith('p0.') ? [fieldFor(d.key.slice(3))] : []))
const cutIndex = (field: string) => Number(/^cut(\d+)$/.exec(field)?.[1] ?? 0)

// Use the panel's effective settings. An older patch can contain crossed trim
// points or cuts, and evenly spaced markers have a stored value of zero.
function drumControls(patch: Patch, index: number) {
  const p = padSettings(patch, index)
  const edges = cuts(p)
  const fields = [
    { field: 'note', label: 'Incoming note', value: padNote(patch, index), min: 0, max: 127, step: 1 },
  ]
  for (const dial of drumFields) {
    const field = dial.key
    const marker = cutIndex(field)
    const bounds = marker ? cutBounds(edges, marker) : { ...sampleBounds(p, field, dial), value: p[field]! }
    if (bounds) fields.push({ field, label: dial.label, step: dial.step, ...bounds })
  }
  return { p, fields }
}

export function drumCommands(project: MusicProject): AppCommand[] {
  const { sequence } = project
  function instance(n: number, key: string, uid: unknown) {
    const matches = trackDevices(project, n).filter(
      device => device.chainId && device.entry.key === key && (uid === undefined || device.uid === uid),
    )
    if (matches.length !== 1)
      throw Error('Choose one installed ' + key + ' by uid from devices on this channel.')
    return matches[0]!.chainId!
  }
  function drum(n: number, uid: unknown) {
    const id = instance(n, 'chain:' + pads.id, uid)
    return { id, patch: sequence.chain(n).patches![id]! }
  }
  return [
    command(
      'drum_kit',
      'Read DRUMWELT kit',
      'List the active kit’s pads, assigned notes and choke groups. Supply a note to see which pads play together, including repeated banks.',
      { channel, uid, note: byte },
      ['channel'],
      ({ channel, uid, note }) => {
        const { patch } = drum(Number(channel), uid)
        const kit = patch.preset!
        return {
          channel,
          kit: kitTitles[kit],
          pads: Array.from({ length: 16 }, (_, i) => ({
            pad: i + 1,
            name: padLabel(kit, i),
            note: padNote(patch, i),
            group: patch['p' + i + '.group'],
          })),
          ...(note !== undefined && { note, triggers: padsFor(patch, Number(note)).map(i => i + 1) }),
        }
      },
      read,
    ),
    command(
      'drum_pad',
      'Inspect DRUMWELT pad',
      'Search active pad controls by field or label, 24 at a time. Read effective values and limits for trim, loop, slice markers, warp, filters and modulation.',
      { channel, uid, pad, ...paging },
      ['channel', 'pad'],
      ({ channel, uid, pad, search = '', offset }) => {
        const { fields } = drumControls(drum(Number(channel), uid).patch, Number(pad) - 1)
        const query = String(search).toLowerCase()
        const found = fields.filter(row => (row.field + ' ' + row.label).toLowerCase().includes(query))
        return { channel, pad, ...pageOf(found, offset) }
      },
      read,
    ),
    command(
      'edit_drum_pad',
      'Edit DRUMWELT pad',
      'Use a field and value from drum_pad. Play modes 0–2 are one shot, gate and loop. Changing chop resets slice markers. cut1 through cut15 are percentages of the trim.',
      { channel, uid, pad, field: text, value: { type: 'number' } },
      ['channel', 'pad', 'field', 'value'],
      ({ channel, uid, pad, field, value }) => {
        const n = Number(channel)
        const index = Number(pad) - 1
        const kit = drum(n, uid)
        const { p, fields } = drumControls(kit.patch, index)
        const control = fields.find(row => row.field === field)
        if (!control) throw Error('Choose an available control from drum_pad.')
        const { min, max, step } = control
        const v = Number(value)
        const units = (v - min) / step
        if (v < min || v > max || Math.abs(units - Math.round(units)) > 1e-7)
          throw Error('Choose a value from ' + min + ' to ' + max + ' in steps of ' + step + '.')
        const key = control.field
        const marker = cutIndex(key)
        const edit = marker ? moveCut(p, marker, v) : { [key]: v }
        if (edit && v !== control.value) {
          const patch = key === 'note' ? { ['note' + index]: v } : padEdit(p, index, edit)
          sequence.editChain(n, { configure: kit.id, patch })
        }
        return { channel, pad, field, value }
      },
    ),
  ]
}
