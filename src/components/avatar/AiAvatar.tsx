import { useState, useEffect, useRef } from 'react'

type AvatarState = 'idle' | 'speaking'

interface AiAvatarProps {
  state: AvatarState
  className?: string
}

// Avatar video paths
const getAvatarVideos = () => {
  return {
    waiting: '/video/teacher.mp4',
    speaking: '/video/speak.mp4',
  }
}

export function AiAvatar({ state, className = '' }: AiAvatarProps) {
  const videos = getAvatarVideos()
  const [speakingOpacity, setSpeakingOpacity] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const waitingVideoRef = useRef<HTMLVideoElement>(null)
  const speakingVideoRef = useRef<HTMLVideoElement>(null)

  // Handle state transitions with smooth crossfade
  useEffect(() => {
    if (state === 'speaking') {
      setIsTransitioning(true)
      setSpeakingOpacity(1)
      setTimeout(() => setIsTransitioning(false), 600)
    } else {
      setIsTransitioning(true)
      setSpeakingOpacity(0)
      setTimeout(() => setIsTransitioning(false), 600)
    }
  }, [state])

  // Play videos
  useEffect(() => {
    const waitingVideo = waitingVideoRef.current
    const speakingVideo = speakingVideoRef.current

    if (waitingVideo) {
      waitingVideo.loop = true
      waitingVideo.play().catch(() => {})
    }
    if (speakingVideo) {
      speakingVideo.loop = true
      speakingVideo.play().catch(() => {})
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
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          opacity: 1 - speakingOpacity,
          transition: isTransitioning ? 'opacity 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none',
        }}
      />
      {/* Speaking video - overlay */}
      <video
        ref={speakingVideoRef}
        src={videos.speaking}
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{
          opacity: speakingOpacity,
          transition: isTransitioning ? 'opacity 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none',
        }}
      />
    </div>
  )
}
