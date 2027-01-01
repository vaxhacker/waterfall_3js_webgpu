import { command, type AppCommand } from '@waterfallsim/sdk/automation'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { channelTitles, players, stripTitles } from '@waterfallmusic/sdk/channel-title'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TapStage } from '@waterfallmusic/sdk/sequence'
import { byte, channel, integer, pick, read, track } from '@waterfallmusic/sdk/automation-input'

const buses = mixerBuses.map(({ id }) => id)
const address = { channel, bus: pick(buses) }
const tap = pick(['channel', 'channel-pre', 'post', 'pre'])

export function selectedMidi({ tracks, sequence }: MusicProject) {
  return tracks.midi.includes(sequence.selectedChannel) ? sequence.selectedChannel : (tracks.midi[0] ?? null)
}

export function routesCommands(project: MusicProject): AppCommand[] {
  const { sequence } = project
  // The sequence can allocate missing strips on first write. A route edit should
  // never bring back a deleted track or start a new one by mistyping an ID.
  function midi(id: unknown) {
    const n = Number(id)
    if (!project.tracks.midi.includes(n)) throw Error('Choose an existing MIDI channel from tracks.')
    return n
  }
  function audio(id: unknown) {
    const bus = project.tracks.audio.find(bus => bus === id)
    if (!bus) throw Error('Choose an existing audio bus from tracks.')
    return bus
  }
  function target(channel: unknown, bus: unknown) {
    if ((channel === undefined) === (bus === undefined)) throw Error('Give either channel or bus.')
    return channel === undefined ? audio(bus) : midi(channel)
  }

  function source(n: number) {
    return {
      track: n,
      channel: sequence.track(n).channel,
      // A tapped input can temporarily override an authored PX channel.
      primary: sequence.primary(n),
      layers: sequence.layerChannels(n),
      delayMs: sequence.trackDelay(n),
    }
  }
  function route(n: number) {
    const { feed, to, pianoRoll } = sequence.routeSummary(n)
    return {
      channel: n,
      from: feed?.source ?? 0,
      stage: feed?.stage ?? null,
      monitoring: sequence.hearsInput(n),
      pianoRoll,
      to: to ?? 0,
      audioTo: project.audioTo(n),
      outputControl: players(project, n).length ? 'audio' : 'midi',
      source: source(n),
    }
  }

  return [
    command(
      'get_routes',
      'Inspect track routing',
      'Read mixer names, MIDI From, monitoring, saved MIDI To and Audio To, the visible output control and PX routing. Filter MIDI rows by channel. A zero MIDI address means disconnected.',
      { channel },
      [],
      ({ channel }) => {
        const { midi: channels } = project.tracks
        const rows = channel === undefined ? channels : [midi(channel)]
        const titles = channelTitles(project)
        const strips = stripTitles(project, project.audioInputSources(), titles)
        return {
          selectedChannel: selectedMidi(project),
          midi: rows.map(n => ({ ...route(n), name: sequence.channelName(n), title: titles.get(n) })),
          audio: project.tracks.audio.map(bus => ({
            bus,
            name: project.audioName(buses.indexOf(bus) + 1),
            title: strips.get(bus),
          })),
        }
      },
      { ...read, untrusted: true },
    ),
    command(
      'set_midi_route',
      'Connect MIDI tracks',
      'Set MIDI From or MIDI To between existing tracks. Channel taps use channel (post FX, default) or channel-pre. PX taps use post or pre. A Piano Roll adds to monitored input. Legacy recordings replace it. MIDI To stays saved while an instrument plays.',
      {
        channel,
        from: integer(0, 16, 'Listen to this source, or zero for No Input.'),
        stage: tap,
        to: integer(0, 16, 'Send to this channel, or zero for No Output.'),
      },
      ['channel'],
      ({ channel, from, stage, to }) => {
        const n = midi(channel)
        if (from === undefined && stage === undefined && to === undefined)
          throw Error('Give from, stage or to.')
        // Edit a detached copy, including any take. The sequence checks the
        // complete proposed graph for cycles before either edge can change.
        const next = sequence.routing(n)
        if (from === 0) delete next.feed
        else if (from !== undefined) next.feed = { source: midi(from), stage: 'channel', onStrip: true }
        if (stage !== undefined) {
          if (!next.feed) throw Error('Choose a MIDI input before setting a tap stage.')
          next.feed.stage = stage as TapStage
        }
        if (to === 0) delete next.to
        else if (to !== undefined) next.to = midi(to)
        sequence.setRouting(n, next)
        return route(n)
      },
    ),
    command(
      'set_audio_output',
      'Route a MIDI instrument to audio',
      'Set Audio To for a MIDI channel. Choose an existing bus from tracks, new for a fresh audio track, or off for No Output. The saved MIDI destination stays in place.',
      { channel, bus: pick([...buses, 'off', 'new']) },
      ['channel', 'bus'],
      ({ channel, bus }) => {
        const n = midi(channel)
        project.routeAudio(n, bus === 'new' ? project.addAudioTrack() : bus === 'off' ? bus : audio(bus))
        return route(n)
      },
    ),
    command(
      'set_layers',
      'Layer a PX track',
      'Replace the extra MIDI channels receiving a PX track. Omit its primary channel. Use an empty array to remove all layers.',
      { track, channels: { type: 'array', items: channel, maxItems: 15 } },
      ['track', 'channels'],
      ({ track, channels }) => {
        const n = midi(track)
        const layers = (channels as number[]).map(midi)
        if (layers.includes(sequence.primary(n))) throw Error('The primary channel already plays this track.')
        sequence.setLayers(n, layers)
        return source(n)
      },
    ),
    command(
      'set_track_delay',
      'Delay a PX track',
      'Set note delay in milliseconds for the whole track, in addition to individual step delays.',
      { track, delayMs: byte },
      ['track', 'delayMs'],
      ({ track, delayMs }) => {
        const n = midi(track)
        sequence.setTrackDelay(n, Number(delayMs))
        return source(n)
      },
    ),
    command(
      'select_track',
      'Select a MIDI track',
      'Select a mixer channel for editing without opening a window or changing the score.',
      { channel },
      ['channel'],
      ({ channel }) => {
        sequence.selectChannel(midi(channel))
        return { channel: sequence.selectedChannel, track: sequence.editorSource ?? null }
      },
    ),
    command(
      'rename_track',
      'Name a track',
      'Give either a MIDI channel or an audio bus from tracks. An empty name restores the automatic title.',
      { ...address, name: { type: 'string', maxLength: 32 } },
      ['name'],
      ({ channel, bus, name }) => {
        const id = target(channel, bus)
        if (typeof id === 'number') {
          sequence.renameChannel(id, String(name))
          return { channel: id, name: sequence.channelName(id) }
        }
        const index = buses.indexOf(id) + 1
        project.renameAudio(index, String(name))
        return { bus: id, name: project.audioName(index) }
      },
      { untrusted: true },
    ),
    command(
      'remove_track',
      'Remove a track',
      'Remove either a MIDI channel or an audio bus from tracks, including its devices and connections. An unused automatic output can go with its MIDI track. Use undo to restore.',
      address,
      [],
      ({ channel, bus }) => {
        const id = target(channel, bus)
        if (typeof id === 'number') project.removeMidiTrack(id)
        else project.removeAudioTrack(id)
        return project.tracks
      },
    ),
  ]
}
