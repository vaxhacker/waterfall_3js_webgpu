import type { AppId } from './app-directory'
import { definedNotes } from './apps'

type AppNote = {
  readonly tags: readonly [string, string, string]
  readonly use: string
  readonly lore: string
}

function note(tags: AppNote['tags'], use: string, lore: string): AppNote {
  return { tags, use, lore }
}

/** Each field guide entry pairs an operation the app supports with a fictional
 * detail from the Waterfall Co. Keep the fiction out of keyword matching. */
export const appNotes = {
  ...definedNotes,


  color: note(['image', 'color', 'grading'],
    'Balance color bands, tint materials and adjust the overall grade.',
    'The lab kept its first sunset in a tin of wax crayons.'),


  orbit: note(['tool', 'camera', 'orbit'],
    'Set the viewing angle, distance and smoothing or recenter the camera.',
    'The survey tripod still has a grain of sand in the pan head.'),
  pour: note(['tool', 'water', 'spray'],
    'Shape a nozzle, aim the jets and choose a short or continuous pour.',
    'The fountain shop kept every nozzle it ever tried.'),
  splash: note(['tool', 'water', 'spray'],
    'Set the arc, reach and lift of a burst before tossing water into the air.',
    'A field study of the puddle outside the staff entrance.'),
  skip: note(['tool', 'water', 'stone'],
    'Choose a stone and adjust its radius, spin and sideways curve.',
    'The river keeps the stones. The record book keeps the skips.'),
  drop: note(['tool', 'water', 'objects'],
    'Choose an object and adjust its release height, size and buoyancy.',
    'The rubber duck is the only member of staff licensed to go over the lip.'),
  loupe: note(['tool', 'camera', 'zoom'],
    'Set the magnification and size of the inspection lens.',
    'The field naturalist used it to count rainbows in one drop.'),
  speed: note(['tool', 'motion', 'time'],
    'Slow the simulation down or speed it up while you explore the scene.',
    'The brass stopwatch has a second hand for river time.'),


  falls: note(['audio', 'water', 'nature'],
    'Mix the roar of falling water with the finer sound of spray.',
    'The first take soaked both microphones.'),
  fire: note(['audio', 'fire', 'nature'],
    'Shape the crackle and low roar of the fire in the soundtrack.',
    'A small tape reel marked “Embers, side B.”'),
  birds: note(['audio', 'nature', 'birds'],
    'Bring bird calls into the soundscape and vary their activity.',
    'The aviary has an answering service run by a macaw.'),
  crickets: note(['audio', 'nature', 'insects'],
    'Build a night chorus of cricket calls and vary its rhythm.',
    'A little reed cage hangs in the open window of the station.'),
  field: note(['audio', 'samples', 'nature'],
    'Choose a field recording, trim its loop and shape its envelope.',
    'A reel of river sounds from a suitcase found in the reeds.'),
  apollo: note(['audio', 'samples', 'space'],
    'Scatter real mission recordings, radio calls and telemetry through the mix.',
    'A patch cord from Mission Control reaches the pump house.'),
  scripture: note(['audio', 'samples', 'voice'],
    'Space spoken passages through the mix, or read them on its beat.',
    'Someone slipped a punched card between the pages of Amos.'),
  spectra: note(['audio', 'visualizer', 'analysis'],
    'Choose a signal and inspect its spectrum, waveform and movement.',
    'The sound engineer drew a river where the graph paper ended.'),
  grains: note(['audio', 'samples', 'granular'],
    'Turn tiny slices of sound into a moving cloud of grains.',
    'A flour mill for sound, right down to the dust on the floor.'),
  mixer: note(['audio', 'mix', 'effects'],
    'Balance every channel, shape its tone and send it to Echo and Reverb. Press L to open it.',
    'The desk came from a river ferry. The faders still know the crossing.'),
  input: note(['audio', 'sidechain', 'mic'],
    'Move sliders with a tab, file, mic or the Mixer. Press O to open it.',
    'One socket in the wall is labeled “the outside.”'),
  metal: note(['audio', 'metal', 'noise'],
    'Layer industrial noise and tune the metallic texture.',
    'An empty foundry with one machine still running.'),
  spirit: note(['audio', 'radio', 'noise'],
    'Sweep through static and passing bands of radio noise.',
    'The dial has one extra station after midnight.'),

  timeline: note(['video', 'tour', 'motion'],
    'Arrange scenes, shape the transitions between them and set the title that opens the tour.',
    'A strip of tape marks the route from the headwaters to the sea.'),
  onair: note(['system', 'twitch', 'streaming'],
    'Stream the falls to your Twitch channel straight from this browser.',
    'The red lamp came from the station that covered the 1962 flood.'),
  orbita: note(['audio', 'tempo', 'tuning'],
    'Set the shared tempo, swing, root note and tuning.',
    'An orange clock salvaged from a riverside tracking station.'),
  widget: note(['system', 'performance', 'meters'],
    'Read frame timing, rendering load and audio latency while the scene runs.',
    'The control room keeps this gauge in sight of the red telephone.'),
  encascada: note(['educational', 'encyclopedia', 'nature'],
    'Look up famous waterfalls, work the diagrams and load a matching scene.',
    'Volume W is the only one in the company library with water damage.'),
  achievements: note(['system', 'achievements', 'progress'],
    'See what you have unlocked, read its lore and find what to try next.',
    'The trophy case by the canteen, one shelf kept empty for floods.'),
  history: note(['system', 'undo', 'versions'],
    'Read every change you have made, go back to any of them and return to what you undid.',
    'The night shift logs each turn of the wheel, including the ones it takes back.'),
  ditto: note(['system', 'notes', 'scene'],
    'Write a note for the current scene and keep it in this browser.',
    'The company stationery still bears a faint ring from a coffee mug.'),
  lisp: note(['system', 'terminal', 'programming'],
    'Type a line of Lisp to change settings, load scenes and write your own commands.',
    'The gatehouse terminal has answered in parentheses since before the bridge.'),
  events: note(['system', 'log', 'errors'],
    'Read what the app did, what went wrong and when, and copy it for a bug report.',
    'The gatehouse ledger has a coffee ring on every page but one.'),
  interface: note(['system', 'theme', 'desktop'],
    'Choose a desktop style and tune window colors and transparency.',
    'The computer museum left the machines plugged in.'),
} as const satisfies Record<AppId, AppNote>
