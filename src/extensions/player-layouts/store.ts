import {create} from 'zustand'
import {isMobile} from '../../services/platform'
import {getPlayerColorPreset, getPlayerLayout} from './registry'

const layoutKey = 'bilimusic-player-layout-v1'
const colorPresetKey = 'bilimusic-player-color-preset-v1'

function readLayout(): string {
  try {
    return getPlayerLayout(localStorage.getItem(layoutKey) || 'netease').id
  } catch {
    return 'netease'
  }
}

function readColorPreset(): string {
  try {
    return getPlayerColorPreset(localStorage.getItem(colorPresetKey) || 'netease-red').id
  } catch {
    return 'netease-red'
  }
}

export function applyPlayerLayoutAttributes(layoutId: string, colorPresetId: string): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (isMobile) {
    delete root.dataset.playerLayout
    delete root.dataset.playerColorPreset
    return
  }
  root.dataset.playerLayout = getPlayerLayout(layoutId).id
  root.dataset.playerColorPreset = getPlayerColorPreset(colorPresetId).id
}

export const usePlayerLayoutStore = create<{
  layout: string
  colorPreset: string
  setLayout: (id: string) => void
  setColorPreset: (id: string) => void
}>((set, get) => ({
  layout: readLayout(),
  colorPreset: readColorPreset(),
  setLayout: id => {
    const resolved = getPlayerLayout(id).id
    try {
      localStorage.setItem(layoutKey, resolved)
    } catch {
      // Ignore storage quota / private mode failures
    }
    applyPlayerLayoutAttributes(resolved, get().colorPreset)
    set({layout: resolved})
  },
  setColorPreset: id => {
    const resolved = getPlayerColorPreset(id).id
    try {
      localStorage.setItem(colorPresetKey, resolved)
    } catch {
      // Ignore storage quota / private mode failures
    }
    applyPlayerLayoutAttributes(get().layout, resolved)
    set({colorPreset: resolved})
  }
}))

export function installPlayerLayout(): () => void {
  const {layout, colorPreset} = usePlayerLayoutStore.getState()
  applyPlayerLayoutAttributes(layout, colorPreset)
  const onStorage = (event: StorageEvent) => {
    if (event.key === layoutKey || event.key === colorPresetKey) {
      const nextLayout = readLayout()
      const nextColor = readColorPreset()
      applyPlayerLayoutAttributes(nextLayout, nextColor)
      usePlayerLayoutStore.setState({layout: nextLayout, colorPreset: nextColor})
    }
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
