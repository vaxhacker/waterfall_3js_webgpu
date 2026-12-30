import { equations, topics } from '@waterfallsim/studio/scene/equations'
import { tools } from '@waterfallsim/studio/scene/setting-options'
import type { LoupeSettings } from '@waterfallsim/studio/ui/loupe'
import { hears, listening } from '@waterfallsim/studio/automation/automation'
import { screenActions, type AgentTool } from '@waterfallsim/studio/automation/host'
import { flag, number, object, oneOf, readsShared } from '@waterfallsim/studio/automation/input'

const modes = ['Live', 'Freeze', 'Split'] as const
const across = (description: string) => ({ type: 'number', minimum: 0, maximum: 100, description })

export const viewTools: readonly AgentTool[] = [
  {
    name: 'read_picture_at',
    title: 'Look at a point',
    description: 'What is at one point of the picture, as Probe tells it: its colour, what it seems to be and where it is in the scene. The name is an estimate.',
    inputSchema: object({ x: across('0 is the left edge and 100 the right.'), y: across('0 is the top and 100 the bottom.') }, ['x', 'y']),
    annotations: readsShared,
    run(host, args, signal) {
      if (host.blocked) throw Error(host.blocked)
      if (hears(host)) throw Error(listening)
      const x = number(args, 'x', 0, 100), y = number(args, 'y', 0, 100)
      if (x === undefined || y === undefined) throw Error('Give x and y.')
      return host.look(x / 100, y / 100, signal).then(reading => {
        if (signal?.aborted) throw Error('The request was cancelled.')
        if (hears(host)) throw Error(listening)
        if (!reading) throw Error('The picture changed or could not be read. Try again.')
        const { hex, label, detail, zone, position, world } = reading
        return { colour: hex, is: label, detail, zone, position, ...(world ? { metres: world.map((value) => Number(value.toFixed(2))) } : {}) }
      })
    },
  },
  {
    name: 'read_math',
    title: 'Read Live math',
    description: 'The physics behind the scene right now, as in Live math: each quantity with its formula, value and unit. It is not available while settings follow a microphone or other audio.',
    inputSchema: object({ topic: { type: 'string', enum: topics } }, ['topic']),
    annotations: readsShared,
    run(host, args) {
      const topic = oneOf(args, 'topic', topics)
      if (hears(host)) throw Error(listening)
      const { time, particles, skips, signalTime, audioTick, targetDistance } = host.clock
      return equations(host.live, time, particles, skips, signalTime, audioTick, targetDistance)[topic]
        .map(({ label, formula, value, unit }) => ({ name: label, formula, value: Number(value.toPrecision(5)), ...(unit ? { unit } : {}) }))
    },
  },
  {
    name: 'set_screen',
    title: 'Change what is on screen',
    description: 'hide_controls leaves only the picture, and show_controls brings the controls back. open_math and close_math are for the Live math panel, and open_macros and close_macros for the Macros panel. river_view moves the camera to the upstream river, and wide_view shows the whole falls. leave_presentation ends the full-picture view of a tour, which plays on.',
    inputSchema: object({ action: { type: 'string', enum: screenActions } }, ['action']),
    annotations: {},
    run(host, args) {
      const action = oneOf(args, 'action', screenActions)
      if (action === 'river_view' && !host.settings.riverEnabled) throw Error('There is no upstream river here. Set riverEnabled to true first.')
      host.setScreen(action)
      return { done: action, screen: host.screen }
    },
  },
  {
    name: 'pick_tool',
    title: 'Pick a tool',
    description: 'Choose what the person’s drag on the picture does: Orbit turns the camera, Pour pours water, Splash splashes, Skip skips a stone and Drop drops an object.',
    inputSchema: object({ tool: { type: 'string', enum: tools } }, ['tool']),
    annotations: {},
    run(host, args) {
      host.tool = oneOf(args, 'tool', tools)
      return { tool: host.tool }
    },
  },
  {
    name: 'use_loupe',
    title: 'Use the Loupe',
    description: 'Show a magnifying glass over a point of the picture, or put it away with open: false. It changes nothing in the scene.',
    inputSchema: object({
      open: { type: 'boolean', default: true },
      x: across('0 is the left edge and 100 the right.'),
      y: across('0 is the top and 100 the bottom.'),
      zoom: { type: 'number', minimum: 1, maximum: 24 },
      mode: { type: 'string', enum: modes, description: 'Live follows the scene, Freeze holds one frame, and Split shows both side by side.' },
    }),
    annotations: {},
    run(host, args) {
      if (!flag(args, 'open', true)) return Promise.resolve(host.setLoupe(undefined)).then(() => ({ open: false }))
      const x = number(args, 'x', 0, 100), y = number(args, 'y', 0, 100), zoom = number(args, 'zoom', 1, 24)
      if ((x === undefined) !== (y === undefined)) throw Error('Give both x and y, or neither.')
      const options: Partial<LoupeSettings> = {
        ...(zoom === undefined ? {} : { zoom }), ...(args.mode === undefined ? {} : { mode: oneOf(args, 'mode', modes) }),
        // Otherwise it follows the pointer away from the point.
        ...(x === undefined ? {} : { pinned: true }),
      }
      const opened = host.setLoupe(options, x === undefined ? undefined : x / 100, y === undefined ? undefined : y / 100)
      return Promise.resolve(opened).then(() => {
        if (!host.loupe) throw Error('The Loupe can’t open now. It needs a scene without the mixer or a presentation.')
        return { open: true, zoom: host.loupe.zoom, mode: host.loupe.mode }
      })
    },
  },
]
