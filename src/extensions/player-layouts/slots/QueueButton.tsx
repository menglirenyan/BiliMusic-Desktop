import type {ReactNode, Ref} from 'react'
import {usePlayerStore} from '../../../features/player/playerStore'

export interface DockQueueButtonProps {
  readonly buttonRef?: Ref<HTMLButtonElement>
  readonly icon: ReactNode
  readonly queueOpen: boolean
  readonly showCount?: boolean
  readonly onToggle: () => void
}

export function DockQueueButton({buttonRef, icon, queueOpen, showCount = false, onToggle}: DockQueueButtonProps) {
  const queueLength = usePlayerStore(state => state.queue.length)
  return (
    <button ref={buttonRef} className={queueOpen ? 'queue-control active' : 'queue-control'} aria-label="播放队列" aria-expanded={queueOpen} onClick={onToggle}>
      {icon}
      {showCount && queueLength > 0 && <span className="dock-queue-count">{queueLength}</span>}
    </button>
  )
}
