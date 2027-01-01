import { command, type AppCommand } from '@waterfallsim/sdk/automation'
import { integer, pageOf, paging, pick, read } from '@waterfallmusic/sdk/automation-input'
import { songByteLimit, type MusicDocuments } from '@waterfallmusic/sdk/documents'
import type { MusicHistory } from '@waterfallmusic/sdk/history'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { scales, type ScaleName } from '@waterfallmusic/sdk/scales'
import { leaves } from '@waterfallmusic/sdk/song-changes'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

/** The file format already excludes recordings, bindings and device identifiers.
 * The same document owner must see Open, Swap back, history and the next save. */
export function documentCommands(documents: MusicDocuments): AppCommand[] {
  return [
    command(
      'read_song',
      'Copy the song',
      'Read the whole portable WaterfallMusic song as JSON text for open_song. Can be large. Includes track names but no recordings or hardware data.',
      {},
      [],
      () => ({ json: documents.save() }),
      { readOnly: true, untrusted: true, script: false },
    ),
    command(
      'open_song',
      'Open a song',
      'Validate the complete JSON from read_song and open it in place of this song. A different song stops playback. Use swap_song to return.',
      { json: { type: 'string', minLength: 1, maxLength: songByteLimit } },
      ['json'],
      ({ json }) => {
        documents.load(String(json))
        return documents.describe()
      },
      { script: false, untrusted: true },
    ),
    command(
      'swap_song',
      'Swap songs',
      'Exchange the current song with the previous one from Song Files. Stops playback and keeps the current song for another swap.',
      {},
      [],
      () => {
        if (!documents.canRevert) throw Error('There is no previous song to swap back to.')
        documents.revert()
        return documents.describe()
      },
      { script: false, untrusted: true },
    ),
  ]
}

function historyCommands(history: MusicHistory): AppCommand[] {
  const step = integer(0, Number.MAX_SAFE_INTEGER, 'Song history ID. Zero is the earliest retained state.')
  const cursor = () => ({ ...history.line, canUndo: history.canUndo, canRedo: history.canRedo })
  // Expose the musical changes only. The internal history also owns live
  // recordings and copies of device state which must stay on this desk.
  const field = (value: unknown) => (value && typeof value === 'object' ? '(group)' : (value ?? null))
  return [
    command(
      'read_history',
      'Inspect song history',
      'List undo branches newest first. at is the current step. Use step for changes to song fields, offset for another page and go_to_step to revisit one.',
      { step, offset: paging.offset },
      [],
      ({ step, offset }) => {
        if (step !== undefined) {
          const edit = history.step(Number(step))
          if (!edit && step !== 0) throw Error('Unknown song history step. Use read_history.')
          const changes = edit?.change
            ? Array.from(leaves(edit.change), ({ path, before, after }) => ({
                path,
                before: field(before),
                after: field(after),
              }))
            : []
          return { ...cursor(), step, label: history.caption(Number(step)), ...pageOf(changes, offset) }
        }
        const steps = [...history.children().values()]
          .flat()
          .sort((a, b) => b.id - a.id)
          .map(({ id, parent, name, track }) => ({ step: id, parent, name, track }))
        steps.push({ step: 0, parent: 0, name: 'Start', track: 'Song' })
        return { ...cursor(), ...pageOf(steps, offset) }
      },
      { ...read, untrusted: true },
    ),
    command(
      'go_to_step',
      'Revisit a song edit',
      'Restore the song at a step ID from read_history. Keep other branches available.',
      { step },
      ['step'],
      ({ step }) => {
        if (history.line.at !== step && !history.go(Number(step)))
          throw Error('Cannot reach that song history step. Use read_history.')
        return cursor()
      },
    ),
    command('undo', 'Undo song edit', 'Undo the last edit in the shared song history.', {}, [], () => {
      if (!history.undo()) throw Error('Nothing to undo.')
      return true
    }),
    command('redo', 'Redo song edit', 'Redo the next edit in the shared song history.', {}, [], () => {
      if (!history.redo()) throw Error('Nothing to redo.')
      return true
    }),
  ]
}

export function songCommands(
  project: MusicProject,
  transport: MusicTransport,
  history?: MusicHistory,
): AppCommand[] {
  const { sequence } = project
  return [
    command(
      'set_key',
      'Set the piano roll key',
      'Choose a root and scale, or use Chromatic without a root to clear the key. Existing notes stay at their authored pitches.',
      { root: integer(0, 11, 'C is 0, B is 11.'), scale: pick(['Chromatic', ...Object.keys(scales)]) },
      ['scale'],
      ({ root, scale }) => {
        if (scale === 'Chromatic') {
          if (root !== undefined) throw Error('Omit root for Chromatic.')
          sequence.setKey(undefined)
        } else {
          if (root === undefined) throw Error('Give a root from 0 to 11.')
          sequence.setKey({ root: Number(root), scale: scale as ScaleName })
        }
        return { key: sequence.key ?? null }
      },
    ),
    command(
      'set_loop_range',
      'Choose a loop region',
      'Give a zero-based start and length in sixteenths within songSteps, or omit both for the entire song. Use repeat to turn looping on or off.',
      { start: integer(0, 383), length: integer(1, 384) },
      [],
      ({ start, length }) => {
        if (start === undefined && length === undefined) transport.setLoopRange()
        else {
          if (
            start === undefined ||
            length === undefined ||
            Number(start) + Number(length) > transport.songSteps
          )
            throw Error('Give both start and length inside the song. Use get_status for songSteps.')
          transport.setLoopRange({ start: Number(start), length: Number(length) })
        }
        return transport.loopRange
      },
    ),
    ...(history ? historyCommands(history) : []),
  ]
}
