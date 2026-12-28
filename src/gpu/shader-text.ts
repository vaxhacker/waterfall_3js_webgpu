/** Remove comments before looking for declarations. WGSL block comments can
 * nest. Keep a separator between identifiers on either side. */
export function uncomment(source: string) {
  if (!source.includes('/*')) return source.replace(/\/\/[^\n\r]*/g, '')

  const comments = /\/\/[^\r\n]*|\/\*/g
  const block = /\/\*|\*\//g
  let result = ''
  let start = 0
  for (let match = comments.exec(source); match; match = comments.exec(source)) {
    result += source.slice(start, match.index) + ' '
    if (match[0] === '/*') {
      let depth = 1
      block.lastIndex = comments.lastIndex
      while (depth) {
        const mark = block.exec(source)
        if (!mark) throw Error('Unclosed WGSL comment')
        depth += mark[0] === '/*' ? 1 : -1
      }
      comments.lastIndex = block.lastIndex
    }
    start = comments.lastIndex
  }
  return result + source.slice(start)
}

const paired = new Set([
  '++',
  '--',
  '//',
  '/*',
  '*/',
  '->',
  '&&',
  '||',
  '<<',
  '>>',
  '==',
  '!=',
  '<=',
  '>=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
])

/** The site, standalone app and development builds all assemble the same WGSL.
 * Keep breaks between statements for diagnostics. Fold wrapped expressions
 * without turning adjacent tokens into a new number, operator or comment. */
export function compactShader(source: string) {
  const compact = uncomment(source).replace(/\s+/g, (gap: string, index: number, code: string) => {
    const left = code.charAt(index - 1)
    const right = code.charAt(index + gap.length)
    if (!left || !right) return gap.includes('\n') ? '\n' : ''
    if (gap.includes('\n') && (/[;{}]/.test(left) || right === '}')) {
      return gap.replace(/[^\n]/g, '')
    }
    if (/[\w.\u0080-\uffff]/.test(left) && /[\w.\u0080-\uffff]/.test(right)) return ' '
    // Keep attributes and address spaces legible, e.g. @binding(1) var<uniform> g.
    if (left === ')' && /[\w@]/.test(right)) return ' '
    if (left === '>' && code[index - 2] !== '-' && /[a-zA-Z_]/.test(right)) return ' '
    return paired.has(left + right) ? ' ' : ''
  })
  // A single statement has the same diagnostic precision on one line.
  return compact.replace(/\{\n([^;{}\n]+;)\n\}/g, '{$1}')
}
