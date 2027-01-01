import { registerTools, type ToolDescription } from '@waterfallsim/sdk/webmcp'
import { display, Fields, WaterfallScript, type Value, type Spend } from '@waterfallsim/sdk/script/runtime'

export type Arguments = Record<string, unknown>
export interface AppCommand extends ToolDescription {
  /** Set false for asynchronous or page-only actions such as window navigation. */
  script?: false
  run(args: Arguments, signal?: AbortSignal): unknown
}
export interface AppAutomationOptions {
  prefix: string
  commands: readonly AppCommand[]
  /** A transaction owns a temporary copy. Only publish it in commit(). */
  session?: () => { commands: readonly AppCommand[]; commit(): void }
  /** A domain can already have a richer WaterfallScript vocabulary.
   * Make a separate interpreter for remote calls to isolate local bindings. */
  interpreter?: (local: boolean) => {
    run(source: string, report?: (value: Value) => void): string
    reset(): void
  }
}

export function command(
  name: string,
  title: string,
  description: string,
  properties: Record<string, object>,
  required: readonly string[],
  run: AppCommand['run'],
  options: { readOnly?: boolean; untrusted?: boolean; script?: false } = {},
): AppCommand {
  return {
    name,
    title,
    description,
    run,
    inputSchema: {
      type: 'object',
      properties,
      required,
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: !!options.readOnly,
      untrustedContentHint: !!options.untrusted,
    },
    ...(options.script === false ? { script: false as const } : {}),
  }
}

// Only the subset used by these host commands is needed here. Domain handlers
// still enforce ownership, cross-field constraints and document invariants.
interface Schema {
  type?: string
  enum?: readonly unknown[]
  minimum?: number
  maximum?: number
  minLength?: number
  maxLength?: number
  minItems?: number
  maxItems?: number
  properties?: Record<string, Schema>
  additionalProperties?: boolean
  required?: readonly string[]
  items?: Schema
}
const unsafe = new Set(['__proto__', 'constructor', 'prototype'])
function argumentsFor(tool: AppCommand, input: unknown) {
  // A document import takes a single, explicitly bounded string. Keep the
  // ordinary argument budget for scripts, collections and nested fields.
  const fields = Object.values(tool.inputSchema.properties) as Schema[]
  const singleText = tool.script === false && fields.length === 1 && fields[0]?.type === 'string'
  let left = singleText ? Math.max(32768, (fields[0]?.maxLength ?? 0) + 2) : 32768
  function check(value: unknown, schema: Schema, label: string, depth: number) {
    if (--left < 0 || depth > 20) throw Error('Tool arguments are too large.')
    const kind = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value
    if (schema.type && schema.type !== kind && !(schema.type === 'integer' && Number.isInteger(value)))
      throw Error(label + ' must be ' + schema.type + '.')
    if (schema.enum && !schema.enum.includes(value)) throw Error('Unknown choice for ' + label + '.')
    if (typeof value === 'number') {
      if (
        !Number.isFinite(value) ||
        value < (schema.minimum ?? -Infinity) ||
        value > (schema.maximum ?? Infinity)
      )
        throw Error(label + ' is out of range.')
    } else if (typeof value === 'string') {
      left -= value.length
      if (left < 0 || value.length < (schema.minLength ?? 0) || value.length > (schema.maxLength ?? 8192))
        throw Error('Invalid text length for ' + label + '.')
    } else if (Array.isArray(value)) {
      if (value.length < (schema.minItems ?? 0) || value.length > (schema.maxItems ?? 4096))
        throw Error('Invalid item count for ' + label + '.')
      if (Reflect.ownKeys(value).length !== value.length + 1) throw Error('Expected a dense array.')
      for (let n = 0; n < value.length; n++) {
        const item = Object.getOwnPropertyDescriptor(value, n)
        if (!item || !('value' in item) || !item.enumerable) throw Error('Expected plain array data.')
        check(item.value, schema.items ?? {}, label + ' item', depth + 1)
      }
    } else if (kind === 'object' && value) {
      if (![Object.prototype, null].includes(Object.getPrototypeOf(value)))
        throw Error('Expected plain data.')
      for (const key of schema.required ?? [])
        if (!Object.hasOwn(value, key)) throw Error('Missing ' + key + '.')
      for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== 'string') throw Error('Expected named fields.')
        const spec = Object.hasOwn(schema.properties ?? {}, key) ? schema.properties?.[key] : undefined
        if (unsafe.has(key) || key.length > 128 || (!spec && schema.additionalProperties === false))
          throw Error('Unknown argument for ' + label + ' · ' + key.slice(0, 80))
        const descriptor = Object.getOwnPropertyDescriptor(value, key)
        if (!descriptor?.enumerable || !('value' in descriptor)) throw Error('Expected plain data.')
        check(descriptor.value, spec ?? {}, key, depth + 1)
      }
    } else if (value !== null && typeof value !== 'boolean') throw Error('Expected JSON arguments.')
  }
  const args = input === undefined ? {} : input
  check(args, tool.inputSchema, tool.name, 0)
  return structuredClone(args) as Arguments
}

