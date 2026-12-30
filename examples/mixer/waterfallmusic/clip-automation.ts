import { appAutomation, command } from '@waterfallsim/sdk/automation'
import { eqPresets, outputEQControls, writeEQSetup } from '@waterfallsim/sdk/audio/eq'
import type { mountClips } from '@waterfallmusic/sdk/clips'

const presets = eqPresets('audio')
const track = { type: 'integer', minimum: 1, maximum: 2, description: 'One-based clip track.' }
const read = { readOnly: true }
const controls = Object.fromEntries(
  Object.entries(outputEQControls).map(([key, [label, minimum, maximum, step, unit]]) => [
    key,
    { type: 'number', minimum, maximum, description: label + ' · ' + step + ' ' + unit + ' steps' },
  ]),
)

/** Reuse the clip commands on either desktop. Never return names or file handles. */
export function clipCommands(mixer: ReturnType<typeof mountClips>) {
  const strip = (n: unknown) => mixer.tracks[Number(n) - 1]!
  const state = () => ({
    playing: mixer.playing,
    ready: mixer.ready,
    seconds: mixer.position,
    duration: mixer.duration,
    tracks: mixer.tracks.map(({ loaded, duration, state: { level, pan, muted, solo, eq } }) => ({
      loaded,
      duration,
      level,
      pan,
      muted,
      solo,
      bypass: !!eq.audioEqBypass,
    })),
  })
  return [
    command(
      'clips',
      'Inspect clips',
      'Read playback position, levels, pan, mute, solo and EQ bypass for both tracks.',
      {},
      [],
      state,
      read,
    ),
    command(
      'mix_clip',
      'Edit clip strip',
      'Set level and pan in percent or change mute and solo in one undoable edit.',
      {
        track,
        level: { type: 'integer', minimum: 0, maximum: 100 },
        pan: { type: 'integer', minimum: -100, maximum: 100 },
        muted: { type: 'boolean' },
        solo: { type: 'boolean' },
      },
      ['track'],
      ({ track, ...patch }) => {
        if (!Object.keys(patch).length) throw Error('Specify at least one setting.')
        strip(track).set(patch)
        return state()
      },
    ),
    command(
      'clip_eq',
      'Inspect clip EQ',
      'Read the complete authored EQ setup for one clip.',
      { track },
      ['track'],
      args => strip(args.track).state.eq,
      read,
    ),
    command(
      'eq_presets',
      'List EQ presets',
      'List built-in EQ preset names in display order.',
      {},
      [],
      () => presets.map(p => p.name),
      read,
    ),
    command(
      'apply_eq',
      'Apply EQ preset',
      'Recall a built-in EQ preset on one clip.',
      { track, name: { type: 'string', enum: presets.map(p => p.name) } },
      ['track', 'name'],
      args => {
        const target = strip(args.track)
        target.setPreset(presets.findIndex(p => p.name === args.name))
        return target.state.eq
      },
    ),
    command(
      'tune_eq',
      'Edit EQ bands',
      'Change one or more EQ settings. The complete setup is validated before any edits are written.',
      { track, values: { type: 'object', additionalProperties: false, properties: controls } },
      ['track', 'values'],
      args => {
        const target = strip(args.track)
        const eq = writeEQSetup({ ...target.state.eq, ...(args.values as object) }).values
        target.set({ eq })
        return eq
      },
    ),
    command(
      'clip_history',
      'Undo or redo strip edits',
      'Move through one track’s mix and EQ history.',
      { track, direction: { type: 'string', enum: ['undo', 'redo'] } },
      ['track', 'direction'],
      args => {
        const target = strip(args.track)
        if (args.direction === 'redo') target.redo()
        else target.undo()
        return target.state
      },
    ),
    command(
      'cue_clip',
      'Cue clips',
      'Pause clip playback and cue a point in seconds.',
      { seconds: { type: 'number', minimum: 0 } },
      ['seconds'],
      args => {
        if (!mixer.ready || Number(args.seconds) > mixer.duration)
          throw Error('Choose a time within loaded audio.')
        mixer.seek(Number(args.seconds))
        return state()
      },
    ),
    command(
      'clip_playback',
      'Control clip playback',
      'Play, pause or rewind the clip preview. Playback requires loaded audio.',
      { action: { type: 'string', enum: ['play', 'pause', 'stop'] } },
      ['action'],
      ({ action }) => {
        if (action === 'stop') mixer.stop()
        else if (action === 'play' && !mixer.ready) throw Error('Load a clip first.')
        else if ((action === 'play') !== mixer.playing) mixer.togglePlayback()
        return state()
      },
    ),
  ]
}
export function clipAutomation(mixer: ReturnType<typeof mountClips>) {
  return appAutomation({ prefix: 'duet', commands: clipCommands(mixer) })
}
