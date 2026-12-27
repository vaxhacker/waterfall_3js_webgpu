// Workers usually emit a few KB. A failing comparison can print hundreds of
// MB, even on one line. Keep that output intact without making it a JS string.
import { randomUUID } from 'node:crypto'
import { closeSync, openSync, readSync } from 'node:fs'
import { mkdir, open } from 'node:fs/promises'
import { join } from 'node:path'
import { StringDecoder } from 'node:string_decoder'

export async function readTap(stream, folder = '.cache', limit = 4 * 1024 * 1024) {
  const chunks = []
  let size = 0
  let file, path
  try {
    for await (const chunk of stream) {
      size += chunk.length
      if (!file && size > limit) {
        await mkdir(folder, { recursive: true })
        path = join(folder, `test-output-${randomUUID()}.tap`)
        file = await open(path, 'wx', 0o600)
        await file.writeFile(Buffer.concat(chunks))
        chunks.length = 0
      }
      if (file) await file.writeFile(chunk)
      else chunks.push(chunk)
    }
  } finally {
    await file?.close()
  }
  return path ? { path } : Buffer.concat(chunks, size).toString()
}

// Emit only the top-level results and totals from a large report. This runs
// between jobs, so two workers cannot interleave their TAP blocks. Bound
// individual lines too, including binary diffs printed without a newline.
export function* tapResults({ path }) {
  yield `# Full worker output saved to ${path}`
  const fd = openSync(path, 'r')
  const buf = Buffer.allocUnsafe(64 * 1024)
  const decoder = new StringDecoder('utf8')
  const result = /^(?:1\.\.\d+$|(?:not )?ok \d+\b|# (?:tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) \d+)/
  let line = ''
  try {
    while (true) {
      const bytes = readSync(fd, buf)
      const part = bytes ? decoder.write(buf.subarray(0, bytes)) : decoder.end() + '\n'
      let start = 0
      while (start < part.length) {
        const end = part.indexOf('\n', start)
        const stop = end < 0 ? part.length : end
        if (line.length < 8192) line += part.slice(start, Math.min(stop, start + 8192 - line.length))
        if (end < 0) break
        if (result.test(line)) yield line
        line = ''
        start = end + 1
      }
      if (!bytes) break
    }
  } finally {
    closeSync(fd)
  }
}

// Keep the original stream intact. One failed worker used to stay silent
// while the other 30+ files in its process ran. Bound the preview even if
// the next chunk is part of a many-megabyte diagnostic with no newline.
export async function* followTap(stream, report) {
  const line = Buffer.alloc(512)
  let length = 0, count = 0, failed = false, located = false, stack = false
  function finish() {
    const text = line.toString('utf8', 0, length)
    length = 0
    // Include the source location immediately. The rest of a long worker
    // can take minutes, and many suites have similarly named assertions.
    if (/^ *not ok \d+\b/.test(text)) located = stack = false
    if (/^ +not ok \d+\b/.test(text)) {
      failed = true
      report(count, text.trim())
      return
    }
    if (failed && /^ +(?:location|failureType|code): /.test(text)) report(count, text.trim())
    if (failed && /^ +location: /.test(text)) located = true
    // Node 20 reports the call site only in the stack. Keep the first
    // local source frame, without duplicating a newer reporter's location.
    if (failed && !located) {
      if (/^ +stack: /.test(text)) stack = true
      const frame = stack && text.match(/file:\/\/\/[^()\n]+?\.[cm]?[jt]s:\d+:\d+/)
      if (frame) {
        report(count, 'location: ' + frame[0])
        located = true
      }
    }
    if (/^ +\.\.\.$/.test(text)) failed = false
    if (!/^(?:not )?ok \d+\b/.test(text) || text.endsWith(' # SKIP test name does not match pattern')) return
    count++
    failed = text.startsWith('not ok ')
    if (failed || count % 50 === 0) report(count, text)
  }
  for await (const chunk of stream) {
    for (let start = 0; start < chunk.length;) {
      const end = chunk.indexOf(10, start)
      const stop = end < 0 ? chunk.length : end
      if (length < line.length) length += chunk.copy(line, length, start, Math.min(stop, start + line.length - length))
      if (end < 0) break
      finish()
      start = end + 1
    }
    yield chunk
  }
  if (length) finish()
}

// A filter may run a different part of this file in another process.
// Adjust only this worker's complete totals. An interrupted worker must
// never subtract its unselected tests from another worker's real skips.
export function workerReport(output, pattern, emit) {
  const large = typeof output !== 'string'
  let filtered = 0
  let shown = output
  if (pattern && !large) {
    shown = output.replace(/^# Subtest: .*\nok .* # SKIP test name does not match pattern\n {2}---\n(?: {2}.*\n)*? {2}\.\.\.\n/gm, () => {
      filtered++
      return ''
    })
  }
  const counts = {}
  let finished = false
  const lines = large ? undefined : shown.split('\n')
  const summary = /^# (tests|suites|pass|fail|cancelled|skipped|todo) (\d+)$/
  const duration = /^# duration_ms [\d.]+$/
  const unselected = line => pattern && /^ok .* # SKIP test name does not match pattern$/.test(line)
  for (const line of lines ?? tapResults(output)) {
    if (unselected(line)) filtered++
    else if (duration.test(line)) finished = true
    else {
      const [, name, value] = summary.exec(line) ?? []
      if (name) counts[name] = Number(value)
    }
  }
  counts.tests -= filtered
  counts.skipped -= filtered
  const complete = finished && counts.tests >= 0 && counts.skipped >= 0 &&
    counts.pass + counts.fail + counts.skipped + counts.cancelled + counts.todo === counts.tests
  // Print results only after the complete footer validates them. Reread a
  // large spill file instead of keeping unbounded failure output in memory.
  for (const line of lines ?? tapResults(output)) {
    if (!line || unselected(line) || summary.test(line) || duration.test(line) || /^(TAP version 13|1\.\.\d+)$/.test(line)) continue
    emit(complete ? line : '# Incomplete report · ' + line)
  }
  return complete ? counts : undefined
}