// No host references, functions or prototypes cross the script boundary.
function fromScript(value: Value, spend: Spend, depth = 0): unknown {
  spend(typeof value === 'string' ? value.length + 1 : 1)
  if (depth > 20) throw Error('Argument nested too deeply.')
  if (Array.isArray(value)) return value.map(v => fromScript(v, spend, depth + 1))
  if (value instanceof Fields)
    return Object.fromEntries([...value.entries].map(([k, v]) => [k, fromScript(v, spend, depth + 1)]))
  if (value && typeof value === 'object') throw Error('Only data can be used as an argument.')
  return value
}
function toScript(value: unknown, spend: Spend, depth = 0): Value {
  spend(typeof value === 'string' ? value.length + 1 : 1)
  if (depth > 20) throw Error('Use a smaller result.')
  if (value === undefined || value === null || typeof value === 'boolean' || typeof value === 'string')
    return value
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (Array.isArray(value)) return value.map(v => toScript(v, spend, depth + 1))
  if (typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value)))
    return new Fields(new Map(Object.entries(value).map(([k, v]) => [k, toScript(v, spend, depth + 1)])))
  throw Error('This action does not return synchronous data.')
}

/** Adapt a command catalog to a WaterfallScript host for one submission.
 * A staged host has isolated state. Other hosts defer a single direct edit. */
export function scriptCommands(commands: readonly AppCommand[], staged = false) {
  const functions = new Map(commands.filter(t => t.script !== false).map(t => [t.name, t]))
  let deferred: (() => void) | undefined
  let wrote = false
  return {
    knows: (name: string) => name === 'help' || functions.has(name),
    get pending() {
      return wrote
    },
    commit() {
      const edit = deferred
      deferred = undefined
      edit?.()
    },
    call(name: string, values: Value[], spend: Spend, direct: boolean): Value {
      spend(500)
      if (name === 'help') {
        if (!values.length) return Array.from(functions.keys())
        const item = typeof values[0] === 'string' && functions.get(values[0])
        if (!item) throw Error('Use help() for a list of commands.')
        // Large banks (EQ, video effects) need per-field discovery. Walk only
        // published schema keys and keep each reply within the display budget.
        let schema: Schema = item.inputSchema
        let required = false
        for (const key of values.slice(1)) {
          if (typeof key !== 'string' || !schema.properties || !Object.hasOwn(schema.properties, key))
            throw Error('Use a field listed by help("' + item.name + '").')
          const field: Schema | undefined = schema.properties[key]
          if (!field) throw Error('Missing schema for ' + key)
          required = !!schema.required?.includes(key)
          schema = field
        }
        const fields = Object.keys(schema.properties ?? {})
        const heading = values.length === 1 ? item.description : required ? 'Required.' : 'Optional.'
        const body = fields.length > 12 ? '' : JSON.stringify(schema)
        const details =
          body && body.length <= 3200
            ? body
            : 'Fields: ' + fields.join(', ') + '. Add a field name to help() for details.'
        const message = heading + ' ' + details
        spend(message.length)
        return message
      }
      const fn = functions.get(name)
      if (!fn || values.length > 1) throw Error('Use a named command with one argument object.')
      if (deferred) throw Error('Submit each edit separately.')
      const args = argumentsFor(fn, fromScript(values[0], spend))
      const run = () => {
        try {
          return fn.run(args)
        } catch (error) {
          // The interpreter reserves RangeError for excessive nesting.
          if (error instanceof RangeError) throw Error(error.message, { cause: error })
          throw error
        }
      }
      if (!fn.annotations.readOnlyHint) {
        wrote = true
        if (!staged) {
          if (!direct) throw Error('Use the edit as a separate statement.')
          deferred = run
          return true
        }
      }
      return toScript(run(), spend)
    },
  }
}

