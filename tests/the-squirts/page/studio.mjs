// Lets a page outside src import the app's elements by their public names. After a
// clean install only files in src can do that, because they find the package they
// belong to. This asks that package, so it also refuses what it does not export.
import { createRequire } from 'node:module'

const studio = createRequire(new URL('../../../packages/waterfall-core/src/package.json', import.meta.url))

export const studioExports = {
  name: 'studio-exports',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
  },
}
