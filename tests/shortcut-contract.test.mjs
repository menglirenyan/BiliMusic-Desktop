import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {transformSync} from 'esbuild'

function extractQuotedStrings(block) {
  return [...block.matchAll(/["']([^"']+)["']/g)].map(match => match[1])
}

function loadShortcutsDomain() {
  const source = readFileSync('src/domain/shortcuts.ts', 'utf8')
  const {code} = transformSync(source, {loader: 'ts', format: 'cjs', target: 'node20'})
  const mod = {exports: {}}
  new Function('exports', 'module', code)(mod.exports, mod)
  return mod.exports
}

test('Rust global shortcut whitelist matches TS globalActions exactly', () => {
  const tsDomain = readFileSync('src/domain/shortcuts.ts', 'utf8')
  const rustRegistry = readFileSync('src-tauri/src/global_shortcuts/registry.rs', 'utf8')

  const tsGlobalMatch = tsDomain.match(/const globalActions = new Set<ShortcutAction>\(\[([\s\S]*?)\]\)/)
  assert.ok(tsGlobalMatch, 'Expected globalActions set in src/domain/shortcuts.ts')
  const tsGlobal = new Set(extractQuotedStrings(tsGlobalMatch[1]))

  const rustWhitelistMatch = rustRegistry.match(/!matches!\(\s*binding\.action\.as_str\(\),([\s\S]*?)\)\s*\|\|\s*binding\.code == "Space"/)
  assert.ok(rustWhitelistMatch, 'Expected action whitelist in src-tauri/src/global_shortcuts/registry.rs')
  const rustWhitelist = new Set(extractQuotedStrings(rustWhitelistMatch[1]))

  assert.deepEqual([...rustWhitelist].sort(), [...tsGlobal].sort())

  // Behavioral verification: every action in globalActions produces a global binding for Ctrl+Alt+M,
  // while non-global actions never do.
  const shortcuts = loadShortcutsDomain()
  const sampleKey = {code: 'KeyM', ctrl: true, alt: true, shift: false, meta: false}
  for (const {id} of shortcuts.shortcutActions) {
    const binding = shortcuts.globalShortcutBinding(id, sampleKey)
    if (tsGlobal.has(id)) {
      assert.deepEqual(binding, {action: id, ...sampleKey})
    } else {
      assert.equal(binding, undefined)
    }
  }
})

test('Rust MOD_NOREPEAT set equals intersection of TS globalActions and discreteActions', () => {
  const tsDomain = readFileSync('src/domain/shortcuts.ts', 'utf8')
  const tsWindow = readFileSync('src/app/windowShortcuts.ts', 'utf8')
  const rustRegistry = readFileSync('src-tauri/src/global_shortcuts/registry.rs', 'utf8')

  const tsGlobalMatch = tsDomain.match(/const globalActions = new Set<ShortcutAction>\(\[([\s\S]*?)\]\)/)
  const tsDiscreteMatch = tsWindow.match(/const discreteActions = new Set<ShortcutAction>\(\[([\s\S]*?)\]\)/)
  const rustNoRepeatMatch = rustRegistry.match(/let no_repeat = if matches!\(\s*binding\.action\.as_str\(\),([\s\S]*?)\)\s*\{/)

  assert.ok(tsGlobalMatch && tsDiscreteMatch && rustNoRepeatMatch)

  const tsGlobal = new Set(extractQuotedStrings(tsGlobalMatch[1]))
  const tsDiscrete = new Set(extractQuotedStrings(tsDiscreteMatch[1]))
  const expectedNoRepeat = [...tsGlobal].filter(action => tsDiscrete.has(action)).sort()
  const rustNoRepeat = extractQuotedStrings(rustNoRepeatMatch[1]).sort()

  assert.deepEqual(rustNoRepeat, expectedNoRepeat)
  assert.ok(rustNoRepeat.includes('mute'))
})
