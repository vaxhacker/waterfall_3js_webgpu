// The note pattern already has its own editor. These are the track-wide
// settings and the two independent automation lanes on the same PX.
import { deviceReader, laneOf } from '@waterfallmusic/sdk/chain-place'
import { dial, type SongControl, toggle } from '@waterfallmusic/sdk/explorer-controls'
import { menu } from '@waterfallmusic/sdk/explorer-coverage-routing'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { liteClocks, liteInputs, patternSlots } from '@waterfallmusic/sdk/sequence'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'
import {
  divisions,
  initialPattern,
  type Lane,
  type Pattern,
  steps,
  target,
} from '@waterfallsim/studio/scene/px24'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { targetLabel } from '@waterfallsim/studio/ui/input-routing'

const defaults = initialPattern()
const slotName = (slot: string) => (slot === '0' ? 'Original' : 'Pattern ' + slot)

export function pxControls(
  project: MusicProject,
  device: TrackDevice,
  targets: () => readonly Parameter[],
): SongControl[] {
  const s = project.sequence
  const track = laneOf(device)
  const lite = s.lite(track)
  const state = s.track(track)
  const pattern = s.pattern(track)
  const resolve = deviceReader(project, device)
  const update = (patch: Partial<Pattern>) => {
    if (resolve()) s.setPattern(track, { ...s.pattern(track), ...patch })
  }
  const clock = (patch: Partial<Pattern>) => update({ ...patch, start: project.readTime(), offset: 0 })
  if (lite) {
    const setting = (
      key: 'length' | 'base' | 'time',
      name: string,
      min: number,
      max: number,
      value: number,
    ) =>
      dial({ key, label: name, min, max, step: key === 'time' ? 0.1 : 1, value, unit: '' }, lite[key], n => {
        if (resolve()) s.setLite(track, { [key]: n })
      })
    return [
      setting('length', 'Length', 1, 16, 16),
      setting('base', 'Base', 0, 127, 60),
      setting('time', 'Time', 0, 200, 10),
      toggle('mono', 'Mono', lite.mono, mono => {
        if (resolve()) s.setLite(track, { mono })
      }),
      menu(
        'input',
        'MIDI input',
        lite.input,
        'Off',
        () => liteInputs.map(id => ({ id, label: id })),
        id => {
          if (resolve()) s.setLite(track, { input: liteInputs.find(mode => mode === id)! })
        },
        id => id,
      ),
      menu(
        'clock',
        'Clock',
        String(lite.clock),
        '16',
        () => liteClocks.map(n => ({ id: String(n), label: String(n) })),
        id => {
          if (resolve()) s.setLite(track, { clock: liteClocks.find(n => String(n) === id)! })
        },
        id => id,
      ),
      menu(
        'playingSlot',
        'Playing pattern',
        String(s.playingSlot(track)),
        '0',
        () =>
          patternSlots.slice(0, 16).map(slot => ({
            id: String(slot),
            label: slotName(String(slot)),
            empty: !s.occupied(track, slot),
          })),
        id => {
          if (resolve()) s.launch(track, Number(id))
        },
        slotName,
      ),
    ]
  }
  const rows: SongControl[] = [
    dial(
      { key: 'trackDelay', label: 'Track delay', min: 0, max: 127, step: 1, value: 0, unit: ' ms' },
      s.trackDelay(track),
      v => {
        if (resolve()) s.setTrackDelay(track, v)
      },
    ),
    dial(
      { key: 'transpose', label: 'Transpose', min: -48, max: 48, step: 1, value: 0, unit: ' st' },
      state.transpose,
      v => {
        if (resolve()) s.setTrack(track, { transpose: v })
      },
    ),
    dial(
      { key: 'velocityScale', label: 'Velocity scale', min: 0, max: 200, step: 1, value: 100, unit: '%' },
      state.velocityScale,
      v => {
        if (resolve()) s.setTrack(track, { velocityScale: v })
      },
    ),
    toggle('trackMute', 'Track mute', state.mute, mute => {
      if (resolve()) s.setTrack(track, { mute })
    }),
    toggle('trackSolo', 'Track solo', state.solo, solo => {
      if (resolve()) s.setTrack(track, { solo })
    }),
    menu(
      'playingSlot',
      'Playing pattern',
      String(s.playingSlot(track)),
      '0',
      () =>
        patternSlots.map(slot => ({
          id: String(slot),
          label: slotName(String(slot)),
          empty: !s.occupied(track, slot),
        })),
      id => {
        if (!resolve()) return
        try {
          s.launch(track, Number(id))
        } catch (error) {
          // As on the device, a pattern with an incompatible Bar period
          // leaves the currently playing slot alone.
          if (!(error instanceof RangeError)) throw error
        }
      },
      slotName,
    ),
    toggle('automation', 'Enable automation lanes', pattern.on, on => clock({ on })),
    toggle('sync', 'Sync automation lanes', pattern.sync, sync => clock({ sync }), true),
    menu(
      'division',
      'Automation rate',
      String(pattern.division),
      String(defaults.division),
      () =>
        divisions.map(n => ({ id: String(n), label: n === 1 ? '1 step per beat' : n + ' steps per beat' })),
      id => update({ division: Number(id) }),
    ),
  ]

  for (const index of [0, 1] as const) {
    const lane = pattern.lanes[index]
    const factory = defaults.lanes[index]
    const letter = index ? 'B' : 'A'
    const prefix = 'lane' + letter + '-'
    const name = 'Lane ' + letter + ' · '
    const edit = (patch: (now: Lane) => Partial<Lane>) => {
      if (!resolve()) return
      const next = s.pattern(track)
      const now = next.lanes[index]
      // A stale endpoint gesture cannot inherit another dial's bounds.
      if (now.key !== lane.key) return
      const change = patch(now)
      const updated = { ...now, ...change }
      if (next.lanes[index ? 0 : 1].key === updated.key) return
      if (change.key && !change.unassigned) delete updated.unassigned
      s.setPattern(track, { ...next, lanes: index ? [next.lanes[0], updated] : [updated, next.lanes[1]] })
    }
    // The two factory lanes point at scene controls. Preserve their
    // original endpoints when restoring a song, but offer only destinations
    // installed on this desk when the musician makes a fresh assignment.
    const assigned = !lane.unassigned && lane.key.startsWith('audio') && lane.key !== defaults.lanes[0].key
    const label = (key: string) => (!key ? 'Unassigned' : targetLabel(project.settings, key as Parameter))
    rows.push({
      ...menu(
        prefix + 'target',
        name + 'Destination',
        assigned ? lane.key : '',
        '',
        () => [
          { id: '', label: label('') },
          ...targets()
            .filter(target)
            .map(id => ({
              id,
              label: label(id),
              blocked: id === pattern.lanes[index ? 0 : 1].key && 'Already used by the other lane',
            })),
        ],
        (id, snapshot) => {
          const saved = snapshot as Pick<Lane, 'key' | 'low' | 'high' | 'muted' | 'unassigned'> | undefined
          if (saved) return edit(() => saved)
          if (!id)
            return edit(() => ({
              key: factory.key,
              low: factory.low,
              high: factory.high,
              muted: true,
              unassigned: true,
            }))
          if (!target(id) || id === lane.key) return
          const [, low, high] = controls[id]
          edit(now => ({ key: id, low, high, muted: assigned && now.muted }))
        },
        label,
      ),
      snapshot: () => ({
        key: lane.key,
        low: lane.low,
        high: lane.high,
        muted: lane.muted,
        ...(lane.unassigned && { unassigned: true }),
      }),
    })
    if (assigned) {
      const [, min, max, step, unit] = controls[lane.key]
      rows.push(
        toggle(prefix + 'muted', name + 'Mute', lane.muted, muted => edit(() => ({ muted }))),
        toggle(prefix + 'layered', name + 'Layer LFO and SC', !!lane.layered, layered =>
          edit(() => ({ layered })),
        ),
        ...(['low', 'high'] as const).map(field =>
          dial(
            {
              key: prefix + field,
              label: name + (field === 'low' ? 'Low' : 'High'),
              min,
              max,
              step,
              unit,
              value: lane.key === factory.key ? factory[field] : field === 'low' ? min : max,
            },
            lane[field],
            value => edit(() => ({ [field]: value })),
          ),
        ),
      )
    }
    rows.push(
      dial(
        {
          key: prefix + 'length',
          label: name + 'Length',
          min: 1,
          max: steps,
          step: 1,
          value: factory.length,
        },
        lane.length,
        length => edit(() => ({ length })),
      ),
      dial(
        {
          key: prefix + 'glide',
          label: name + 'Glide',
          min: 0,
          max: 100,
          step: 1,
          value: factory.glide,
          unit: '%',
        },
        lane.glide,
        glide => edit(() => ({ glide })),
      ),
      ...lane.values.map((value, i) =>
        dial(
          {
            key: prefix + 'step' + (i + 1),
            label: name + 'Step ' + (i + 1),
            min: 0,
            max: 100,
            step: 1,
            value: factory.values[i] ?? 0,
            unit: '%',
          },
          value,
          v => edit(now => ({ values: now.values.with(i, v) })),
        ),
      ),
    )
  }
  return rows
}
