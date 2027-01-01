import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { transform } from 'esbuild'

// A control that has the focus gets no border, whatever its stylesheet or the
// browser says. High contrast mode keeps the one in focus.css.
const plain = '@media (forced-colors:none){:focus-visible{outline:none!important}}'

// Every mouse pointer is drawn to match the chosen interface (pointers.ts),
// and gives way to the hourglass while a scene gets ready.
const pointer = (kind) => `cursor:var(--busy,var(--cursor-${kind},${kind}))`
const kinds = ['default', 'pointer', 'text', 'move', 'grab', 'grabbing', 'crosshair', 'not-allowed', 'ew-resize', 'ns-resize', 'nwse-resize', 'nesw-resize']
const pointers = /(?<![\w.#-])cursor:\s*([a-z-]+)(?=\s*[;}!])/g
// The browser gives links, text boxes and labels a pointer of their own.
const own = `:where(:any-link){${pointer('pointer')}}:where(input,textarea){${pointer('text')}}` +
  `:where(label,button,select,input:is([type=range],[type=checkbox],[type=radio],[type=color],[type=file])){${pointer('default')}}` +
  // High contrast keeps the pointers of the system. `.amount` is the popup
  // of a slider on a wallpaper, which sets the theme's values again.
  `@media (forced-colors:active){:host,.amount{${kinds.map((kind) => `--cursor-${kind}:initial!important`).join(';')}}}`

// Each local CSS file exports the shared rules and its own Lit sheet. Keep the sheets in
// the bundle so shadow roots work identically in hosted and file:// builds.
export const litStyles = plugin()

// The web and standalone bundles use the same minified local styles.
// Share in-flight work only within that pair. Watch mode and later builds
// must read the files again.
export function stylesForEditions() {
  return plugin(new Map())
}

function plugin(cache) {
  return {
    name: 'lit-styles',
    setup(build) {
      // Lit keeps one copy of a sheet that comes up twice in an element's list,
      // and every element shares it. In each file, the same rules would be there
      // once for every sheet of the element.
      build.onResolve({ filter: /^shared-interaction$/ }, ({ path }) => ({ path, namespace: 'lit-styles' }))
      build.onLoad({ filter: /^shared-interaction$/, namespace: 'lit-styles' }, () => ({
        contents: `import { unsafeCSS } from 'lit'; export default unsafeCSS(${JSON.stringify(own + plain)})`,
        resolveDir: import.meta.dirname,
      }))
      build.onLoad({ filter: /\.css$/ }, ({ path }) => {
        const minify = build.initialOptions.minify ?? false
        if (!cache || !minify) return stylesheet(path, minify)
        if (!cache.has(path)) cache.set(path, stylesheet(path, true))
        return cache.get(path)
      })
    },
  }
}

async function stylesheet(path, minify) {
  const { code, warnings } = await transform(await readFile(path, 'utf8'), {
    loader: 'css',
    sourcefile: path,
    minify,
  })
  return {
    // Only the compiled local stylesheet enters unsafeCSS. Scene values
    // are set separately as custom properties on the component host.
    contents: `import { unsafeCSS } from 'lit'; import shared from 'shared-interaction'; export default [shared, unsafeCSS(${JSON.stringify(code.replace(pointers, (rule, kind) => kinds.includes(kind) ? pointer(kind) : rule))})]`,
    resolveDir: dirname(path),
    warnings,
  }
}
