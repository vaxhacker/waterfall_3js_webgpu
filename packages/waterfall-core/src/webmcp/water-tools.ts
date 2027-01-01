import { boulderHints, boulderShapes } from '@waterfallsim/studio/scene/boulder-shapes'
import { readRocks, rockBlocked, rockLimit, rockMaterialNames, writeRocks, type Boulder } from '@waterfallsim/studio/scene/placed-rocks'
import { controls } from '@waterfallsim/studio/scene/settings'
import { LIP } from '@waterfallsim/studio/scene/nappe'
import { patternLimit, patternPushes, writePattern } from '@waterfallsim/studio/scene/surge-pattern'
import { hears } from '@waterfallsim/studio/automation/automation'
import type { AgentHost, AgentTool } from '@waterfallsim/studio/automation/host'
import { list, number, object, oneOf, reads, whole } from '@waterfallsim/studio/automation/input'

const turns = [0, 90, 180, 270]
const dyeActions = { release: 'dose', fill: 'fill', clear: 'clear', restore: 'undo' } as const
const stickActions = { into_fire: 'Fire', into_pool: 'Pool', pick_up: 'Lift' } as const
const [, shortest, longest] = controls.surgeRound

const boulders = ({ settings }: AgentHost) => {
  const problem = rockBlocked(settings) || (settings.rockSpray || !settings.rocks ? '' : 'rockSpray is 0, so the water passes through them.')
  return {
    boulders: readRocks(settings.rocks).flatMap((rock, i) => rock ? [{ place: i + 1, ...rock, turn: turns[rock.turn] }] : []),
    ...(problem ? { problem } : {}),
  }
}
/** Whether it worked can depend on how loud it is around the person. */
const untold = { note: 'The scene follows a microphone or other audio, so this can’t say whether it worked.' }
function surgeNote({ settings }: AgentHost) {
  const missing = [
    ...(settings.realSurges ? [] : ['realSurges is 0']), ...(settings.realHeight > LIP ? [] : [`realHeight is not above ${LIP}`]),
    ...(settings.realLight ? [] : ['realLight is 0, which leaves the water too clear to see one']),
  ]
  return missing.length ? { note: `The falls don’t show it yet: ${missing.join(', ')}. Raise that with change_settings.` } : {}
}

