/** Public connection to an existing WaterfallSim instance. No UI, parser
 * or renderer needs to be bundled into a client of the running page. */
export interface SimulatorCommand {
  readonly name: string
  readonly title: string
  readonly description: string
  readonly readOnly: boolean
  readonly inputSchema: {
    readonly type: 'object'
    readonly properties: Readonly<Record<string, object>>
    readonly required?: readonly string[]
    readonly additionalProperties: false
  }
}

export interface ScriptReport {
  readonly lines: readonly string[]
  readonly value?: unknown
}

export interface ScriptSession {
  /** Submissions to this session run in order. Errors reject that submission. */
  run(source: string): Promise<ScriptReport>
}

export interface WaterfallScriptAPI {
  readonly commands: readonly SimulatorCommand[]
  call(name: string, input?: Record<string, unknown>): Promise<unknown>
  /** A fresh script environment connected to the same scene. */
  session(): ScriptSession
}

export interface WaterfallScriptHost {
  readonly waterfallScript: WaterfallScriptAPI
}

export function connectWaterfallScript(target: Element | WaterfallScriptHost | null): WaterfallScriptAPI {
  if (!target || !('waterfallScript' in target) || !target.waterfallScript)
    throw Error('Connect to a running WaterfallSim element.')
  return target.waterfallScript
}
