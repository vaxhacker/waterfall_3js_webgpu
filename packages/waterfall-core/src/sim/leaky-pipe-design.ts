import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const leakyPipe = defineDials({
  audioLeakyPipe: [0, 'Leak volume', 0, 100, 1, '%', 'Level of the dripping water before its mixer strip.'],
  audioLeakyPipeRate: [42, 'Drips per minute', 0, 300, 1, '', 'Set zero to play each drop by hand with Drip once.'],
  audioLeakyPipeScatter: [44, 'Irregularity', 0, 100, 1, '%', 'Vary the time between drops. At zero the tap keeps a steady beat.'],
  audioLeakyPipePitch: [1160, 'Plink', 300, 3000, 10, 'Hz', 'A bigger bubble makes a lower plink.'],
  audioLeakyPipeRing: [32, 'Pipe resonance', 0, 100, 1, '%', 'Let the hollow pipe ring after each impact.'],
  audioLeakyPipeWidth: [22, 'Stereo width', 0, 100, 1, '%', 'Scatter the landings to either side of the tap.'],
})

function leak(name: string, audioLeakyPipeRate: number, audioLeakyPipeScatter: number,
  audioLeakyPipePitch: number, audioLeakyPipeRing: number, audioLeakyPipeWidth: number) {
  return { name, patch: { audioLeakyPipeRate, audioLeakyPipeScatter, audioLeakyPipePitch, audioLeakyPipeRing, audioLeakyPipeWidth } }
}
export const leakyPipePresets = [
  leak('Loose tap', 42, 44, 1160, 32, 22),
  leak('Copper tank', 24, 18, 620, 94, 12),
  leak('Cracked elbow', 198, 92, 1870, 46, 76),
]
