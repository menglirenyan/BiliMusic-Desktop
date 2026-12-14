import {useEffect, useState} from 'react'
import {invoke} from '@tauri-apps/api/core'
import {PanelBottomClose} from '../../shared/icons'
import {inDesktopShell, commandErrorMessage} from '../../services/desktopApi'
import {isMobile} from '../../services/platform'

export function WindowCloseSettings() {
  const [enabled, setEnabled] = useState(true),
    [startMinimized, setStartMinimized] = useState(false),
    [autostart, setAutostart] = useState(false),
    [busy, setBusy] = useState(true),
    [error, setError] = useState('')
  const available = inDesktopShell && !isMobile && /Windows/i.test(navigator.userAgent)
  useEffect(() => {
    if (!available) return
    void Promise.all([invoke<boolean>('window_close_to_tray'), invoke<boolean>('window_start_minimized'), invoke<boolean>('window_autostart')])
      .then(([closeToTray, silentStart, launchAtLogin]) => {
        setEnabled(closeToTray)
        setStartMinimized(silentStart)
        setAutostart(launchAtLogin)
        return undefined
      })
      .catch(e => setError(commandErrorMessage(e)))
      .finally(() => setBusy(false))
  }, [available])
  if (!available) return null
  const toggle = async () => {
    setBusy(true)
    setError('')
    try {
      setEnabled(await invoke<boolean>('window_close_to_tray', {enabled: !enabled}))
    } catch (e) {
      setError(commandErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const toggleStartMinimized = async () => {
    setBusy(true)
    setError('')
    try {
      setStartMinimized(await invoke<boolean>('window_start_minimized', {enabled: !startMinimized}))
    } catch (e) {
      setError(commandErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  const toggleAutostart = async () => {
    setBusy(true)
    setError('')
    try {
      setAutostart(await invoke<boolean>('window_autostart', {enabled: !autostart}))
    } catch (e) {
      setError(commandErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="settings-card">
        <div className="settings-icon">
          <PanelBottomClose />
        </div>
        <div>
          <strong id="close-to-tray-label">关闭时最小化到托盘</strong>
          <small>关闭窗口后继续在后台播放，可从系统托盘重新打开</small>
        </div>
        <button type="button" className="auto-resume-switch" role="switch" aria-labelledby="close-to-tray-label" aria-checked={enabled} disabled={busy} onClick={() => void toggle()}>
          <span aria-hidden="true" />
        </button>
      </div>
      <div className="settings-card">
        <div className="settings-icon">
          <PanelBottomClose />
        </div>
        <div>
          <strong id="autostart-label">开机自动启动</strong>
          <small>登录 Windows 时自动运行 BiliMusic（默认关闭，开启静默启动后会直接进托盘）</small>
        </div>
        <button type="button" className="auto-resume-switch" role="switch" aria-labelledby="autostart-label" aria-checked={autostart} disabled={busy} onClick={() => void toggleAutostart()}>
          <span aria-hidden="true" />
        </button>
      </div>
      <div className="settings-card">
        <div className="settings-icon">
          <PanelBottomClose />
        </div>
        <div>
          <strong id="start-minimized-label">启动时静默最小化到托盘</strong>
          <small>开机自启或启动应用时不弹出主窗口，直接常驻系统托盘（也支持 --minimized 参数）</small>
        </div>
        <button type="button" className="auto-resume-switch" role="switch" aria-labelledby="start-minimized-label" aria-checked={startMinimized} disabled={busy} onClick={() => void toggleStartMinimized()}>
          <span aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p role="alert" className="settings-error">
          {error}
        </p>
      )}
    </>
  )
}
