/**
 * Gate, for any strip: sound above a line passes as it is, sound below it is
 * closed off. Its dials and its starting sounds. The sound is in gate-kernel.ts.
 */
import { defineDials } from './dials'

export const gate = defineDials({
  audioGateThreshold: [-42, 'Threshold', -80, 0, 0.1, 'dB',
    'Sound above this line opens the gate. Raise it until the noise between the notes is gone.'],
  audioGateFloor: [-80, 'Floor', -80, 0, 1, 'dB',
    'How much is left while the gate is closed. The lowest setting is silence. Try −12 dB to only turn the quiet parts down.'],
  audioGateAttack: [1, 'Attack', 0.1, 100, 0.1, 'ms',
    'How fast the gate opens. Short keeps the hit of a drum, long fades each note in.'],
  audioGateHold: [60, 'Hold', 10, 1000, 1, 'ms',
    'How long the gate stays open after the sound has dropped below the line.'],
  audioGateRelease: [180, 'Release', 5, 2000, 1, 'ms',
    'How fast the gate closes after that. Short cuts the sound off, long lets it fade.'],
  audioGateLowCut: [0, 'Ignore below', 0, 600, 1, 'Hz',
    'The gate hardly listens to anything lower than this. The sound itself keeps its lows.'],
  audioGateBypass: [0, 'Bypass', 0, 1, 1, '',
    'Pass the original sound and keep the settings.'],
})
export type GateKey = keyof typeof gate.defaults
export interface GateFrame extends Record<GateKey, number> {
  /** How loud the sound arrives beside a volume of 55. On Master the volume
   * comes first, and turning it down must not close the gate. */
  loudness: number
}
export const gateFields = Object.keys(gate.defaults) as GateKey[]

/** Whether these settings can close at all. */
export const gateWorks = (bypass: number, floor: number) => bypass < .5 && floor < 0

const { audioGateBypass: _bypass, ...start } = gate.defaults
/** Starting sounds. Power stays as it is. */
export const gatePresets = {
  'Clean pauses': start,
  // Hits only, with the ring of the room cut away. Rumble does not open it.
  'Tight drums': { ...start, audioGateThreshold: -30, audioGateAttack: 0.3, audioGateHold: 40, audioGateRelease: 60, audioGateLowCut: 40 },
  // Behind a reverb: the big room stands for a moment and is gone.
  'Cut the room': { ...start, audioGateThreshold: -34, audioGateAttack: 0.5, audioGateHold: 220, audioGateRelease: 25 },
  // For water and voices: the quiet parts step back and stay audible.
  'Step back': { ...start, audioGateThreshold: -32, audioGateFloor: -12, audioGateAttack: 15, audioGateHold: 150, audioGateRelease: 600 },
} satisfies Record<string, typeof start>
