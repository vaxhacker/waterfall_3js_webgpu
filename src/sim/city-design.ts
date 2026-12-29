import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const city = defineDials({
  audioCityTraffic: [9, '2815 traffic', 0, 30, 1, '/min',
    'Set the average number of cars per minute. Gaps and groups vary. Zero fades all passing cars.'],
  audioCitySpeed: [48, '2815 speed', 20, 88, 1, 'km/h',
    'Set the cruising speed of new cars. Faster cars pass sooner, throw more water and bend further in pitch.'],
  audioCityDistance: [14, '2815 street distance', 4, 80, 1, 'm',
    'Move back from the curb to soften the street. New cars take a wider arc across the stereo field.'],
  audioCityEngines: [66, '2815 engines', 0, 100, 1, '%',
    'Blend the moving engines and the rumble under the wheels. Raise Traffic to hear cars.'],
  audioCitySpray: [76, '2815 tire spray', 0, 100, 1, '%',
    'Bring up the hiss and splashes as tires cross wet asphalt. Raise Traffic to hear cars.'],
  audioCitySkyline: [52, '2815 skyline', 0, 100, 1, '%',
    'Bring up the soft roar of distant streets and the low hum of rooftop fans.'],
  audioCitySirens: [30, '2815 distant sirens', 0, 100, 1, '%',
    'Hear a faint rising and falling call from several blocks away. Calls drift by about once every minute or two.'],
  audioCityChords: [43, '2815 chords', 0, 100, 1, '%',
    'Fade in slow, overlapping chords tuned to Root pitch. Each hangs for 30 to 60 seconds, independent of tempo.'],
  audioCityDetune: [6, '2815 chord detune', 0, 18, 0.5, 'ct',
    'Spread the paired synth voices either side of the pitch. Raise Chords to hear the beating.'],
  audioCityTone: [59, '2815 tone', 0, 100, 1, '%',
    'Open the low-pass filter across the whole city. Lower it to listen from behind glass.'],
  audioCityWidth: [83, '2815 stereo width', 0, 100, 1, '%',
    'Spread the street across the speakers. Zero folds the city to mono.'],
  audioCity: [0, '2815 level', 0, 100, 1, '%',
    'Send the city to the 2815 strip. Presets keep this level.'],
})
export type City = typeof city.defaults
const { audioCity: _level, ...local } = city.defaults
function preset(name: string, description: string, patch: Partial<typeof local>) {
  return { name, description, patch: { ...local, ...patch } }
}

export const cityPresets = [
  preset('After closing', 'A few taxis in the near lane. Soft chords drift under passing wheels.', {}),
  preset('Pink underpass', 'A close, busy street. Wheels spray water across both lanes.', {
    audioCityTraffic: 24, audioCitySpeed: 64, audioCityDistance: 6, audioCitySpray: 92,
    audioCityEngines: 73, audioCitySkyline: 32, audioCityChords: 0, audioCityTone: 78, audioCityWidth: 100,
  }),
  preset('Night bus', 'Slower engines, warm low notes and the passing hiss of a side street.', {
    audioCityTraffic: 6, audioCitySpeed: 31, audioCityDistance: 9, audioCityEngines: 88,
    audioCitySpray: 42, audioCitySirens: 0, audioCityChords: 36, audioCityDetune: 2.5, audioCityTone: 37,
  }),
  preset('Midnight highway', 'Glass and steel above a distant highway. Wide, softly beating chords.', {
    audioCityTraffic: 17, audioCitySpeed: 83, audioCityDistance: 55, audioCityEngines: 48,
    audioCitySkyline: 64, audioCitySirens: 47, audioCityChords: 74, audioCityDetune: 9,
    audioCityTone: 45, audioCityWidth: 97,
  }),
  preset('Room 808', 'Air conditioning and a thin siren through a half-open window.', {
    audioCityTraffic: 4, audioCitySpeed: 42, audioCityDistance: 70, audioCitySpray: 45,
    audioCitySkyline: 89, audioCitySirens: 70, audioCityChords: 0, audioCityTone: 28, audioCityWidth: 41,
  }),
  preset('Crosswalk', 'Wet tires on asphalt with the motors and synth turned down.', {
    audioCityTraffic: 13, audioCitySpeed: 39, audioCityDistance: 5, audioCityEngines: 10,
    audioCitySpray: 100, audioCitySkyline: 25, audioCitySirens: 0, audioCityChords: 0, audioCityTone: 87,
  }),
  preset('Vacancy', 'Just the synth. Long, detuned chords with no street sounds.', {
    audioCityTraffic: 0, audioCitySkyline: 0, audioCitySirens: 0, audioCityChords: 83,
    audioCityDetune: 12, audioCityTone: 51, audioCityWidth: 98,
  }),
]
