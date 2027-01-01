declare module '*.wgsl' {
  const code: string
  export default code
}
declare module '*.webp' {
  const src: string
  export default src
}
declare module '*.bin' {
  const data: Uint8Array | string
  export default data
}
declare module '*.css' {
  /** The rules every sheet shares, then the sheet itself (build/styles.mjs). */
  const styles: import('lit').CSSResult[]
  export default styles
}
declare module '*.svg' {
  const markup: string
  export default markup
}
