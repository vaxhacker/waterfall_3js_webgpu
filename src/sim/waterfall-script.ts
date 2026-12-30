import { parse } from '@babel/parser'
import type { ArrowFunctionExpression, FunctionDeclaration, FunctionExpression, Node, Statement, TSType } from '@babel/types'

/** Named operations are the entire bridge out of the interpreter. These are
 * language values. None is a native function, DOM node or user-selected JS object. */
export type Value = string | number | boolean | null | undefined | ScriptFunction | Builtin | Value[] | Fields | Part
export class Fields {
  constructor(readonly entries: ReadonlyMap<string, Value>) {}
}
export class Part {
  constructor(readonly kind: string, readonly args: Value[]) {}
}
export class Builtin {
  constructor(readonly name: string) {}
}
type FunctionNode = FunctionDeclaration | FunctionExpression | ArrowFunctionExpression
export class ScriptFunction {
  constructor(readonly node: FunctionNode, readonly closure: Scope, readonly input: string) {}
  get source() { return this.input.slice(this.node.start!, this.node.end!) }
}
interface Binding {
  value: Value
  readonly constant: boolean
  readonly type: string
  readonly source: string
}
class Scope extends Map<string, Binding> {
  constructor(readonly parent?: Scope) { super() }
  lookup(name: string): Binding | undefined { return this.get(name) ?? this.parent?.lookup(name) }
}
export type Spend = (cost: number) => void
export interface Host {
  beginStatement?(): void
  knows(name: string): boolean
  call(name: string, args: Value[], spend: Spend, direct: boolean): Value
}
const none: Host = {
  knows: () => false,
  call(name) { throw Error(`Unknown function ${name}.`) },
}
export class Diagnostic extends Error {
  constructor(message: string, readonly offset: number, readonly reason: unknown) { super(message) }
}
const limit = 50_000
const maxText = 8192
const maxItems = 4096
function finite(value: number) {
  if (!Number.isFinite(value)) throw Error('A number must be finite.')
  return value
}
function numeric(value: Value) {
  if (typeof value !== 'number') throw Error('Expected a number.')
  return value
}
function kind(value: Value): string {
  if (value === null) return 'null'
  if (value instanceof ScriptFunction || value instanceof Builtin) return 'function'
  if (Array.isArray(value)) return 'array'
  if (value instanceof Part) return 'panel'
  return typeof value
}
function primitive(value: Value) {
  if (value !== null && typeof value === 'object') throw Error('Expected a primitive value.')
  return value
}

/** Count work while expanding shared data, including repeated references. */
export function display(value: Value) {
  let left = maxText
  const write = (part: string) => {
    left -= part.length
    if (left < 0) throw Error('Result too large. Inspect a smaller part of it.')
    return part
  }
  function format(v: Value, depth: number): string {
    if (depth > 32) throw Error('Result nested too deeply.')
    if (v instanceof ScriptFunction) return write(v.source)
    if (v instanceof Builtin) return write(`[function ${v.name}]`)
    if (v instanceof Part) return write(`[${v.kind} panel]`)
    const next = (item: Value) => { write(', '); return format(item, depth + 1) }
    if (Array.isArray(v)) return write('[') + v.map(next).join(', ') + write(']')
    if (v instanceof Fields) return write('{') + [...v.entries].map(([k, item]) => write(JSON.stringify(k) + ': ') + next(item)).join(', ') + write('}')
    return write(typeof v === 'string' ? JSON.stringify(v) : String(v))
  }
  return format(value, 0)
}

