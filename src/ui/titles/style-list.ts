/** In the order they are offered. Saved on this device, so never rename one. */
export const styleIds = ['kingdom', 'film', 'rotation', 'bulletin', 'motel', 'tape', 'stage', 'trail'] as const
export type StyleId = (typeof styleIds)[number]
