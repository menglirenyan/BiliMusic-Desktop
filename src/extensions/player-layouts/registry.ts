import {defaultLayoutPreset} from './layouts/default/preset'
import {neteaseLayoutPreset} from './layouts/netease/preset'
import {PLAYER_SLOTS, REQUIRED_PLAYER_SLOTS, type PlayerColorPreset, type PlayerLayoutPreset, type PlayerSlot} from './types'

export type {PlayerColorPreset, PlayerLayoutPreset, PlayerLayoutSlots, PlayerSlot} from './types'
export {PLAYER_SLOTS, REQUIRED_PLAYER_SLOTS} from './types'

const validSlotSet = new Set<string>(PLAYER_SLOTS)
const layoutRegistry = new Map<string, PlayerLayoutPreset>()
const colorPresetRegistry = new Map<string, PlayerColorPreset>()

export function validatePlayerLayout(preset: PlayerLayoutPreset): string | null {
  if (!preset || typeof preset.id !== 'string' || !preset.id.trim()) {
    return 'Player layout preset requires a non-empty id'
  }
  const regions: readonly (readonly PlayerSlot[] | undefined)[] = [preset.slots?.top, preset.slots?.left, preset.slots?.center, preset.slots?.bottom, preset.slots?.right]
  const seen = new Set<PlayerSlot>()
  for (const region of regions) {
    if (!region) continue
    for (const slot of region) {
      if (!validSlotSet.has(slot)) {
        return `Invalid player slot "${String(slot)}" in layout "${preset.id}"`
      }
      if (seen.has(slot)) {
        return `Duplicate player slot "${slot}" in layout "${preset.id}"`
      }
      seen.add(slot)
    }
  }
  for (const required of REQUIRED_PLAYER_SLOTS) {
    if (!seen.has(required)) {
      return `Missing required player slot "${required}" in layout "${preset.id}"`
    }
  }
  return null
}

export function registerPlayerLayout(preset: PlayerLayoutPreset): void {
  const issue = validatePlayerLayout(preset)
  if (issue) {
    throw new Error(issue)
  }
  if (layoutRegistry.has(preset.id)) {
    throw new Error(`Player layout "${preset.id}" is already registered`)
  }
  layoutRegistry.set(preset.id, preset)
}

export function getPlayerLayouts(): readonly PlayerLayoutPreset[] {
  return Array.from(layoutRegistry.values())
}

export function getPlayerLayout(id: string): PlayerLayoutPreset {
  const candidate = layoutRegistry.get(id)
  if (candidate && !validatePlayerLayout(candidate)) {
    return candidate
  }
  return defaultLayoutPreset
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
  description: '全应用深炭灰暗夜皮肤搭配网易云红强调色，高对比护眼'
})

registerPlayerColorPreset({
  id: 'qq-green',
  label: 'QQ 翡翠绿',
  description: 'QQ 音乐经典翡翠绿（#1ECE9A）全应用强调色，清爽通透'
})