function scriptHost(options: AppAutomationOptions) {
  const language = new WaterfallScript()
  return {
    reset: () => language.reset(),
    run(source: string, report?: (value: Value) => void) {
      const transaction = options.session?.()
      const host = scriptCommands(transaction?.commands ?? options.commands, !!transaction)
      return language.run(source, host, value => {
        const result = display(value)
        if (host.pending) transaction?.commit()
        host.commit()
        report?.(value)
        return result
      })
    },
  }
}

export type AppAutomation = ReturnType<typeof appAutomation>

/** One namespaced catalog for browser agents, scripts and ordinary callers.
 * Registration is explicit so embedded desks never fight for the page. */
export function appAutomation(options: AppAutomationOptions) {
  const { prefix } = options
  if (!/^[a-z][a-z0-9_]{0,31}$/.test(prefix)) throw Error('Invalid tool prefix')
  const create = options.interpreter ?? (() => scriptHost(options))
  const local = create(true)
  const lifetime = new AbortController()
  function connected() {
    if (lifetime.signal.aborted) throw Error('This app has closed.')
  }
  const tools = new Map<string, AppCommand>()
  const insert = (tool: AppCommand) => {
    const name = prefix + '_' + tool.name
    if (
      (!options.interpreter && tool.name === 'help') ||
      !/^[a-z][a-z0-9_]*$/.test(tool.name) ||
      name.length > 64 ||
      tools.has(name)
    )
      throw Error('Invalid or duplicate tool ' + name)
    tools.set(name, tool)
  }
  for (const cmd of options.commands) insert(cmd)
  const list = () =>
    Array.from(tools, ([name, { title, description, inputSchema, annotations }]) =>
      structuredClone({ name, title, description, inputSchema, annotations }),
    )
  insert(
    command(
      'run_script',
      'Run WaterfallScript',
      'Run a bounded WaterfallScript submission. Each request starts with fresh variables. Use help() to list commands and help("name") for arguments. Add a field name for its limits. No JavaScript, file or device access.',
      { source: { type: 'string', minLength: 1, maxLength: 8192 } },
      ['source'],
      args => ({ result: create(false).run(String(args.source)) }),
      { untrusted: true, script: false },
    ),
  )
  const call = async (name: string, input?: unknown, signal?: AbortSignal): Promise<unknown> => {
    try {
      connected()
      signal = signal ? AbortSignal.any([lifetime.signal, signal]) : lifetime.signal
      if (signal.aborted) throw Error('The request was cancelled.')
      const cmd = tools.get(name)
      if (!cmd) throw Error('Unknown tool. Use list() for available tools.')
      const args = argumentsFor(cmd, input)
      const result = await cmd.run(args, signal)
      if (signal?.aborted) throw Error('The request was cancelled.')
      return structuredClone(result ?? null)
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Tool failed.' }
    }
  }
  // Use the simulator's connection shape for trusted clients. Only WebMCP
  // needs the page-wide prefix. A session owns its variables, never its desk.
  const waterfallScript = {
    get commands() {
      return list().map(({ name, title, description, inputSchema, annotations }) => ({
        name: name.slice(prefix.length + 1),
        title,
        description,
        inputSchema,
        readOnly: !!annotations.readOnlyHint,
      }))
    },
    async call(name: string, input?: Record<string, unknown>) {
      const reply = await call(prefix + '_' + name, input)
      if (reply && typeof reply === 'object' && 'error' in reply) throw Error(String(reply.error))
      return reply
    },
    session() {
      connected()
      const language = create(false)
      return {
        // App interpreters are synchronous. Each submission finishes before
        // the next one starts, even when callers queue several promises.
        async run(source: string) {
          connected()
          if (typeof source !== 'string') throw Error('Expected WaterfallScript source text.')
          let value: unknown
          const text = language.run(source, result => {
            try {
              // Formatting already bounded the result. Functions and panels
              // can appear in the transcript but never in the data channel.
              value = fromScript(result, () => {})
            } catch {
              value = undefined
            }
          })
          return { lines: [text], ...(value !== undefined && { value }) }
        },
      }
    },
  }
  const run = (source: string) => {
    connected()
    return local.run(source)
  }
  return {
    list,
    call,
    waterfallScript,
    async offer(signal: AbortSignal) {
      await registerTools(list(), call, AbortSignal.any([signal, lifetime.signal]))
    },
    run,
    reset: () => local.reset(),
    close() {
      lifetime.abort()
      local.reset()
    },
  }
}

