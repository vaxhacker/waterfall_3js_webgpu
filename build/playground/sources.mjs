import { mixerBuses } from '../../src/audio/mixer/strip-catalog'
import { controls } from '../../src/sim/settings'
import { alone, readySounds } from '../ready-sounds.mjs'

// Follow the strip order. Include every source, even those without presets.
export const sources = mixerBuses.flatMap(({ id, name, sources }) => sources.map(key => ({
  id, key, label: sources.length === 1 ? name : name + ' · ' + controls[key][0],
  sounds: key === 'audioField' ? readySounds[key] : [{ name: 'Default', patch: {} }, ...(readySounds[key] ?? [])],
})))

export function audition(key, index, volume = 30) {
  const source = sources.find(item => item.key === key)
  const sound = source?.sounds[index]
  if (!sound) throw Error('Choose a source and starting sound')
  const scene = alone(key, sound.patch, 55)
  // A preset may set several levels. The top selector auditions one layer.
  for (const item of sources) if (item.key !== key) scene[item.key] = 0
  scene.audioLevel = volume
  return scene
}
