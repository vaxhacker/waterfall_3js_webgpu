import { version } from '../ui/release'
import type { RemoteHost, ToolReply } from './run-tool'

export type LinkState = 'off' | 'looking' | 'on' | 'blocked'
export interface RemoteEntry {
  readonly tool: string
  readonly detail: string
  readonly failed: boolean
}

const address = 'http://127.0.0.1:3255/page'
const storageKey = 'waterfallsim.mcp.key'
const kept = 30
const retry = 2500

/** The connection to the MCP helper on this computer. It belongs to the page,
 * so closing the app window leaves the key where it is. */
export class RemoteLink extends EventTarget {
  state: LinkState = 'off'
  /** Newest first. */
  entries: readonly RemoteEntry[] = []
  /** Requests running now. */
  busy = 0
  /** Why the key went back by itself. */
  reason = ''
  host?: RemoteHost
  private stop: AbortController | undefined

  get turned() {
    return this.state !== 'off'
  }
  /** A reload keeps the key turned in this tab. A new tab starts with it off. */
  resume() {
    try {
      if (sessionStorage.getItem(storageKey)) this.turn(true)
    } catch { /* Storage may be blocked. The key still works. */ }
  }
  turn(on: boolean) {
    if (on === this.turned) return
    try {
      if (on) sessionStorage.setItem(storageKey, '1')
      else sessionStorage.removeItem(storageKey)
    } catch { /* As above. */ }
    this.stop?.abort()
    this.stop = undefined
    this.reason = ''
    if (!on) return this.show('off')
    this.stop = new AbortController()
    this.show('looking')
    void this.run(this.stop.signal)
  }
  private show(state: LinkState) {
    this.state = state
    this.dispatchEvent(new Event('change'))
  }

  private async run(signal: AbortSignal) {
    while (!signal.aborted) {
      try {
        const moved = await this.listen(signal)
        if (moved && !signal.aborted) {
          this.turn(false)
          this.reason = 'The key was turned in another tab.'
          this.dispatchEvent(new Event('change'))
          return
        }
      } catch { /* No helper yet, or it stopped. Look again below. */ }
      if (signal.aborted) return
      this.show(await blocked() ? 'blocked' : 'looking')
      await new Promise((resolve) => setTimeout(resolve, retry))
    }
  }

  /** Follow one connection until it ends. True if another tab took over. */
  private async listen(signal: AbortSignal) {
    const response = await post(address, { version }, signal)
    if (!response.ok || !response.body) throw Error('Refused')
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let session = ''
    let text = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return false
      text += value
      const lines = text.split('\n')
      text = lines.pop()!
      for (const line of lines) {
        const message = JSON.parse(line)
        if (message.moved) return true
        if (message.session) {
          session = message.session
          this.show('on')
        } else void this.answer(message, session, signal)
      }
    }
  }
  private async answer({ id, tool, args }: { id: number; tool: string; args: Record<string, unknown> }, session: string, signal: AbortSignal) {
    let reply: ToolReply
    this.busy++
    this.dispatchEvent(new Event('change'))
    try {
      if (!this.host) throw Error('The simulator is still starting.')
      const { runTool } = await import('./run-tool')
      reply = await runTool(this.host, tool, args)
    } catch (error) {
      reply = { detail: error instanceof Error ? error.message : String(error), isError: true, content: [] }
      reply.content.push({ type: 'text', text: reply.detail })
    }
    this.busy--
    const { detail, ...result } = reply
    this.entries = [{ tool, detail, failed: !!reply.isError }, ...this.entries].slice(0, kept)
    this.dispatchEvent(new Event('change'))
    // The helper reports a lost connection to its own caller.
    await post(address + '/reply', { session, id, ...result }, signal).catch(() => {})
  }
}

function post(url: string, body: object, signal: AbortSignal) {
  // Browsers ask before a website may reach this computer. Naming the
  // destination lets Chrome show that question for a plain http address.
  const options: RequestInit & { targetAddressSpace: string } = {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal,
    targetAddressSpace: 'loopback',
  }
  return fetch(url, options)
}
async function blocked() {
  for (const name of ['loopback-network', 'local-network-access']) {
    try {
      return (await navigator.permissions.query({ name: name as PermissionName })).state === 'denied'
    } catch { /* This browser has another name for it, or no such question. */ }
  }
  return false
}

let link: RemoteLink | undefined
export const remoteLink = () => (link ??= new RemoteLink())
