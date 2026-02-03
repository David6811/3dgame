import { useState, useCallback, useRef, useEffect } from 'react'
import type { Lesson, LessonStep, TeacherLayout } from '@/types/lesson'
import { AiAvatar, DraggableAvatarWindow } from '@/components/avatar'
import { TeacherStepRenderer } from './steps/TeacherStepRenderer'
import { VideoStepRenderer } from './steps/VideoStepRenderer'
import { InteractionStepRenderer } from './steps/InteractionStepRenderer'
import { StrokeGameRenderer } from './steps/StrokeGameRenderer'

type PlayerStatus = 'idle' | 'playing' | 'completed'

interface LessonPlayerProps {
  lesson: Lesson
  onComplete?: () => void
  onExit?: () => void
}

export function LessonPlayer({ lesson, onComplete, onExit }: LessonPlayerProps) {
  const [status, setStatus] = useState<PlayerStatus>('idle')
  const [stepIndex, setStepIndex] = useState(0)
  const [teacherState, setTeacherState] = useState<'idle' | 'speaking'>('idle')
  const [needsSoundClick, setNeedsSoundClick] = useState(false)
  const [teacherMode, setTeacherMode] = useState<'floating' | 'side'>('floating')
  const fullscreenVideoRef = useRef<HTMLVideoElement>(null)

  const currentStep = lesson.steps[stepIndex]
  const isLastStep = stepIndex >= lesson.steps.length - 1

  // 获取当前步骤的讲师布局
  const getTeacherLayout = (step: LessonStep): TeacherLayout => {
    if (step.type === 'teacher') return step.layout
    // interaction step has its own fullscreen video, hide the floating teacher
    if (step.type === 'interaction') return 'hidden'
    return step.teacherLayout
  }

  const teacherLayout = currentStep ? getTeacherLayout(currentStep) : 'hidden'

  // 开始播放 - 用户点击后立即尝试播放视频声音
  const handleStart = useCallback(() => {
    setStatus('playing')
    setStepIndex(0)
    setNeedsSoundClick(false)
    // 延迟让视频元素渲染出来，然后播放有声视频
    setTimeout(() => {
      const video = fullscreenVideoRef.current
      if (video) {
        video.muted = false
        video.currentTime = 0
        video.play().catch(() => setNeedsSoundClick(true))
      }
    }, 50)
  }, [])

  // 进入下一步
  const handleStepComplete = useCallback(() => {
    if (isLastStep) {
      setStatus('completed')
      onComplete?.()
    } else {
      setStepIndex(prev => prev + 1)
    }
    setTeacherState('idle')
  }, [isLastStep, onComplete])

  // 讲师开始说话
  const handleTeacherSpeak = useCallback(() => {
    setTeacherState('speaking')
  }, [])

  // 讲师停止说话
  const handleTeacherStop = useCallback(() => {
    setTeacherState('idle')
  }, [])

  // 全屏视频播放控制
  const playFullscreenVideo = useCallback(() => {
    const video = fullscreenVideoRef.current
    if (video) {
      video.currentTime = 0
      video.muted = false
      video.play()
        .then(() => setNeedsSoundClick(false))
        .catch(() => setNeedsSoundClick(true))
    }
  }, [])

  // 当全屏模式时，播放视频
  useEffect(() => {
    if (teacherLayout === 'fullscreen') {
      // 稍微延迟确保 video 元素已渲染
      const timer = setTimeout(() => {
        playFullscreenVideo()
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [teacherLayout, playFullscreenVideo])

  // 渲染步骤内容
  const renderStepContent = () => {
    if (!currentStep) return null

    switch (currentStep.type) {
      case 'teacher':
        return (
          <TeacherStepRenderer
            step={currentStep}
            onComplete={handleStepComplete}
            onSpeakStart={handleTeacherSpeak}
            onSpeakEnd={handleTeacherStop}
          />
        )
      case 'video':
        return (
          <VideoStepRenderer
            step={currentStep}
            onComplete={handleStepComplete}
          />
        )
      case 'interaction':
        return (
          <InteractionStepRenderer
            step={currentStep}
            character={lesson.character || ''}
            onComplete={handleStepComplete}
            onSpeakStart={handleTeacherSpeak}
            onSpeakEnd={handleTeacherStop}
          />
        )
      case 'animation':
        // TODO: 实现动画步骤
        return (
          <div className="flex-1 flex items-center justify-center text-white">
            动画演示中...
          </div>
        )
      case 'game':
        if (currentStep.gameId === 'stroke' && lesson.character) {
          return (
            <StrokeGameRenderer
              step={currentStep}
              character={lesson.character}
              onComplete={handleStepComplete}
            />
          )
        }
        return (
          <div className="flex-1 flex items-center justify-center text-white">
            游戏加载中...
          </div>
        )
      default:
        return null
    }
  }

  // 渲染讲师组件
  const renderTeacher = () => {
    if (teacherLayout === 'hidden') return null

    if (teacherLayout === 'fullscreen') {
      return (
        <div className="absolute inset-0 z-40 bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700">
          {/* 全屏模式直接播放 speak.mp4 */}
          <video
            ref={fullscreenVideoRef}
            src="/video/speak.mp4"
            className="absolute inset-0 w-full h-full object-contain"
            autoPlay
            muted
            playsInline
            onEnded={handleStepComplete}
          />
          {/* 点击启用声音 */}
          <div
            className="absolute inset-0 flex items-center justify-center cursor-pointer z-20"
            onClick={playFullscreenVideo}
          >
            {needsSoundClick && (
              <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold px-8 py-4 rounded-full text-xl shadow-lg hover:scale-105 transition-transform">
                🔊 点击播放声音
              </div>
            )}
          </div>
        </div>
      )
    }

    // floating 模式 - 可拖动
    if (teacherMode === 'floating') {
      return (
        <DraggableAvatarWindow>
          <div className="h-full flex flex-col">
            <div className="flex-1 relative">
              <AiAvatar state={teacherState} className="w-full h-full" />
              {teacherState === 'speaking' && (
                <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/50 rounded-full px-2 py-1">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-white text-xs">讲解中</span>
                </div>
              )}
            </div>
            {/* 切换到固定模式按钮 */}
            <button
              onClick={() => setTeacherMode('side')}
              className="absolute top-1 right-8 p-1 bg-black/30 rounded text-white/70 hover:bg-black/50 text-xs"
              title="固定到右边"
            >
              📌
            </button>
          </div>
        </DraggableAvatarWindow>
      )
    }

    // side 模式 - 固定在右边
    return (
      <div className="absolute top-16 right-4 bottom-4 w-64 z-30 flex flex-col">
        <div className="flex-1 rounded-2xl overflow-hidden border-2 border-yellow-400/30 bg-black/20 backdrop-blur-sm relative">
          <AiAvatar state={teacherState} className="w-full h-full" />
          {teacherState === 'speaking' && (
            <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/50 rounded-full px-2 py-1">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-white text-xs">讲解中</span>
            </div>
          )}
          {/* 切换到悬浮模式按钮 */}
          <button
            onClick={() => setTeacherMode('floating')}
            className="absolute top-2 right-2 p-1.5 bg-black/30 rounded-full text-white/70 hover:bg-black/50"
            title="悬浮模式"
          >
            ↗️
          </button>
        </div>
      </div>
    )
  }

  // 空闲状态 - 显示开始按钮
  if (status === 'idle') {
    return (
      <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 flex flex-col items-center justify-center relative overflow-hidden">
        {/* 背景星星 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                opacity: Math.random() * 0.5 + 0.3,
              }}
            />
          ))}
        </div>

        {/* 课件封面 */}
        <div className="relative z-10 text-center">
          <div className="text-8xl mb-6">🏰</div>
          <h1 className="text-4xl font-bold text-white mb-4">
            {lesson.title}
          </h1>
          {lesson.character && (
            <div className="w-32 h-32 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg">
              <span className="text-6xl font-bold text-white">{lesson.character}</span>
            </div>
          )}
          <p className="text-white/70 mb-8 max-w-md">
            {lesson.description}
          </p>
          <button
            onClick={handleStart}
            className="px-12 py-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xl font-bold rounded-full shadow-lg hover:scale-105 transition-transform"
          >
            ✨ 开始学习 ✨
          </button>
        </div>

        {/* 返回按钮 */}
        {onExit && (
          <button
            onClick={onExit}
            className="absolute top-4 left-4 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors"
          >
            ← 返回
          </button>
        )}
      </div>
    )
  }

  // 完成状态
  if (status === 'completed') {
    return (
      <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 flex flex-col items-center justify-center relative overflow-hidden">
        {/* 背景星星 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                opacity: Math.random() * 0.5 + 0.3,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 text-center">
          <div className="text-8xl mb-6">🎉</div>
          <h1 className="text-4xl font-bold text-white mb-4">
            太棒了！
          </h1>
          <p className="text-white/70 mb-8">
            你已完成「{lesson.title}」的学习
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => {
                setStatus('idle')
                setStepIndex(0)
              }}
              className="px-8 py-3 bg-white/20 text-white font-bold rounded-full hover:bg-white/30 transition-colors"
            >
              再学一次
            </button>
            {onExit && (
              <button
                onClick={onExit}
                className="px-8 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold rounded-full hover:scale-105 transition-transform"
              >
                返回课件列表
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // 播放状态
  return (
    <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 relative overflow-hidden">
      {/* 背景星星 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              opacity: Math.random() * 0.5 + 0.3,
            }}
          />
        ))}
      </div>

      {/* 主内容区 */}
      <div className="h-full w-full flex flex-col p-4 relative z-10">
        {/* 顶部进度条 */}
        <div className="flex items-center gap-4 mb-4">
          {onExit && (
            <button
              onClick={onExit}
              className="p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition-colors"
            >
              ←
            </button>
          )}
          <div className="flex-1">
            <div className="flex gap-1">
              {lesson.steps.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setStepIndex(i)}
                  className={`flex-1 h-2 rounded-full transition-all hover:scale-y-150 ${
                    i < stepIndex
                      ? 'bg-yellow-400'
                      : i === stepIndex
                      ? 'bg-yellow-400/50'
                      : 'bg-white/20 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>
          <span className="text-white/60 text-sm">
            {stepIndex + 1} / {lesson.steps.length}
          </span>
        </div>

        {/* 步骤内容 */}
        <div className={`flex-1 relative flex flex-col ${teacherMode === 'side' && teacherLayout !== 'fullscreen' && teacherLayout !== 'hidden' ? 'mr-68' : ''}`}>
          {renderStepContent()}
        </div>
      </div>

      {/* 讲师 */}
      {renderTeacher()}
    </div>
  )
}
