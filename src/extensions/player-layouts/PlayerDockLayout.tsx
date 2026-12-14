import {Fragment, type ReactNode} from 'react'
import {defaultLayoutPreset} from './layouts/default/preset'
import {validatePlayerLayout} from './registry'
import type {PlayerLayoutPreset, PlayerSlot} from './types'

export interface PlayerDockLayoutProps {
  readonly preset: PlayerLayoutPreset
  readonly slots: Partial<Record<PlayerSlot, ReactNode>>
  readonly centerHeader?: ReactNode
  readonly leftExtra?: ReactNode
  readonly rightPrefix?: ReactNode
  readonly showLeft: boolean
  readonly showRight: boolean
}

function renderSlotList(slotIds: readonly PlayerSlot[] | undefined, slots: Partial<Record<PlayerSlot, ReactNode>>) {
  if (!slotIds?.length) return null
  return slotIds.map(slotId => {
    const node = slots[slotId]
    return node ? <Fragment key={slotId}>{node}</Fragment> : null
  })
}

export function PlayerDockLayout({preset, slots, centerHeader, leftExtra, rightPrefix, showLeft, showRight}: PlayerDockLayoutProps) {
  const safePreset: PlayerLayoutPreset = validatePlayerLayout(preset) ? defaultLayoutPreset : preset
  const topNodes = renderSlotList(safePreset.slots.top, slots)
  return (
    <>
      {topNodes && <div className="dock-top-slots">{topNodes}</div>}
      {showLeft && renderSlotList(safePreset.slots.left, slots)}
      {leftExtra}
      <div className="dock-center">
        {centerHeader}
        <div className="dock-controls">{renderSlotList(safePreset.slots.center, slots)}</div>
        {renderSlotList(safePreset.slots.bottom, slots)}
      </div>
      {showRight && (
        <div className="dock-tools">
          {rightPrefix}
          {renderSlotList(safePreset.slots.right, slots)}
        </div>
      )}
    </>
  )
}
