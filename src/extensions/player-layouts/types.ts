export type PlayerSlot = 'mode' | 'previous' | 'play' | 'next' | 'progress' | 'lyrics' | 'volume' | 'queue' | 'extensions'

export interface PlayerLayoutSlots {
  readonly top?: readonly PlayerSlot[]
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
