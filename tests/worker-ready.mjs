// The first import of a shared worker. Node starts running registered tests
// while other modules are still awaiting their app bundles. In that gap a
// test can temporarily install a partial document and break a Lit import.
// Keep the imports concurrent and allow test bodies only once all are ready.
import { before } from 'node:test'
import { deferred } from './deferred.mjs'

const loading = deferred()
before(() => loading.promise)
export const start = loading.resolve
