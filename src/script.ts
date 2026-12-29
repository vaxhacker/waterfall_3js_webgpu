import type { ScriptReport, WaterfallScriptAPI } from '@waterfallsim/sdk/script'
import type { AgentHost } from '@waterfallsim/studio/automation/host'
import { agentTools, simulatorCommands } from '@waterfallsim/studio/automation/tools'
import type { AppView, SceneScript } from '@waterfallsim/studio/ui/scene-script'
import type { StudioHost } from '@waterfallsim/studio/ui/script-studio'

/** The app owns transport, readiness and lifetime. Studio also accepts a
 * client of AgentHost without a mounted terminal or WebMCP support. */
export interface ScriptContext {
  readonly signal?: AbortSignal
  readonly view: () => Pick<AppView, 'clock' | 'tours' | 'moving' | 'noHdr'>
  readonly playback: StudioHost['playback']
}

export function createWaterfallScript(host: AgentHost, context: ScriptContext): WaterfallScriptAPI {
  const { signal } = context
  const automation = simulatorCommands(host, signal)
  const connected = () => {
    if (signal?.aborted) throw Error('This WaterfallSim session has ended.')
  }
  async function submit(language: SceneScript, source: string): Promise<ScriptReport> {
    connected()
    if (typeof source !== 'string') throw Error('Expected WaterfallScript source text.')
    const answer = language.run(source, host.settings, {
      ...context.view(), headless: true, automation, bindings: () => host.bindings.read(),
      history: host.history, events: host.events, openApps: host.apps,
    })
    const { bindings, showBinding, playback, visit, glides, patch, windows, travel } = answer
    const lines = [...answer.lines]
    if (answer.pending) lines[lines.length - 1] = await answer.pending
    const failure = lines.find(line => line.wrong)
    if (failure || answer.errorOffset !== undefined) throw Error((failure ?? lines[0])?.text ?? 'Could not run script.')
    if (bindings) host.bindings.save(bindings)
    if (playback) context.playback(playback)
    if (visit !== undefined) host.loadScene(visit)
    const changed = Object.keys(patch).length > 0
    if (glides.size) host.glide(glides, changed ? patch : undefined)
    else if (changed) host.change(patch)
    if (travel?.event === 'history-go') host.goToStep(travel.detail)
    else if (travel) {
      await automation.call('do_action', { action: travel.detail < 0 ? 'undo' : 'redo' })
      connected()
    }
    for (const [id, open] of windows) host.setApp(id, open)
    if (showBinding) {
      const { source, test } = showBinding
      await automation.call('show_binding', { source, ...(test === null ? { endTest: true } : { level: test }) })
    }
    return {
      lines: lines.map(({ text, note }) => note ? text + ' · ' + note : text),
      ...(answer.value !== undefined && { value: structuredClone(await answer.value) }),
    }
  }
  return {
    get commands() {
      return agentTools.map(({ name, title, description, inputSchema, annotations }) => ({
        name, title, description, inputSchema: structuredClone(inputSchema), readOnly: !!annotations.readOnlyHint,
      }))
    },
    async call(name, input = {}) {
      connected()
      const result = automation.call(name, structuredClone(input))
      // Snapshot synchronous reads before another client can move the scene.
      return structuredClone(result instanceof Promise ? await result : result)
    },
    session() {
      connected()
      // Only script users load the interpreter. One queue per client prevents
      // a slow reply from changing the order of subsequent submissions.
      const ready = import('@waterfallsim/studio/ui/scene-script').then(({ SceneScript }) => new SceneScript())
      let tail = Promise.resolve()
      return {
        run(source) {
          const result = tail.then(async () => submit(await ready, source))
          tail = result.then(() => {}, () => {})
          return result
        },
      }
    },
  }
}
