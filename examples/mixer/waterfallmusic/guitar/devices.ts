import type { Device, Face, Patch } from '@waterfallmusic/sdk/devices/types'
import {
  cabinetRails,
  capsuleNames,
  guitarRig,
  rigFields,
  rigDials,
  rigOptions,
  rigOutput,
  rigPrograms,
} from '@waterfallmusic/sdk/guitar/design'
import { dryStage, renderEffect, type StereoFrame } from '@waterfallmusic/sdk/guitar/kernel'
import { prepareTubes } from '@waterfallmusic/sdk/guitar/tubes'

// Compile the tubes while the page opens, long before the first Play.
void prepareTubes()

const identity = {
  Pedal: {
    id: 'pedal',
    accent: '#96f4d9',
    surface: '#163d38',
    help: 'Sweep the band driving a feedback pair, shunt pair or biased fuzz stage.',
  },
  Amp: {
    id: 'amp',
    accent: '#ffbf75',
    surface: '#543b2f',
    help: 'Compare the original preamp with four vintage circuits. Gain drives the first grid. Master drives the output tubes.',
  },
  Cabinet: {
    id: 'cabinet',
    accent: '#ffda91',
    surface: '#473625',
    help: 'Place up to eight Field Recorder mics on a modeled speaker, use a studio pair or blend two measured cabinets.',
  },
} as const

/** Music rack devices share immutable descriptions. Each render owns its
 * channels, electrical histories, transformer state and convolution buffers. */
export const guitarDevices = guitarRig.map(title => ({
  ...identity[title],
  title,
  kind: 'effect' as const,
  dials: rigFields[title].map(key => {
    const [value, label, min, max, step, unit] = rigDials[key]
    const choices =
      title === 'Cabinet' && key.endsWith('Model')
        ? capsuleNames
        : title === 'Cabinet' && key.endsWith('Rail')
          ? cabinetRails
          : rigOptions[key as keyof typeof rigOptions]
    return {
      key,
      value,
      label,
      min,
      max,
      step,
      unit,
      advanced: true,
      ...(choices ? { choices: [...choices] } : {}),
    }
  }),
  presets: Object.entries(rigPrograms[title]).map(([name, patch]) => ({
    name,
    patch: { ...patch } as Patch,
  })),
  render: (patch: Patch, frame: StereoFrame) => renderEffect(title, patch, frame),
  // The UI registers the face. Reading a score or rendering audio never
  // needs Lit, a document or a custom element registry.
  face: ({ html, patch, readPatch, change, titled }: Face) =>
    html`<music-guitar .effect=${title} .patch=${patch} .readPatch=${readPatch}
      .change=${change} .titled=${titled}></music-guitar>`,
})) satisfies Device[]

/** The switch inside a guitar device, apart from the bypass of the chain. */
export function guitarPower(id: string): string | undefined {
  const effect = guitarRig.find(title => identity[title].id === id)
  return effect && rigOutput[effect].bypass
}

/** For a validated channel patch. Missing controls default to on and fully wet. */
export function guitarBypassed(id: string, patch?: Readonly<Patch>) {
  if (!patch) return false
  const effect = guitarRig.find(title => identity[title].id === id)
  return !!effect && dryStage(effect, patch)
}

/** Return a single ordered edit. Never save a shortcut ID or replace a
 * device already on the channel. The owning host validates each insertion. */
export function addGuitarRig<T extends { order: readonly string[] }>(
  chain: T,
  edit: (value: T, action: { add: string }) => T,
) {
  if (guitarDevices.some(d => chain.order.includes(d.id))) return
  return guitarDevices.reduce((value, d) => edit(value, { add: d.id }), chain)
}
