import { sphereOptics } from '@waterfallsim/studio/scene/suspended'
import { zones, type Zone } from '@waterfallsim/studio/scene/zones'
import {
  measure,
  tileAt,
  unpackTile,
  type ProbeImage,
  type ProbeRequest,
} from '@waterfallsim/studio/scene/eyedropper'
import { balls, type Settings } from '@waterfallsim/studio/scene/settings'
import { sluice } from '@waterfallsim/studio/scene/foundry'

export type { ProbePoint } from '@waterfallsim/studio/scene/eyedropper'

function formName(s: Settings) {
  if (s.orbMorphHz || (s.orbMorph > 0 && s.orbMorph < 100)) return 'Morphing sphere'
  if (!s.orbMorph) return 'Suspended sphere'
  if (s.orbSpikes) return s.orbRibbons ? 'Spiked ring' : 'Spiked sphere'
  if (!s.orbRibbons) return 'Suspended sphere'
  if (Math.round(s.orbHalfTurns) % 2) return 'Möbius band'
  return s.orbHalfTurns ? 'Twisted ribbon' : 'Liquid hoop'
}

export interface MaterialWeight {
  zone: Zone
  amount: number
}

/** Rgba8unorm coverage of the six explicit layers and residual props.
 * The same normalization as coverageAt in post.wgsl keeps tiny rounding
 * residuals at transparent edges from overstating coverage. */
export function readZoneWeights(dry: Uint8Array, wet: Uint8Array): MaterialWeight[] {
  const bytes = [...dry.subarray(0, 3), ...wet.subarray(0, 3)]
  const total = bytes.reduce((a, b) => a + b, 0)
  bytes.push(Math.max(0, 255 - total))
  return zones
    .map((zone, i) => ({ zone, amount: bytes[i]! / Math.max(255, total) }))
    .filter(item => item.amount > 0)
    .sort((a, b) => b.amount - a.amount)
}

export interface Reading extends ProbeRequest {
  hex: string
  image: ProbeImage
  zone: Zone
  materials?: MaterialWeight[]
  target?: 'Water' | 'Stone' | 'Plants' | 'Sky' | 'Fire' | 'Midtones'
  audio?: 'Falls' | 'Birds' | 'Fire'
  label: string
  detail: string
  position: string
  world?: [number, number, number]
  dye?: { dyeStation: number; dyeAcross: number }
  focalPlane?: number
  closeup?: Partial<Settings> | undefined
}

// The built environment shares the stone grade. In the VRML set only
// the spacecraft and sphere & box sculptures use the props grade.
export function zoneForTag(id: number): Zone {
  if (id === 109) return 'Spray'
  if ((id >= 11 && id <= 40) || id === 95 || (id >= 113 && id <= 115) || id === 120 || id === 121)
    return 'Plants'
  if ((id >= 85 && id <= 94) || id === 96 || id === 97 || id === 99 || id === 102 || id === 111 || id === 122)
    return 'Stone'
  if (id === 123) return 'Pool'
  return 'Props'
}
export const zoneTint = {
  Sky: 'Sky',
  Stone: 'Stone',
  Plants: 'Plants',
  Pool: 'Water',
  Sheet: 'Water',
  Spray: 'Water',
  Props: 'Midtones',
} as const

