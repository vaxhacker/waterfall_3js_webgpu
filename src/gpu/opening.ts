import { boils } from '@waterfallsim/studio/scene/boil-away'
import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { hasMixture } from '@waterfallsim/studio/scene/liquid-mix'
import { machinePresent } from '@waterfallsim/studio/scene/machines'
import { pondActive } from '@waterfallsim/studio/scene/pond'
import { type FallsLook, fallsLook } from '@waterfallsim/studio/scene/real-falls'
import { horizons } from '@waterfallsim/studio/scene/setting-options'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import { bands } from '@waterfallsim/studio/scene/zones'
import type { OpeningDetails } from '@waterfallsim/studio/graphics/pipelines'
import { photographic } from '@waterfallsim/studio/graphics/render-quality'
export { photographic }

/** The reduced material still applies each zone's tint, exposure, saturation
 * and hue. Restore the shared grade for palettes, EQ, or mask inspection. */
export function sharedGradeNeeded(s: Settings) {
  if (s.gradeBypass || !s.gradeMix) return false
  if (s.paletteAmount) return true
  if (!s.eqMix) return false
  return !!(
    s.neutralTint ||
    s.neutralBrightness ||
    bands.some(i => s[`eq${i}Shift`] || s[`eq${i}Saturation`] || s[`eq${i}Vibrance`] || s[`eq${i}Brightness`])
  )
}

/** Only the first visit to the plain URL predicts the scene. Recheck the
 * actual settings for every view, including a preview, automation or a cut.
 * Any other material uses the same full program as a direct link. */
export function openingDetails(
  s: Settings,
  diving = s.diveEnabled,
  grade = false,
  quick = false,
): OpeningDetails {
  // The first six panoramas replace the entire procedural background.
  // Quick's storm bank still assumes a daylight landscape.
  const backdrop = quick ? horizons.indexOf(s.backdrop) : 0
  const photo = backdrop >= 1 && backdrop <= 6 && s.weather === 'Clear'
  const otherDaylight =
    quick &&
    (!photographic(s) ||
      (!photo && (s.sky !== 'Sunlight' || s.backdrop !== 'Landscape')) ||
      s.space !== 'Gorge' ||
      (s.weather !== 'Clear' && (s.weather !== 'Rain' || grade || s.horizonStyle !== 'None')) ||
      hasLakeCliff(s) ||
      ['Outer space', 'Lunar surface', 'Frozen moon'].includes(s.region) ||
      !!(
        s.lightning ||
        s.neonRidge ||
        s.neonSun ||
        s.aerialHaze ||
        s.sunBPower ||
        s.sunCPower ||
        s.sundogs ||
        s.halo ||
        s.pillar ||
        s.outerArc
      ))
  const captureSky =
    otherDaylight ||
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
  const sky = captureSky || hasLakeCliff(s) || (quick && (grade || s.horizonStyle !== 'None'))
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
  const water = lighting || s.liquid !== 'Water' || hasMixture(s)
  // The clear pool and sheet sample the dye atlas. Spray never does.
  const dye = s.dyeEnabled ? 'dye' : false
  const pool = water || diving || s.freeze > 0 || pondActive(s)
  const spray = water || !photographic(s) || diving || s.jetSpray > 0 || s.maskScale > 0
  return {
    sky,
    captureSky,
    rain: quick && !sky && s.weather === 'Rain',
    rocks: lighting || grade,
    scanned: lighting || grade,
    pool: pool || grade || (quick && dye),
    curtain: water || dye,
    glisten: water || dye,
    realCurtain: water || grade || dye,
    realGlisten: water || grade || dye,
    spray: spray || grade,
    struckCurtain: water,
    struckGlisten: water,
    struckRealCurtain: water,
    struckRealGlisten: water,
    struckSpray: quick && spray,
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