const math = new Map<string, (...args: number[]) => number>([
  ['abs', Math.abs], ['ceil', Math.ceil], ['floor', Math.floor], ['round', Math.round], ['trunc', Math.trunc],
  ['min', Math.min], ['max', Math.max], ['pow', Math.pow], ['sqrt', Math.sqrt], ['sign', Math.sign],
  ['sin', Math.sin], ['cos', Math.cos], ['tan', Math.tan], ['atan2', Math.atan2], ['log', Math.log], ['exp', Math.exp],
])
const mathOperation = (name: string) => name.startsWith('Math.') ? math.get(name.slice(5)) : undefined
const constants = new Fields(new Map<string, Value>([
  ['PI', Math.PI], ['E', Math.E], ...[...math.keys()].map((name): [string, Value] => [name, new Builtin('Math.' + name)]),
]))
const consoleMethods = new Fields(new Map([['log', new Builtin('print')]]))
const syntax = new Set([
  'VariableDeclaration','VariableDeclarator','Identifier','ExpressionStatement','EmptyStatement','BlockStatement',
  'IfStatement','ReturnStatement','ForStatement','ForOfStatement','WhileStatement','BreakStatement','ContinueStatement',
  'FunctionDeclaration','FunctionExpression','ArrowFunctionExpression','AssignmentPattern','AssignmentExpression','UpdateExpression',
  'NumericLiteral','BooleanLiteral','StringLiteral','NullLiteral','ArrayExpression','ObjectExpression','ObjectProperty',
  'TemplateLiteral','TemplateElement','CallExpression','MemberExpression','UnaryExpression','BinaryExpression',
  'ConditionalExpression','LogicalExpression','Directive','DirectiveLiteral','TSTypeAnnotation','TSNumberKeyword',
  'TSStringKeyword','TSBooleanKeyword','TSVoidKeyword','TSArrayType','TSNullKeyword','TSUndefinedKeyword',
])
function unsupported(type: string): never { throw Error(`${type} is outside the WaterfallScript subset.`) }
function annotation(node: Node): string {
  const tag = 'typeAnnotation' in node ? node.typeAnnotation : 'returnType' in node ? node.returnType : undefined
  const type = (t: TSType): string => t.type === 'TSArrayType' ? type(t.elementType) + '[]' :
    t.type.slice(2, -7).toLowerCase().replace('void', 'undefined')
  return tag?.type === 'TSTypeAnnotation' ? type(tag.typeAnnotation) : ''
}
function check(label: string, type: string, value: Value, spend: Spend) {
  if (!type) return
  if (type.endsWith('[]') && Array.isArray(value)) {
    spend(value.length)
    for (const item of value) check(label, type.slice(0, -2), item, spend)
  } else if (type !== kind(value)) throw Error(`${label} expects ${type}, got ${kind(value)}.`)
}
function safeKey(name: string) {
  if (name === 'constructor' || name === '__proto__' || name === 'prototype') throw Error(`Unavailable property ${name}.`)
  return name
}
class Return {
  constructor(readonly value: Value) {}
}
type Signal = Return | 'break' | 'continue' | undefined

/** A binding can survive its declaring call. Journal cells themselves, including
 * the private counters of callbacks already installed in a live panel. */
export class WaterfallScript {
  private readonly globals = new Scope()
  private readonly writes = new Map<Binding, Value>()
  private host = none
  private remaining = 0
  private depth = 0
  private at = 0
  private input = ''
  private top: Node | undefined
  private readonly spend: Spend = cost => {
    this.remaining -= cost
    if (this.remaining < 0) throw Error('Work limit reached. Shorten the loop or split the submission.')
  }
  get names() { return [...this.globals.keys()] }
  source(name: string) { return this.globals.get(name)?.source }
  forget(name: string) { return this.globals.delete(name) }
  reset() { this.globals.clear() }