export const waterTools: readonly AgentTool[] = [
  {
    name: 'read_boulders',
    title: 'Read the boulders',
    description: 'The boulders at the foot of the falls. problem says why the water does not break on them, if so.',
    inputSchema: object(),
    annotations: reads,
    run: boulders,
  },
  {
    name: 'place_boulders',
    title: 'Place boulders',
    description: `Put up to ${rockLimit} boulders at the foot of the falls, where the water breaks on them. The list replaces all that are there, and an empty one clears them. Places 1 to 4 are in front: near the middle, right, far left and far right. 5 to 8 stand taller behind: middle, left, the tallest near the middle, and right.`,
    inputSchema: object({
      boulders: {
        type: 'array', maxItems: rockLimit,
        items: object({
          place: { type: 'integer', minimum: 1, maximum: rockLimit },
          shape: { type: 'string', enum: boulderShapes, description: Object.entries(boulderHints).map(([shape, hint]) => `${shape}: ${hint}`).join(' ') },
          material: { type: 'string', enum: rockMaterialNames },
          turn: { type: 'integer', enum: turns, default: 0, description: 'Degrees.' },
        }, ['place', 'shape', 'material']),
      },
    }, ['boulders']),
    annotations: {},
    run(host, args) {
      const blocked = rockBlocked(host.settings)
      const pile: (Boulder | null)[] = Array(rockLimit).fill(null)
      list(args.boulders, 'boulders', rockLimit, ['place', 'shape', 'material', 'turn'], (item) => {
        const place = whole(item, 'place', 1, rockLimit)
        if (!place) throw Error(`place must be a number from 1 to ${rockLimit}.`)
        if (pile[place - 1]) throw Error(`Place ${place} is taken twice.`)
        const turn = turns.indexOf(item.turn === undefined ? 0 : item.turn as number)
        if (turn < 0) throw Error(`turn must be one of: ${turns.join(', ')}.`)
        pile[place - 1] = { shape: oneOf(item, 'shape', boulderShapes), material: oneOf(item, 'material', rockMaterialNames), turn }
      })
      const rocks = writeRocks(pile)
      if (rocks && blocked) throw Error(`${blocked} Nothing was changed.`)
      // The first boulder turns the spray on, as in the Boulder app.
      const spray = rocks && !host.settings.rocks && !host.settings.rockSpray ? { rockSpray: 1 } : undefined
      host.change({ rocks, ...spray })
      return { ...boulders(host), ...(spray ? { alsoSet: spray } : {}) }
    },
  },
  {
    name: 'send_surge',
    title: 'Send a surge',
    description: 'Send one heavy push of water over the lip now, as a tap in the Stacks app does. For pushes that repeat, use repeat_surges.',
    inputSchema: object({
      across: { type: 'number', minimum: -100, maximum: 100, default: 0, description: 'Where on the lip: -100 is the left end and 100 the right.' },
      size: { type: 'number', minimum: 0.5, maximum: 2, default: 1 },
    }),
    annotations: {},
    run(host, args) {
      const across = number(args, 'across', -100, 100) ?? 0, size = number(args, 'size', 0.5, 2) ?? 1
      host.surge(across / 100, size)
      return { sent: { across, size }, ...surgeNote(host) }
    },
  },
  {
    name: 'repeat_surges',
    title: 'Repeat surges',
    description: `Set a round of up to ${patternLimit} heavy pushes that comes again and again. An empty list ends it.`,
    inputSchema: object({
      pushes: {
        type: 'array', maxItems: patternLimit,
        items: object({
          across: { type: 'integer', minimum: -100, maximum: 100, description: '-100 is the left end of the lip and 100 the right.' },
          moment: { type: 'integer', minimum: 0, maximum: 99, description: 'When in the round, in percent.' },
        }, ['across', 'moment']),
      },
      round_seconds: { type: 'number', minimum: shortest, maximum: longest, description: 'How long one round takes.' },
    }, ['pushes']),
    annotations: {},
    run(host, args) {
      const pushes = list(args.pushes, 'pushes', patternLimit, ['across', 'moment'], (item) => {
        const across = whole(item, 'across', -100, 100), moment = whole(item, 'moment', 0, 99)
        if (across === undefined || moment === undefined) throw Error('It needs across and moment.')
        return { across, moment }
      })
      const seconds = number(args, 'round_seconds', shortest, longest)
      host.change({ surgePattern: writePattern(pushes), ...(seconds === undefined ? {} : { surgeRound: seconds }) })
      return { pushes: patternPushes(host.settings.surgePattern), roundSeconds: host.settings.surgeRound, ...(pushes.length ? surgeNote(host) : {}) }
    },
  },
  {
    name: 'tap_pool',
    title: 'Tap the pool',
    description: 'Touch the water at one point and send a ring out from there. For a bigger splash, use do_action.',
    inputSchema: object({
      x: { type: 'number', minimum: -10, maximum: 10, description: 'Metres right of the falls.' },
      z: { type: 'number', minimum: -3, maximum: 15, description: 'Metres in front of the falls.' },
    }, ['x', 'z']),
    annotations: {},
    run(host, args) {
      const x = number(args, 'x', -10, 10), z = number(args, 'z', -3, 15)
      if (x === undefined || z === undefined) throw Error('Give x and z.')
      const ring = host.tapPool(x, z)
      if (hears(host)) return { tapped: { x, z }, ...untold }
      if (!ring) throw Error('There is no open water at that point.')
      return { tapped: { x, z } }
    },
  },
  {
    name: 'use_dye',
    title: 'Use dye',
    description: 'Dye the water of the upstream river. release lets one dose go, fill colours the whole way at once, clear washes it out and restore brings back what was cleared. Set colours, place and feed with change_settings: find_settings “dye”.',
    inputSchema: object({ action: { type: 'string', enum: Object.keys(dyeActions) } }, ['action']),
    annotations: {},
    run(host, args) {
      const action = oneOf(args, 'action', Object.keys(dyeActions) as (keyof typeof dyeActions)[])
      const { settings } = host
      const done = host.dye(dyeActions[action])
      if (hears(host) && (action === 'release' || action === 'fill')) return { asked: action, ...untold }
      if (!done) {
        if (action === 'restore') throw Error('No dye was cleared in this scene.')
        const wrong = [
          ...(settings.riverEnabled ? [] : ['riverEnabled must be true']), ...(settings.dyeEnabled ? [] : ['dyeEnabled must be true']),
          ...(settings.dyeDose ? [] : ['dyeDose must be above 0']), ...(settings.freeze < 100 ? [] : ['freeze must be below 100']),
          ...(action === 'release' && settings.dyeHold ? ['dyeHold must be false'] : []),
          ...(action === 'fill' && settings.dyeFeed === 'Manual' ? ['dyeFeed must not be Manual'] : []),
          ...(action === 'fill' && !settings.dyeLead ? ['dyeLead must be true'] : []),
        ]
        throw Error(`No dye was released. ${wrong.length ? `${wrong.join(', ')}.` : 'Automation may hold the dose at 0 right now.'}`)
      }
      return { done: action }
    },
  },
  {
    name: 'use_stick',
    title: 'Use the stick',
    description: 'Throw the wooden stick into the campfire to light it, throw it into the pool to put it out, or pick it up again.',
    inputSchema: object({ action: { type: 'string', enum: Object.keys(stickActions) } }, ['action']),
    annotations: {},
    run(host, args) {
      const action = oneOf(args, 'action', Object.keys(stickActions) as (keyof typeof stickActions)[])
      if (action === 'into_fire' && !host.settings.fire) throw Error('There is no campfire here. Set fire to true first.')
      return { done: action, stick: host.stick(stickActions[action]) }
    },
  },
]
