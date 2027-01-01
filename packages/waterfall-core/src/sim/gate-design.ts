/**
 * Gate, for any strip: sound above a line passes as it is, sound below it is
 * closed off. Its dials and its starting sounds. The sound is in gate-kernel.ts.
 */
import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import gateDials from './config/inserts/gate.json'

export const expansionFields = [
  'audioGateExpand', 'audioGateRatio', 'audioGateKnee', 'audioGateGap',
  'audioGateHighCut', 'audioGateFocus', 'audioGateMix',
] as const

export const gate = configuredDials(gateDials, [
  'audioGateThreshold', 'audioGateFloor', 'audioGateAttack', 'audioGateHold', 'audioGateRelease',
  'audioGateLowCut', 'audioGateBypass', ...expansionFields,
])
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
  'Soft shoreline': { ...start, audioGateExpand: 1, audioGateRatio: 1.6, audioGateKnee: 12, audioGateGap: 1, audioGateFloor: -18, audioGateThreshold: -32, audioGateHold: 30, audioGateRelease: 320 },
  'Close voice': { ...start, audioGateExpand: 1, audioGateRatio: 2.5, audioGateGap: 2, audioGateFloor: -24, audioGateLowCut: 70, audioGateHighCut: 6900, audioGateFocus: -75, audioGateRelease: 240 },
  'Wide spray': { ...start, audioGateExpand: 1, audioGateRatio: 4, audioGateKnee: 3, audioGateThreshold: -36, audioGateFocus: 85, audioGateMix: 80, audioGateHold: 20, audioGateRelease: 90 },
} satisfies Record<string, typeof start>