  run<T = Value>(source: string, host: Host = none, finish?: (value: Value) => T, callback?: ScriptFunction): T {
    const before = new Map(this.globals)
    this.remaining = limit
    this.depth = this.at = 0
    this.host = host
    this.input = source
    try {
      if (source.length > maxText) throw Error(`Use at most ${maxText} characters per submission.`)
      let result: Value
      if (callback) result = this.call(callback, [])
      else {
        const program = parse(source, { plugins: ['typescript'], sourceType: 'script', strictMode: true, attachComment: false }).program
        for (const node of program.body) this.validate(node, 0)
        // Babel separates string expression statements at the start of a script.
        result = program.directives.at(-1)?.value.extra?.expressionValue as string | undefined
        for (const node of program.body) {
          host.beginStatement?.()
          this.top = node.type === 'ExpressionStatement' ? node.expression : undefined
          if (node.type === 'ExpressionStatement') result = this.evaluate(node.expression, this.globals)
          else {
            this.statement(node, this.globals)
            result = undefined
          }
        }
      }
      if (result !== undefined) this.globals.set('_', { value: result, type: '', constant: true, source: '_' })
      this.checkSize(callback)
      return finish ? finish(result) : result as T
    } catch (error) {
      for (const [cell, old] of this.writes) cell.value = old
      this.globals.clear()
      for (const [name, binding] of before) this.globals.set(name, binding)
      const offset = error instanceof SyntaxError && 'pos' in error && typeof error.pos === 'number' ? error.pos : this.at
      const lines = source.slice(0, offset).split('\n')
      const why = error instanceof RangeError ? 'Program too deeply nested.' :
        error instanceof Error ? error.message.replace(/ \(\d+:\d+\)$/, '') : 'Could not evaluate that submission.'
      throw new Diagnostic(`Line ${lines.length}, column ${lines.at(-1)!.length + 1} · ${why}`, offset, error)
    } finally {
      this.writes.clear()
      this.top = undefined
      this.host = none
      this.input = ''
    }
  }

  private checkSize(callback?: ScriptFunction) {
    let left = 128_000
    const seen = new Set<object>()
    const visit = (value: Value | Scope, depth: number) => {
      left -= typeof value === 'string' ? value.length + 1 : 1
      if (left < 0 || depth > 64) throw Error('Session too large. Use forget("name") or reset().')
      if (!value || typeof value !== 'object' || seen.has(value)) return
      seen.add(value)
      if (value instanceof Scope) {
        if (value.parent) visit(value.parent, depth + 1)
        for (const binding of value.values()) {
          visit(binding.source, depth + 1)
          visit(binding.value, depth + 1)
        }
      } else if (value instanceof ScriptFunction) {
        visit(value.input, depth + 1)
        visit(value.closure, depth + 1)
      } else if (value instanceof Fields) {
        for (const [name, field] of value.entries) { visit(name, depth + 1); visit(field, depth + 1) }
      } else if (value instanceof Part || Array.isArray(value)) {
        for (const item of Array.isArray(value) ? value : value.args) visit(item, depth + 1)
      }
    }
    if (this.globals.size > 256) throw Error('Too many bindings. Use forget("name") or reset().')
    visit(this.globals, 0)
    // A mounted button can still hold local cells after _ has moved on.
    if (callback) visit(callback, 0)
  }

  /** Reject unsupported syntax even inside uncalled functions. */
  private validate(node: Node, depth: number) {
    this.at = node.start ?? 0
    if (depth > 64) throw Error('Program too deeply nested.')
    if (!syntax.has(node.type)) unsupported(node.type)
    if (node.type === 'VariableDeclaration' && node.kind !== 'let' && node.kind !== 'const') unsupported(node.kind)
    if (('async' in node && node.async) || ('generator' in node && node.generator) || ('await' in node && node.await)) unsupported('Async or generator syntax')
    if (node.type === 'Identifier' && node.optional) unsupported('Optional parameter')
    if (node.type === 'ObjectProperty' && node.computed) unsupported('Computed key')
    const child = (item: unknown) => {
      if (item && typeof item === 'object' && 'type' in item && typeof item.type === 'string') this.validate(item as Node, depth + 1)
    }
    for (const item of Object.values(node)) {
      if (Array.isArray(item)) item.forEach(child)
      else child(item)
    }
  }

