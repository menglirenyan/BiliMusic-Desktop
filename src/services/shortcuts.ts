import {create} from 'zustand'
import {emptyShortcuts, globalShortcutConflict, readShortcuts, shortcutActions, shortcutProblem, type Shortcut, type ShortcutAction, type ShortcutBindings} from '../domain/shortcuts'
export const shortcutMac = /Macintosh|Mac OS X/i.test(navigator.userAgent)
export const shortcutWindows = /Windows/i.test(navigator.userAgent)
export const shortcutDesktop = shortcutMac || shortcutWindows
const storageKey = 'bilimusic-shortcuts-v1'
const legacyGlobalKey = 'bilimusic-global-shortcuts-v1'
// The older opt-in covered playback only. Enabling this setting also allows
// system-wide window shortcuts, so require a fresh choice and preserve bindings.
const globalKey = 'bilimusic-global-shortcuts-v2'
const migrationKey = 'bilimusic-shortcuts-migration-v1'
// Mouse-focused actions yield Space to the window shortcut by default.
const spaceInterceptKey = 'bilimusic-space-intercept-v1'
function persist(bindings: ShortcutBindings) {
  localStorage.setItem(storageKey, JSON.stringify({version: 1, bindings}))
}
function loadInitialPreferences(): {bindings: ShortcutBindings; globalEnabled: boolean} {
  try {
    const raw = localStorage.getItem(storageKey)
    const v2 = localStorage.getItem(globalKey)
    const v1 = localStorage.getItem(legacyGlobalKey)
    const migrated = localStorage.getItem(migrationKey)
    const bindings = raw ? readShortcuts(raw, shortcutMac, shortcutDesktop, emptyShortcuts()) : emptyShortcuts()
    if (v2 !== null) {
      if (migrated !== '1') {
        try {
          localStorage.setItem(migrationKey, '1')
        } catch {
          // Ignore storage write errors during marker persistence
        }
      }
      return {bindings, globalEnabled: shortcutDesktop && v2 === 'true'}
    }
    if (migrated === '1') {
      return {bindings, globalEnabled: false}
    }
    if (raw !== null || v1 !== null) {
      try {
        localStorage.setItem(globalKey, 'false')
        localStorage.setItem(migrationKey, '1')
      } catch {
        // Ignore storage write errors during migration
      }
      return {bindings, globalEnabled: false}
    }
    const freshBindings = emptyShortcuts()
    const freshGlobal = shortcutDesktop
    try {
      persist(freshBindings)
      localStorage.setItem(globalKey, String(freshGlobal))
      localStorage.setItem(migrationKey, '1')
    } catch {
      // Ignore storage write errors during fresh initialization
    }
    return {bindings: freshBindings, globalEnabled: freshGlobal}
  } catch {
    return {bindings: emptyShortcuts(), globalEnabled: false}
  }
}
const initialPreferences = loadInitialPreferences()
function initialSpaceIntercept() {
  try {
    return localStorage.getItem(spaceInterceptKey) !== 'false'
  } catch {
    return true
  }
}
export const useShortcutStore = create<{
  bindings: ShortcutBindings
  globalEnabled: boolean
  spaceIntercept: boolean
  setGlobalEnabled: (enabled: boolean) => string | undefined
  setSpaceIntercept: (enabled: boolean) => string | undefined
  setBinding: (action: ShortcutAction, key: Shortcut | null) => string | undefined
  reset: () => string | undefined
}>((set, get) => ({
  bindings: initialPreferences.bindings,
  globalEnabled: initialPreferences.globalEnabled,
  spaceIntercept: initialSpaceIntercept(),
  setGlobalEnabled: enabled => {
    if (!shortcutDesktop) return '当前系统仅支持窗口内快捷键'
    if (enabled) {
      for (const {id} of shortcutActions) {
        const key = get().bindings[id]
        const problem = key && globalShortcutConflict(key, get().bindings, id, shortcutMac)
        if (problem) return problem
      }
    }
    try {
      localStorage.setItem(globalKey, String(enabled))
      localStorage.setItem(migrationKey, '1')
    } catch {
      return '无法保存快捷键，请重试'
    }
    set({globalEnabled: enabled})
  },
  setSpaceIntercept: enabled => {
    try {
      localStorage.setItem(spaceInterceptKey, String(enabled))
    } catch {
      return '无法保存快捷键，请重试'
    }
    set({spaceIntercept: enabled})
  },
  setBinding: (action, key) => {
    if (action === 'show' && shortcutDesktop && !get().globalEnabled) return '请先开启全局快捷键'
    if (key) {
      const problem = shortcutProblem(key, get().bindings, action, shortcutDesktop) || globalShortcutConflict(key, get().bindings, action, shortcutMac, get().globalEnabled)
      if (problem) return problem
    }
    const bindings = {...get().bindings, [action]: key}
    try {
      persist(bindings)
      localStorage.setItem(migrationKey, '1')
    } catch {
      return '无法保存快捷键，请重试'
    }
    set({bindings})
  },
  reset: () => {
    const bindings = emptyShortcuts()
    try {
      persist(bindings)
      localStorage.setItem(migrationKey, '1')
    } catch {
      return '无法保存快捷键，请重试'
    }
    set({bindings})
  }
}))
window.addEventListener('storage', event => {
  if (event.key === storageKey) useShortcutStore.setState({bindings: readShortcuts(event.newValue, shortcutMac, shortcutDesktop, emptyShortcuts())})
  if (event.key === globalKey) useShortcutStore.setState({globalEnabled: shortcutDesktop && event.newValue === 'true'})
  if (event.key === spaceInterceptKey) useShortcutStore.setState({spaceIntercept: event.newValue !== 'false'})
})
