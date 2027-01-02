// The Octopus sound path belongs to the project. Keep its typed controls
// here, and let the Studio assignment functions handle pivots and ranges.
import { dial, type SongControl, toggle } from '@waterfallmusic/sdk/explorer-controls'
import { menu } from '@waterfallmusic/sdk/explorer-coverage-routing'
import type { StudioFolder } from '@waterfallmusic/sdk/explorer-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { drumLanes } from '@waterfallsim/studio/scene/break-score'
import { envelopeLanes, envelopeName } from '@waterfallsim/studio/scene/envelope-lanes'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { grainLanes } from '@waterfallsim/studio/scene/grain-score'
import { type MacroScale, type MacroTarget, macroScales } from '@waterfallsim/studio/scene/macro-dials'
import {
  addArm,
  editArm,
  octopusLimit,
  octopusSource,
  octopusTarget,
  setSource,
} from '@waterfallsim/studio/scene/octopus'
import { type ChainLane, channels, controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import {
  emptyMix,
  type MixLane,
  type MixSource,
  mixModes,
  mixSource,
  type SignalMix,
  sourceLimit,
} from '@waterfallsim/studio/scene/signal-mix'
import { signalName, targetLabel } from '@waterfallsim/studio/ui/input-routing'

function inputLanes(project: MusicProject) {
  return [
    ...[0, 1, 2, 3].map(id => ({
      id: String(id),
      label: signalName(id, project.chain.mode, false),
      group: 'Input',
    })),
    ...[...drumLanes, ...grainLanes].map(({ id, name }) => ({
      id: String(id),
      label: name,
      group: 'Drums & grains',
    })),
    ...envelopeLanes.map(id => ({ id: String(id), label: envelopeName(id), group: 'Envelopes' })),
  ]
}

function sources(project: MusicProject): StudioFolder[] {
  const {
    scene,
    settings: { octopus },
  } = project
  const mix = octopus.mix ?? emptyMix
  const apply = (change: (mix: SignalMix) => Partial<SignalMix>) => {
    if (project.scene !== scene) return
    const now = project.settings.octopus
    const live = now.mix ?? emptyMix
    if (
      live.sources.length !== mix.sources.length ||
      live.sources.some((s, i) => s.lane !== mix.sources[i]?.lane)
    )
      return
    const next = { ...live, ...change(live) }
    // Removing the last source silences the mix. Switching the arms to
    // manual control is an explicit action, just as on the Octopus panel.
    project.tune({ octopus: { ...now, mix: next } })
  }
  const choices = () => [
    { id: '', label: 'Off' },
    ...(!mix.sources.length && octopus.mix ? [{ id: 'direct', label: 'Manual routing' }] : []),
    { id: 'Manual', label: 'Manual' },
    ...channels.map(id => ({ id, label: 'LFO ' + id })),
    ...inputLanes(project),
  ]
  const folders: StudioFolder[] = []
  for (let i = 0; i < Math.min(mix.sources.length + 1, sourceLimit); i++) {
    const letter = 'ABC'.charAt(i)
    const source = mix.sources[i]
    const edit = (patch: Partial<MixSource>) =>
      apply(m => ({ sources: m.sources.map((s, j) => (i === j ? { ...s, ...patch } : s)) }))
    const rows = [
      menu('lane', 'Source ' + letter, String(source?.lane ?? ''), '', choices, id => {
        if (id === 'direct') {
          const live = project.settings.octopus
          if (project.scene === scene && !live.mix?.sources.length)
            project.tune({ octopus: { source: live.source, targets: live.targets } })
          return
        }
        if (!id) {
          if (!source) return
          apply(m => ({
            sources: m.sources.filter((_, j) => i !== j),
            solo: m.solo === i ? -1 : m.solo > i ? m.solo - 1 : m.solo,
          }))
          return
        }
        const lane = (/^\d+$/.test(id) ? (Number(id) as ChainLane | 0) : id) as MixLane
        if (source) edit({ lane })
        else apply(m => ({ sources: [...m.sources, mixSource(lane)] }))
      }),
    ]
    if (source) {
      rows.push(
        toggle('mute', 'Mute', source.mute, mute => edit({ mute })),
        toggle('solo', 'Solo', mix.solo === i, on => apply(() => ({ solo: on ? i : -1 }))),
        dial(
          { key: 'weight', label: 'Weight', min: 0, max: 100, step: 0.1, value: 100, unit: '%' },
          source.weight,
          weight => edit({ weight }),
        ),
        ...(['attack', 'release'] as const).map(key =>
          dial(
            {
              key,
              label: key === 'attack' ? 'Attack' : 'Release',
              min: 0,
              max: 5000,
              step: 0.1,
              value: 0,
              unit: ' ms',
            },
            source[key],
            v => edit({ [key]: v }),
          ),
        ),
      )
      if (source.lane === 'Manual')
        rows.push(
          dial(
            { key: 'manual', label: 'Manual level', min: 0, max: 100, step: 0.1, value: 50, unit: '%' },
            source.manual,
            manual => edit({ manual }),
          ),
        )
    }
    folders.push({ id: letter, label: 'Source ' + letter, app: 'octopus', controls: rows })
  }
  const master = octopus.mix
    ? [
        menu(
          'mode',
          'Mix mode',
          mix.mode,
          emptyMix.mode,
          () => mixModes.map(id => ({ id, label: id })),
          mode => apply(() => ({ mode: mode as SignalMix['mode'] })),
        ),
        toggle('bypass', 'Bypass mix', mix.bypass, bypass => apply(() => ({ bypass }))),
      ]
    : []
  return [{ id: 'mix', label: 'Signal mix', app: 'octopus', controls: master, children: folders }]
}

function armControls(project: MusicProject, arm: MacroTarget, index: number) {
  const { scene } = project
  const { key } = arm
  const edit = (patch: Partial<MacroTarget>) => {
    const { settings } = project
    const current = settings.octopus.targets[index]
    if (project.scene === scene && current?.key === key)
      project.tune(editArm(settings, key, { ...current, ...patch }))
  }
  const [, min, max, step, unit] = controls[key]
  const rows = [
    ...(['low', 'high'] as const).map(field =>
      dial(
        {
          key: field,
          label: field === 'low' ? 'At 0%' : 'At 100%',
          min,
          max,
          step,
          unit,
          value: field === 'low' ? min : max,
        },
        arm[field],
        v => edit({ [field]: v }),
      ),
    ),
    menu(
      'scale',
      'Scale',
      arm.scale ?? 'Auto',
      'Auto',
      () => macroScales.map(id => ({ id, label: id })),
      id => edit({ scale: id as MacroScale }),
    ),
    dial({ key: 'curve', label: 'Curve', min: 0.1, max: 5, step: 0.01, value: 1 }, arm.curve, curve =>
      edit({ curve }),
    ),
  ]
  if (arm.scale === 'Stairs')
    rows.push(
      dial({ key: 'steps', label: 'Steps', min: 2, max: 64, step: 1, value: 8 }, arm.steps ?? 8, steps =>
        edit({ steps }),
      ),
    )
  return rows
}

export function octopusControls(project: MusicProject, targets: () => readonly Parameter[]) {
  const { settings, scene } = project
  const { source, mix, targets: arms } = settings.octopus
  const active = () => project.scene === scene
  const label = (id: string) => (id ? targetLabel(settings, id as Parameter) : 'Off')
  const available = (input: boolean) =>
    targets()
      .filter(
        id => !arms.some(arm => arm.key === id) && (input ? octopusSource(id) : octopusTarget(id, source)),
      )
      .map(id => ({ id, label: label(id) }))
  const controls: SongControl[] = []
  if (!mix)
    controls.push(
      menu(
        'source',
        'Follow control',
        source,
        'octopusInput',
        () => available(true),
        id => {
          if (active() && octopusSource(id)) {
            const patch = setSource(project.settings, id)
            if (patch.octopus) project.tune(patch)
          }
        },
        label,
      ),
    )
  const children = sources(project)
  for (let i = 0; i < Math.min(arms.length + 1, octopusLimit); i++) {
    const arm = arms[i]
    const id = arm?.key
    const address = 'Arm ' + (i + 1)
    const target = menu(
      'destination',
      'Destination',
      id ?? '',
      '',
      () => [{ id: '', label: 'Off' }, ...(id ? [{ id, label: label(id) }] : []), ...available(false)],
      (next, snapshot) => {
        if (!active()) return
        const now = project.settings
        if (now.octopus.targets[i]?.key !== id || now.octopus.source !== source || next === id) return
        if (!next) {
          if (id) project.tune(editArm(now, id, null))
          return
        }
        if (!octopusTarget(next, source)) return
        // Replacing an arm preserves the order of all other sockets and
        // anchors the new destination at the value it has right now.
        const retained = now.octopus.targets.filter(t => t.key !== id)
        const frame = draftFrame(now)
        frame.octopus = { ...now.octopus, targets: retained }
        const patch = addArm(frame, next)
        const fresh = patch.octopus?.targets.at(-1)
        if (!fresh) return
        const previous = snapshot as MacroTarget | undefined
        retained.splice(i, 0, previous?.key === next ? previous : fresh)
        project.tune({ octopus: { ...now.octopus, targets: retained } })
      },
      label,
    )
    children.push({
      id: 'arm' + (i + 1),
      app: 'octopus',
      label: arm ? address + ' · ' + label(arm.key) : address,
      controls: [{ ...target, snapshot: () => arm }, ...(arm ? armControls(project, arm, i) : [])],
    })
  }
  return { controls, children }
}
