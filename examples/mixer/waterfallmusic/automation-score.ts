import { command, type AppCommand } from '@waterfallsim/sdk/automation'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { latestTurn, mostNotes, type TakeNote } from '@waterfallmusic/sdk/routing'
import { patternSlots, type NotePattern, type Step } from '@waterfallmusic/sdk/sequence'
import {
  byte,
  channel,
  flag,
  integer,
  number,
  pageOf,
  paging,
  pick,
  read,
  track,
} from '@waterfallmusic/sdk/automation-input'

export const stepFields = {
  note: integer(-4, 127),
  velocity: byte,
  durationOffset: integer(-99, 99),
  gate: integer(1, 100),
  bar: integer(1, 64),
  shift: integer(0, 64),
  delayMs: integer(0, 499),
  releaseVelocity: integer(-1, 127),
  time: integer(1, 31),
}
const slot = integer(0, 16, 'Pattern slot. Leave out to use the playing slot.')
const version = integer(0, Number.MAX_SAFE_INTEGER, 'From get_roll. Reject edits if the score has changed.')
const length = integer(1, 24 * 16, 'Loop length in straight sixteenths, up to sixteen bars.')
const bend = number(-128, 128)
const strength = number(0, 127)
const curve = (items: object) => ({ type: 'array', minItems: 1, maxItems: 1025, items })
const notes = {
  type: 'array',
  maxItems: mostNotes,
  description: 'Note order matters. Keep each note inside the loop. Up to 16384 curve points per roll.',
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['at', 'length', 'note', 'velocity'],
    properties: {
      at: number(0, 384, 'Straight sixteenths from zero.'),
      length: number(0, 384, 'Positive duration in straight sixteenths.'),
      note: byte,
      velocity: integer(1, 127),
      releaseVelocity: byte,
      late: integer(1, latestTurn, 'Wait this many turns before the first attack.'),
      source: { type: 'string', minLength: 1, maxLength: 64, description: 'Keep the source from get_roll.' },
      bend,
      pressure: strength,
      timbre: strength,
      curves: {
        type: 'object',
        additionalProperties: false,
        properties: { bend: curve(bend), pressure: curve(strength), timbre: curve(strength) },
      },
    },
  },
}

