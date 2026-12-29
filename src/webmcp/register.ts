import type { AgentHost, AgentTool } from '@waterfallsim/studio/automation/host'
import { agentTools, runTool } from '@waterfallsim/studio/automation/tools'

/** WebMCP, as Chrome has it: https://developer.chrome.com/docs/ai/webmcp */
interface ModelContext {
  registerTool(
    tool: Omit<AgentTool, 'run'> & { execute(input: unknown, options?: { signal?: AbortSignal }): Promise<unknown> },
    options: { signal: AbortSignal },
  ): Promise<void> | void
}

/** Offer the simulator to an AI agent in the browser, until the signal
 * aborts. Does nothing in a browser without WebMCP. */
export async function offerTools(host: AgentHost, signal: AbortSignal) {
  const { modelContext } = document as Document & { modelContext?: ModelContext }
  if (!modelContext || signal.aborted) return
  // All or none, so an agent never works with half of them.
  const failed = new AbortController()
  const until = AbortSignal.any([signal, failed.signal])
  try {
    await Promise.all(agentTools.map((tool) => {
      const { run: _run, ...described } = tool
      return modelContext.registerTool({
        ...described,
        execute: (input, options) => until.aborted
          ? Promise.resolve({ error: 'These tools are no longer available.' })
          : runTool(tool, host, input, options?.signal ? AbortSignal.any([until, options.signal]) : until),
      }, { signal: until })
    }))
  } catch (error) {
    failed.abort()
    // A page that frames this one may not have allowed tools.
    if (!signal.aborted) console.warn('WebMCP tools are not available.', error)
  }
}
