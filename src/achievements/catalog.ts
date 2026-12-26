import type { AppId } from '../ui/app-directory'
import { balls, regions } from '../sim/settings'
import { stoneShapes } from '../sim/stone'
import { craftNames, signalGoals } from './crafts'

/** Things a person can do any number of times. Each one is recorded where the
 * app carries it out, never from a scene, a tour or automation. */
export const deeds = [
  'splash', 'skip', 'good-stone', 'quench', 'picture', 'photo', 'clip', 'mix', 'tour-end', 'route', 'sound', 'minute',
  'late', 'still', 'dry', 'all-ice', 'ceiling', 'duck-dive',
] as const
export type Deed = (typeof deeds)[number]

/** Things that only count once each. */
export const shelves = ['scene', 'region', 'app', 'setting', 'object', 'tour', 'day', 'postcard', 'style', 'stoneShape'] as const
export type Shelf = (typeof shelves)[number]

/** The best single attempt. */
export const feats = [
  'skips', 'moonSkips', 'heavySkips', 'gateSeconds', 'splitSeconds', 'cues', 'moves', 'transitions', 'tourMinutes', 'minuteLoop', 'photoWidth', 'clipSeconds',
  ...craftNames, ...signalGoals,
] as const
export type Feat = (typeof feats)[number]

export type Goal =
  | { readonly count: Deed; readonly goal: number }
  | { readonly collect: Shelf; readonly goal: number; readonly of?: readonly string[] }
  | { readonly best: Feat; readonly goal: number }
  /** Unlock this many others, or all of them. */
  | { readonly earn: number | 'rest' }

export const categories = [
  'Water', 'Stones', 'Light', 'Color', 'Sound', 'Motion', 'Building', 'Directing', 'Pictures', 'Exploring', 'Patience', 'Collecting',
] as const
export type Category = (typeof categories)[number]

/** How hard one is, from a hook to mastery. */
export const levels = ['Easy', 'Medium', 'Hard', 'Expert'] as const
export type Level = (typeof levels)[number]

export interface Achievement {
  readonly id: string
  readonly title: string
  /** What to do. A secret shows this only once it is done. */
  readonly task: string
  /** The reward for doing it. */
  readonly lore: string
  readonly category: Category
  readonly level: Level
  readonly tags: readonly string[]
  readonly goal: Goal
  /** The app whose drawing goes on the medal. */
  readonly art: AppId
  readonly secret?: true
}

const once = (count: Deed): Goal => ({ count, goal: 1 })
const all = (collect: Shelf, of: readonly string[]): Goal => ({ collect, goal: of.length, of })
export const shapeSkips = 14