// A single note can carry three long expression curves. Allow smaller pages
// without stripping any of the data needed to edit a note in place.
const page = { offset: paging.offset, limit: integer(1, 24) }
export function scoreCommands({ sequence }: MusicProject): AppCommand[] {
  const pattern = (n: number, at = sequence.playingSlot(n)) => ({
    track: n,
    slot: at,
    playing: sequence.playingSlot(n),
    occupied: patternSlots.filter(id => (!sequence.lite(n) || id < 16) && sequence.occupied(n, id)),
    ...sequence.notePattern(n, at),
    ...(sequence.lite(n) && { lite: sequence.lite(n), steps: sequence.steps(n, at).slice(0, 16) }),
  })
  function checkVersion(expected: unknown) {
    if (expected !== undefined && expected !== sequence.version)
      throw Error('The score changed. Read get_roll again before editing.')
  }
  function roll(n: number) {
    return sequence.hasRoll(n) ? sequence.written(n) : { length: sequence.length, notes: [] }
  }
  function write(n: number, length: number, notes: readonly TakeNote[]) {
    // Only legacy recordings can carry source tags. Validate the whole first
    // edit before installing a device so it can be undone in one operation.
    if (!sequence.hasRoll(n)) sequence.installRoll(n, { length, notes })
    else {
      if (sequence.overlays(n) && notes.some(hit => Object.hasOwn(hit, 'source')))
        throw TypeError('Invalid roll note source')
      sequence.setNotes(n, { length, notes })
    }
    return {
      track: n,
      version: sequence.version,
      active: sequence.routeSummary(n).pianoRoll,
      length,
      count: notes.length,
    }
  }
  return [
    command(
      'get_roll',
      'Read Piano Roll',
      'Read up to 24 notes owned by this Piano Roll in straight sixteenths. An absent roll has no notes. Use nextOffset for more.',
      { track, ...page },
      ['track'],
      ({ track, offset, limit }) => {
        const n = Number(track)
        const { length, notes } = roll(n)
        return {
          track,
          version: sequence.version,
          installed: sequence.hasRoll(n),
          active: sequence.routeSummary(n).pianoRoll,
          length,
          maxLength: 16 * sequence.length,
          ...pageOf(notes, offset, limit),
        }
      },
      { ...read, untrusted: true },
    ),
    command(
      'set_roll',
      'Replace Piano Roll',
      'Replace the notes in one Piano Roll. A new device adds its notes to incoming MIDI. Legacy recordings keep replacing their source until removed.',
      { track, version, length, notes },
      ['track', 'length', 'notes'],
      args => {
        checkVersion(args.version)
        return write(Number(args.track), Number(args.length), args.notes as TakeNote[])
      },
    ),
    command(
      'splice_roll',
      'Edit a range of Piano Roll notes',
      'Replace deleteCount entries at a zero-based list offset from get_roll. Set deleteCount to zero to insert. The first edit starts with an empty device. Omit length to keep the loop.',
      { track, version, offset: paging.offset, deleteCount: integer(0, mostNotes), length, notes },
      ['track', 'version', 'offset', 'deleteCount', 'notes'],
      args => {
        checkVersion(args.version)
        const n = Number(args.track)
        const current = roll(n)
        const start = Number(args.offset)
        const end = start + Number(args.deleteCount)
        if (end > current.notes.length) throw Error('Choose a range inside the list from get_roll.')
        const next = [
          ...current.notes.slice(0, start),
          ...(args.notes as TakeNote[]),
          ...current.notes.slice(end),
        ]
        return write(n, Number(args.length ?? current.length), next)
      },
    ),
    command(
      'remove_roll',
      'Remove Piano Roll',
      'Discard the track’s own notes and return it to its pattern, generator or MIDI input.',
      { track, version },
      ['track'],
      args => {
        checkVersion(args.version)
        sequence.setNotes(Number(args.track), undefined)
        return { track: args.track, version: sequence.version, active: false, installed: false }
      },
    ),
    command(
      'get_score',
      'Inspect a processed MIDI channel',
      'Read notes or timed controller changes after the channel’s MIDI effects, in sixteenths. Use nextOffset for more. The channel mute and solo state is reported separately.',
      { channel, part: pick(['notes', 'controls']), ...page },
      ['channel'],
      ({ channel, part = 'notes', offset, limit }) => {
        const n = Number(channel)
        const score = sequence.score(n)
        return {
          channel,
          part,
          audible: sequence.channelAudible(n),
          tempo: score.tempo,
          length: score.length,
          ...pageOf<object>(part === 'notes' ? score.notes : score.controls, offset, limit),
        }
      },
      { ...read, untrusted: true },
    ),
    command(
      'get_note_pattern',
      'Inspect a PX19Lite slot',
      'Read the steps, timing, playing slot and occupied slots without switching patterns.',
      { track, slot },
      ['track'],
      args => pattern(Number(args.track), args.slot as number | undefined),
      read,
    ),
    command(
      'set_note_pattern',
      'Edit a PX19Lite slot',
      'Edit one slot without switching patterns. Steps start at one. Velocity zero makes a rest. Base note and duration in this command apply to older songs.',
      {
        track,
        slot,
        baseNote: byte,
        durationMs: integer(0, 9999, 'Zero uses each step’s gate.'),
        steps: {
          type: 'array',
          minItems: 1,
          maxItems: 24,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['step'],
            properties: { step: integer(1, 24), ...stepFields },
          },
        },
      },
      ['track'],
      ({ track, slot, steps, ...patch }) => {
        const n = Number(track)
        const at = Number(slot ?? sequence.playingSlot(n))
        const edit: Partial<NotePattern> = patch
        if (steps) {
          const next = sequence.steps(n, at)
          const seen = new Set<number>()
          for (const { step, ...change } of steps as ({ step: number } & Partial<Step>)[]) {
            if (seen.has(step) || !Object.keys(change).length)
              throw Error('Give each step once with at least one value to change.')
            if (sequence.lite(n) && step > 16) throw RangeError('PX19Lite has 16 steps.')
            seen.add(step)
            Object.assign(next[step - 1]!, change)
          }
          edit.steps = next
        }
        if (!Object.keys(edit).length) throw Error('Give steps, baseNote or durationMs.')
        sequence.setNotePattern(n, at, edit)
        return pattern(n, at)
      },
    ),
    command(
      'copy_pattern',
      'Copy a PX19Lite pattern',
      'Copy all note rows and timing between two slots on a track. Set overwrite to replace an occupied destination. The playing slot stays selected.',
      { track, from: integer(0, 16), to: integer(0, 16), overwrite: flag },
      ['track', 'from', 'to'],
      ({ track, from, to, overwrite }) => {
        const n = Number(track)
        if (from === to) throw Error('Choose a different destination slot.')
        if (!overwrite && sequence.occupied(n, Number(to)))
          throw Error('That slot is occupied. Set overwrite to replace it.')
        sequence.copyPattern(n, Number(from), Number(to))
        return pattern(n, Number(to))
      },
    ),
    command(
      'rotate_pattern',
      'Rotate a PX19Lite pattern',
      'Move the current bar’s steps right by a positive count or left by a negative count. Hidden steps and automation stay in place.',
      { track, slot, by: integer(-24, 24) },
      ['track', 'by'],
      ({ track, slot, by }) => {
        const n = Number(track)
        const at = Number(slot ?? sequence.playingSlot(n))
        sequence.rotatePattern(n, at, Number(by))
        return pattern(n, at)
      },
    ),
  ]
}
