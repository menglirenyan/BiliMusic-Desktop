export const PLAYER_SLOTS = ['track', 'mode', 'previous', 'play', 'next', 'progress', 'lyrics', 'volume', 'queue', 'extensions'] as const

export type PlayerSlot = (typeof PLAYER_SLOTS)[number]

export const REQUIRED_PLAYER_SLOTS: readonly PlayerSlot[] = ['track', 'play', 'progress', 'queue']

export interface PlayerLayoutSlots {
  readonly top?: readonly PlayerSlot[]
  readonly left: readonly PlayerSlot[]
  readonly center: readonly PlayerSlot[]
  readonly bottom: readonly PlayerSlot[]
  readonly right: readonly PlayerSlot[]
}

export interface PlayerLayoutPreset {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly slots: PlayerLayoutSlots
  readonly options?: {
    readonly showQueueCount?: boolean
  }
}

export interface PlayerColorPreset {
  readonly id: string
  readonly label: string
  readonly description: string
}
