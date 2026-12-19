declare module '*.wgsl' {
  const code: string
  export default code
}
declare module '*.webp' {
  const src: string
  export default src
}
declare module '*.bin' {
  const data: Uint8Array
  export default data
}
