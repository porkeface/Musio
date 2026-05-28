import { ref, onUnmounted } from 'vue'

export function useAudioVisualizer() {
  const isVisualizing = ref(false)
  const canvasRef = ref<HTMLCanvasElement | null>(null)
  let audioContext: AudioContext | null = null
  let analyser: AnalyserNode | null = null
  let source: MediaElementAudioSourceNode | null = null
  let animationId: number | null = null

  const connect = (audioElement: HTMLAudioElement) => {
    if (audioContext) return
    audioContext = new AudioContext()
    analyser = audioContext.createAnalyser()
    analyser.fftSize = 256
    source = audioContext.createMediaElementSource(audioElement)
    source.connect(analyser)
    analyser.connect(audioContext.destination)
  }

  const startVisualization = (canvas: HTMLCanvasElement, mode: 'bars' | 'wave' | 'circle' = 'bars') => {
    if (!analyser) return
    canvasRef.value = canvas
    isVisualizing.value = true

    const ctx = canvas.getContext('2d')!
    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const draw = () => {
      animationId = requestAnimationFrame(draw)
      analyser!.getByteFrequencyData(dataArray)

      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)

      if (mode === 'bars') {
        const barWidth = (width / bufferLength) * 2.5
        let x = 0
        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * height
          const hue = (i / bufferLength) * 60 + 340
          ctx.fillStyle = `hsla(${hue}, 80%, 60%, 0.8)`
          ctx.fillRect(x, height - barHeight, barWidth, barHeight)
          x += barWidth + 1
        }
      } else if (mode === 'wave') {
        analyser!.getByteTimeDomainData(dataArray)
        ctx.lineWidth = 2
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.8)'
        ctx.beginPath()
        const sliceWidth = width / bufferLength
        let x = 0
        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0
          const y = (v * height) / 2
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
          x += sliceWidth
        }
        ctx.lineTo(width, height / 2)
        ctx.stroke()
      } else if (mode === 'circle') {
        const centerX = width / 2
        const centerY = height / 2
        const radius = Math.min(width, height) * 0.25
        for (let i = 0; i < bufferLength; i++) {
          const angle = (i / bufferLength) * Math.PI * 2
          const barHeight = (dataArray[i] / 255) * radius
          const x1 = centerX + Math.cos(angle) * radius
          const y1 = centerY + Math.sin(angle) * radius
          const x2 = centerX + Math.cos(angle) * (radius + barHeight)
          const y2 = centerY + Math.sin(angle) * (radius + barHeight)
          const hue = (i / bufferLength) * 60 + 340
          ctx.strokeStyle = `hsla(${hue}, 80%, 60%, 0.8)`
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        }
      }
    }

    draw()
  }

  const stopVisualization = () => {
    isVisualizing.value = false
    if (animationId) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
    if (canvasRef.value) {
      const ctx = canvasRef.value.getContext('2d')
      ctx?.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
    }
  }

  const disconnect = () => {
    stopVisualization()
    source?.disconnect()
    analyser?.disconnect()
    audioContext?.close()
    audioContext = null
    analyser = null
    source = null
  }

  onUnmounted(() => {
    disconnect()
  })

  return {
    isVisualizing,
    connect,
    startVisualization,
    stopVisualization,
    disconnect,
  }
}
