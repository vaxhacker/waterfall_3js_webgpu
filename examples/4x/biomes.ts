import type { Environment, Region } from '@4xsimulator/sdk/surface'

const rad = Math.PI / 180
function unit(n: number) {
  return Math.max(0, Math.min(1, n))
}

function degrees(n: number) {
  return Math.round(Math.max(-240, Math.min(500, n)) * 10) / 10
}

// A drifting oval deflects the neighboring jets. Wrap longitude before measuring
// the distance so that a vortex crossing the date line stays in one piece.
function clouds(env: Environment, lat: number, lon: number): Region {
  const x = ((lon + 540 + (env.seed % 360) + (env.turn % 120) * 3) % 360) - 180
  const y = lat - (env.seed % 2 ? -1 : 1) * (14 + ((env.seed >>> 8) % 20))
  const r2 = (x / 18) ** 2 + (y / 8) ** 2
  const wave = Math.cos(lat * rad) * (2 * Math.sin(x * rad * 3) + Math.sin(x * rad * 9))
  const band = lat + wave + 0.8 * x * Math.max(0, 1 - r2 / 3) ** 2
  const jet = Math.sin(band * rad * 18) + 0.35 * Math.cos(band * rad * 42)
  const anomaly = 6 * jet + 8 * Math.max(0, 1 - r2) + env.season * lat * 0.001
  let biome = 'Jet belt'
  if (r2 < 0.09) biome = 'Storm eye'
  else if (r2 < 1) biome = 'Vortex'
  else if (Math.abs(lat) > 72) biome = 'Polar hood'
  else if (jet < -0.65) biome = 'Updraft'
  else if (jet < 0.4) biome = 'Cloud deck'
  return {
    height: 0,
    temperature: degrees(env.temperature + anomaly),
    rain: 0,
    biome,
    fertility: 0,
    ice: false,
    ocean: false,
    river: 0,
  }
}

function biomeFor(env: Environment, cell: Region, wet: number) {
  const { ocean, ice, height, temperature, river } = cell
  if (ocean) {
    if (ice) return 'Sea ice'
    if (temperature >= 100) return 'Steam basin'
    if (env.climate === 'Toxic') return 'Brine sea'
    return height > -350 ? 'Shallows' : 'Open ocean'
  }
  if (ice) return temperature < -10 ? 'Glacier' : 'Snowfield'
  if (env.pressure < 1) return 'Airless rock'
  if (env.climate === 'Toxic') return wet > 0.65 ? 'Acid marsh' : 'Sulfur flats'
  if (env.climate === 'Crystal') return height > 1600 ? 'Crystal spires' : 'Quartz field'
  if (env.climate === 'Volcanic' && (temperature > 40 || wet < 0.2)) return 'Basalt wastes'
  if (!env.water) return env.climate === 'Desert' ? 'Salt flats' : 'Regolith'
  if (temperature >= 52) return 'Scorched rock'
  if (height > 3900) return 'Alpine rock'
  if (temperature < 5) return 'Tundra'
  if (river > 0.35 && height < 1200) return 'Floodplain'
  if (wet < 0.2) return 'Desert'
  if (wet < 0.43) return 'Steppe'
  if (temperature < 12) return 'Taiga'
  if (temperature >= 23 && wet > 1.22) return 'Rainforest'
  if (wet > 0.85) return 'Forest'
  return temperature > 23 ? 'Savanna' : 'Grassland'
}

/** Seasonal surface conditions at the supplied latitude and longitude in degrees.
 * Rain includes snow as water equivalent. Fertility measures open-air cropland. */
export function region(
  env: Environment,
  lat: number,
  lon: number,
  height: number,
  moisture: number,
  river: number,
): Region {
  if (env.climate === 'Gas giant') return clouds(env, lat, lon)

  const ocean = height < 0
  const elevation = Math.max(0, height)
  const north = Math.sin(lat * rad)
  // The area-weighted mean of sin²(latitude) is 1/3. Water and dense air
  // soften seasonal swings, and elevated ground cools by 5 °C per km.
  const season = Math.sin(env.season * rad) * north * (ocean ? 16 : 38)
  const contrast = 1.3 / (1 + env.pressure * 0.003)
  // A meandering circulation shifts the rain belts and ocean ice margin.
  const current = (1 - north * north) * Math.sin((3 * lon + (env.seed % 360)) * rad + 5 * north)
  const eddies = ocean
    ? Math.cos(lat * rad) *
      (3.5 * Math.sin(9 * lon * rad + 15 * current + north * 7) +
        1.5 * Math.cos(29 * lon * rad + 12 * current - north * 19))
    : 0
  const thermal = (1 / 3 - north * north) * 44 + season + (0.5 - moisture) * 5 + 5 * current + eddies
  const temperature = degrees(env.temperature + thermal * contrast - elevation * 0.005)
  const ice = env.water > 0 && temperature <= (ocean ? -2 : 0) && (ocean || moisture > 0.12 || river > 0)

  // The wet equatorial band migrates with the sun. Moisture from the terrain
  // accounts for local shelter and exposure within each latitude belt.
  const belt = Math.abs(lat - env.season * 0.42 - 6 * current)
  const uplift = 0.23 + 0.77 * unit(1 - belt / 25) + 0.48 * unit(1 - Math.abs(belt - 52) / 22)
  const supply = unit(env.pressure / 60) * Math.sqrt(unit(env.water / 60))
  const evaporation = unit((temperature + 32) / 52) * unit((100 - temperature) / 40)
  const rain = Math.round(350 * supply * evaporation * uplift * (0.1 + 0.9 * moisture))

  // The drainage map contains potential channels. Frozen ground and exhausted
  // water supplies stop flow, while rivers can irrigate dry lowlands.
  const flow = temperature <= 0 || ocean ? 0 : river * supply * evaporation
  const wet = (rain + flow * 100) / (70 + Math.max(0, temperature - 10) * 2)
  const warmth = unit((temperature - 1) / 17) * unit((48 - temperature) / 21)
  const soil = unit(1 - elevation / 5000) * (env.climate === 'Crystal' ? 0.3 : 1)
  const air = unit(env.pressure / 70) * unit((300 - env.pressure) / 140)
  const fertility =
    ocean || ice || env.climate === 'Toxic' ? 0 : Math.round(100 * soil * warmth * unit(wet) * air)
  const cell = { height, temperature, rain, biome: '', fertility, ice, ocean, river: flow }
  cell.biome = biomeFor(env, cell, wet)
  return cell
}
