import {defaultLayoutPreset} from './layouts/default/preset'
import {neteaseLayoutPreset} from './layouts/netease/preset'
import type {PlayerColorPreset, PlayerLayoutPreset} from './types'

export type {PlayerColorPreset, PlayerLayoutPreset, PlayerLayoutSlots, PlayerSlot} from './types'

const layoutRegistry = new Map<string, PlayerLayoutPreset>()
const colorPresetRegistry = new Map<string, PlayerColorPreset>()

export function registerPlayerLayout(preset: PlayerLayoutPreset): void {
  if (layoutRegistry.has(preset.id)) {
    throw new Error(`Player layout "${preset.id}" is already registered`)
  }
  layoutRegistry.set(preset.id, preset)
}

export function getPlayerLayouts(): readonly PlayerLayoutPreset[] {
  return Array.from(layoutRegistry.values())
}

export function getPlayerLayout(id: string): PlayerLayoutPreset {
  return layoutRegistry.get(id) ?? layoutRegistry.get('default')!
}

export function registerPlayerColorPreset(preset: PlayerColorPreset): void {
  if (colorPresetRegistry.has(preset.id)) {
    throw new Error(`Player color preset "${preset.id}" is already registered`)
  }
  colorPresetRegistry.set(preset.id, preset)
}

export function getPlayerColorPresets(): readonly PlayerColorPreset[] {
  return Array.from(colorPresetRegistry.values())
}

export function getPlayerColorPreset(id: string): PlayerColorPreset {
  return colorPresetRegistry.get(id) ?? colorPresetRegistry.get('host')!
}

registerPlayerLayout(defaultLayoutPreset)
registerPlayerLayout(neteaseLayoutPreset)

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
