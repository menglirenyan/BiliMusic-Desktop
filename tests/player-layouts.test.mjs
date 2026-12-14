import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {buildSync, transformSync} from 'esbuild'

function loadBundledTsModule(entryPoint) {
  const {outputFiles} = buildSync({
    entryPoints: [entryPoint],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20'
  })
  const mod = {exports: {}}
  new Function('exports', 'module', outputFiles[0].text)(mod.exports, mod)
  return mod.exports
}

function loadTsModule(path) {
  const source = readFileSync(path, 'utf8')
  const {code} = transformSync(source, {loader: 'ts', format: 'cjs', target: 'node20'})
  const mod = {exports: {}}
  new Function('exports', 'module', code)(mod.exports, mod)
  return mod.exports
}

test('player layout registry exposes declarative left/center/bottom/right slots, validates safety, and supports extensibility', () => {
  const registry = loadBundledTsModule('src/extensions/player-layouts/registry.ts')
  const defaultPreset = registry.getPlayerLayout('default')
  const neteasePreset = registry.getPlayerLayout('netease')

  assert.deepEqual(defaultPreset.slots.left, ['track'])
  assert.deepEqual(defaultPreset.slots.center, ['mode', 'previous', 'play', 'next', 'queue'])
  assert.deepEqual(defaultPreset.slots.right, ['volume', 'extensions'])
  assert.equal(defaultPreset.options?.showQueueCount, false)

  assert.deepEqual(neteasePreset.slots.left, ['track'])
  assert.deepEqual(neteasePreset.slots.center, ['mode', 'previous', 'play', 'next'])
  assert.deepEqual(neteasePreset.slots.bottom, ['progress'])
  assert.deepEqual(neteasePreset.slots.right, ['lyrics', 'volume', 'queue', 'extensions'])
  assert.equal(neteasePreset.options?.showQueueCount, true)

  // Duplicate ID protection for built-in layouts and color presets
  assert.throws(() => registry.registerPlayerLayout({...defaultPreset}), /already registered/)
  assert.throws(() => registry.registerPlayerColorPreset({id: 'netease-red', label: 'dup', description: 'dup'}), /already registered/)

  // Validation: reject invalid slot IDs
  assert.throws(
    () =>
      registry.registerPlayerLayout({
        id: 'bad-slot',
        label: 'Bad',
        description: 'Invalid slot test',
        slots: {left: ['track'], center: ['play', 'bogus'], bottom: ['progress'], right: ['queue']}
      }),
    /Invalid player slot/
  )

  // Validation: reject duplicate slots across regions
  assert.throws(
    () =>
      registry.registerPlayerLayout({
        id: 'dup-slot',
        label: 'Dup',
        description: 'Duplicate slot test',
        slots: {left: ['track'], center: ['play', 'queue'], bottom: ['progress'], right: ['queue']}
      }),
    /Duplicate player slot/
  )

  // Validation: reject missing required playback controls (e.g., play or progress or track)
  assert.throws(
    () =>
      registry.registerPlayerLayout({
        id: 'missing-play',
        label: 'Missing Play',
        description: 'Missing core control',
        slots: {left: ['track'], center: ['previous', 'next'], bottom: ['progress'], right: ['queue']}
      }),
    /Missing required player slot "play"/
  )
  assert.throws(
    () =>
      registry.registerPlayerLayout({
        id: 'missing-track',
        label: 'Missing Track',
        description: 'Missing left track',
        slots: {left: [], center: ['play'], bottom: ['progress'], right: ['queue']}
      }),
    /Missing required player slot "track"/
  )

  // Extensibility: registering a valid new layout with top progress slot
  registry.registerPlayerLayout({
    id: 'spotify',
    label: 'Spotify',
    description: 'Top progress bar layout',
    slots: {
      top: ['progress'],
      left: ['track'],
      center: ['mode', 'previous', 'play', 'next'],
      bottom: [],
      right: ['lyrics', 'volume', 'queue', 'extensions']
    },
    options: {showQueueCount: false}
  })
  assert.deepEqual(registry.getPlayerLayout('spotify').slots.top, ['progress'])
  assert.equal(registry.getPlayerLayout('unknown-id').id, 'default')
  assert.deepEqual(
    registry.getPlayerColorPresets().map(preset => preset.id),
    ['host', 'netease-red', 'netease-dark', 'qq-green']
  )
})

test('shortcuts domain supports mute global shortcut and empty initial bindings', () => {
  const shortcuts = loadTsModule('src/domain/shortcuts.ts')
  const empty = shortcuts.emptyShortcuts()
  assert.ok(Object.values(empty).every(value => value === null))
  assert.ok(shortcuts.shortcutActions.some(item => item.id === 'mute'))
  const binding = shortcuts.globalShortcutBinding('mute', {code: 'KeyM', ctrl: true, alt: true, shift: false, meta: false})
  assert.deepEqual(binding, {action: 'mute', code: 'KeyM', ctrl: true, alt: true, shift: false, meta: false})
})
