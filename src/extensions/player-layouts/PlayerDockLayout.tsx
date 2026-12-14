import {Fragment, type ReactNode} from 'react'
import type {PlayerLayoutPreset, PlayerSlot} from './types'

export interface PlayerDockLayoutProps {
  readonly preset: PlayerLayoutPreset
  readonly slots: Partial<Record<PlayerSlot, ReactNode>>
  readonly centerHeader?: ReactNode
  readonly rightPrefix?: ReactNode
  readonly showRight: boolean
}

function renderSlotList(slotIds: readonly PlayerSlot[] | undefined, slots: Partial<Record<PlayerSlot, ReactNode>>) {
  if (!slotIds?.length) return null
  return slotIds.map(slotId => {
    const node = slots[slotId]
    return node ? <Fragment key={slotId}>{node}</Fragment> : null
  })
}

export function PlayerDockLayout({preset, slots, centerHeader, rightPrefix, showRight}: PlayerDockLayoutProps) {
  const topNodes = renderSlotList(preset.slots.top, slots)
  return (
    <>
      {topNodes && <div className="dock-top-slots">{topNodes}</div>}
      <div className="dock-center">
        {centerHeader}
        <div className="dock-controls">{renderSlotList(preset.slots.center, slots)}</div>
        {renderSlotList(preset.slots.bottom, slots)}
      </div>
      {showRight && (
        <div className="dock-tools">
          {rightPrefix}
          {renderSlotList(preset.slots.right, slots)}
        </div>
      )}
    </>
  )
}
