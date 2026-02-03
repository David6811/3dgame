import { useRef, useState, useEffect } from 'react'
import type { VideoStep } from '@/types/lesson'

interface VideoStepRendererProps {
  step: VideoStep
  onComplete: () => void
}

export function VideoStepRenderer({ step, onComplete }: VideoStepRendererProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const hasStarted = useRef(false)

  // 自动播放
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true

    const timer = setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.muted = false
        videoRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(() => {})
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [])

  const handleVideoEnd = () => {
    setIsPlaying(false)
    if (step.autoAdvance) {
      setTimeout(onComplete, 500)
    }
  }

  const handleVideoClick = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.muted = false
        videoRef.current.play()
        setIsPlaying(true)
      } else {
        videoRef.current.pause()
        setIsPlaying(false)
      }
    }
  }

  return (
    <div className="flex-1 rounded-2xl overflow-hidden relative border-4 border-yellow-400/30 shadow-2xl">
      {/* 魔法边框装饰 */}
      <div className="absolute inset-0 pointer-events-none z-10">
        <div className="absolute top-0 left-0 w-8 h-8 border-l-4 border-t-4 border-yellow-400 rounded-tl-xl" />
        <div className="absolute top-0 right-0 w-8 h-8 border-r-4 border-t-4 border-yellow-400 rounded-tr-xl" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-l-4 border-b-4 border-yellow-400 rounded-bl-xl" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-r-4 border-b-4 border-yellow-400 rounded-br-xl" />
      </div>

      {/* 视频 */}
      <video
        ref={videoRef}
        src={step.url}
        className="absolute inset-0 w-full h-full object-contain bg-gradient-to-br from-indigo-950 to-purple-950"
        onClick={handleVideoClick}
        onEnded={handleVideoEnd}
        playsInline
      />

      {/* 视频结束后的继续按钮 */}
      {!isPlaying && !step.autoAdvance && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <button
            onClick={onComplete}
            className="px-8 py-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xl font-bold rounded-full hover:scale-105 transition-transform"
          >
            继续学习 →
          </button>
        </div>
      )}

      {/* 播放状态指示 */}
      {isPlaying && (
        <div className="absolute top-4 right-4 bg-black/50 rounded-full px-3 py-1 flex items-center gap-2">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          <span className="text-white text-sm">播放中</span>
        </div>
      )}
    </div>
  )
}
