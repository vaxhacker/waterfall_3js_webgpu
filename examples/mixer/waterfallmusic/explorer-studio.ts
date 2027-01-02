import { type SongControl, studio, toggle } from '@waterfallmusic/sdk/explorer-controls'
import { octopusControls } from '@waterfallmusic/sdk/explorer-coverage-mix'
import { envelopeFolders, movedBy } from '@waterfallmusic/sdk/explorer-envelopes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { modulatorTitle, studioApp } from '@waterfallmusic/sdk/track-devices'
import { inputEQControls } from '@waterfallsim/sdk/audio/eq/bands'
import { isEnvelope } from '@waterfallsim/studio/scene/envelope-lanes'
import { compressorDefaults } from '@waterfallsim/studio/scene/input-compressor'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { channels, controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { chainKeys } from '@waterfallsim/studio/scene/sidechain-design'
import { isField, settingLabel } from '@waterfallsim/studio/ui/catalog'
import { targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { instruments } from '@waterfallsim/studio/ui/instrument-catalog'
import { mixerAddress } from '@waterfallsim/studio/ui/mixer-address'

export interface StudioFolder {
  id: string
  label: string
  app: StudioModulator
  controls: readonly SongControl[]
  children?: readonly StudioFolder[]
}

// The shared LFO rack also knows the song tempo. Only its four voices
// belong here. The sidechain hears the mix through the input EQ and detector.
const voices = channels.map(id => ({
  id,
  label: 'LFO ' + id,
  keys: instruments.lfo.keys.filter(isField).filter(key => key.endsWith(id)),
}))
const eq = Object.keys(inputEQControls).filter(isField)
const compressor = Object.keys(compressorDefaults).filter(isField)
const modulation = new Set<Parameter>(
  [...voices.flatMap(voice => voice.keys), ...chainKeys, ...eq, ...compressor, 'octopusInput'].filter(
    (key): key is Parameter => Object.hasOwn(controls, key),
  ),
)

export function studioFolders(
  project: MusicProject,
  tracks?: () => ReadonlyMap<Parameter, SongControl>,
): StudioFolder[] {
  const { scene, settings } = project
  const power = (id: StudioModulator) => {
    const app = studioApp(project, id)
    return toggle(
      'power',
      'Power',
      !app.bypassed,
      on => {
        if (project.scene === scene) app.setBypassed(!on)
      },
      true,
      () => !app.bypassed,
    )
  }
  const { routes, octopus } = settings
  let music: Set<Parameter> | undefined
  const available = () => (music ??= new Set([...(tracks?.().keys() ?? []), ...modulation]))
  const musicTarget = (key: Parameter) =>
    isMacro(key) || available().has(key) || (!tracks && !!mixerAddress(key))
  // Reuse the actual owner, so a stale editor in Destinations cannot write
  // through to a replacement track or to another instance of the device.
  const alias = (key: Parameter, prefix = '') => {
    const field = tracks?.().get(key)
    const label = prefix + targetLabel(settings, key)
    return field ? { ...field, label } : studio(project, key, label)
  }
  // Read the saved routes, including zero amounts and bypassed apps. A
  // disconnected socket can still remember its last amount and range.
  const connected = (Object.keys(routes) as Parameter[]).filter(musicTarget)
  const from = (bit: number) => connected.filter(key => (routes[key] ?? 0) & bit)
  const destinations = (app: StudioModulator, keys: Parameter[]): StudioFolder[] => {
    if (!keys.length) return []
    // Keep one standard mapping editor. Its source buttons, amount and
    // range always address the same saved dial as the owning strip.
    const fields = keys.map(key => alias(key))
    return [{ id: 'destinations', label: 'Destinations', app, controls: fields }]
  }

  const source = octopus.source
  const inputs = [power('octopus'), studio(project, 'octopusInput', settingLabel('octopusInput'))]
  if (!octopus.mix && source !== 'octopusInput' && musicTarget(source))
    inputs.push(alias(source, 'Source · '))
  const mix = octopusControls(project, () => [...available()])

  return [
    {
      id: 'lfo',
      label: instruments.lfo.title,
      app: 'lfo',
      controls: [power('lfo')],
      children: voices.map(({ id, label, keys }, i) => ({
        id,
        label,
        app: 'lfo',
        controls: keys.map(key => studio(project, key, settingLabel(key).replace(label + ' · ', ''))),
        children: destinations('lfo', from(1 << i)),
      })),
    },
    {
      id: 'sensor',
      label: instruments.sensor.title + ' · Sidechain',
      app: 'sensor',
      controls: [power('sensor'), ...chainKeys.map(key => studio(project, key, settingLabel(key)))],
      children: [
        // An envelope comes in through the same socket, and has a folder of its own.
        ...destinations('sensor', from(16).filter(key => !isEnvelope(settings.chainLanes[key] ?? 0))),
        {
          id: 'eq',
          label: 'Input EQ',
          app: 'sensor',
          controls: eq.map(key => studio(project, key, settingLabel(key))),
        },
        {
          id: 'compressor',
          label: 'Input compressor',
          app: 'sensor',
          controls: compressor.map(key => studio(project, key, settingLabel(key))),
        },
      ],
    },
    {
      id: 'envelopes',
      label: modulatorTitle('envelopes'),
      app: 'envelopes',
      controls: [power('envelopes')],
      children: envelopeFolders(project, lane =>
        destinations('envelopes', movedBy(settings, lane).filter(musicTarget)),
      ),
    },
    {
      id: 'octopus',
      label: instruments.octopus.title,
      app: 'octopus',
      controls: [...inputs, ...mix.controls],
      children: [
        ...destinations('octopus', octopus.targets.map(target => target.key).filter(musicTarget)),
        ...mix.children,
      ],
    },
  ]
}