/** Called by single-page examples only. A page restored from back/forward
 * cache keeps its registrations. A permanent exit cancels pending tools. */
export function offerPage(automation: AppAutomation) {
  const scope = new AbortController()
  const page = window as Window & { waterfallAutomation?: AppAutomation }
  if (page.waterfallAutomation) throw Error('The page already has an automation host.')
  Object.defineProperty(page, 'waterfallAutomation', {
    value: automation,
    configurable: true,
  })
  scope.signal.addEventListener(
    'abort',
    () => {
      if (page.waterfallAutomation === automation) delete page.waterfallAutomation
    },
    { once: true },
  )
  window.addEventListener(
    'pagehide',
    event => {
      if (!event.persisted) {
        scope.abort()
        automation.close()
      }
    },
    { signal: scope.signal },
  )
  if (window === window.top) void automation.offer(scope.signal)
  return () => scope.abort()
}

/** An editor for small hosts that don't already have a command window.
 * The caller owns placement. Program output is always plain text. */
export function scriptPanel(automation: AppAutomation, example: string) {
  const panel = document.createElement('div')
  const root = panel.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = `
    section { display: grid; gap: 12px; min-width: 0; padding: 16px; border-radius: 14px;
      background: #102226; color: #e6f8f5; font: 15px/1.45 system-ui, sans-serif; }
    label { font-weight: 650; }
    textarea, pre { margin: 0; padding: 12px; font: 14px/1.5 monospace; color: #aff4d7;
      white-space: pre-wrap; overflow-wrap: anywhere; border-radius: 8px; background: #07161a;
      min-width: 0; max-height: 34vh; overflow: auto; }
    textarea { resize: vertical; border: 1px solid #548687; }
    nav {display:flex; flex-wrap: wrap; gap: 8px}
    button {border: 0; color: inherit; background: #26444a; padding: 8px 12px;
      border-radius: 8px; font: inherit; cursor: pointer; min-height: 44px;}
    button:first-child { background: #9fead6; color: #152824; font-weight: 650; }
    pre[data-error] { color: #ffbe9f; }
    :focus-visible { outline: 2px solid #fecc76; outline-offset: 2px; }
  `
  const section = document.createElement('section')
  const label = document.createElement('label')
  label.textContent = 'WaterfallScript'
  const input = document.createElement('textarea')
  input.id = label.htmlFor = 'program'
  input.spellcheck = false
  input.rows = 4
  input.maxLength = 8192
  input.value = example
  const nav = document.createElement('nav')
  const output = document.createElement('pre')
  output.setAttribute('role', 'status')
  output.textContent = 'Use help() to find commands, then help("name") for arguments.'
  function run() {
    try {
      output.textContent = automation.run(input.value) || 'Done'
      output.removeAttribute('data-error')
    } catch (error) {
      output.textContent = String(error)
      output.setAttribute('data-error', '')
    }
  }
  input.onkeydown = e => {
    e.stopPropagation()
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
      e.preventDefault()
      run()
    }
  }
  const button = (label: string, action: () => void) => {
    const item = document.createElement('button')
    item.type = 'button'
    item.textContent = label
    item.onclick = action
    nav.append(item)
  }
  button('Run', run)
  button('Commands', () => {
    output.removeAttribute('data-error')
    output.textContent = automation.run('help()')
  })
  button('Reset variables', () => {
    automation.reset()
    output.removeAttribute('data-error')
    output.textContent = 'Variables cleared.'
  })
  section.append(label, input, nav, output)
  root.append(style, section)
  return panel
}

/** Keep the program and last answer when the player closes the dialog. */
export function scriptDialog(automation: AppAutomation, example: string) {
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-label', 'WaterfallScript')
  dialog.style.cssText =
    'width:min(34rem,88vw);padding:6px;background:#102226;border:1px solid #548687;border-radius:18px'
  const close = document.createElement('button')
  close.type = 'button'
  close.textContent = 'Close'
  close.style.cssText =
    'margin:0 16px 12px;background:#26444a;color:white;border:0;padding:9px 14px;border-radius:8px;cursor:pointer'
  close.onclick = () => dialog.close()
  dialog.append(scriptPanel(automation, example), close)
  return () => {
    if (!dialog.isConnected) document.body.append(dialog)
    dialog.showModal()
  }
}
