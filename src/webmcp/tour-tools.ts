import { presetPatch } from '../sim/config'
import { plainText } from '../sim/plain-text'
import { applyPatch } from '../sim/recipe'
import { sceneCatalog } from '../sim/scene-search'
import { preset } from '../sim/settings'
import { transitions, type Transition } from '../sim/slides'
import { maxIntro, plainLook } from '../sim/tour-intro'
import { searchTours } from '../sim/tour-search'
import { followAction, followActions, readTourEntry, tourDuration, tours, type Tour } from '../sim/tours'
import { transitionDuration } from '../sim/transition'
import type { AgentTool, Args } from './host'
import { named, number, object, oneOf, readPatch, readsShared, searchScenes, text } from './input'

const changes = Object.keys(transitions) as Transition[]
const most = 50
/** Settings of a scene stay out: reading them builds the whole scene. */
const outline = (tour: Tour) => ({
  name: plainText(tour.name, 120), atTheEnd: followAction(tour), length: tourDuration(tour),
  ...(tour.intro ? { title: tour.intro.text } : {}),
  scenes: tour.cues.map((cue, i) => ({
    number: i + 1, scene: cue.scene, seconds: cue.hold, transition: cue.mode, transitionSeconds: Number(transitionDuration(cue).toFixed(2)),
    ...(cue.wait ? { waits: true } : {}),
  })),
})

const stopKeys = ['scene', 'seconds', 'transition', 'transitionSeconds', 'settings']
function stop(value: unknown, i: number) {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('It must be an object with the name of a scene.')
    const args = value as Args
    const unknown = Object.keys(args).filter((key) => !stopKeys.includes(key))
    if (unknown.length) throw Error(`A scene has no ${unknown.join(', ')}. It takes ${stopKeys.join(', ')}.`)
    const { name, index } = named(sceneCatalog(), text(args, 'scene'), 'scene', searchScenes)
    const mode = args.transition === undefined ? 'Soft morph' : oneOf(args, 'transition', changes)
    const half = mode === 'Cut' ? 0 : (number(args, 'transitionSeconds', 0, 20) ?? 3) / 2
    return {
      scene: name, hold: number(args, 'seconds', 1, 180) ?? 10, mode, out: half, in: half, keepVolume: true,
      ...(args.settings === undefined ? {} : { patch: presetPatch(index, applyPatch(preset(index), readPatch(args.settings))) }),
    }
  } catch (error) {
    throw Error(`Scene ${i + 1}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export const tourTools: readonly AgentTool[] = [
  {
    name: 'read_tour',
    title: 'Read a tour',
    description: 'The scenes of a built-in tour, or of the tour that is playing if you leave out name. Each has its number for control_tour, its time on screen and the transition to the next scene.',
    inputSchema: object({ name: { type: 'string', description: 'A name from find_tours.' } }),
    annotations: readsShared,
    run(host, args) {
      if (args.name !== undefined) return outline(named(tours, text(args, 'name'), 'tour', (words) => searchTours(tours, words)))
      if (!host.playing) throw Error('No tour is playing. Give the name of a tour from find_tours.')
      return outline(host.playing)
    },
  },
  {
    name: 'follow_tour',
    title: 'Choose what follows the tour',
    description: 'Choose what happens when the tour that is playing ends: Stop rests at the last scene, Loop starts it again, Another tour goes on with the one in tour, and Random keeps going with random tours. It counts for this time only.',
    inputSchema: object({
      at_the_end: { type: 'string', enum: followActions },
      tour: { type: 'string', description: 'For Another tour, a name from find_tours.' },
    }, ['at_the_end']),
    annotations: { untrustedContentHint: true },
    run(host, args) {
      const action = oneOf(args, 'at_the_end', followActions)
      if (!host.playing) throw Error('No tour is playing.')
      if ((action === 'Another tour') !== (args.tour !== undefined)) throw Error('Another tour, and no other choice, takes tour.')
      const next = args.tour === undefined ? undefined : named(tours, text(args, 'tour'), 'tour', (words) => searchTours(tours, words))
      host.followTour(action === 'Random' ? { loop: false, after: {} } : next ? { loop: false, after: { tour: next.name } } : { loop: action === 'Loop' })
      return { atTheEnd: followAction(host.playing), ...(next ? { tour: next.name } : {}) }
    },
  },
  {
    name: 'make_tour',
    title: 'Make a tour',
    description: 'Put library scenes in a row and play them as a new tour. It replaces the scene on screen. It isn’t saved: the person can do that in the Tour Editor, the app “timeline”. The sound keeps its volume.',
    inputSchema: object({
      name: { type: 'string', maxLength: 80, description: 'A new name, not one of a built-in tour.' },
      scenes: {
        type: 'array', minItems: 1, maxItems: most, description: 'The scenes in order.',
        items: object({
          scene: { type: 'string', description: 'A name from find_scenes.' },
          seconds: { type: 'number', minimum: 1, maximum: 180, default: 10, description: 'Time on screen before the transition.' },
          transition: { type: 'string', enum: changes, default: 'Soft morph', description: 'How it changes to the next scene.' },
          transitionSeconds: { type: 'number', minimum: 0, maximum: 20, default: 3 },
          settings: { type: 'object', description: 'Settings that differ from the library scene, as for change_settings.' },
        }, ['scene']),
      },
      loop: { type: 'boolean', default: true, description: 'Start again after the last scene. Otherwise it rests there.' },
      title: { type: 'string', maxLength: maxIntro, description: 'Words to show large over the first scene. Leave it out for none.' },
    }, ['name', 'scenes']),
    annotations: {},
    run(host, args) {
      const name = plainText(text(args, 'name'), 80)
      if (!name) throw Error('name must have words.')
      if (tours.some((tour) => tour.name.toLowerCase() === name.toLowerCase())) throw Error(`There is a built-in tour called “${name}”. Choose another name.`)
      const { scenes, loop = true } = args
      if (!Array.isArray(scenes) || !scenes.length || scenes.length > most) throw Error(`scenes must be a list of 1 to ${most} scenes.`)
      if (typeof loop !== 'boolean') throw Error('loop must be true or false.')
      const title = text(args, 'title')
      const tour = readTourEntry({ name, loop, format: 2, shots: scenes.map(stop), ...(title ? { intro: { ...plainLook, text: title } } : {}) })
      host.playTour(tour)
      return { playing: tour.name, scenes: tour.cues.length, length: tourDuration(tour) }
    },
  },
]
