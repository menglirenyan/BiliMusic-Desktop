import {Check, Palette} from '../../shared/icons'
import {SettingsDisclosure} from '../../features/settings/SettingsDisclosure'
import {getPlayerColorPreset, getPlayerColorPresets, getPlayerLayout, getPlayerLayouts} from './registry'
import {usePlayerLayoutStore} from './store'

export function PlayerLayoutSettings() {
  const layout = usePlayerLayoutStore(state => state.layout)
  const colorPreset = usePlayerLayoutStore(state => state.colorPreset)
  const setLayout = usePlayerLayoutStore(state => state.setLayout)
  const setColorPreset = usePlayerLayoutStore(state => state.setColorPreset)
  const layouts = getPlayerLayouts()
  const colorPresets = getPlayerColorPresets()
  const activeLayout = getPlayerLayout(layout)
  const activeColor = getPlayerColorPreset(colorPreset)

  return (
    <SettingsDisclosure icon={<Palette aria-hidden="true" />} title="播放栏布局与全局皮肤" description={`${activeLayout.label} · ${activeColor.label}`} className="theme-setting">
      <div className="player-layout-settings">
        <div className="player-layout-group">
          <span className="player-layout-group-label">底部播放栏按钮布局</span>
          <div className="theme-options" role="group" aria-label="底部播放栏布局">
            {layouts.map(preset => (
              <button key={preset.id} type="button" className={layout === preset.id ? 'selected' : undefined} aria-pressed={layout === preset.id} onClick={() => setLayout(preset.id)}>
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
          <p className="settings-disclosure-note">{activeLayout.description}</p>
        </div>

        <div className="player-layout-group">
          <span className="player-layout-group-label">全局皮肤配色（联动导航、按钮、滑块与播放栏）</span>
          <div className="skin-swatch-grid" role="group" aria-label="全局皮肤配色">
            {colorPresets.map(preset => {
              const selected = colorPreset === preset.id
              return (
                <button key={preset.id} type="button" className={selected ? 'skin-swatch-card selected' : 'skin-swatch-card'} data-swatch={preset.id} aria-pressed={selected} onClick={() => setColorPreset(preset.id)}>
                  <span className="skin-swatch-preview" aria-hidden="true">
                    <span className="skin-swatch-dot" />
                  </span>
                  <span className="skin-swatch-label">{preset.label}</span>
                  {selected && (
                    <span className="skin-swatch-check" aria-hidden="true">
                      <Check size={12} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <p className="settings-disclosure-note">{activeColor.description}</p>
        </div>
      </div>
    </SettingsDisclosure>
  )
}
