import { boils } from '@waterfallsim/studio/scene/boil-away'
import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { hasMixture } from '@waterfallsim/studio/scene/liquid-mix'
import { machinePresent } from '@waterfallsim/studio/scene/machines'
import { pondActive } from '@waterfallsim/studio/scene/pond'
import { type FallsLook, fallsLook } from '@waterfallsim/studio/scene/real-falls'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import type { OpeningDetails } from '@waterfallsim/studio/graphics/pipelines'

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
