// Route menus stay lazy. Merely expanding a song must not walk the routing
// graph once per possible connection or copy every Piano Roll.

import { type ChainPlace, placeExists } from '@waterfallmusic/sdk/chain-place'
import { players } from '@waterfallmusic/sdk/channel-title'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { html } from 'lit'
import '@waterfallmusic/sdk/dropdown'
import { type SongControl, type SongValue, toggle } from '@waterfallmusic/sdk/explorer-controls'
import { tapeLabel, tapeOptions } from '@waterfallmusic/sdk/audio-routing'
import { fourRoutes, routeFour, type FourInput } from '@waterfallmusic/sdk/four-routing'
import { audioRows } from '@waterfallmusic/sdk/midi-routing'
import { type AudioDestination, audioTrackLimit, type MusicProject } from '@waterfallmusic/sdk/project'
import type { ReturnId, ReturnMode } from '@waterfallmusic/sdk/returns'
import type { MidiFeed } from '@waterfallmusic/sdk/sequence'
import type { Bus, ReturnOutput, StripTapStage } from '@waterfallsim/studio/scene/mixer'

export function menu(
  key: string,
  label: string,
  value: string,
  initial: string,
  rows: () => readonly DropRow[],
  write: (id: string, snapshot?: unknown) => void,
  describe?: (id: string) => string,
): SongControl {
  const format = (v: SongValue) =>
    describe?.(String(v)) ?? rows().find(row => row.id === v)?.label ?? String(v)
  const restore = (v: SongValue, snapshot?: unknown) => {
    if (typeof v === 'string' && rows().some(row => row.id === v && !row.blocked)) write(v, snapshot)
  }
  return {
    key,
    label,
    value,
    initial,
    format,
    restore,
    // Index the fixed options, without adding every possible destination
    // name to every routing source in search results.
    get choices() {
      if (key === 'source' || key === 'destination' || key.endsWith('-target')) return []
      if (key.endsWith('-from')) return ['No Input']
      if (key === 'tape-to') return ['Waterfall Four', 'Tape Out', ...rows().map(row => row.label)]
      if (key === 'midi-to') return ['No Output']
      if (key === 'audio-to')
        return initial === 'off' ? ['No Output', 'New audio track'] : ['Main', 'Sends Only']
      return rows().map(row => row.label)
    },
    view: () => html`<label><span>${label}</span>
      <music-dropdown .label=${label} .setting=${key} .rows=${rows} .value=${value} .text=${format(value)}
        @drop-choose=${(event: CustomEvent<string>) => restore(event.detail)}></music-dropdown></label>`,
  }
}

const before = { id: 'pre', label: 'Pre FX' }
const after = { id: 'post', label: 'Post FX' }
const main = { id: 'main', label: 'Main' }
const only = { id: 'sends', label: 'Sends Only' }
const noInput = { id: '', label: 'No Input' }
const isChannel = (feed: MidiFeed) => feed.stage.startsWith('channel')
const inputId = (feed?: MidiFeed) => (feed ? (isChannel(feed) ? 'channel:' : 'track:') + feed.source : '')
const source = (id: string): MidiFeed => ({
  source: Number(id.split(':')[1]),
  stage: id.startsWith('channel:') ? 'channel' : 'post',
  onStrip: true,
})