/** Ids are saved in people's browsers. Change anything else, but never an id. */
export const achievements: readonly Achievement[] = [
  // A few to start with
  { id: 'first-splash', title: 'Getting Your Feet Wet', category: 'Water', level: 'Easy', tags: ['first steps'], art: 'splash',
    goal: once('splash'), task: 'Toss some water with Splash.',
    lore: 'The Waterfall Co. visitor log has one column for name and one for how wet. Yours is the first entry to need both.' },
  { id: 'first-skip', title: 'Flat Rock Theory', category: 'Stones', level: 'Easy', tags: ['first steps'], art: 'skip',
    goal: once('skip'), task: 'Throw a stone with Skip.',
    lore: 'Every good stone on this beach has been thrown before. The river brings them back overnight.' },
  { id: 'sound', title: 'White Noise Machine', category: 'Sound', level: 'Easy', tags: ['first steps'], art: 'falls',
    goal: once('sound'), task: 'Turn the sound on.',
    lore: 'It was never silent. You were just standing on the wrong side of the glass.' },
  { id: 'picture', title: 'Wish You Were Here', category: 'Pictures', level: 'Easy', tags: ['first steps'], art: 'darkroom',
    goal: once('picture'), task: 'Save or copy a picture.',
    lore: 'The postcard rack in the lobby squeaks when it turns. Yours is on the third side.' },
  { id: 'settings-10', title: 'Which One Is This?', category: 'Building', level: 'Easy', tags: ['first steps', 'settings'], art: 'designer',
    goal: { collect: 'setting', goal: 10 }, task: 'Change 10 different settings.',
    lore: 'The first engineers left the dials unlabeled so that people would be polite to them.' },
  { id: 'scenes-10', title: 'Day Tripper', category: 'Exploring', level: 'Easy', tags: ['first steps', 'scenes'], art: 'skybox',
    goal: { collect: 'scene', goal: 10 }, task: 'Visit 10 scenes.',
    lore: 'Ten stamps in the passport. The clerk uses blue ink, and it always runs.' },
  { id: 'apps-5', title: 'Just Browsing', category: 'Exploring', level: 'Easy', tags: ['first steps', 'apps'], art: 'interface',
    goal: { collect: 'app', goal: 5 }, task: 'Open 5 different apps.',
    lore: 'The shop floor is open until late. Please do not lean on the oscillators.' },
  // Finding your way
  { id: 'skips-10', title: 'Ten Rings on the Water', category: 'Stones', level: 'Medium', tags: ['skill'], art: 'skip',
    goal: { best: 'skips', goal: 10 }, task: 'Make one stone skip 10 times.',
    lore: 'Ten rings, evenly spaced. The herons gave it a respectful silence.' },
  { id: 'quench', title: 'Hiss', category: 'Water', level: 'Medium', tags: ['fire', 'objects'], art: 'campfire',
    goal: once('quench'), task: 'Heat the stick in the campfire until it glows, then put it in the pool.',
    lore: 'The stick has been in the fire and in the pool more times than anyone. It prefers not to compare them.' },
  { id: 'route', title: 'Hands Free', category: 'Motion', level: 'Medium', tags: ['modulation'], art: 'lfo',
    goal: once('route'), task: 'Connect an LFO or the sidechain to a setting.',
    lore: 'The first patch cable at the works was a length of garden hose. It carried the signal, eventually.' },
  { id: 'mix', title: 'Confluence', category: 'Building', level: 'Medium', tags: ['scenes'], art: 'mixer',
    goal: once('mix'), task: 'Blend two scenes with the A/B mix and keep the result.',
    lore: 'Where two rivers meet you can see the join for miles. Then one morning you cannot.' },
  { id: 'tour-end', title: 'Stayed for the Credits', category: 'Directing', level: 'Medium', tags: ['tours'], art: 'timeline',
    goal: once('tour-end'), task: 'Reach the end of a tour with Loop off.',
    lore: 'After the last name there is one more drop. You have to be in the room to hear it.' },
  { id: 'photo', title: 'Hold Very Still', category: 'Pictures', level: 'Medium', tags: ['camera'], art: 'lens',
    goal: once('photo'), task: 'Develop a picture in Photo.',
    lore: 'The first photograph of this waterfall took nine minutes. The waterfall is the blurry one.' },
  { id: 'clip', title: 'Moving Pictures', category: 'Pictures', level: 'Medium', tags: ['video'], art: 'saver',
    goal: once('clip'), task: 'Record a video.',
    lore: 'The audience at the first screening moved their shoes out of the way.' },
  { id: 'scenes-50', title: 'Seasoned Wanderer', category: 'Exploring', level: 'Medium', tags: ['scenes'], art: 'skybox',
    goal: { collect: 'scene', goal: 50 }, task: 'Visit 50 scenes.',
    lore: 'You begin to notice the same frog. It does not seem surprised to see you.' },
  { id: 'minutes-60', title: 'Golden Hour', category: 'Patience', level: 'Medium', tags: ['time'], art: 'orbita',
    goal: { count: 'minute', goal: 60 }, task: 'Spend an hour with the water running.',
    lore: 'An hour of this river would fill a small lake. Look behind you.' },

  // Mastery. Goals in one scene count only what a person adds to it.
  { id: 'skips-16', title: 'As Far as the Eye Can See', category: 'Stones', level: 'Hard', tags: ['skill'], art: 'skip',
    goal: { best: 'skips', goal: 16 }, task: 'Make one stone skip 16 times, as many as any stone can.',
    lore: 'The house record was eleven, set by a groundskeeper who swore the stone was still going when they left. They have been told.' },
  { id: 'moon-skips', title: 'Sea of Tranquility', category: 'Stones', level: 'Expert', tags: ['skill', 'science'], art: 'apollo',
    goal: { best: 'moonSkips', goal: 8 }, task: 'Make one stone skip 8 times in gravity no stronger than the Moon’s. Release height and throw speed both matter.',
    lore: 'Mission rules did not mention stones. Mission rules were amended.' },
  { id: 'heavy-skips', title: 'Jovian Shoreline', category: 'Stones', level: 'Expert', tags: ['skill', 'science'], art: 'gallium',
    goal: { best: 'heavySkips', goal: 12 }, task: 'Make one stone skip 12 times in gravity of 20 m/s² or more.',
    lore: 'On a heavy world the stone wants to go home. Convince it to take the long way.' },
  { id: 'stones-25', title: 'Never the Same Stone', category: 'Stones', level: 'Hard', tags: ['skill'], art: 'skip',
    goal: { count: 'good-stone', goal: 25 }, task: 'Throw 25 stones that each skip 12 times or more.',
    lore: 'Anyone can do it once. The herons have started bringing their families.' },
  { id: 'six-stones', title: 'Six Ways Across', category: 'Stones', level: 'Expert', tags: ['skill', 'collector', 'skip'], art: 'skip',
    goal: all('stoneShape', stoneShapes), task: `Throw by hand. Get ${shapeSkips} or more skips with each of the six stone shapes.`,
    lore: 'Six empty spots in the foreman’s rock collection.' },
  { id: 'liquids', title: 'Cocktail Hour', category: 'Water', level: 'Hard', tags: ['liquids'], art: 'liquid',
    goal: { best: 'liquids', goal: 3 }, task: 'Add 3 more liquids to the falls of one scene.',
    lore: 'Shaken by the drop, stirred by the pool. The bartender asks only that you do not name it after them.' },
  { id: 'ten-parts', title: 'Ten Parts', category: 'Water', level: 'Hard', tags: ['liquids', 'science', 'blend'], art: 'liquid',
    goal: { best: 'tenParts', goal: 1 }, task: 'Mix four different liquids in Liquid Love. Aim for 10.0%, 20.0%, 30.0% and 40.0% in A–D order.',
    lore: 'Stir once. The falls will take it from here.' },
  { id: 'gate', title: 'Steady as She Flows', category: 'Water', level: 'Expert', tags: ['dam', 'science', 'skill'], art: 'headworks',
    goal: { best: 'gateSeconds', goal: 30 }, task: 'With HEADWORKS running and a flow rate of at least 16 m³/s, size the intake and its gate so that the reservoir holds within 10 cm of 1 m for 30 seconds.',
    lore: 'For half a minute the needle did not move. Somebody in the control room took a photograph of the needle.' },
  { id: 'split-decision', title: 'Split Decision', category: 'Water', level: 'Expert', tags: ['dam', 'headworks', 'skill'], art: 'headworks',
    goal: { best: 'splitSeconds', goal: 20 }, task: 'Split at least 18 m³/s evenly with the flow divider. Hold Pool rise at 0.50 m ± 2 cm for 20 seconds.',
    lore: 'The crews still argue over the odd drop.' },
  { id: 'every-object', title: 'Lost Property', category: 'Water', level: 'Hard', tags: ['objects', 'collector'], art: 'drop',
    goal: all('object', balls), task: 'Throw in every kind of object, from the cork to the oil drum.',
    lore: 'There is a shelf at the bottom of the pool with a neat label for each item. No one has asked who writes the labels.' },
  { id: 'lamps', title: 'Three-Point Landing', category: 'Light', level: 'Hard', tags: ['lamps'], art: 'beamz',
    goal: { best: 'lamps', goal: 3 }, task: 'Light a dark set with the key, fill and rim lamps in three clearly different colors.',
    lore: 'Key, fill, rim. The gaffer says the fourth light is the one you leave on for the night watch.' },
  { id: 'transits', title: 'Two Beads on the Sun', category: 'Light', level: 'Expert', tags: ['sky', 'science'], art: 'orrery',
    goal: { best: 'transits', goal: 1 }, task: 'In Orrery, put the Moon and the planet in front of the sun at once, side by side, each entirely inside its disc and above the horizon.',
    lore: 'The almanac gives the next one in the year 69163. The almanac does not know about you.' },
  { id: 'annular', title: 'A Ring of Daylight', category: 'Light', level: 'Expert', tags: ['sky', 'eclipse', 'science'], art: 'orrery',
    goal: { best: 'annular', goal: 1 }, task: 'In Orrery, let the Moon alone cover 90–95% of the Sun. Keep a full ring above the horizon.',
    lore: 'Every hole in the cook’s sieve cast a tiny ring.' },
  { id: 'bands', title: 'A Full Box of Crayons', category: 'Color', level: 'Hard', tags: ['grading'], art: 'color',
    goal: { best: 'bands', goal: 6 }, task: 'Grade 6 more hue bands of one scene in K0LORS.',
    lore: 'The lab found its first sunset in the tin. It was under the green, where nobody had looked.' },
  { id: 'materials', title: 'Paint by Numbers', category: 'Color', level: 'Hard', tags: ['grading', 'materials'], art: 'textures',
    goal: { best: 'materials', goal: 6 }, task: 'Adjust the color of 6 more materials in one scene.',
    lore: 'Rock, leaf, foam, sky. The numbers were only ever there so that you would have something to ignore.' },
  { id: 'sources', title: 'Full Orchestra', category: 'Sound', level: 'Hard', tags: ['music', 'mixer'], art: 'choir',
    goal: { best: 'sources', goal: 6 }, task: 'Bring in 6 more sound sources in one scene with the sound on.',
    lore: 'The waterfall was here first, so it gets the solo. The others tune to it.' },
  { id: 'strips', title: 'Front of House', category: 'Sound', level: 'Hard', tags: ['music', 'mixer'], art: 'mixer',
    goal: { best: 'strips', goal: 10 }, task: 'Set the level, pan or sends of 10 mixer channels in one scene.',
    lore: 'The best seat is behind the desk, with a cold tea and a pencil that has been chewed by three generations of engineers.' },
  { id: 'stereo-pairs', title: 'Opposite Banks', category: 'Sound', level: 'Hard', tags: ['music', 'stereo', 'mixer'], art: 'mixer',
    goal: { best: 'stereoPairs', goal: 3 }, task: 'Pan three audible pairs to ±25%, ±50% and ±75%. Match Dry gain within each pair.',
    lore: 'Both banks played. The bridge took a bow.' },
  { id: 'listeners', title: 'The Water Is Listening', category: 'Sound', level: 'Expert', tags: ['music', 'modulation'], art: 'input',
    goal: { best: 'listeners', goal: 6 }, task: 'Connect an input and let its sidechain move 6 more settings in one scene.',
    lore: 'Clap once. Now watch the far bank. It heard you, and it is thinking about what to say.' },
  { id: 'routes', title: 'Spaghetti Junction', category: 'Motion', level: 'Hard', tags: ['modulation'], art: 'lfo',
    goal: { best: 'routes', goal: 20 }, task: 'Put 20 more settings of one scene under LFO or sidechain control.',
    lore: 'Pull any one cable and a light goes out somewhere. Nobody has yet found out where.' },
  { id: 'oscillators', title: 'Four Clocks, One Wall', category: 'Motion', level: 'Hard', tags: ['modulation'], art: 'orbita',
    goal: { best: 'oscillators', goal: 3 }, task: 'Use all four LFOs in one scene, each moving at least 3 settings.',
    lore: 'None of them agree. Every few hours they all strike at once, and the building holds its breath.' },
  { id: 'stacked', title: 'Too Many Cooks', category: 'Motion', level: 'Expert', tags: ['modulation'], art: 'sensor',
    goal: { best: 'stacked', goal: 1 }, task: 'Drive a single setting with all four LFOs and the sidechain.',
    lore: 'Five hands on one tap. Somehow the bath is perfect.' },
  { id: 'lissajous', title: 'Handwriting of the Pendulum', category: 'Motion', level: 'Expert', tags: ['modulation', 'lamps', 'science'], art: 'lfo',
    goal: { best: 'lissajous', goal: 1 }, task: 'Make a lamp draw a Lissajous figure. Move its X with one sine LFO and its Y with another, at rates in a small ratio such as 2:3.',
    lore: 'The lamp has been signing its name on the far wall all night. The signature is always the same, and it is not ours.' },
  { id: 'three-phase', title: 'Three-Phase Power', category: 'Motion', level: 'Hard', tags: ['modulation', 'lamps'], art: 'beamz',
    goal: { best: 'threePhase', goal: 1 }, task: 'Give the key, fill and rim lamps an LFO each for power, with the same rate and shape and phases 120° apart.',
    lore: 'The turbine hall hums a note that nobody can sing for long. The lights go round, and the shadows walk to keep up.' },
  { id: 'cross-rhythm', title: 'Five Against Four Against Three', category: 'Motion', level: 'Hard', tags: ['modulation', 'music'], art: 'orbita',
    goal: { best: 'crossRhythm', goal: 3 }, task: 'Run 3 tempo-synced LFOs whose beats per cycle do not divide one another, such as 3, 4 and 5.',
    lore: 'The night watch counted one pattern each. They met on the sixtieth beat and agreed never to discuss it.' },
  { id: 'clock-chain', title: 'Clocks All the Way Down', category: 'Motion', level: 'Expert', tags: ['modulation', 'science'], art: 'lfo',
    goal: { best: 'clockChain', goal: 3 }, task: 'Chain all four LFOs, each one bending the rate of the next.',
    lore: 'The last clock in the row is never on time and never wrong. The first one just ticks, and pretends it is not responsible.' },
  { id: 'seesaw', title: 'Equal and Opposite', category: 'Motion', level: 'Hard', tags: ['modulation'], art: 'grip',
    goal: { best: 'seesaw', goal: 4 }, task: 'Use one LFO to raise 4 settings while it lowers 4 others.',
    lore: 'What the pool gives up, the mist takes. The books balance every four seconds.' },
  { id: 'macro-rider', title: 'Hands Off the Hands', category: 'Motion', level: 'Expert', tags: ['modulation', 'macros'], art: 'grip',
    goal: { best: 'macroRider', goal: 1 }, task: 'Add 8 settings to one macro, then let an LFO turn it.',
    lore: 'The operator has gone home. The big lever is still moving, slowly, like something asleep.' },
  { id: 'senses', title: 'Nervous System', category: 'Motion', level: 'Expert', tags: ['modulation', 'science'], art: 'sensor',
    goal: { best: 'senses', goal: 5 }, task: 'Let 5 different scene sensors, such as Impact, Rain, Fire and Lightning, each move a setting in one scene.',
    lore: 'Touch the water in the north corner and a light comes on in the south. Do not think of it as thinking.' },
  { id: 'curves', title: 'Nothing Moves in Straight Lines', category: 'Motion', level: 'Hard', tags: ['modulation'], art: 'lfo',
    goal: { best: 'curves', goal: 8 }, task: 'Give 8 connections in one scene a range with a curve of its own.',
    lore: 'There was one ruler in the building. It went over the falls in 1974 and came back bent, and work improved.' },
  { id: 'ducking', title: 'After You', category: 'Sound', level: 'Expert', tags: ['modulation', 'mixer', 'music'], art: 'input',
    goal: { best: 'ducking', goal: 4 }, task: 'Connect an input and let the sidechain push down 4 sound sources by a negative amount, with the sound on.',
    lore: 'Whenever somebody speaks, the river lowers its voice. It has excellent manners and hears everything.' },
  // Search for playtest to share the checklist across categories.
  { id: 'water-input', title: 'River Radio', category: 'Sound', level: 'Medium', tags: ['playtest', 'input', 'sidechain'], art: 'input',
    goal: { best: 'waterInput', goal: 1 }, task: 'In Sens0R, Connect Water. Turn on Continuous in Water pickup, then add a Combined sidechain target.',
    lore: 'The station upstream broadcasts one song. It has been playing since the thaw.' },
  { id: 'mix-input', title: 'Return Channel', category: 'Sound', level: 'Medium', tags: ['playtest', 'input', 'sidechain'], art: 'input',
    goal: { best: 'mixInput', goal: 1 }, task: 'Turn on sound, connect Mix in Input and add a sidechain target while the mix is audible.',
    lore: 'The orchestra heard itself for the first time. The cymbals asked for a little less rain.' },
  { id: 'external-input', title: 'Guest Conductor', category: 'Sound', level: 'Medium', tags: ['playtest', 'input', 'sidechain'], art: 'input',
    goal: { best: 'externalInput', goal: 1 }, task: 'Connect an audio file, mic or tab in Input. Add a sidechain target and get a signal on the meter.',
    lore: 'Someone outside the watershed has taken charge of the spray.' },
  { id: 'water-split', title: 'Three Stops Downriver', category: 'Water', level: 'Hard', tags: ['playtest', 'input', 'sidechain'], art: 'input',
    goal: { best: 'waterSplit', goal: 3 }, task: 'Connect Water in Sens0R. Turn on Continuous and route the shared Crest, Impact and Spray bands to separate settings.',
    lore: 'The lip, the plunge and the mist have finally agreed on separate offices.' },
  { id: 'audio-split', title: 'Three Way Crossover', category: 'Sound', level: 'Hard', tags: ['playtest', 'input', 'sidechain'], art: 'input',
    goal: { best: 'audioSplit', goal: 3 }, task: 'Connect Mix, a file, a mic or a tab. Send Bass, Midrange and Treble to separate settings while audio plays.',
    lore: 'The bass got the basement. Treble insisted on a skylight.' },
  { id: 'opposite', title: 'Push and Pull', category: 'Motion', level: 'Medium', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'opposite', goal: 1 }, task: 'In Sens0R, give two sidechain targets opposite amounts. Try +40% on Spray and −40% on Mist.',
    lore: 'The two banks finally found a way to share one lever.' },
  { id: 'range-curve', title: 'Around the Bend', category: 'Motion', level: 'Medium', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'rangeCurve', goal: 1 }, task: 'On a Sens0R connection, use Map range, set two different endpoints and change Curve from 1.',
    lore: 'The shortest route to the pool now passes through a very small bend.' },
  { id: 'trigger-pair', title: 'Pulse and Tide', category: 'Motion', level: 'Hard', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'triggerPair', goal: 1 }, task: 'In Sens0R, connect the level and trigger of the same scene sensor to different settings. Try Impact.',
    lore: 'One gauge measures the river. The other rings a bell every time a stone arrives.' },
  { id: 'weather', title: 'Storm Chaser', category: 'Motion', level: 'Hard', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'weather', goal: 3 }, task: 'Route the Rain, Wind and Lightning scene sensors in Sens0R to three different settings.',
    lore: 'The weather office has traded its instruments for three very long wires.' },
  { id: 'river', title: 'Follow the Water', category: 'Water', level: 'Hard', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'river', goal: 3 }, task: 'Use Sens0R to connect the Crest, Impact and Spray scene sensors to separate settings in one scene.',
    lore: 'Three surveyors followed a drop over the brink. Only one remembered a towel.' },
  { id: 'picture-wires', title: 'Seeing Double', category: 'Color', level: 'Hard', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'pictureWires', goal: 2 }, task: 'In Sens0R, map two different picture sensors to settings. Try Light and Chroma.',
    lore: 'Two eyes on the pool, one counting reflections and the other collecting colors.' },
  { id: 'hybrid', title: 'Duet with a River', category: 'Motion', level: 'Hard', tags: ['playtest', 'sens0r', 'sidechain'], art: 'sensor',
    goal: { best: 'hybrid', goal: 1 }, task: 'Add a live Input sidechain and a Sens0R scene sensor to different settings in one scene.',
    lore: 'The river has a duet partner. Neither of them has seen the sheet music.' },
  { id: 'rapids', title: 'Room to Run', category: 'Water', level: 'Medium', tags: ['playtest'], art: 'designer',
    goal: { best: 'rapids', goal: 1 }, task: 'In Waterfall Designer → Rapids, raise the rocks and move a numbered rock inside the allowed area.',
    lore: 'The survey crew left just enough room for the current to file through.' },
  { id: 'tall-grove', title: 'Century Club', category: 'Building', level: 'Medium', tags: ['playtest'], art: 'oldgrowth',
    goal: { best: 'tallGrove', goal: 1 }, task: 'In OLD GROWTH, change the number of redwoods and adjust Height to at least 100 m. Leave trees standing.',
    lore: 'The measuring crew sent up another reel of tape and a packed lunch.' },
  { id: 'moss-garden', title: 'Close Neighbors', category: 'Building', level: 'Medium', tags: ['playtest', 'moss'], art: 'pelt',
    goal: { best: 'mossGarden', goal: 1 }, task: 'Choose a new moss and lichen, such as Cushion and Rosettes. Raise both amounts and change Place to a new spot such as Ledges.',
    lore: 'The two smallest tenants have taken a lease on the same rock.' },
  { id: 'bank-light', title: 'A Patch of Shade', category: 'Light', level: 'Medium', tags: ['playtest', 'lightmap'], art: 'suno',
    goal: { best: 'bankLight', goal: 1 }, task: 'In a gorge, open SunO))). Keep Sky fill above zero and raise Bank lightmap to 100%. Watch the rocks beside the falls.',
    lore: 'The surveyors drew every piece of missing sky. A fern has already moved into the shade.' },
  { id: 'desk', title: 'Check the Log', category: 'Exploring', level: 'Medium', tags: ['playtest'], art: 'events',
    goal: all('app', ['input', 'sensor', 'events']), task: 'Open Input, Sens0R and Event Viewer from Apps. Look for your session in the log.',
    lore: 'Three windows, one desk, and a paper trail all the way to the pool.' },
  { id: 'changes-50', title: 'Ship of Theseus', category: 'Building', level: 'Hard', tags: ['settings'], art: 'designer',
    goal: { best: 'changes', goal: 50 }, task: 'Change 50 settings of one scene by hand.',
    lore: 'Every plank has been replaced. The river still answers to its old name, out of politeness.' },
  { id: 'changes-150', title: 'From Bedrock', category: 'Building', level: 'Expert', tags: ['settings'], art: 'headworks',
    goal: { best: 'changes', goal: 150 }, task: 'Change 150 settings of one scene by hand.',
    lore: 'You did not find this waterfall. The surveyors will say you did. Let them.' },
  { id: 'settings-250', title: 'Chief of Works', category: 'Building', level: 'Expert', tags: ['settings'], art: 'headworks',
    goal: { collect: 'setting', goal: 250 }, task: 'Change 250 different settings, in any scenes.',
    lore: 'The office comes with a brass key, a red telephone and a window you may not open while the gate is moving.' },
  { id: 'macros', title: 'One Finger, Whole River', category: 'Building', level: 'Expert', tags: ['macros', 'settings'], art: 'grip',
    goal: { best: 'macros', goal: 3 }, task: 'Add 8 or more settings to each of 3 macros in one scene.',
    lore: 'The old crew needed nine people and a whistle. The whistle is in a drawer, in case.' },
  { id: 'cues', title: 'Director’s Cut', category: 'Directing', level: 'Hard', tags: ['tours'], art: 'timeline',
    goal: { best: 'cues', goal: 8 }, task: 'Save a tour with 8 stops of your own.',
    lore: 'The projectionist keeps every reel. Yours is filed under “Water, various”.' },
  { id: 'moves', title: 'Second Unit', category: 'Directing', level: 'Hard', tags: ['tours', 'camera'], art: 'grip',
    goal: { best: 'moves', goal: 6 }, task: 'Save a tour with a camera move at 6 of your own stops.',
    lore: 'The crane operator has not come down since Tuesday. Lunch goes up in a basket.' },
  { id: 'transitions', title: 'Match on Action', category: 'Directing', level: 'Expert', tags: ['tours'], art: 'julia',
    goal: { best: 'transitions', goal: 6 }, task: 'Save a tour whose own stops use 6 different transitions.',
    lore: 'A door closes in one valley and opens in another. If you did it right, nobody asks about the door.' },
  { id: 'feature', title: 'Feature Length', category: 'Directing', level: 'Expert', tags: ['tours', 'time'], art: 'saver',
    goal: { best: 'tourMinutes', goal: 5 }, task: 'Save a tour with at least 5 minutes of your own stops, none held longer than 15 seconds.',
    lore: 'There is an intermission. The ice cream is waterfall flavored, which is to say, cold.' },
  { id: 'minute-loop', title: 'On the Minute', category: 'Directing', level: 'Expert', tags: ['tours', 'time', 'loop'], art: 'timeline',
    goal: { best: 'minuteLoop', goal: 1 }, task: 'Save your own 60.00 s loop with 8 distinct scenes and 4 transition types. No presenter waits or Hold the drop.',
    lore: 'The stationmaster sets his watch by your tour.' },
  { id: 'tours-25', title: 'Follow the Umbrella', category: 'Directing', level: 'Hard', tags: ['tours', 'collector'], art: 'timeline',
    goal: { collect: 'tour', goal: 25 }, task: 'Start 25 different tours.',
    lore: 'The guide holds the umbrella up so that you can find them. It has never once been open.' },
  { id: 'grand-format', title: 'Every Last Drop', category: 'Pictures', level: 'Hard', tags: ['camera'], art: 'lens',
    goal: { best: 'photoWidth', goal: 7680 }, task: 'Develop a photo at least 7,680 pixels wide.',
    lore: 'Hang it on the wall and stand close. There is a small person on the far bank, waving. That was not in the scene.' },
  { id: 'long-take', title: 'One Take', category: 'Pictures', level: 'Hard', tags: ['video'], art: 'saver',
    goal: { best: 'clipSeconds', goal: 60 }, task: 'Record a video at least a minute long.',
    lore: 'The slate says take one. Nobody can find the slate for take two.' },
  { id: 'postcards', title: 'The Whole Rack', category: 'Pictures', level: 'Expert', tags: ['camera', 'collector'], art: 'darkroom',
    goal: all('postcard', regions), task: 'Take a picture in every region.',
    lore: 'One postcard for each pocket on the rack. It has stopped squeaking.' },
  { id: 'looks', title: 'House Styles', category: 'Pictures', level: 'Expert', tags: ['camera', 'textures', 'collector'], art: 'textures',
    goal: { collect: 'style', goal: 12 }, task: 'Take pictures in 12 different texture modes.',
    lore: 'Twelve painters were given the same river. Eleven complained that it would not sit still.' },
  { id: 'every-region', title: 'All Points of the Compass', category: 'Exploring', level: 'Hard', tags: ['scenes', 'collector'], art: 'orrery',
    goal: all('region', regions), task: 'Visit a scene in every region, from the cedar ravine to outer space.',
    lore: 'The survey office had one blank space left on its map. They had been saving it for lunch.' },
  { id: 'scenes-200', title: 'The Long Way Down', category: 'Exploring', level: 'Hard', tags: ['scenes', 'collector'], art: 'skybox',
    goal: { collect: 'scene', goal: 200 }, task: 'Visit 200 scenes.',
    lore: 'Laid end to end, the falls you have seen would reach the control room. Somebody there has laid them end to end.' },
  { id: 'scenes-450', title: 'Nothing Left on the Map', category: 'Exploring', level: 'Expert', tags: ['scenes', 'collector'], art: 'skybox',
    goal: { collect: 'scene', goal: 450 }, task: 'Visit 450 scenes.',
    lore: 'The cartographer has put down the pen and is looking at you with something like alarm.' },
  { id: 'apps-all', title: 'Master Key', category: 'Exploring', level: 'Expert', tags: ['apps', 'collector'], art: 'interface',
    goal: { collect: 'app', goal: 65 }, task: 'Open 65 different apps.',
    lore: 'It opens every door but one. That one is a painting of a door.' },
  { id: 'minutes-600', title: 'Slow Erosion', category: 'Patience', level: 'Expert', tags: ['time'], art: 'orbita',
    goal: { count: 'minute', goal: 600 }, task: 'Spend 10 hours with the water running.',
    lore: 'In that time the falls have moved upstream by less than the width of a hair. They noticed you waiting.' },
  { id: 'days-30', title: 'Regular', category: 'Patience', level: 'Expert', tags: ['time'], art: 'orbita',
    goal: { collect: 'day', goal: 30 }, task: 'Come back on 30 different days.',
    lore: 'Your bench has a small brass plate now. It says “Reserved”, and it means you.' },
  { id: 'earn-25', title: 'Trophy Cabinet', category: 'Collecting', level: 'Hard', tags: ['collector'], art: 'achievements',
    goal: { earn: 25 }, task: 'Unlock 25 achievements.',
    lore: 'The cabinet is oak, the glass is new, and the bottom shelf is kept empty for floods.' },
  { id: 'earn-all', title: 'Keeper of the Falls', category: 'Collecting', level: 'Expert', tags: ['collector'], art: 'achievements',
    goal: { earn: 'rest' }, task: 'Unlock every other achievement.',
    lore: 'There has always been a keeper. The coat fits. The lantern is by the door, and it is already lit.' },

  // Secrets. The name and the task stay hidden until they are earned.
  { id: 'dry', title: 'Who Turned That Off?', category: 'Water', level: 'Medium', tags: ['science'], art: 'headworks', secret: true,
    goal: once('dry'), task: 'Set the flow rate to zero.',
    lore: 'Once, long ago, ice held back a great river overnight and people woke because it was quiet. They walked out on the bed to look for lost things.' },
  { id: 'ceiling', title: 'Wet Ceiling', category: 'Water', level: 'Medium', tags: ['chance'], art: 'grip', secret: true,
    goal: once('ceiling'), task: 'Splash or pour with the world upside down.',
    lore: 'The tenants upstairs have complained. There are no tenants upstairs.' },
  { id: 'all-ice', title: 'The River Stands Up', category: 'Water', level: 'Medium', tags: ['science'], art: 'forecast', secret: true,
    goal: once('all-ice'), task: 'Freeze all of the falls.',
    lore: 'Put your ear against it. Somewhere inside, it is still going.' },
  { id: 'duck-dive', title: 'Quack', category: 'Water', level: 'Medium', tags: ['objects'], art: 'drop', secret: true,
    goal: once('duck-dive'), task: 'Throw in a rubber duck.',
    lore: 'It has gone over every waterfall in the library and has never once stopped smiling.' },
  { id: 'late', title: 'Night Shift', category: 'Patience', level: 'Medium', tags: ['time'], art: 'orrery', secret: true,
    goal: once('late'), task: 'Watch the water between midnight and 4 in the morning.',
    lore: 'The kettle is on the left. If the lights go out, wait. They come back when the river is ready.' },
  { id: 'still', title: 'Hypnotized', category: 'Patience', level: 'Hard', tags: ['time'], art: 'orbita', secret: true,
    goal: once('still'), task: 'Watch for 5 minutes without touching anything.',
    lore: 'You did nothing at all, and did it well. The frog has moved a little closer.' },
]

export const achievementById: ReadonlyMap<string, Achievement> = new Map(achievements.map((item) => [item.id, item]))

/** The color of a category's tab and icons, as a hue. */
export const categoryHue = (name: string) => (200 + categories.findIndex((one) => one === name) * 30) % 360