export function identify(
  id: number,
  s: Settings,
): Pick<Reading, 'label' | 'detail' | 'target' | 'audio'> | undefined {
  if (id === 38)
    return { label: 'Lily pad', detail: `${s.lilyDiameter} cm · ${s.lilyHue}°`, target: 'Plants' }
  if (id === 39)
    return {
      label: 'Water lily',
      detail: `${s.lilySize} cm · ${Math.round(s.lilyOpen * 100)}% open`,
      target: 'Plants',
    }
  if (id === 40)
    return {
      label: s.duckweed ? (s.pondScum ? 'Duckweed & pond scum' : 'Duckweed') : 'Pond scum',
      detail: `Duckweed ${s.duckweed}% · Algae ${s.pondScum}%`,
      target: 'Plants',
    }
  if (id === 48)
    return {
      label: 'Frog',
      detail: `${s.frogLength} cm · ${s.frogHops ? 'Hop interval ' + s.frogHops + ' s' : 'Resting'}`,
    }
  if (id === 109) return { label: s.liquid + ' drop', detail: 'Refracting droplet', audio: 'Falls' }
  if (id === 108) return { label: 'Suspended crystal', detail: `${s.shardLength} m · ${s.shardHue}°` }
  if (id >= 105 && id <= 107) {
    const lamp = (['key', 'fill', 'rim'] as const)[id - 105]!
    return {
      label: ['Key tube', 'Fill tube', 'Rim tube'][id - 105]!,
      detail: `${s[`${lamp}Kelvin`]} K · ${s[`${lamp}Bar`]} m`,
    }
  }
  if (id === 104) return { label: 'CRT monitor', detail: `${s.crtLines} lines · ${s.crtPower}× phosphor` }
  if (id === 103 || id === 110) {
    const { ior, mirror } = sphereOptics(s)
    return {
      label: id === 103 ? 'Suspended sphere' : formName(s),
      audio: 'Falls',
      detail: `IOR ${ior.toFixed(3)} · ${Math.round(mirror * 100)}% silver`,
      target: 'Water',
    }
  }
  if (id >= 96 && id <= 100)
    return {
      label: ['Orb pavilion', 'Windmill', 'Spacecraft', 'Tower', 'Sphere & box'][id - 96]!,
      detail: 'VRML worlds',
    }
  if (id === 102) return { label: 'Office tower', detail: `Window lights · ${s.saverCity}×` }
  if (id === 47) return { label: 'Aquarium fish', detail: `${s.tankShoals} shoals · ${s.tankSize}×` }
  if (id === 63) return { label: 'Checkerball', detail: `${s.checkerBall} m · ${s.checkerSpin} Hz` }
  if (id === 85) return { label: 'Waterfront', detail: 'World', target: 'Stone' }
  if (id === 86) {
    const towers = `${s.cityTowers} ${s.cityTowers === 1 ? 'tower' : 'towers'}`
    const open = s.outfallFlow > 0 && s.freeze < 100 ? Math.round(s.outfallCount) : 0
    const drains = `${open} flowing ${open === 1 ? 'drain' : 'drains'}`
    const detail = sluice(s)
      ? `${s.citySluice} m gate clearance · ${drains}`
      : `${towers} · ${s.cityLift ? `${s.cityLift} m lift` : drains}`
    return { label: 'City works', detail, target: 'Stone' }
  }
  if (id === 87)
    return {
      audio: 'Fire',
      label: 'Steel drum',
      detail: `${s.barrelHeat} K · ${s.barrelFlame} m flames`,
      target: 'Fire',
    }
  if (id === 93)
    return {
      label: 'Swimming pool',
      detail: `Riveria · ${s.resortPitch} m tiles · ${s.resortLamps} lamp pairs`,
      target: 'Stone',
    }
  if (id === 88)
    return { label: 'Gallery', detail: `${s.hallBays} bays · ${s.tileWidth} m tiles`, target: 'Stone' }
  if (id === 89) return { label: 'Gallery light', detail: `${s.tubeKelvin} K · ${s.tubePower}×` }
  if (id === 91 || id === 92)
    return {
      label: id === 91 ? 'Biomechanical ribs' : 'Industrial machinery',
      detail: 'Machine Garden',
      target: 'Stone',
    }
  if (id === 111)
    return { label: 'Observatory', detail: `${s.palaceSpan} m gate · ${s.palaceBays} bays`, target: 'Stone' }
  if (id === 122)
    return {
      label: 'Ice front',
      detail: `${s.frontHeight} m high · ${s.frontDistance} m away`,
      target: 'Stone',
    }
  if (id === 123) return { label: 'Sea', detail: 'In front of the ice', target: 'Water' }
  if (id === 94) {
    const teeth = Math.round(s.maskFangs) + (s.maskJaw && s.maskTusks ? 6 : 0)
    const ribs = Math.round(s.maskRibs) * 2
    const count = `${teeth} ${teeth === 1 ? 'tooth' : 'teeth'}${ribs ? ` · ${ribs} ribs` : ''}`
    return { label: 'Spillway mask', detail: `${count} · ${s.maskScale}×`, target: 'Stone' }
  }
  if (id === 90)
    return { label: 'Carved stone', detail: `Cloud Terraces · ${s.terraceLevels} tiers`, target: 'Stone' }
  const plant: Record<number, string> = {
    11: 'Leaf',
    12: 'Branch',
    13: 'Foliage',
    17: 'Fern',
    18: 'Grass',
    19: 'Seed head',
    20: 'Hemp',
    21: 'Shrub',
    22: 'Wood',
    23: 'Vine',
    24: 'Ivy leaf',
    25: 'Creeper flower',
    27: 'Fern',
    28: 'Shrub',
    29: 'Shrub',
    30: 'Branching vine',
    31: 'Branching leaf',
    32: 'Branching flower',
    33: 'Clinging root',
    34: 'Palm trunk',
    35: 'Palm frond',
    95: 'Evergreen',
    36: 'Mushroom',
    37: 'Tendril',
    113: 'Tree root',
    114: 'Mangrove leaf',
    115: 'Poppy',
    120: 'Christmas tree',
    121: 'Redwood',
  }
  if (plant[id])
    return {
      label: plant[id]!,
      target: 'Plants',
      detail:
        id === 36
          ? s.mushroom + ' · ' + s.fungi + ' caps'
          : id === 20
            ? 'Hemp · ' + s.hemp + ' stems'
            : id >= 30 && id <= 33
              ? `Side shoots ${Math.round(s.branchForks * 100)}% · Need for water ${Math.round(s.branchThirst * 100)}%`
              : 'Wind ' + s.wind.toFixed(1) + ' m/s · ' + s.look,
    }
  const prop: Record<number, string> = {
    41: 'Macaw',
    42: 'Bat',
    43: 'Hearth wood',
    44: 'Reef fish',
    45: 'Manta ray',
    46: 'Moon jelly',
    51: 'Skipping stone',
    81: 'Ball',
    82: 'Oil drum',
    83: 'Rubber duck',
    61: 'Flying toaster',
    62: 'Buttered toast',
    116: 'Roof worker',
    118: 'Deer',
    124: 'Horse',
    119: 'Christmas decoration',
  }
  const label = prop[id] ?? (id >= 52 ? balls[id - 52] : undefined)
  if (!label) return
  if (id === 61 || id === 62)
    return { label, detail: `${s.toastFlap.toFixed(2)} Hz · ${Math.round(s.toastHeat * 100)}% brown` }
  if (id === 116) return { label, detail: 'Power station' }
  if (id === 124) return { label, detail: 'Hey Dude!' }
  if (id === 119) return { label, detail: s.xmasTheme }
  if (id === 118) return { label, detail: `${s.deerKind} · ${s.deer} on the bank` }
  if (id === 43)
    return { audio: 'Fire', label, detail: s.fire ? 'Hearth · ' + s.warmth + ' K' : 'Wood', target: 'Fire' }
  return {
    label,
    ...(id === 41 ? { audio: 'Birds' as const } : {}),
    detail:
      id >= 44 && id <= 46
        ? 'Swimming · ' + s.swimSpeed.toFixed(2) + '×'
        : id === 41
          ? s.birdDetail + ' · ' + s.birds + ' birds'
          : id === 42
            ? s.bats + ' bats'
            : 'Gravity ' + s.gravity.toFixed(1) + ' m/s²',
  }
}
// Read one depth sample and wave-grid cell. The raw alpha distinguishes
// a transparent falling sheet from a rounded material ID on opaque geometry.
export function readColor(bytes: ArrayBuffer, format: GPUTextureFormat) {
  const one = tileAt({ x: 0, y: 0 }, { width: 1, height: 1 })
  return measure(unpackTile(bytes, 16, format, 'Display', one), 1).hex
}
