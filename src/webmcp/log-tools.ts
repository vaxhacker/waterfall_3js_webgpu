import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { sources } from '@waterfallsim/studio/scene/event-log'
import { findEvents } from '@waterfallsim/studio/ui/event-words'
import { sceneName, stepWords } from '@waterfallsim/studio/ui/step-words'
import type { AgentHost, AgentTool, Args } from '@waterfallsim/studio/automation/host'
import { pagination, number, object, oneOf, page, query, readsShared, text, whole } from '@waterfallsim/studio/automation/input'

const time = (at: number) => new Date(at).toISOString()
const clip = (words: string, most: number) => words.length > most ? `${words.slice(0, most)}…` : words

/** All that one step changed. */
function readStep(history: EditHistory, id: number) {
  const step = history.step(id)
  if (!step) throw Error(`There is no step ${id}. read_history lists them.`)
  const { name, effect, changes, structure } = stepWords(step)
  return {
    step: id, name, effect, time: time(step.at), found: changes.size,
    changes: [...changes].slice(0, 200).map(([key, { was, now }]) => ({ key, ...(was === now ? { automation: 'changed' } : { was, now }) })),
    ...(structure.length ? { also: structure } : {}),
  }
}
/** Every step, newest first, and the start of the session as step 0. */
function readHistory({ history, unrecorded }: AgentHost, args: Args) {
  if (!history) return { found: 0, results: [] }
  const one = whole(args, 'step', 1, Number.MAX_SAFE_INTEGER)
  if (one !== undefined) return readStep(history, one)
  const { line } = history
  const version = new Set(history.trail(line.tip))
  const steps = [...history.children().values()].flat().sort((a, b) => b.id - a.id)
  return {
    ...page([...steps, undefined], args, (step) => {
      const id = step?.id ?? 0
      const { name, effect } = step ? stepWords(step) : { name: sceneName(history.root), effect: 'The start' }
      return {
        step: id, name, effect, time: time(step?.at ?? history.began),
        ...(id === line.at && !unrecorded ? { here: true } : {}), ...(version.has(id) ? {} : { otherVersion: true }),
      }
    }),
    ...(unrecorded ? { note: 'A tour or morph is on screen. It becomes a step when it ends.' } : {}),
  }
}

export const logTools: readonly AgentTool[] = [
  {
    name: 'read_history',
    title: 'Read the history',
    description: 'The changes to the scene in this session, newest first, for go_to_step. here marks the one on screen. otherVersion marks steps on another branch: undone before something else was done, or from the other side of a mix. They can still be reached.',
    inputSchema: object({ ...pagination, step: { type: 'integer', minimum: 1, description: 'Give the number of a step to see everything it changed.' } }),
    annotations: readsShared,
    run: readHistory,
  },
  {
    name: 'go_to_step',
    title: 'Go to a step of the history',
    description: 'Put the scene back as it was after a step of read_history. Later steps are kept. Step 0 is the start.',
    inputSchema: object({ step: { type: 'integer', minimum: 0 } }, ['step']),
    annotations: {},
    run(host, args) {
      const step = number(args, 'step', 0, Number.MAX_SAFE_INTEGER)
      const { history } = host
      if (step === undefined || !history || (step !== 0 && !history.step(step))) throw Error('There is no such step. read_history lists them.')
      host.goToStep(step)
      if (history.line.at !== step) throw Error('The page could not go to that step. get_status and read_history show where it is now.')
      return { step, scene: host.scene }
    },
  },
  {
    name: 'read_events',
    title: 'Read the Event Viewer',
    description: 'What the page did and what went wrong, newest first. Use it to find out why something did not work.',
    inputSchema: object({
      query: query('Words that must be in the event, for example “error” or “sound”.'),
      source: { type: 'string', enum: sources, description: 'Only events of this part of the page.' },
      ...pagination,
    }),
    annotations: readsShared,
    run(host, args) {
      const source = args.source === undefined ? '' : oneOf(args, 'source', sources)
      const found = findEvents(host.events, { source, query: text(args, 'query') }).toReversed()
      return page(found, args, ({ level, source, message, detail, at, count }) => ({
        time: time(at), level, source, message: clip(message, 500), ...(detail ? { detail: clip(detail, 1000) } : {}), ...(count > 1 ? { times: count } : {}),
      }))
    },
  },
]
