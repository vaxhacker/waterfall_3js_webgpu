import { type SongControl, studio, toggle } from '@waterfallmusic/sdk/explorer-controls'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { studioApp } from '@waterfallmusic/sdk/track-devices'
import { inputEQControls } from '@waterfallsim/sdk/audio/eq/bands'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { channels, type Parameter } from '@waterfallsim/studio/scene/settings'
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
const modulation = new Set<string>([
  ...voices.flatMap(voice => voice.keys),
  ...chainKeys,
  ...eq,
  'octopusInput',
])
const musicTarget = (key: Parameter) => modulation.has(key) || isMacro(key) || !!mixerAddress(key)

export function studioFolders(project: MusicProject): StudioFolder[] {
  const power = (id: StudioModulator) => {
    const app = studioApp(project, id)
    return toggle('power', 'Power', !app.bypassed, on => app.setBypassed(!on))
  }
  const settings = project.settings
  const { routes, octopus } = settings
  // Read the saved routes, including zero amounts and bypassed apps. A
  // disconnected socket can still remember its last amount and range.
  const connected = (Object.keys(routes) as Parameter[]).filter(musicTarget)
  const from = (bit: number) => connected.filter(key => (routes[key] ?? 0) & bit)
  const destinations = (
    app: StudioModulator,
    keys: Parameter[],
    reveal?: SongControl['studioKey'],
  ): StudioFolder[] => {
    if (!keys.length) return []
    // Edit the routed parameter here, but open the voice that sends to it.
    const controls = keys.map(key => ({
      ...studio(project, key, targetLabel(settings, key)),
      ...(reveal && { reveal }),
    }))
    return [{ id: 'destinations', label: 'Destinations', app, controls }]
  }

  const source = octopus.source
  const inputs = [power('octopus'), studio(project, 'octopusInput', settingLabel('octopusInput'))]
  if (!octopus.mix && source !== 'octopusInput' && musicTarget(source))
    inputs.push(studio(project, source, 'Source · ' + targetLabel(settings, source)))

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
        children: destinations('lfo', from(1 << i), `sync${id}`),
      })),
    },
    {
      id: 'sensor',
      label: instruments.sensor.title + ' · Sidechain',
      app: 'sensor',
      controls: [power('sensor'), ...chainKeys.map(key => studio(project, key, settingLabel(key)))],
      children: [
        ...destinations('sensor', from(16)),
        {
          id: 'eq',
          label: 'Input EQ',
          app: 'sensor',
          controls: eq.map(key => studio(project, key, settingLabel(key))),
        },
      ],
    },
    {
      id: 'octopus',
      label: instruments.octopus.title,
      app: 'octopus',
      controls: inputs,
      children: destinations('octopus', octopus.targets.map(target => target.key).filter(musicTarget)),
    },
  ]
}
