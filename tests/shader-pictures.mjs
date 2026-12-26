/** For pages of the app that never start a GPU. Leaves out the pictures that
 * only shaders read, 37 MB that every new page would have to take in. */
export const noShaderPictures = {
  name: 'no-shader-pictures',
  setup(build) {
    build.onResolve({ filter: /\.webp$/ }, ({ path, importer }) =>
      /[\\/]src[\\/](gpu|renderer)[\\/]/.test(importer) ? { path, namespace: 'shader-picture' } : undefined)
    build.onLoad({ filter: /./, namespace: 'shader-picture' }, () => ({ contents: '', loader: 'dataurl' }))
  },
}
