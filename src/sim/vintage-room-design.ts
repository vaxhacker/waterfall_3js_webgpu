import { gateSeconds } from '@waterfallsim/studio/audio/room-burst'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { gridDrive, valveBias, valveModel, valveSag } from '@waterfallsim/studio/scene/valve-design'

export const tankNames = ['Impulse', 'Clock hall', 'Steel plate', 'Three springs', 'Gated bloom'] as const
export const tankNotes = [
  'Plays the chosen impulse through the usual room controls.',
  'Eight moving delays, early walls and block floating point memory at up to 24 kHz.',
  'A tensioned sheet with two pickups and a dense, dispersive upper tail.',
  'Three different mechanical paths. Listen for the chirp after a hit.',
  'A finite spray of reflections for every arrival. Motion shifts the buildup.',
] as const
export const vintageRoom = defineDials({
  audioTankModel: [0, 'Vintage space', 0, tankNames.length - 1, 1, '',
    'Change the wet response. Impulse keeps the selected recorded or synthesized space. The other choices run a dedicated live tank.'],
  audioTankBlend: [100, 'Tank blend', 0, 100, 1, '%',
    'Balance the selected impulse with the vintage space. At 100% the impulse is silent. Area blend controls the scene reflections separately.'],
  audioTankDecay: [2.4, 'Tank decay', .3, 12, .1, 's',
    'Set the nominal 60 dB decay of the feedback paths or the length of the gated bloom. Darkening the tank shortens high notes.'],
  audioTankDark: [40, 'Darkness', 0, 100, 1, '%',
    'Absorb more treble on each return or soften the taps in Gated bloom. The main Reverb cutoff applies to both paths.'],
  audioTankMotion: [32, 'Motion', 0, 100, 1, '%',
    'Vary the delay lengths inside the vintage space. At zero they hold still. In Gated bloom turn up for a slower attack.'],
  audioTankValve: valveModel,
  audioTankGrid: gridDrive,
  audioTankCathode: valveBias,
  audioTankSag: valveSag,
})
export type TankFrame = typeof vintageRoom.defaults
export const tankFields = Object.keys(vintageRoom.defaults) as (keyof TankFrame)[]
export const tankDuration = (s: TankFrame) => Math.round(s.audioTankModel) === 4 ? gateSeconds(s.audioTankDecay) : s.audioTankDecay
