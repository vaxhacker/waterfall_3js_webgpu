import { auditions } from './listen.mjs'
import { prepare } from './rack.mjs'

const root = process.argv[2], seed = Number(process.argv[3] ?? 1973)
if (!root || !Number.isSafeInteger(seed)) throw Error('Supply a new output directory and optionally a numeric seed')
auditions(await prepare(), root, seed)
