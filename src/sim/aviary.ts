import { audioDefaults, type AudioDesign } from '@waterfallsim/studio/scene/audio-design'

export const aviaryKeys = [
  'audioCalls', 'audioCallGap', 'audioBirdsong', 'audioNatureDistance', 'audioNatureSeed',
  'audioSongType', 'audioSongPitch', 'audioSongGap', 'audioSongPace', 'audioSongReply',
  'audioSongPan', 'audioSongWidth', 'audioMacaw', 'audioMacawChance',
] as const satisfies readonly (keyof AudioDesign)[]

// Recall only the shape and timing of the three layers. Levels, scene
// macaws and the two controls shared with Crickets stay with the scene.
type Shape = Pick<AudioDesign, Exclude<typeof aviaryKeys[number],
  'audioCalls' | 'audioBirdsong' | 'audioMacaw' | 'audioNatureDistance' | 'audioNatureSeed'>>

const {
  audioCallGap, audioSongType, audioSongPitch, audioSongGap, audioSongPace,
  audioSongReply, audioSongPan, audioSongWidth, audioMacawChance,
} = audioDefaults
const reeds: Shape = {
  audioCallGap, audioSongType, audioSongPitch, audioSongGap, audioSongPace,
  audioSongReply, audioSongPan, audioSongWidth, audioMacawChance,
}

export const aviaryPresets = [
  { name: 'Reed beds', patch: reeds },
  {
    name: 'Dawn duet',
    patch: {
      ...reeds, audioCallGap: 5.6, audioSongGap: 3.9, audioSongPitch: 2, audioSongPace: 1.07,
      audioSongReply: 100, audioSongWidth: 94, audioMacawChance: 18,
    },
  },
  {
    name: 'Upper canopy',
    patch: {
      ...reeds, audioCallGap: 11, audioSongType: 2, audioSongPitch: 1, audioSongGap: 2.5,
      audioSongPace: 1.4, audioSongReply: 66, audioSongPan: -28, audioMacawChance: 51,
    },
  },
  {
    name: 'Riverbank',
    patch: {
      ...reeds, audioCallGap: 14, audioSongType: 3, audioSongPitch: -3, audioSongGap: 7.6,
      audioSongPace: 0.82, audioSongReply: 34, audioSongPan: 22, audioSongWidth: 48, audioMacawChance: 9,
    },
  },
  {
    name: 'Scarlet flight',
    patch: {
      ...reeds, audioCallGap: 9.2, audioSongType: 4, audioSongPitch: -2, audioSongGap: 4.2,
      audioSongPace: 1.26, audioSongReply: 12, audioSongWidth: 85, audioMacawChance: 90,
    },
  },
  {
    name: 'Evening flute',
    patch: {
      ...reeds, audioCallGap: 19, audioSongType: 5, audioSongPitch: -5, audioSongGap: 12,
      audioSongPace: 0.68, audioSongReply: 83, audioSongWidth: 100, audioMacawChance: 6,
    },
  },
] satisfies { name: string; patch: Shape }[]

// Both perches converge at full pan. Keep the scale in sync with
// songPhrase even when the second bird doesn't answer this time.
export function songPerches(pan: number, width: number) {
  const separation = (100 - Math.abs(pan)) * width * 0.01
  return { left: pan - separation, right: pan + separation }
}
