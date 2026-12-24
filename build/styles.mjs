import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { transform } from 'esbuild'

// A control that has the focus gets no border, whatever its stylesheet or the
// browser says. High contrast mode keeps the one in focus.css.
const plain = '@media (forced-colors:none){:focus-visible{outline:none!important}}'

// Each local CSS file becomes one reusable Lit stylesheet. Keep the sheets in
// the bundle so shadow roots work identically in hosted and file:// builds.
export const litStyles = {
  name: 'lit-styles',
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      const { code, warnings } = await transform(await readFile(path, 'utf8'), {
        loader: 'css',
        sourcefile: path,
        minify: build.initialOptions.minify ?? false,
      })
      return {
        // Only the compiled local stylesheet enters unsafeCSS. Scene values
        // are set separately as custom properties on the component host.
        contents: `import { unsafeCSS } from 'lit'; export default unsafeCSS(${JSON.stringify(code + plain)})`,
        resolveDir: dirname(path),
        warnings,
      }
    })
  },
}
