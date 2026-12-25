import { palaceRecipes } from '../../buildings/palace'
import { dissolve, shoot } from '../shoot'

const shot = shoot({
  region: 'Open highlands', bed: 'Slate', horizonStyle: 'Basalt fjord', horizonHeight: .63,
  rockHeight: .46, rockWidth: .82, opening: 2.95, bankStart: .38,
  skyBlur: .53,
  ambient: 1.34, penumbra: 1.7, grain: 0, haze: .41, shafts: 14,
  drift: .11, panArc: 3.3, tiltArc: .54, breath: .11,
  waterfallShape: 'Veil', flow: 10.5, lip: 1.43, wind: .09, wetness: 83,
  mist: 34, mistOpacity: .23, mistSize: .75, foam: 55, spray: 44,
  reflection: 123, tintWaterHue: 183, tintWaterAmount: 18, bloom: 18,
  foliage: false, normal: 41, swell: .37, sun: 36, elevation: 23,
  keyPower: 12, keyX: -3.93, keyY: 8.1, keyZ: 1.07, keyHue: 36, keyColor: .73, keyCone: 180,
  rimPower: 6, rimHue: 192, rimX: .41, rimY: 4.5, rimZ: -1.9, rimColor: .71, rimCone: 180,
}, ['A Wizard’s Palace', 'wizard', 'palace', 'castle', 'fantasy', 'architecture'])

export const palaceScenes = [
  shot('A Wizard’s Palace', 'Lanterns under the aurora',
    'A crooked hat drifts below the observatory. No one answers the bell.', 'Ambient drift', {
      ...palaceRecipes['Star gate'], terrainSeed: 8042,
      sky: 'Moonlight', backdrop: 'Aurora', skyYaw: 89, skyPower: .47, exposure: -.42,
      frameYaw: -15, frameX: -.72, frameZ: -2.76, frameY: 5.04,
      frameRadius: 23, framePitch: -9.76, fov: 53, panArc: 2.9,
      foliage: true, shrubs: 24, pines: 6, groundFog: 9, fireflies: 18,
      audioRoar: 19, audioField: 14, audioSpray: 9, audioGrains: 22,
      audioPad: 42, audioRoot: 110, audioBells: 31, audioBellWidth: 75, audioChoir: 16,
      audioEcho: 24, audioCutoff: 4950, audioPredelay: 99,
    }, dissolve(33, 4), ['bell', 'lantern', 'wizard hat']),
  shot('The Missing Astronomer', 'One hat, still afloat',
    'A brass bell hangs over the brim. On the far shore the lights burn all night.', 'Rain glass', {
      ...palaceRecipes['Lantern court'], terrainSeed: 1976, frameYaw: -27.5,
      frameX: -.56, frameY: 1, frameZ: 4.53, framePitch: 7.64, frameRadius: 8.4, fov: 39,
      tiltArc: .66, panArc: 2.2, sky: 'Sunset', backdrop: 'Spruit sunrise', skyPower: .52,
      skyYaw: -21, sun: -43, elevation: 9, mist: 32, groundFog: 2, exposure: -.58,
      flow: 9.5, tintWaterHue: 213, reflection: 118,
      keyPower: 5.2, keyX: 1.66, keyY: 3.34, keyZ: 5.67, keyColor: .45,
      rimPower: 2.5, rimX: -1.6, rimY: 1.8, rimZ: 1.12, rimHue: 193,
      audioField: 9, audioRoar: 12, audioSpray: 7, audioDrops: 36, audioBells: 32,
      audioRoot: 147, audioPad: 25, audioDrift: 32, audioBellWidth: 72,
      audioTempo: 64, tempo: 64, audioLowCut: 127, audioDamping: 4470,
    }, dissolve(27, 4), ['brooch', 'wizard hat', 'close-up']),
  shot('Winter Orrery', 'Last light on the spires',
    'The waterfall keeps moving under a skin of ice.', 'Drones', {
      ...palaceRecipes['Winter spires'], terrainSeed: 6004, frameYaw: -23, framePitch: 4.1,
      frameX: -1.15, frameY: 7.4, frameZ: -2.12, frameRadius: 27.1, fov: 51,
      backdrop: 'Sunset clouds', sky: 'Sunset', skyPower: .42, horizonStyle: 'Glacier peaks', horizonHeight: .39,
      skyYaw: -93, skyBlur: 1.3, moon: 3.43, moonX: -2, moonY: 10.4, moonPhase: -59,
      sun: 43, elevation: 15, exposure: -.81, shafts: 12, groundFog: 7, haze: .55,
      freeze: 34, temperature: -3, weather: 'Snow', rain: 19, frost: 61, flow: 8.1, mist: 44,
      foliage: true, pines: 8, shrubs: 27,
      keyPower: 8, keyY: 6.44, keyHue: 30, rimPower: 3,
      audioRoot: 82, audioRoar: 18, audioSpray: 13, audioGrains: 14,
      audioPad: 31, audioChoir: 25, audioVowel: 69, audioDrift: 31,
      audioBells: 17, audioTempo: 48, tempo: 48, audioTapeBLevel: .1, audioCutoff: 4400,
    }, dissolve(34, 4), ['winter', 'snow', 'ice']),
]
