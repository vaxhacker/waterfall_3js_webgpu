import { command, type AppCommand } from '@waterfallsim/sdk/automation'
import { isReturn, type ChannelId } from '@waterfallsim/studio/scene/insert-design'
import { mixKey, type Bus, type StripTapStage } from '@waterfallsim/studio/scene/mixer'
import { resetChannels } from '@waterfallsim/studio/scene/strip-reset'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import { flag, integer, number, pick, read, text } from '@waterfallmusic/sdk/automation-input'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  checkedSend,
  isReturnId,
  returnIds,
  type ReturnId,
  type ReturnMode,
} from '@waterfallmusic/sdk/returns'

const strip = { ...text, description: 'Audio bus ID or return letter from get_mixer.' }
const bus = { ...text, description: 'Audio bus ID from get_mixer.' }
const letter = pick(returnIds)
const level = number(-60, 6, 'dB in steps of 0.1. −60 is off.')
type Strip = Bus | ReturnId

function controls(channel: ChannelId) {
  const key = (field: 'Mute' | 'Solo' | 'Pan') =>
    isReturn(channel) ? auxKey(channel, field) : mixKey(channel, field)
  return {
    db: isReturn(channel) ? auxKey(channel, 'Level') : mixKey(channel, 'Dry'),
    pan: key('Pan'),
    mute: key('Mute'),
    solo: key('Solo'),
  }
}

/** Mixer addresses are the song's audio buses and return letters. C and D
 * borrow physical channels, but their backing strips are never extra tracks. */
