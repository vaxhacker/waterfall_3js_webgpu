import { boils } from '../sim/boil-away'
import { hasLakeCliff } from '../sim/lake-cliff'
import { hasMixture } from '../sim/liquid-mix'
import { machinePresent } from '../sim/machines'
import { pondActive } from '../sim/pond'
import { type FallsLook, fallsLook } from '../sim/real-falls'
import type { Settings } from '../sim/settings'
import { stainActive } from '../sim/water-stain'
import type { OpeningDetails } from './pipelines'

/** Only the first visit to the plain URL predicts the scene. Recheck the
 * actual settings for every view, including a preview, automation or a cut.
 * Any other material uses the same full program as a direct link. */
export function openingDetails(s: Settings, diving = s.diveEnabled): OpeningDetails {
  const captureSky =
    s.orreryEnabled ||
    !!(
      s.planet ||
      s.moon ||
      s.lunarRadius ||
      s.veilDensity ||
      s.cityTowers ||
      s.cityWorks ||
      s.citySigns ||
      s.cityClouds
    )
  const sky = captureSky || hasLakeCliff(s)
  // The bank shader also handles the console texture filter. Keep all
  // the lighting of the sun, the sky, lamps, lightning and fires live.
  const lighting =
    s.look === 'N64' ||
    s.space !== 'Gorge' ||
    s.pattern !== 'None' ||
    !!(
      s.shardCount ||
      s.lunarRadius ||
      s.sunBPower ||
      s.sunCPower ||
      s.hallBays ||
      s.cityWorks ||
      s.citySluice ||
      s.citySigns ||
      s.outfallCount ||
      s.barrelCount ||
      s.oreForge
    ) ||
    machinePresent(s)
  const water = lighting || s.liquid !== 'Water' || hasMixture(s) || s.dyeEnabled
  const pool = water || diving || s.freeze > 0 || pondActive(s)
  const spray = water || !photographic(s) || diving || s.jetSpray > 0 || s.maskScale > 0
  return {
    sky,
    captureSky,
    rocks: lighting,
    scanned: lighting,
    pool,
    curtain: water,
    glisten: water,
    realCurtain: water,
    realGlisten: water,
    spray,
  }
}

// A cached app can reach Lab before the eager pipeline module. Use the
// same programs in either order so a reload hits the driver's cache.
export function plainOpening(settings?: Settings) {
  return !!settings && !Object.values(openingDetails(settings)).some(Boolean)
}

export function sheetLook(s: Settings): FallsLook {
  return photographic(s) ? fallsLook(s) : ''
}

// The empty look is glassy water. Stained or boiling falls have their
// own programs and keep them while a clean replacement compiles.
export function openingSheet(s?: Settings) {
  if (!s) return ''
  return stainActive(s) || boils(s) ? null : sheetLook(s)
}

export function photographic(s: Settings) {
  return s.look === 'Photorealistic' || s.look === 'Ultra photorealistic'
}
