import { useEffect, useState, useRef, useCallback } from 'react'
import type { TeacherStep } from '@/types/lesson'

interface TeacherStepRendererProps {
  step: TeacherStep
  onComplete: () => void
  onSpeakStart: () => void
  onSpeakEnd: () => void
}

export function TeacherStepRenderer({
  step,
  onComplete,
  onSpeakStart,
  onSpeakEnd,
}: TeacherStepRendererProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [showSubtitle, setShowSubtitle] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hasStarted = useRef(false)

  // 视频结束处理
  const handleVideoEnd = useCallback(() => {
    setIsPlaying(false)
    setShowSubtitle(false)
    onSpeakEnd()

    if (step.autoAdvance) {
      setTimeout(onComplete, 500)
    }
  }, [step.autoAdvance, onComplete, onSpeakEnd])

  // 自动开始播放
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true

    // 非全屏模式下，立即尝试播放有声视频
    if (step.layout !== 'fullscreen' && videoRef.current) {
      const video = videoRef.current
      video.muted = false
      video.play().catch(() => {
        // 如果失败，静音播放
        video.muted = true
        video.play().catch(() => {})
      })
    }

    const timer = setTimeout(() => {
      setIsPlaying(true)
      setShowSubtitle(true)
      onSpeakStart()

      if (step.layout === 'fullscreen') {
        // 全屏模式下，用模拟时间
        const duration = step.script.length * 150
        setTimeout(() => {
          handleVideoEnd()
        }, duration)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [step.layout, step.script.length, onSpeakStart, handleVideoEnd])

  // 全屏模式时，显示在视频上方的字幕
  if (step.layout === 'fullscreen') {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-32 z-50">
        {/* 字幕 */}
        {showSubtitle && (
          <div className="bg-black/60 backdrop-blur-sm rounded-2xl px-8 py-4 max-w-2xl mx-4">
            <p className="text-white text-2xl text-center leading-relaxed">
              {step.script}
            </p>
          </div>
        )}

        {/* 手动继续按钮（非自动模式） */}
        {!step.autoAdvance && !isPlaying && (
          <button
            onClick={onComplete}
            className="mt-6 px-8 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold rounded-full"
          >
            继续 →
          </button>
        )}
      </div>
    )
  }

  // 非全屏模式，主区域显示视频
  return (
    <div className="flex-1 flex flex-col relative">
      {/* 视频播放区 */}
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
          src="/video/ri2.mp4"
          className="absolute inset-0 w-full h-full object-contain bg-gradient-to-br from-indigo-950 to-purple-950"
          autoPlay
          playsInline
          onEnded={handleVideoEnd}
        />

        {/* 字幕覆盖层 */}
        {showSubtitle && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
            <div className="bg-black/40 backdrop-blur-sm rounded-xl px-6 py-4 max-w-2xl mx-auto">
              <p className="text-white text-xl text-center leading-relaxed">
                {step.script}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 手动继续按钮 */}
      {!step.autoAdvance && !isPlaying && (
        <button
          onClick={onComplete}
          className="mt-4 px-8 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold rounded-full self-center"
        >
          继续 →
        </button>
      )}
    </div>
  )
}