  private define(scope: Scope, name: string, value: Value, constant: boolean, type: string, node: Node) {
    if (scope === this.globals && (['_','Math','console','undefined'].includes(name) || this.host.knows(name)))
      throw Error(`${name} is built in. Choose another name.`)
    check(name, type, value, this.spend)
    scope.set(name, { value, constant, type: type || kind(value), source: this.input.slice(node.start!, node.end!) })
  }
  private assign(name: string, cell: Binding, value: Value) {
    if (cell.constant) throw Error(`Cannot assign to const ${name}.`)
    check(name, cell.type, value, this.spend)
    if (!this.writes.has(cell)) this.writes.set(cell, cell.value)
    cell.value = value
    return value
  }
  private block(nodes: Statement[], scope: Scope): Signal {
    for (const node of nodes) {
      const signal = this.statement(node, scope)
      if (signal) return signal
    }
    return undefined
  }
  private statement(node: Statement, scope: Scope): Signal {
    this.spend(1)
    this.at = node.start!
    switch (node.type) {
      case 'EmptyStatement': break
      case 'ExpressionStatement': this.evaluate(node.expression, scope); break
      case 'VariableDeclaration':
        for (const decl of node.declarations) {
          if (decl.id.type !== 'Identifier' || !decl.init) throw Error('Declare a name with an initial value.')
          const value = this.evaluate(decl.init, scope)
          this.at = decl.id.start!
          this.define(scope, decl.id.name, value, node.kind === 'const', annotation(decl.id), node)
        }
        break
      case 'FunctionDeclaration':
        if (!node.id) throw Error('Give the function a name.')
        this.define(scope, node.id.name, new ScriptFunction(node, scope, this.input), true, '', node)
        break
      case 'BlockStatement': return this.block(node.body, new Scope(scope))
      case 'ReturnStatement': return new Return(node.argument ? this.evaluate(node.argument, scope) : undefined)
      case 'IfStatement':
        if (this.evaluate(node.test, scope)) return this.statement(node.consequent, scope)
        if (node.alternate) return this.statement(node.alternate, scope)
        break
      case 'ContinueStatement': return 'continue'
      case 'BreakStatement': return 'break'
      case 'ForOfStatement': {
        const { left } = node
        const values = this.evaluate(node.right, scope)
        const id = left.type === 'VariableDeclaration' && left.declarations[0]?.id
        if (!id || id.type !== 'Identifier' || left.type !== 'VariableDeclaration' || !Array.isArray(values))
          throw Error('Use for (const item of array).')
        const type = annotation(id)
        for (const value of values) {
          const local = new Scope(scope)
          this.at = id.start ?? 0
          this.define(local, id.name, value, left.kind === 'const', type, left)
          const signal = this.statement(node.body, local)
          if (signal === 'break') break
          if (signal instanceof Return) return signal
        }
        break
      }
      case 'WhileStatement':
      case 'ForStatement': {
        let local = new Scope(scope)
        if (node.type === 'ForStatement' && node.init) {
          if (node.init.type === 'VariableDeclaration') this.statement(node.init, local)
          else this.evaluate(node.init, local)
        }
        while (!node.test || this.evaluate(node.test, local)) {
          const signal = this.statement(node.body, local)
          if (signal === 'break') break
          if (signal instanceof Return) return signal
          if (node.type === 'ForStatement') {
            const next = new Scope(scope)
            for (const [name, cell] of local) { this.spend(1); next.set(name, { ...cell }) }
            local = next
            if (node.update) this.evaluate(node.update, local)
          }
        }
        break
      }
      default: unsupported(node.type)
    }
    return undefined
  }

