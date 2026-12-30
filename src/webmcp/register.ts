import type { AgentHost } from '@waterfallsim/studio/automation/host'
import { registerTools } from '@waterfallsim/studio/automation/app'
import { agentTools, runTool } from '@waterfallsim/studio/automation/tools'

const byName = new Map(agentTools.map(tool => [tool.name, tool]))

/** Keep scene permissions and loading rules in the simulator's dispatcher.
 * Other hosts use the same public registration and cancellation contract. */
export async function offerTools(host: AgentHost, signal: AbortSignal) {
  await registerTools(
    agentTools,
    (name, input, request) => runTool(byName.get(name)!, host, input, request),
    signal,
  )
}
