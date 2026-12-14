export type PlayerDockSlotPlacement = 'center' | 'right'

export interface PlayerLayoutPreset {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly queuePlacement: PlayerDockSlotPlacement
  readonly showDesktopLyricsToggle: boolean
  readonly showQueueCount: boolean
}

export interface PlayerColorPreset {
  readonly id: string
  readonly label: string
  readonly description: string
}

const layoutRegistry = new Map<string, PlayerLayoutPreset>()
const colorPresetRegistry = new Map<string, PlayerColorPreset>()

export function registerPlayerLayout(preset: PlayerLayoutPreset): void {
  layoutRegistry.set(preset.id, preset)
}

export function getPlayerLayouts(): readonly PlayerLayoutPreset[] {
  return Array.from(layoutRegistry.values())
}

export function getPlayerLayout(id: string): PlayerLayoutPreset {
  return layoutRegistry.get(id) ?? layoutRegistry.get('default')!
}

export function registerPlayerColorPreset(preset: PlayerColorPreset): void {
  colorPresetRegistry.set(preset.id, preset)
}

export function getPlayerColorPresets(): readonly PlayerColorPreset[] {
  return Array.from(colorPresetRegistry.values())
}

export function getPlayerColorPreset(id: string): PlayerColorPreset {
  return colorPresetRegistry.get(id) ?? colorPresetRegistry.get('host')!
}

registerPlayerLayout({
  id: 'default',
  label: '原版布局',
  description: 'BiliMusic 默认底部播放栏按钮排布',
  queuePlacement: 'center',
  showDesktopLyricsToggle: false,
  showQueueCount: false
})

registerPlayerLayout({
  id: 'netease',
  label: '网易云 3.0',
  description: '经典三段式：左封面与红心、中上核心播控与下进度条、右「词」/音量/带计数播放队列',
  queuePlacement: 'right',
  showDesktopLyricsToggle: true,
  showQueueCount: true
})

registerPlayerColorPreset({
  id: 'host',
  label: '跟随主题',
  description: '沿用当前 BiliMusic 浅色 / 深色或插件主题配色'
})

registerPlayerColorPreset({
  id: 'netease-red',
  label: '网易云红',
  description: '经典网易云红（#EC4141）强调色与高对比播控圆钮，自适应浅色/深色底栏'
})

registerPlayerColorPreset({
  id: 'netease-dark',
  label: '网易云暗黑',
  description: '深炭灰播放底栏搭配网易云红核心按钮与进度条'
})