  private evaluate(node: Node, scope: Scope): Value {
    this.spend(1)
    this.at = node.start!
    const read = (child: Node) => this.evaluate(child, scope)
    switch (node.type) {
      case 'Identifier': {
        const { name } = node
        const cell = scope.lookup(name)
        if (cell) return cell.value
        if (name === 'undefined') return undefined
        if (name === 'Math') return constants
        if (name === 'console') return consoleMethods
        if (this.host.knows(name)) return new Builtin(name)
        throw Error(`Unknown name ${name}. Check the spelling or use help().`)
      }
      case 'NullLiteral': return null
      case 'BooleanLiteral': case 'StringLiteral': return node.value
      case 'NumericLiteral': return finite(node.value)
      case 'TemplateLiteral': {
        let text = node.quasis[0]!.value.cooked ?? ''
        for (const [i, item] of node.expressions.entries())
          text = this.text(text + String(primitive(read(item))) + node.quasis[i + 1]!.value.cooked)
        return text
      }
      case 'ArrowFunctionExpression': case 'FunctionExpression': return new ScriptFunction(node, scope, this.input)
      case 'ArrayExpression': return node.elements.map(item => {
        if (!item) throw Error('Arrays need a value at every position.')
        return read(item)
      })
      case 'ObjectExpression': {
        const fields = new Map<string, Value>()
        for (const item of node.properties) {
          if (item.type !== 'ObjectProperty') unsupported(item.type)
          const key = safeKey(item.key.type === 'Identifier' ? item.key.name :
            item.key.type === 'StringLiteral' ? item.key.value : unsupported(item.key.type))
          if (fields.has(key)) throw Error(`Duplicate field ${key}.`)
          fields.set(key, read(item.value))
        }
        return new Fields(fields)
      }
      case 'UnaryExpression': {
        const value = read(node.argument)
        switch (node.operator) {
          case '!': return !value
          case '-': return -numeric(value)
          case '+': return numeric(value)
          case 'typeof': return value instanceof ScriptFunction || value instanceof Builtin ? 'function' : typeof value
          default: return unsupported(node.operator)
        }
      }
      case 'BinaryExpression': return this.binary(node.operator, read(node.left), read(node.right))
      case 'ConditionalExpression': return read(read(node.test) ? node.consequent : node.alternate)
      case 'LogicalExpression': {
        const left = read(node.left)
        return node.operator === '&&' ? left && read(node.right) :
          node.operator === '||' ? left || read(node.right) : left ?? read(node.right)
      }
      case 'AssignmentExpression': case 'UpdateExpression': {
        const target = node.type === 'UpdateExpression' ? node.argument : node.left
        if (target.type !== 'Identifier') throw Error('Only a let binding can be updated. Arrays and objects are immutable.')
        const cell = scope.lookup(target.name)
        if (!cell) throw Error(`Declare ${target.name} with let first.`)
        const old = cell.value
        if (node.type === 'UpdateExpression') {
          const next = this.assign(target.name, cell, finite(numeric(old) + (node.operator === '++' ? 1 : -1)))
          return node.prefix ? next : old
        }
        const right = read(node.right)
        this.at = target.start!
        return this.assign(target.name, cell, node.operator === '=' ? right : this.binary(node.operator.slice(0, -1), old, right))
      }
      case 'MemberExpression': {
        const [object, key] = this.member(node, scope)
        return this.property(object, key)
      }
      case 'CallExpression': {
        if (node.callee.type === 'MemberExpression') {
          const [object, key] = this.member(node.callee, scope)
          if (Array.isArray(object)) {
            const args = node.arguments.map(read)
            this.at = node.start!
            return this.array(object, key, args)
          }
          const callee = this.property(object, key)
          const args = node.arguments.map(read)
          this.at = node.start!
          return this.call(callee, args, node === this.top)
        }
        const callee = read(node.callee)
        const args = node.arguments.map(read)
        this.at = node.start!
        return this.call(callee, args, node === this.top)
      }
      default: return unsupported(node.type)
    }
  }

  private member(node: Extract<Node, { type: 'MemberExpression' }>, scope: Scope): [Value, string] {
    const receiver = this.evaluate(node.object, scope)
    const name = node.computed ? this.evaluate(node.property, scope) :
      node.property.type === 'Identifier' ? node.property.name : unsupported(node.property.type)
    if (typeof name !== 'string' && typeof name !== 'number') throw Error('Expected a property name or index.')
    return [receiver, safeKey(String(name))]
  }
  private property(object: Value, key: string) {
    if (object instanceof Fields && object.entries.has(key)) return object.entries.get(key)
    if (typeof object === 'string' || Array.isArray(object)) {
      if (key === 'length') return object.length
      if (/^(0|[1-9]\d*)$/.test(key)) return Number(key) < object.length ? object[Number(key)] : undefined
    }
    throw Error(`No readable property ${key} on ${kind(object)}.`)
  }
  private array(items: Value[], method: string, args: Value[]): Value {
    const [fn, initial] = args
    this.spend(items.length)
    if (method === 'slice' && args.length <= 2) return items.slice(...args.map(numeric))
    if (method === 'at' && args.length === 1) return items.at(numeric(fn))
    if (method === 'includes' && args.length === 1) return items.includes(fn)
    if (method === 'concat' && args.length === 1 && Array.isArray(fn)) {
      this.spend(fn.length)
      if (items.length + fn.length > maxItems) throw Error('Array too large.')
      return items.concat(fn)
    }
    if (!(fn instanceof ScriptFunction || fn instanceof Builtin)) throw Error(`${method} needs a callback or is unavailable.`)
    // Binary math reducers need the accumulator and the item. Only script
    // functions can ask for an index, which flow() would treat as a glide time.
    const arity = fn instanceof ScriptFunction ? fn.node.params.length :
      method === 'reduce' ? mathOperation(fn.name)?.length ?? 1 : 1
    const callback = (...values: Value[]) => this.call(fn, values.slice(0, arity))
    if (method === 'reduce' && args.length === 2)
      return items.reduce<Value>((a, b, i) => callback(a, b, i), initial)
    if (args.length === 1) {
      const each = (item: Value, i: number) => callback(item, i)
      if (method === 'map') return items.map(each)
      if (method === 'filter') return items.filter(each)
      if (method === 'forEach') { items.forEach(each); return undefined }
      if (method === 'some') return items.some(each)
      if (method === 'every') return items.every(each)
      if (method === 'find') return items.find(each)
    }
    throw Error(`Check the arguments to ${method}(). Use an initial value with reduce().`)
  }

