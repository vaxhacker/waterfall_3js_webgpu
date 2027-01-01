// A device test loads the TypeScript of its device as it is, without a bundler. The public names
// of the core SDK stand for built files, which a checkout doesn't have, so they lead to the
// sources here. Import this before the device.
import { registerHooks } from 'node:module'
import { coreSource } from '../../build/sdk-boundary.mjs'

const prefix = '@waterfallsim/sdk/'
registerHooks({
  resolve: (name, context, next) => name.startsWith(prefix)
    ? next(new URL('../../' + coreSource(name.slice(prefix.length)), import.meta.url).href, context)
    : next(name, context),
})
