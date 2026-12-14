import assert from 'node:assert/strict'
import test from 'node:test'
import {transformSync} from 'esbuild'
import {readFileSync} from 'node:fs'

function loadTsModule(path) {
  const source = readFileSync(path, 'utf8')
  const {code} = transformSync(source, {loader: 'ts', format: 'cjs', target: 'node20'})
  const mod = {exports: {}}
  new Function('exports', 'module', code)(mod.exports, mod)
  return mod.exports
}

test('player layout registry exposes default and netease presets and allows registering new layouts', () => {
  const registry = loadTsModule('src/extensions/player-layouts/registry.ts')
  const layouts = registry.getPlayerLayouts()
  assert.ok(layouts.some(item => item.id === 'default' && item.queuePlacement === 'center'))
  assert.ok(layouts.some(item => item.id === 'netease' && item.queuePlacement === 'right' && item.showDesktopLyricsToggle && item.showQueueCount))

  const colors = registry.getPlayerColorPresets()
  assert.deepEqual(
    colors.map(item => item.id),
    ['host', 'netease-red', 'netease-dark']
  )

  registry.registerPlayerLayout({
    id: 'spotify',
    label: 'Spotify',
    description: 'Extensible custom layout test',
    queuePlacement: 'right',
    showDesktopLyricsToggle: true,
    showQueueCount: false
  })
  assert.equal(registry.getPlayerLayout('spotify').label, 'Spotify')
  assert.equal(registry.getPlayerLayout('unknown-id').id, 'default')
})

test('shortcuts domain supports mute global shortcut and empty initial bindings', () => {
  const shortcuts = loadTsModule('src/domain/shortcuts.ts')
  const empty = shortcuts.emptyShortcuts()
  assert.ok(Object.values(empty).every(value => value === null))
  assert.ok(shortcuts.shortcutActions.some(item => item.id === 'mute'))
  const binding = shortcuts.globalShortcutBinding('mute', {code: 'KeyM', ctrl: true, alt: true, shift: false, meta: false})
  assert.deepEqual(binding, {action: 'mute', code: 'KeyM', ctrl: true, alt: true, shift: false, meta: false})
})