  private call(fn: Value, args: Value[], direct = false): Value {
    this.spend(4)
    if (fn instanceof Builtin) {
      const operation = mathOperation(fn.name)
      if (operation) {
        if (!args.length || (!['Math.min','Math.max'].includes(fn.name) && args.length !== operation.length))
          throw Error(`Check the arguments to ${fn.name}.`)
        return finite(operation(...args.map(numeric)))
      }
      return this.host.call(fn.name, args, this.spend, direct)
    }
    if (!(fn instanceof ScriptFunction)) throw Error('Expected a function.')
    if (++this.depth > 48) throw Error('Call depth limit reached.')
    const { node, closure, input } = fn
    const local = new Scope(closure)
    const old = this.input, at = this.at
    this.input = input
    try {
      if (node.type === 'FunctionExpression' && node.id) this.define(local, node.id.name, fn, true, '', node)
      if (args.length > node.params.length) throw Error(`Expected at most ${node.params.length} arguments.`)
      for (const [i, param] of node.params.entries()) {
        const id = param.type === 'AssignmentPattern' ? param.left : param
        if (id.type !== 'Identifier') unsupported(id.type)
        if (param.type !== 'AssignmentPattern' && i >= args.length) throw Error(`Missing argument ${id.name}.`)
        const value = param.type === 'AssignmentPattern' && args[i] === undefined ? this.evaluate(param.right, local) : args[i]
        this.define(local, id.name, value, false, annotation(id), param)
      }
      const result = node.body.type === 'BlockStatement' ? this.block(node.body.body, local) : new Return(this.evaluate(node.body, local))
      const value = result instanceof Return ? result.value : undefined
      check('Return value', annotation(node), value, this.spend)
      return value
    } finally {
      this.depth--
      if (old !== input) this.at = at
      this.input = old
    }
  }

  private text(value: string) {
    if (value.length > maxText) throw Error('String too long.')
    this.spend(value.length)
    return value
  }
  private binary(op: string, a: Value, b: Value): Value {
    switch (op) {
      case '===': return a === b
      case '!==': return a !== b
      case '==': case '!=': throw Error('Use === or !== to compare values.')
      case '+': return typeof a === 'string' || typeof b === 'string'
        ? this.text(String(primitive(a)) + String(primitive(b))) : finite(numeric(a) + numeric(b))
      case '-': return finite(numeric(a) - numeric(b))
      case '*': return finite(numeric(a) * numeric(b))
      case '/': return finite(numeric(a) / numeric(b))
      case '%': return finite(numeric(a) % numeric(b))
      case '**': return finite(numeric(a) ** numeric(b))
      case '<': return numeric(a) < numeric(b)
      case '<=': return numeric(a) <= numeric(b)
      case '>': return numeric(a) > numeric(b)
      case '>=': return numeric(a) >= numeric(b)
      default: return unsupported(op)
    }
  }
}
