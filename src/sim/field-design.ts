import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import extra from './field-recordings.json'

// Stored indexes are stable. The original WAV remains the Grains source.
export const fieldRecordings = [
  { file: 'water', name: 'Flowing water', channels: 2, format: 'wav', credit: 'Fg2 · Aug 2008',
    note: 'The original water recording, shared with Grains.',
    source: 'https://commons.wikimedia.org/wiki/File:Flowing-water-100019.ogg' },
  ...extra,
] as const

export const fieldDials = defineDials({
  audioFieldTake: [0, 'Water recording', 0, fieldRecordings.length - 1, 1, '',
    'Choose a stereo or quad recording. Mics can pick out each of the four quad directions. Grains keeps its original sample.'],
  audioNightBank: [0, 'Night glass bank', 0, 1, 1, '',
    'Original adds bells, fog and ice. Marsh radio adds Legowelt frog plucks, organ, electric eels, mutant drums and robot grains. Raise Night glass to hear it on playing instruments.'],
  audioNightGlass: [0, 'Night glass', 0, 100, 1, '%',
    'Raise this while Firefly keys plays in Tiny Acid, or try Rim or Talking drum in Agate. Also colors recorded Grains, Belfry, Hammer, Rivet Beat, Strata and Choir. The field recording stays independent.'],
  audioFieldIn: [0, 'Water loop in', 0, 99, 1, '%',
    'Start the loop here in the full recording. Drag the left marker below the waveform.'],
  audioFieldOut: [100, 'Water loop out', 1, 100, 1, '%',
    'End the loop here. Drag the right marker below the waveform. The loop keeps at least one percent of the recording.'],
  audioFieldAttack: [0, 'Water fade in', 0, 50, 1, '%',
    'Ease in over this portion of each loop. Drag the upper left handle to shape the start.'],
  audioFieldRelease: [0, 'Water fade out', 0, 50, 1, '%',
    'Ease out over this portion of each loop. Drag the upper right handle to shape the end.'],
})
export type FieldDesign = typeof fieldDials.defaults

export function fieldRegion(s: FieldDesign) {
  const start = Math.round(s.audioFieldIn)
  const end = Math.max(start + 1, Math.round(s.audioFieldOut))
  return { start, end, attack: Math.round(s.audioFieldAttack), release: Math.round(s.audioFieldRelease) }
}
export type FieldRegion = ReturnType<typeof fieldRegion>
