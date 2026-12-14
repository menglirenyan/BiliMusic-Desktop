import {setFloatingLyrics, useFloatingLyrics} from '../../services/floatingLyrics'
import {isMobile} from '../../services/platform'

export function DockFloatingLyricsButton() {
  const {enabled, busy} = useFloatingLyrics()
  if (isMobile) return null
  return (
    <button
      type="button"
      className={enabled ? 'dock-lyrics-toggle active' : 'dock-lyrics-toggle'}
      aria-label={enabled ? '关闭桌面歌词' : '开启桌面歌词'}
      aria-pressed={enabled}
      title={enabled ? '关闭桌面歌词' : '开启桌面歌词'}
      disabled={busy}
      onClick={() => void setFloatingLyrics(!enabled)}
    >
      词
    </button>
  )
}
