import { arrangeRack, rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { availableEffects, effectOrder, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { channelIds, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { scriptureCuts, scriptureLandings } from '@waterfallsim/studio/scene/scripture-design'
import { landingIndex, markWords, scriptureLine, wordMarks, wordStates } from '@waterfallsim/studio/scene/scripture-words'
import { routeKeys } from '@waterfallsim/studio/ui/input-routing'
import { groups, resolve, ResponseState, responses, scopes } from '@waterfallsim/studio/ui/music-choices'
import type { AgentHost, AgentTool, Args } from '@waterfallsim/studio/automation/host'
import { pagination, named, object, oneOf, page, query, reads, text } from '@waterfallsim/studio/automation/input'

const tracks: readonly TrackId[] = ['Master', ...channelIds]
const trackNames = tracks.map(trackName)
const readTrack = (args: Args) => tracks[trackNames.indexOf(oneOf(args, 'track', trackNames))]!
/** Remembers the last look, so the next one replaces it as in the Input window. */
const state = new ResponseState()

const searchResponses = (words: string) => responses.filter(({ name, description, group }) =>
  words.toLowerCase().split(/\s+/).every((word) => `${name} ${description} ${group}`.toLowerCase().includes(word)))

const verses = scriptureCuts.map(({ title, book, verse }, index) => ({ name: title, place: `${book} ${verse}`, index }))
function readVerse(host: AgentHost, args: Args) {
  if (args.verse === undefined) return verses[Math.round(host.settings.audioScriptureCut)]!
  const name = text(args, 'verse')
  const found = verses.find((verse) => verse.name.toLowerCase() === name.trim().toLowerCase())
  if (!found) throw Error(`There is no reading called “${name}”. They are: ${verses.map((verse) => verse.name).join(', ')}.`)
  return found
}
function describeVerse(host: AgentHost, { name, place, index }: (typeof verses)[number]) {
  const line = scriptureLine(index), marks = wordMarks(host.settings.scriptureWords, index)
  const landingWord = landingIndex(line, marks, host.settings.audioScriptureLand) + 1
  return { verse: name, place, words: line.words.map((word, i) => ({ number: i + 1, word, plays: wordStates[marks.states[i] ?? 0] })), landingWord }
}
const verse = { type: 'string', description: 'The title of a reading. Leave it out for the one in audioScriptureCut.' }

export const musicTools: readonly AgentTool[] = [
  {
    name: 'find_music_responses',
    title: 'Search music responses',
    description: 'Search the ready-made ways for a scene to follow music, a voice or its own water, for respond_to_music.',
    inputSchema: object({ query: query(`Words such as “bass” or “voice”, or a group: ${groups.join(', ')}.`), ...pagination }),
    annotations: reads,
    run: (_host, args) => page(searchResponses(text(args, 'query').trim()), args, ({ name, group, description, scope, suggestions }) =>
      ({ name, group, description, parts: scope, moves: Object.keys(suggestions) })),
  },
  {
    name: 'respond_to_music',
    title: 'Respond to music',
    description: 'Let the scene follow music in a ready-made way. The detector is how it listens, and the targets are the settings that move. It listens to the audio that the person connected in the Input app (id input). Without any, only responses to the water move.',
    inputSchema: object({
      response: { type: 'string', description: 'A name from find_music_responses.' },
      parts: { type: 'string', enum: scopes, description: 'What to change. Leave it out for what the response is made for.' },
    }, ['response']),
    annotations: {},
    run(host, args) {
      const response = named(responses, text(args, 'response'), 'music_response', searchResponses)
      const parts = args.parts === undefined ? response.scope : oneOf(args, 'parts', scopes)
      if (parts !== 'Targets only' && !response.detector) throw Error(`${response.name} has no detector. Use Targets only.`)
      if (parts === 'Include picture' && !response.detector?.picture) throw Error(`${response.name} has no picture of its own. Use Detector and targets.`)
      state.choose(response.name)
      state.scope = parts
      const { patch, audition, music, routes, kept } = resolve(host.settings, response, state)
      if (music) state.audition = audition
      host.change(patch)
      return {
        response: response.name, parts, nowFollowing: routeKeys(host.settings), changed: routes, ...(kept.length ? { followedAlready: kept } : {}),
        input: host.input ?? null,
        ...(host.input ? {} : { note: 'No audio is connected. Open the app “input” so the person can choose some.' }),
      }
    },
  },
  {
    name: 'read_effects',
    title: 'Read the sound effects',
    description: 'The order of the effects on each track of the Mixer, and which ones each can take.',
    inputSchema: object(),
    annotations: reads,
    run: ({ settings }) => tracks.map((id) => ({ track: trackName(id), effects: rackOrder(settings, id, effectOrder(settings, id)), canTake: availableEffects(id) })),
  },
  {
    name: 'order_effects',
    title: 'Order the sound effects',
    description: 'Choose the effects on a track of the Mixer and their order, from first to last. An empty list takes all of them off. Use find_settings for numeric dials. Choose the EQ+ circuit and controls in the rack.',
    inputSchema: object({
      track: { type: 'string', enum: trackNames },
      effects: { type: 'array', items: { type: 'string' }, description: 'Names from canTake in read_effects, each at most once.' },
    }, ['track', 'effects']),
    annotations: {},
    run(host, args) {
      const id = readTrack(args), allowed = availableEffects(id), { effects } = args
      if (!Array.isArray(effects) || new Set(effects).size !== effects.length || effects.some((effect) => !allowed.includes(effect)))
        throw Error(`effects must be a list of these, each at most once: ${allowed.join(', ')}.`)
      host.change(arrangeRack(host.settings, id, effects as RackEffect[]))
      return { track: trackName(id), effects: rackOrder(host.settings, id, effectOrder(host.settings, id)) }
    },
  },
  {
    name: 'read_verse',
    title: 'Read a spoken verse',
    description: 'The words of a reading in the SCRIPTURE voice, how each one plays, and the number of the word that lands on the beat.',
    inputSchema: object({ verse }),
    annotations: reads,
    run: (host, args) => ({ ...describeVerse(host, readVerse(host, args)), verses: verses.map(({ name }) => name) }),
  },
  {
    name: 'edit_verse',
    title: 'Edit a spoken verse',
    description: 'Let words of a SCRIPTURE reading repeat or rest, and pick the word that lands on the first beat. repeat and rest replace what was set before. It is heard with audioScripture above 0 and audioScriptureTiming at 1.',
    inputSchema: object({
      verse,
      repeat: { type: 'array', items: { type: 'integer', minimum: 1 }, description: 'Numbers of words from read_verse.' },
      rest: { type: 'array', items: { type: 'integer', minimum: 1 }, description: 'Numbers of words that stay silent.' },
      landing_word: { type: 'integer', minimum: 1, description: 'The number of the word on the beat.' },
    }),
    annotations: {},
    run(host, args) {
      const found = readVerse(host, args), { words } = scriptureLine(found.index), old = wordMarks(host.settings.scriptureWords, found.index)
      const inside = (value: unknown): value is number => Number.isInteger(value) && value as number >= 1 && value as number <= words.length
      const { repeat, rest, landing_word: landing } = args
      if (repeat === undefined && rest === undefined && landing === undefined) throw Error('Give repeat, rest or landing_word.')
      for (const [name, value] of Object.entries({ repeat, rest }))
        if (value !== undefined && !(Array.isArray(value) && value.every(inside))) throw Error(`${name} must be a list of whole numbers from 1 to ${words.length}.`)
      if (landing !== undefined && !inside(landing)) throw Error(`landing_word must be a whole number from 1 to ${words.length}.`)
      const has = (value: unknown, i: number, state: number) => value === undefined ? old.states[i] === state : (value as number[]).includes(i + 1)
      const states = words.map((_, i) => {
        const again = has(repeat, i, 1), silent = has(rest, i, 2)
        if (again && silent && repeat !== undefined && rest !== undefined) throw Error(`Word ${i + 1} can’t both repeat and rest.`)
        // What is asked for now goes before what was set.
        return again && !(silent && repeat === undefined) ? 1 : silent ? 2 : 0
      })
      host.change({
        scriptureWords: markWords(host.settings.scriptureWords, found.index, { states, land: landing === undefined ? old.land : landing as number - 1 }),
        ...(landing === undefined ? {} : { audioScriptureLand: scriptureLandings.indexOf('Picked word') }),
      })
      const { settings } = host, unheard = [
        ...(settings.audioScripture ? [] : ['audioScripture must be above 0']), ...(settings.audioScriptureTiming ? [] : ['audioScriptureTiming must be 1']),
        ...(host.sound === 'running' ? [] : ['the sound must be on']),
      ]
      return { ...describeVerse(host, found), ...(unheard.length ? { note: `To hear it, ${unheard.join(', ')}.` } : {}) }
    },
  },
]