export function mixerCommands(project: MusicProject): AppCommand[] {
  function audio(value: unknown) {
    const id = project.tracks.audio.find(id => id === value)
    if (!id) throw Error('Choose an audio bus from get_mixer.')
    return id
  }
  function sender(value: unknown) {
    return project.returns.find(id => id === value) ?? audio(value)
  }
  const channel = (id: Strip) => (isReturnId(id) ? project.returnChannel(id) : id)
  const strips = () => [...project.tracks.audio, ...project.returns]
  function fader(id: Strip) {
    const { db, pan, mute, solo } = controls(channel(id))
    const s = project.settings
    return { id, db: s[db], pan: s[pan], mute: s[mute] >= 0.5, solo: s[solo] >= 0.5 }
  }
  function sends(id: Strip) {
    return Object.fromEntries(
      project.returns.map(to => [
        to,
        isReturnId(id) && !project.sendEnabled(id, to) ? null : project.sendLevel(id, to),
      ]),
    )
  }
  function lane(id: ReturnId) {
    return {
      ...fader(id),
      name: project.returnName(id),
      insertStrip: project.returnChannel(id),
      mode: project.returnMode(id),
      to: project.returnOutput(id),
      sends: sends(id),
    }
  }
  function close(from: Strip, to: ReturnId) {
    if (project.sendLevel(from, to) > -60) project.setSend(from, to, -60)
  }

  return [
    command(
      'get_mixer',
      'Inspect Audio Mixer',
      'Read audio and return IDs, faders, pan, switches, taps, outputs and sends in dB. Use insertStrip for effects on returns. Null sends are disabled. Main volume is the @studio.audioLevel dial in percent.',
      {},
      [],
      () => ({
        masterVolume: project.settings.audioLevel,
        audio: project.tracks.audio.map(id => ({
          ...fader(id),
          label: project.audioLabel(id),
          tap: project.stripFeeds[id] ?? null,
          to: project.submix[id] ?? 'main',
          sends: sends(id),
          blockedSends: project.returns.filter(to => !project.canSend(id, to)),
        })),
        returns: project.returns.map(lane),
        canAddReturn: project.canAddReturn,
      }),
      { ...read, untrusted: true },
    ),
    command(
      'set_strip',
      'Mix an audio track or return',
      'Set one or more authored fader, pan, mute and solo values. Leaves MIDI and send levels alone.',
      { strip, db: level, pan: integer(-100, 100, 'Percent, negative left.'), mute: flag, solo: flag },
      ['strip'],
      ({ strip, db, pan, mute, solo }) => {
        const id = sender(strip)
        const keys = controls(channel(id))
        const patch = {
          ...(db !== undefined && { [keys.db]: checkedSend(Number(db)) }),
          ...(pan !== undefined && { [keys.pan]: Number(pan) }),
          ...(mute !== undefined && { [keys.mute]: Number(mute) }),
          ...(solo !== undefined && { [keys.solo]: Number(solo) }),
        }
        if (!Object.keys(patch).length) throw Error('Choose db, pan, mute or solo.')
        project.tune(patch)
        return fader(id)
      },
    ),
    command(
      'route_strip',
      'Route an audio output',
      'Set Audio To for a track or return. Choose main, sends (sends only), or another audio bus ID from get_mixer.',
      { from: strip, to: text },
      ['from', 'to'],
      args => {
        const from = sender(args.from)
        const to = args.to === 'main' || args.to === 'sends' ? args.to : audio(args.to)
        if (isReturnId(from)) project.routeReturn(from, to)
        else project.routeStrip(from, to)
        return { from, to }
      },
    ),
    command(
      'set_tap',
      'Choose an audio input tap',
      'Set Audio From without moving the source output. Tap pre FX, post FX (default) or after the mixer. Set from to "off" to disconnect.',
      { to: bus, from: text, stage: pick(['pre', 'post', 'mixer']) },
      ['to', 'from'],
      args => {
        const to = audio(args.to)
        if (args.from === 'off' && args.stage !== undefined) throw Error('Omit stage when disconnecting.')
        project.listenTo(
          to,
          args.from === 'off' ? undefined : audio(args.from),
          args.stage as StripTapStage | undefined,
        )
        return { to, tap: project.stripFeeds[to] ?? null }
      },
    ),
    command(
      'set_send',
      'Set a return send',
      'Set db from a track (up to +6) or a return (up to 0, enables the send). For a return sender use enabled instead to switch the send on or off.',
      { from: strip, to: letter, db: level, enabled: flag },
      ['from', 'to'],
      args => {
        const from = sender(args.from)
        const to = args.to as ReturnId
        if ((args.db === undefined) === (args.enabled === undefined))
          throw Error('Choose either db or enabled.')
        if (args.db !== undefined) project.setSend(from, to, Number(args.db))
        else if (isReturnId(from)) project.enableSend(from, to, Boolean(args.enabled))
        else throw Error('Only returns have send switches. Use −60 dB to close a track send.')
        return {
          from,
          to,
          db: project.sendLevel(from, to),
          ...(isReturnId(from) && { enabled: project.sendEnabled(from, to) }),
        }
      },
    ),
    command(
      'add_return',
      'Add a return',
      'Add the first free return A to D. C and D need a spare strip and start without effects.',
      {},
      [],
      () => ({ id: project.addReturn() }),
    ),
    command(
      'set_return',
      'Configure a return',
      'Rename a return, or set all its incoming sends to pre or post fader. An empty name clears the label.',
      { id: letter, name: { type: 'string', maxLength: 32 }, mode: pick(['pre', 'post']) },
      ['id'],
      args => {
        const id = args.id as ReturnId
        if (args.name === undefined && args.mode === undefined) throw Error('Choose name or mode.')
        project.batch(() => {
          if (args.name !== undefined) project.renameReturn(id, String(args.name))
          if (args.mode !== undefined) project.setReturnMode(id, args.mode as ReturnMode)
        })
        return lane(id)
      },
      { untrusted: true },
    ),
    command(
      'remove_return',
      'Remove a return',
      'Remove an existing return with its effects, sends and connections. Undo restores them.',
      { id: letter },
      ['id'],
      ({ id }) => {
        project.removeReturn(id as ReturnId)
        return { returns: project.returns }
      },
    ),
    command(
      'clear_sends',
      'Close all sends to a return',
      'Set every incoming send on this return to −60 dB. Leave send switches and other returns alone.',
      { to: letter },
      ['to'],
      ({ to }) => {
        const id = to as ReturnId
        project.returnChannel(id)
        project.batch(() => {
          for (const from of strips()) close(from, id)
        })
        return { to }
      },
    ),
    command(
      'clear_mix_switches',
      'Clear audio solos or mutes',
      'Release all solos or all mutes on audio tracks and returns. Leave the MIDI mixer unchanged.',
      { field: pick(['mute', 'solo']) },
      ['field'],
      ({ field }) => {
        const key = field as 'mute' | 'solo'
        const active = strips().filter(id => fader(id)[key])
        if (active.length) project.tune(Object.fromEntries(active.map(id => [controls(channel(id))[key], 0])))
        return { field }
      },
    ),
    command(
      'reset_strip',
      'Reset an audio strip',
      'Restore the fader, pan, switches and tone. Remove insert effects and close outgoing sends. Keep inputs, output routing and other strips.',
      { strip },
      ['strip'],
      args => {
        const id = sender(args.strip)
        const place = channel(id)
        const patch = resetChannels(project.settings, place)
        if (!isReturn(place)) patch[mixKey(place, 'TapeB')] = -60
        project.batch(() => {
          project.tune(patch)
          project.takeInserts(place)
          for (const to of project.returns) close(id, to)
        })
        return fader(id)
      },
    ),
  ]
}