function midi(project: MusicProject, n: number, current: () => boolean) {
  const s = project.sequence
  const { feed, to } = s.routeSummary(n)
  const channel = (i: number) => s.channelLabel(i).replace(/^CH /, 'MIDI ')
  const others = () => project.tracks.midi.filter(i => i !== n)
  const layers = project.tracks.midi.filter(track => s.layerChannels(track).includes(n))
  const describe = (id: string) => {
    if (!id) return noInput.label
    const feed = source(id)
    return isChannel(feed) ? channel(feed.source) : 'PX ' + feed.source
  }
  const inputs = () => {
    const { to } = s.routeSummary(n)
    return [
      noInput,
      ...['channel:', 'track:'].flatMap(kind =>
        others().map(i => {
          const id = kind + i
          return {
            id,
            label: describe(id),
            group: kind === 'channel:' ? 'MIDI channels' : 'PX tracks',
            on: (kind === 'track:' && layers.includes(i)) || undefined,
            blocked:
              (kind === 'channel:' || !layers.includes(i)) &&
              s.routeLoop(n, { ...(to && { to }), feed: source(id) }) &&
              'Makes a loop',
          }
        }),
      ),
    ]
  }
  const instrument = () => players(project, n).length > 0
  const rows: SongControl[] = [
    {
      ...menu(
        'midi-from',
        'MIDI From',
        inputId(feed),
        '',
        inputs,
        (id, snapshot) => {
          if (!current()) return
          const route = s.routing(n)
          const track = id.startsWith('track:') && source(id).source
          // A track shown as layered is a second route, independent of
          // From. Choosing it here disconnects only that layer, as on the strip.
          if (track && !snapshot && layers.includes(track) && id !== inputId(route.feed)) {
            s.setLayers(
              track,
              s.layerChannels(track).filter(i => i !== n),
            )
            return
          }
          if (id)
            route.feed = snapshot
              ? (snapshot as MidiFeed)
              : id === inputId(route.feed) && route.feed
                ? route.feed
                : source(id)
          else delete route.feed
          if (!s.routeLoop(n, route)) s.setRouting(n, route)
        },
        describe,
      ),
      snapshot: () => feed,
    },
  ]
  if (feed) {
    const stage = feed.stage === 'pre' || feed.stage === 'channel-pre' ? 'pre' : 'post'
    rows.push(
      menu(
        'midi-tap',
        'MIDI tap',
        stage,
        'post',
        () => [before, after],
        id => {
          if (!current()) return
          const route = s.routing(n)
          if (!route.feed || inputId(route.feed) !== inputId(feed)) return
          route.feed.stage = isChannel(feed)
            ? id === 'pre'
              ? 'channel-pre'
              : 'channel'
            : id === 'pre'
              ? 'pre'
              : 'post'
          if (!s.routeLoop(n, route)) s.setRouting(n, route)
        },
      ),
    )
  }
  // Bypassing a receiver preserves its audio assignment. Removing the last
  // one reveals the original MIDI output, including No Output.
  if (instrument()) {
    const dest = project.audioTo(n)
    rows.push(
      menu(
        'audio-to',
        'Audio To',
        dest,
        'off',
        () => [
          { id: 'off', label: 'No Output' },
          ...audioRows(project),
          {
            id: '+',
            label: 'New audio track',
            blocked: project.tracks.audio.length >= audioTrackLimit && 'All audio tracks are in use',
          },
        ],
        id => {
          if (current() && instrument())
            project.batch(() =>
              project.routeAudio(n, id === '+' ? project.addAudioTrack() : (id as AudioDestination)),
            )
        },
        id => (id === 'off' ? 'No Output' : project.audioLabel(id as Bus)),
      ),
    )
  } else {
    const outputs = () => {
      const { feed } = s.routeSummary(n)
      return [
        { id: '0', label: 'No Output' },
        ...others().map(i => ({
          id: String(i),
          label: channel(i),
          blocked: s.routeLoop(n, { ...(feed && { feed }), to: i }) && 'Makes a loop',
        })),
      ]
    }
    rows.push(
      menu(
        'midi-to',
        'MIDI To',
        String(to ?? 0),
        '0',
        outputs,
        id => {
          if (!current() || instrument()) return
          const route = s.routing(n)
          if (id === '0') delete route.to
          else route.to = Number(id)
          s.setRouting(n, route)
        },
        id => (id === '0' ? 'No Output' : channel(Number(id))),
      ),
    )
  }
  return rows
}

function tape(project: MusicProject, bus: FourInput, current: () => boolean): SongControl {
  return Object.assign(
    menu(
      'tape-to',
      'Tape To',
      String(fourRoutes(project).get(bus) ?? 0),
      '0',
      () => tapeOptions(project, bus),
      id => {
        if (current()) routeFour(project, bus, Number(id))
      },
      id => tapeLabel(bus, Number(id)),
    ),
    {
      sessionOnly: true,
      hint:
        bus === 'Master'
          ? 'Send a stereo copy of Main to tracks 1 and 2 on Waterfall Four. Both inputs must be free.'
          : 'Send a mono copy of this channel after its fader to a free track on Waterfall Four.',
    },
  )
}

