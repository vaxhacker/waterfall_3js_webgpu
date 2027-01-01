import type { AgentHost, AgentTool } from '@waterfallsim/studio/automation/host'
import { registerTools } from '@waterfallsim/studio/automation/app'
import { text } from '@waterfallsim/studio/automation/input'
import { agentTools, runTool } from '@waterfallsim/studio/automation/tools'
import { indexNextScene, searchQuery } from '@waterfallsim/studio/scene/scene-search'
import { indexNextShot } from '@waterfallsim/studio/scene/tour-search'
import { indexNextSetting } from '@waterfallsim/studio/ui/catalog'

const indexes = new Map([
  ['find_settings', indexNextSetting],
  ['find_scenes', indexNextScene],
  ['find_tours', indexNextShot],
])

/** Build the same indexes the pickers use, in short tasks so input and
 * rendering can continue. Only browser calls can wait between steps.
 * WaterfallScript needs the original synchronous reads in expressions. */
function browserTool(tool: AgentTool): AgentTool {
  const step = indexes.get(tool.name)
  if (!step) return tool
  return {
    ...tool,
    async run(host, args, signal) {
      const query = text(args, 'query')
      // Listing scenes uses their catalog. Listing tours needs no shot data.
      if (step === indexNextShot) {
        const { words, hashes } = searchQuery(query)
        if (!words && !hashes.length) return tool.run(host, args, signal)
      }
      if (step === indexNextSetting && !/[\p{L}\p{N}]/u.test(query)) return tool.run(host, args, signal)
      let until = performance.now() + 4
      while (step()) {
        if (performance.now() < until) continue
        await (globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)))
        if (signal?.aborted) throw Error('The request was cancelled.')
        until = performance.now() + 4
      }
      return tool.run(host, args, signal)
    },
  }
}

const byName = new Map(agentTools.map(tool => [tool.name, browserTool(tool)]))

/** Keep scene permissions and loading rules in the simulator's dispatcher.
 * Other hosts use the same public registration and cancellation contract. */
export async function offerTools(host: AgentHost, signal: AbortSignal) {
  await registerTools(
    agentTools,
    (name, input, request) => runTool(byName.get(name)!, host, input, request),
    signal,
  )
}
