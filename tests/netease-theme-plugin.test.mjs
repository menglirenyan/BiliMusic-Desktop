import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {validateThemeDocument} from '../packages/plugin-sdk/theme.mjs'
import {buildPluginArchive, readPluginArchive, validateManifestObject} from '../packages/plugin-tools/dist/index.js'

test('plugins/netease-theme passes SDK manifest, theme schema, and archive round-trip validation', () => {
  const manifestBytes = readFileSync('plugins/netease-theme/manifest.json')
  const themeBytes = readFileSync('plugins/netease-theme/themes/netease-red.json')

  const validatedManifest = validateManifestObject(JSON.parse(manifestBytes.toString('utf8')))
  assert.equal(validatedManifest.id, 'local.netease-theme')
  assert.equal(validatedManifest.contributes.themes[0].id, 'netease-red')

  const validatedTheme = validateThemeDocument(JSON.parse(themeBytes.toString('utf8')))
  assert.equal(validatedTheme.light?.accent, '#ec4141')
  assert.equal(validatedTheme.dark?.surface, '#1c1c1e')

  const archiveBytes = buildPluginArchive([
    ['manifest.json', manifestBytes],
    ['themes/netease-red.json', themeBytes]
  ])
  const parsed = readPluginArchive(archiveBytes)
  assert.equal(parsed.manifest.id, 'local.netease-theme')
  assert.ok(parsed.files.has('themes/netease-red.json'))
  const roundTrippedTheme = validateThemeDocument(JSON.parse(Buffer.from(parsed.files.get('themes/netease-red.json')).toString('utf8')))
  assert.equal(roundTrippedTheme.light?.accentForeground, '#ffffff')
})
