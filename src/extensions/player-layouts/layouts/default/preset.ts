import type {PlayerLayoutPreset} from '../../types'

export const defaultLayoutPreset = {
  id: 'default',
  label: '原版布局',
  description: 'BiliMusic 默认底部播放栏按钮排布',
  slots: {
    left: ['track'],
    center: ['mode', 'previous', 'play', 'next', 'queue'],
    bottom: ['progress'],
    right: ['volume', 'extensions']
  },
  options: {
    showQueueCount: false
  }
} satisfies PlayerLayoutPreset
