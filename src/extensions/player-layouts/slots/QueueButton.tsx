import type {Ref} from 'react'
import {usePlayerStore} from '../../../features/player/playerStore'
import {ListMusic} from '../../../shared/icons'
import {ThemeControlIcon} from '../../../shared/ThemeControlIcon'

export interface DockQueueButtonProps {
  readonly buttonRef?: Ref<HTMLButtonElement>
  readonly queueOpen: boolean
  readonly showCount?: boolean
  readonly onToggle: () => void
}

export function DockQueueButton({buttonRef, queueOpen, showCount = false, onToggle}: DockQueueButtonProps) {
  const queueLength = usePlayerStore(state => state.queue.length)
  return (
    <button ref={buttonRef} className={queueOpen ? 'queue-control active' : 'queue-control'} aria-label="播放队列" aria-expanded={queueOpen} onClick={onToggle}>
      <ThemeControlIcon slot="queue">
        <ListMusic size={18} />
      </ThemeControlIcon>
      {showCount && queueLength > 0 && <span className="dock-queue-count">{queueLength}</span>}
    </button>
  )
}
