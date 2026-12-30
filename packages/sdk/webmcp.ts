/** A data-only description. Keep UI instances and tool handlers out of it. */
export interface ToolDescription {
  name: string
  title: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, object>
    additionalProperties: false
    required?: readonly string[]
  }
  annotations: { readOnlyHint?: boolean; untrustedContentHint?: boolean }
}

interface Registry {
  registerTool(tool: object, options: { signal: AbortSignal }): void | Promise<void>
  unregisterTool?(name: string): void
}
type Invoke = (name: string, input: unknown, signal: AbortSignal) => Promise<unknown>

/** The simulator and embedders own their registrations for exactly as long
 * as the mounted host. A rejected batch leaves no partial set of actions. */
export async function registerTools(tools: readonly ToolDescription[], invoke: Invoke, signal: AbortSignal) {
  if (signal.aborted || typeof document === 'undefined') return false
  const failed = new AbortController()
  const until = AbortSignal.any([signal, failed.signal])
  try {
    const manager = (document.defaultView as { toolManager?: Registry } | null)?.toolManager
    const context = (document as { modelContext?: Registry }).modelContext
    const registry =
      manager ??
      context ??
      (document.defaultView?.navigator as { modelContext?: Registry } | undefined)?.modelContext
    if (!registry?.registerTool) return false
    const offered = new Set<string>()
    const revoke = (name: string) => {
      if (!offered.delete(name)) return
      try {
        registry.unregisterTool?.(name)
      } catch {
        /* A signal-aware registry may have removed it already. */
      }
    }
    if (registry.unregisterTool)
      until.addEventListener('abort', () => offered.forEach(revoke), {
        once: true,
      })
    await Promise.all(
      tools.map(async ({ name, title, description, inputSchema, annotations }) => {
        const execute = async (input: unknown, options?: { signal?: AbortSignal }) => {
          if (until.aborted) return { error: 'These tools are no longer available.' }
          const request = options?.signal ? AbortSignal.any([until, options.signal]) : until
          return invoke(name, input, request)
        }
        // Keep compatibility with the modelContext interface used by the
        // simulator while advertising schema and trust on ToolManager.
        const tool = manager
          ? {
              name,
              naturalLanguageProperties: {
                title,
                description,
                inputSchema,
                outputSchema: {
                  type: 'object',
                  properties: { result: {}, error: { type: 'string' } },
                  additionalProperties: false,
                },
                annotations: {
                  effectHint: annotations.readOnlyHint ? 'none' : 'modifies',
                  outputTrustHint: annotations.untrustedContentHint ? 'untrusted' : 'unknown',
                },
              },
              execute: async (input: unknown, options?: { signal?: AbortSignal }) => {
                const result = await execute(input, options)
                if (result && typeof result === 'object' && 'error' in result)
                  return { error: String(result.error) }
                return { result: result ?? null }
              },
            }
          : { name, title, description, inputSchema, annotations, execute }
        await registry.registerTool(tool, { signal: until })
        offered.add(name)
        if (until.aborted) revoke(name)
      }),
    )
    return !until.aborted
  } catch (error) {
    failed.abort()
    if (!signal.aborted) console.warn('WebMCP tools are not available.', error)
    return false
  }
}
