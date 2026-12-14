import type {PlayerLayoutPreset} from '../../types'

export const neteaseLayoutPreset = {
  id: 'netease',
  label: '网易云 3.0',
  description: '经典三段式：左封面与红心、中上核心播控与下进度条、右「词」/音量/带计数播放队列',
  slots: {
    left: ['track'],
    center: ['mode', 'previous', 'play', 'next'],
    bottom: ['progress'],
    right: ['lyrics', 'volume', 'queue', 'extensions']
  },
  options: {
    showQueueCount: true
  }
} satisfies PlayerLayoutPreset