function audio(project: MusicProject, bus: Bus, current: () => boolean) {
  const feed = project.stripFeeds[bus]
  const strips = () => audioRows(project).filter(row => row.id !== bus)
  const inputs = () => [
    noInput,
    ...strips().map(row => ({
      ...row,
      blocked:
        project.submix[row.id] === bus
          ? 'Already plays into this strip'
          : !project.canListen(bus, row.id) && 'Makes a loop',
    })),
  ]
  const rows: SongControl[] = [
    {
      ...menu(
        'audio-from',
        'Audio From',
        feed?.bus ?? '',
        '',
        inputs,
        (id, snapshot) => {
          if (current())
            project.listenTo(bus, id ? (id as Bus) : undefined, snapshot as StripTapStage | undefined)
        },
        id => (id ? project.audioLabel(id as Bus) : noInput.label),
      ),
      snapshot: () => feed?.stage,
    },
  ]
  if (feed)
    rows.push(
      menu(
        'audio-tap',
        'Audio tap',
        feed.stage,
        'post',
        () => [before, after, { id: 'mixer', label: 'Post Mixer' }],
        id => {
          if (current() && project.stripFeeds[bus]?.bus === feed.bus)
            project.listenTo(bus, feed.bus, id as StripTapStage)
        },
      ),
    )
  const outputs = () => [
    main,
    only,
    ...strips().map(row => ({
      ...row,
      blocked: !project.canRouteStrip(bus, row.id) && 'Makes a loop',
    })),
  ]
  rows.push(
    menu(
      'audio-to',
      'Audio To',
      project.submix[bus] ?? 'main',
      'main',
      outputs,
      id => {
        if (current()) project.routeStrip(bus, id as Bus | 'main' | 'sends')
      },
      id => (id === 'main' ? main.label : id === 'sends' ? only.label : project.audioLabel(id as Bus)),
    ),
    tape(project, bus, current),
  )
  return rows
}

function returns(project: MusicProject, id: ReturnId, current: () => boolean) {
  const outputs = () => [
    main,
    only,
    ...(current() ? audioRows(project) : []).map(row => ({
      ...row,
      blocked: !project.canRouteReturn(id, row.id) && 'Makes a loop',
    })),
  ]
  return [
    menu(
      'audio-to',
      'Audio To',
      project.returnOutput(id),
      'main',
      outputs,
      to => {
        if (current()) project.routeReturn(id, to as ReturnOutput | 'main')
      },
      to => (to === 'main' ? main.label : to === 'sends' ? only.label : project.audioLabel(to as Bus)),
    ),
    menu(
      'send-mode',
      'Send mode',
      project.returnMode(id),
      'post',
      () => [
        { id: 'pre', label: 'Pre fader' },
        { id: 'post', label: 'Post fader' },
      ],
      mode => {
        if (current()) project.setReturnMode(id, mode as ReturnMode)
      },
    ),
    ...project.returns
      .filter(to => project.sendEnabled(id, to))
      .map(to => {
        const target = project.trackId(to)
        return toggle('send-enabled-' + to, 'Enable send · ' + project.returnLabel(to), true, on => {
          if (current() && project.trackId(to) === target && project.returns.includes(to))
            project.enableSend(id, to, on)
        })
      }),
  ]
}

export function routingControls(project: MusicProject, place: ChainPlace): SongControl[] {
  const track = project.trackId(place)
  const current = () => project.trackId(place) === track && placeExists(project, place)
  if (typeof place === 'number') return midi(project, place, current)
  if (place === 'Master') return [tape(project, place, current)]
  const id = project.returns.find(id => project.returnChannel(id) === place)
  return id ? returns(project, id, current) : audio(project, place as Bus, current)
}
