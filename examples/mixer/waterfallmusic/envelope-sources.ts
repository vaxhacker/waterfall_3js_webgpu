// What an envelope or a follower can be connected to in this song, by the names on the
// desk. The window and Explorer offer the same list.
import { channelHeading } from '@waterfallmusic/sdk/channel-title'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import {
  barChoices,
  beatChoices,
  sourceKind,
  sourceNumber,
  type FollowerSource,
  type ShapeSource,
} from '@waterfallmusic/sdk/envelope-rack'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { followerLanes, type EnvelopeLane } from '@waterfallsim/studio/scene/envelope-lanes'

// Warm for what starts by itself and cool for what listens. Each differs from its neighbours
// in hue, and all of them read on the dark panels.
const colors: Readonly<Record<EnvelopeLane, string>> = {
  64: '#ffbc6b',
  65: '#ff8f7d',
  66: '#ffe066',
  67: '#f79ad3',
  68: '#6bdfc1',
  69: '#87bdff',
  70: '#cda1ff',
  71: '#a5e36f',
}
export const envelopeColor = (lane: EnvelopeLane) => colors[lane]
/** Its row in Explorer. */
export const envelopeAddress = (lane: EnvelopeLane) => `modulation/envelopes/${lane}#from`

/** A step is a sixteenth, so four of them are a quarter note. */
const beatName = (steps: number) => 'Every 1/' + 16 / steps
const barName = (bars: number) => (bars === 1 ? 'Every bar' : `Every ${bars} bars`)

export function shapeSourceName(project: MusicProject, from: ShapeSource) {
  const n = sourceNumber(from)
  switch (sourceKind(from)) {
    case 'beat':
      return beatName(n)
    case 'bar':
      return barName(n)
    case 'notes':
      return channelHeading(project, n)
    case 'sound':
      return 'Follower ' + n
  }
}
/** What starts an envelope. A song keeps the notes of a track that is gone, as it does
 * for other routes, so the track it has now stays in the list. */
export function shapeSources(project: MusicProject, now: ShapeSource): (DropRow & { id: ShapeSource })[] {
  const row = (id: ShapeSource, group: string) => ({ id, label: shapeSourceName(project, id), group })
  const channels = new Set(project.tracks.midi)
  if (sourceKind(now) === 'notes') channels.add(sourceNumber(now))
  return [
    ...beatChoices.map(n => row(`beat:${n}`, 'Beat')),
    ...barChoices.map(n => row(`bar:${n}`, 'Beat')),
    ...[...channels].sort((a, b) => a - b).map(n => row(`notes:${n}`, 'Notes')),
    ...followerLanes.map((_, i) => row(`sound:${i + 1}`, 'Sound')),
  ]
}

export function followerSourceName(project: MusicProject, from: FollowerSource) {
  if (from === 'Main') return 'Main mix'
  return from === 'Mic' ? 'Microphone' : project.audioLabel(from)
}
/** What a follower can hear. */
export function followerSources(
  project: MusicProject,
  now: FollowerSource,
): (DropRow & { id: FollowerSource })[] {
  const row = (id: FollowerSource, group: string) => ({ id, label: followerSourceName(project, id), group })
  const strips = new Set<FollowerSource>(project.tracks.audio)
  if (now !== 'Main' && now !== 'Mic') strips.add(now)
  return [
    row('Main', 'Main'),
    ...[...strips].map(id => row(id, 'Audio')),
    // The browser asks before it opens one, and the choice made then can be made again.
    { ...row('Mic', 'Input'), reselect: true },
  ]
}
