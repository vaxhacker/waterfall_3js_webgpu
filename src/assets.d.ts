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
  const styles: import('lit').CSSResult
  export default styles
}
declare module '*.svg' {
  const markup: string
  export default markup
}
