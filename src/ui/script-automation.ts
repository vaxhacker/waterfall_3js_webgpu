import type { AgentTool, Args } from '@waterfallsim/studio/automation/host'
import { agentTools } from '@waterfallsim/studio/automation/tools'
import { maxDocument, tooLarge } from '@waterfallsim/studio/scene/shared-document'
import { Fields, type Spend, type Value } from '@waterfallsim/studio/scene/waterfall-script'
import type { Line } from '@waterfallsim/studio/ui/script-shown'
import type { StudioHost } from '@waterfallsim/studio/ui/script-studio'

export const operations: ReadonlyMap<string, AgentTool> = new Map(agentTools.map(tool => [tool.name, tool]))

// Copy plain data both ways. Charge for each use of a shared subtree, so
// nested arrays of repeated references cannot expand past the script budget.
function copy(value: unknown, intoScript: boolean, spend: Spend, depth = 0): unknown {
  if (depth > 32) throw Error('Simulator data is nested too deeply.')
  spend(typeof value === 'string' ? value.length + 1 : 1)
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const child = (item: unknown) => copy(item, intoScript, spend, depth + 1)
  if (Array.isArray(value)) {
    if (value.length > 4096) throw Error('Too many items. Request a smaller page.')
    return value.map(child)
  }
  const field = (key: string) => {
    if (['constructor', 'prototype', '__proto__'].includes(key)) throw Error('Unavailable field ' + key)
    spend(key.length)
    return key
  }
  if (!intoScript && value instanceof Fields)
    return Object.fromEntries([...value.entries].map(([key, item]) => [field(key), child(item)]))
  if (intoScript && value && typeof value === 'object' &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    const fields = new Map<string, Value>()
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) fields.set(field(key), child(item) as Value)
    }
    return new Fields(fields)
  }
  throw Error('Simulator calls take only plain data. Check for undefined values, functions or panels.')
}

// These reads wait for the renderer or a lazy import. Like edits, they
// report in the transcript. No Promise becomes a language value.
const waits = new Set(['read_picture_at', 'find_articles', 'read_article'])
export const readsNow = (tool: AgentTool) => tool.annotations.readOnlyHint && !waits.has(tool.name)

/** Functions, components and closures stay inside the interpreter. */
export function publicResult(value: Value) {
  let left = 50_000
  try {
    return copy(value, false, cost => {
      left -= cost
      if (left < 0) throw Error('Result too large.')
    })
  } catch { return undefined }
}

const clipped = (s: string) => s.length > 8192 ? s.slice(0, 8170) + '… (output shortened)' : s
function report(result: unknown): Line {
  return { text: clipped(JSON.stringify(result) ?? 'OK') }
}

/** Delay an operation until parsing, evaluation, output and session checks
 * have all passed. A failed submission must never send a surge or move a camera. */
export class SimulatorCall {
  private request?: { name: string; input: Args }
  private scene?: string
  reply: unknown
  constructor(private readonly automation: StudioHost['automation']) {}

  get pending() { return !!this.request }
  call(tool: AgentTool, args: Value[], spend: Spend, direct: boolean): Value {
    if (!this.automation) throw Error('This operation needs a running WaterfallSim scene.')
    if (args.length > 1 || (args.length && !(args[0] instanceof Fields)))
      throw Error('Pass one options object to ' + tool.name + '().')
    spend(5000)
    // A full scene is often larger than the entire script session. Pass the
    // immutable host string straight back only for an unmodified round trip.
    // All other inputs, including extra fields, use the ordinary copy budget.
    const options = args[0]
    const roundTrip = tool.name === 'open_scene' && this.scene !== undefined &&
      options instanceof Fields && options.entries.size === 1 && options.entries.get('json') === this.scene
    const input = roundTrip ? { json: this.scene } : args.length ? copy(options, false, spend) as Args : {}
    if (tool.name === 'read_scene') {
      // A standalone request returns the file to the SDK without storing it
      // in _. Nested reads still obey the interpreter's output and session limits.
      if (!direct) {
        const { json } = this.automation.call(tool.name, input) as { json: string }
        if (json.length > maxDocument) throw tooLarge()
        this.scene = json
        return new Fields(new Map([['json', json]]))
      }
    } else if (readsNow(tool)) return copy(this.automation.call(tool.name, input), true, spend) as Value
    this.request = { name: tool.name, input }
    return undefined
  }

  commit(lines: Line[]): Promise<Line> | undefined {
    if (!this.request || !this.automation) return
    const { name, input } = this.request
    const reply = this.automation.call(name, input)
    this.reply = reply
    if (reply instanceof Promise) {
      lines.push({ text: name + '…' })
      return reply.then(report).catch((error: unknown) => ({
        wrong: true, text: clipped(error instanceof Error ? error.message : String(error)),
      }))
    }
    if (name === 'read_scene') {
      const { json } = reply as { json: string }
      lines.push({ text: `Scene JSON · ${json.length} characters` })
    } else lines.push(report(reply))
  }
}
