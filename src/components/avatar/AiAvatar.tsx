import { useState, useEffect, useRef } from 'react'

type AvatarState = 'idle' | 'speaking'

interface AiAvatarProps {
  state: AvatarState
  className?: string
  /** 视频填充模式：cover 裁剪填满，contain 完整显示 */
  objectFit?: 'cover' | 'contain'
}

// Avatar video paths
const getAvatarVideos = () => {
  return {
    waiting: '/video/teacher.mp4',
    speaking: '/video/speak.mp4',
  }
}

export function AiAvatar({ state, className = '', objectFit = 'cover' }: AiAvatarProps) {
  const videos = getAvatarVideos()
  const objectFitClass = objectFit === 'contain' ? 'object-contain' : 'object-cover'
  const bgClass = objectFit === 'contain' ? 'bg-gradient-to-br from-indigo-950 to-purple-950' : ''
  const [speakingOpacity, setSpeakingOpacity] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [needsInteraction, setNeedsInteraction] = useState(false)

  const waitingVideoRef = useRef<HTMLVideoElement>(null)
  const speakingVideoRef = useRef<HTMLVideoElement>(null)

  // 播放 speaking 视频
  const playSpeakingVideo = () => {
    const speakingVideo = speakingVideoRef.current
    if (speakingVideo) {
      speakingVideo.loop = true
      speakingVideo.currentTime = 0
      speakingVideo.muted = false
      speakingVideo.play()
        .then(() => setNeedsInteraction(false))
        .catch(() => setNeedsInteraction(true))
    }
  }

  // Handle state transitions with smooth crossfade
  useEffect(() => {
    const speakingVideo = speakingVideoRef.current

    if (state === 'speaking') {
      setIsTransitioning(true)
      setSpeakingOpacity(1)
      playSpeakingVideo()
      setTimeout(() => setIsTransitioning(false), 600)
    } else {
      setIsTransitioning(true)
      setSpeakingOpacity(0)
      setNeedsInteraction(false)
      if (speakingVideo) {
        speakingVideo.muted = true
      }
      setTimeout(() => setIsTransitioning(false), 600)
    }
  }, [state])

  // Play waiting video on mount (speaking video will play when needed)
  useEffect(() => {
    const waitingVideo = waitingVideoRef.current

    if (waitingVideo) {
      waitingVideo.loop = true
      waitingVideo.muted = true
      waitingVideo.play().catch(() => {})
    }
  }, [])

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Waiting video - base layer */}
      <video
        ref={waitingVideoRef}
        src={videos.waiting}
        loop
        muted
        playsInline
        className={`absolute inset-0 w-full h-full ${objectFitClass} ${bgClass}`}
        style={{
          opacity: 1 - speakingOpacity,
          transition: isTransitioning ? 'opacity 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none',
        }}
      />
      {/* Speaking video - overlay */}
      <video
        ref={speakingVideoRef}
        src={videos.speaking}
        playsInline
        className={`absolute inset-0 w-full h-full ${objectFitClass} ${bgClass}`}
        style={{
          opacity: speakingOpacity,
          transition: isTransitioning ? 'opacity 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none',
        }}
      />
      {/* 需要用户点击才能播放声音 */}
      {needsInteraction && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/50 cursor-pointer z-20"
          onClick={playSpeakingVideo}
        >
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold px-8 py-4 rounded-full text-xl shadow-lg hover:scale-105 transition-transform">
            🔊 点击播放声音
          </div>
        </div>
      )}
    </div>
  )
}
