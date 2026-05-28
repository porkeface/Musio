import { ref, computed, onUnmounted } from 'vue'

export function useSleepTimer() {
  const remainingSeconds = ref(0)
  const isRunning = ref(false)
  let intervalId: ReturnType<typeof setInterval> | null = null
  let onExpire: (() => void) | null = null

  const formattedTime = computed(() => {
    const mins = Math.floor(remainingSeconds.value / 60)
    const secs = remainingSeconds.value % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  })

  const isActive = computed(() => isRunning.value && remainingSeconds.value > 0)

  const start = (minutes: number, callback: () => void) => {
    stop()
    remainingSeconds.value = minutes * 60
    isRunning.value = true
    onExpire = callback

    intervalId = setInterval(() => {
      remainingSeconds.value--
      if (remainingSeconds.value <= 0) {
        onExpire?.()
        stop()
      }
    }, 1000)
  }

  const stop = () => {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
    isRunning.value = false
    remainingSeconds.value = 0
    onExpire = null
  }

  onUnmounted(() => {
    stop()
  })

  return {
    remainingSeconds,
    isRunning,
    formattedTime,
    isActive,
    start,
    stop,
  }
}
