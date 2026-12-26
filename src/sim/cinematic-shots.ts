import type { Settings } from './settings'

// Start from a gallery scene so edits, undo and sharing follow the usual scene path.
export const cinematicShots = [
  { name: 'Split rock', scene: 'Through the Ferns',
    patch: { frameX: -2.25, frameY: 1.7, aperture: 0, fov: 35, rockScan: 100, textureScale: 1.3 } },
  { name: 'Fern canopy', scene: 'Fernwater Falls',
    patch: { frameX: 3.6, frameY: 1.05, fov: 27, aperture: 0, foreground: 1, foliage: true, fernFlex: 1.1, leafTransmission: 1.4, rockScan: 35 } },
  { name: 'Falling silk', scene: 'Hidden Sanctuary',
    patch: { fov: 27, frameY: 3, sheetTessellation: 2, spray: 40 } },
] as const satisfies readonly { name: string; scene: string; patch: Partial<Settings> }[]
