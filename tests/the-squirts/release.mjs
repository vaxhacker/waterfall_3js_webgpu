import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { checkRelease } from './check.mjs'

const { values } = parseArgs({ options: {
  archive: { type: 'string' }, against: { type: 'string' }, fingerprint: { type: 'boolean' },
} })
const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
await checkRelease({ version, release: 'standalone', full: !values.fingerprint,
  against: values.against, archive: values.archive })
