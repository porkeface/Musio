import { onMounted, onUnmounted } from 'vue'
import { useSongsStore } from '@/store/songs'

/**
 * 全局快捷键
 * Space=播放/暂停, ←/→=快退/快进5s, ↑/↓=音量±10%
 * N=下一首, P=上一首, L=切换喜欢, S=切换播放模式, M=静音
 * Esc=关闭弹窗, ?=显示快捷键帮助
 */

// 自定义事件，AudioControlsComponent 监听并操作 audio 元素
export function emitAudioSeek(delta: number) {
  window.dispatchEvent(new CustomEvent('musio:seek', { detail: { delta } }))
}

export function emitAudioVolume(delta: number) {
  window.dispatchEvent(new CustomEvent('musio:volume', { detail: { delta } }))
}

export function emitAudioMute() {
  window.dispatchEvent(new CustomEvent('musio:mute'))
}

export function emitClosePanel() {
  window.dispatchEvent(new CustomEvent('musio:close-panel'))
}

export function emitToggleHelp() {
  window.dispatchEvent(new CustomEvent('musio:toggle-help'))
}

function isInputElement(el: Element | null): boolean {
  if (!el) return false
  const tag = el.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'button' || tag === 'select' || (el as HTMLElement).isContentEditable
}

export function useKeyboardShortcuts() {
  const store = useSongsStore()

  const handleKeydown = (e: KeyboardEvent) => {
    // 跳过输入框内的按键
    if (isInputElement(document.activeElement)) return

    switch (e.key) {
      case ' ':
        e.preventDefault()
        store.togglePlay()
        break
      case 'ArrowLeft':
        e.preventDefault()
        emitAudioSeek(-5)
        break
      case 'ArrowRight':
        e.preventDefault()
        emitAudioSeek(5)
        break
      case 'ArrowUp':
        e.preventDefault()
        emitAudioVolume(0.1)
        break
      case 'ArrowDown':
        e.preventDefault()
        emitAudioVolume(-0.1)
        break
      case 'n':
      case 'N':
        e.preventDefault()
        store.playNext()
        break
      case 'p':
      case 'P':
        e.preventDefault()
        store.playPrev()
        break
      case 'l':
      case 'L':
        e.preventDefault()
        if (store.currentSong) {
          store.toggleLike(store.currentSong.fingerprint)
        }
        break
      case 's':
      case 'S':
        e.preventDefault()
        store.togglePlayMode()
        break
      case 'm':
      case 'M':
        e.preventDefault()
        emitAudioMute()
        break
      case 'Escape':
        // 优先关闭队列面板，再关闭 PlayerDetail
        if (store.queuePanelVisible) {
          store.queuePanelVisible = false
        } else {
          emitClosePanel()
        }
        break
      case '?':
        e.preventDefault()
        emitToggleHelp()
        break
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
  })
}
