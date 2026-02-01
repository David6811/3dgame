import { useState, useRef, useEffect } from 'react'
import { StrokeGame, ArcheryGame } from '@/components/game'
import { useCharacters } from '@/hooks'
import { storageService } from '@/services'

export function HomePage() {
  const { characters, loading: charactersLoading } = useCharacters()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showStrokeGame, setShowStrokeGame] = useState(false)
  const [showArcheryGame, setShowArcheryGame] = useState(false)
  const [arrowCount, setArrowCount] = useState(10)
  const [coins, setCoins] = useState(120)
  const containerRef = useRef<HTMLDivElement>(null)
  const touchStartY = useRef(0)
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])
  const lastScrollTime = useRef(0)
  const scrollCooldown = 1200

  const currentCharacter = characters[currentIndex]

  // 切换视频时播放当前视频
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (video) {
        if (index === currentIndex) {
          video.currentTime = 0
          video.play()
        } else {
          video.pause()
        }
      }
    })
  }, [currentIndex])

  const canNavigate = () => {
    const now = Date.now()
    if (now - lastScrollTime.current < scrollCooldown) {
      return false
    }
    lastScrollTime.current = now
    return true
  }

  const goToNext = () => {
    if (showStrokeGame) return
    if (currentIndex >= characters.length - 1) return
    if (!canNavigate()) return
    setCurrentIndex(prev => prev + 1)
  }

  const goToPrev = () => {
    if (showStrokeGame) return
    if (currentIndex <= 0) return
    if (!canNavigate()) return
    setCurrentIndex(prev => prev - 1)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchEndY = e.changedTouches[0].clientY
    const diff = touchStartY.current - touchEndY

    if (Math.abs(diff) > 80) {
      if (diff > 0) {
        goToNext()
      } else {
        goToPrev()
      }
    }
  }

  // 使用原生事件监听器处理滚轮，避免 passive 警告
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (e.deltaY > 0) {
        goToNext()
      } else if (e.deltaY < 0) {
        goToPrev()
      }
    }

    container.addEventListener('wheel', handleWheel, { passive: false })
    return () => container.removeEventListener('wheel', handleWheel)
  }, [currentIndex, characters.length, showStrokeGame])

  const handleVideoClick = () => {
    const video = videoRefs.current[currentIndex]
    if (video) {
      if (video.paused) {
        video.play()
      } else {
        video.pause()
      }
    }
  }

  const handleVideoEnded = (index: number) => {
    // 视频播放完毕，显示笔画游戏
    if (index === currentIndex) {
      setShowStrokeGame(true)
    }
  }

  const handleGameComplete = () => {
    setShowStrokeGame(false)
    setArrowCount(prev => prev + 1)
    // TODO: 进入射箭游戏
  }

  const handleGameClose = () => {
    setShowStrokeGame(false)
  }

  const handleArcheryClick = () => {
    if (arrowCount > 0) {
      setShowArcheryGame(true)
    }
  }

  const handleArcheryComplete = (earnedCoins: number) => {
    setCoins(prev => prev + earnedCoins)
    setArrowCount(0)
    setShowArcheryGame(false)
  }

  const handleArcheryClose = () => {
    setShowArcheryGame(false)
  }

  if (charactersLoading) {
    return (
      <div className="h-full w-full bg-black flex items-center justify-center">
        <div className="text-white text-xl">
          <ruby>加载<rp>(</rp><rt>jiā zài</rt><rp>)</rp></ruby>
          <ruby>中<rp>(</rp><rt>zhōng</rt><rp>)</rp></ruby>...
        </div>
      </div>
    )
  }

  if (characters.length === 0) {
    return (
      <div className="h-full w-full bg-black flex items-center justify-center">
        <div className="text-white text-xl">
          <ruby>暂无<rp>(</rp><rt>zàn wú</rt><rp>)</rp></ruby>
          <ruby>内容<rp>(</rp><rt>nèi róng</rt><rp>)</rp></ruby>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="h-screen w-screen relative overflow-hidden bg-black"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 视频容器 */}
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out"
        style={{ transform: `translateY(-${currentIndex * 100}vh)` }}
      >
        {characters.map((char, index) => (
          <div key={char.id} className="h-screen w-screen relative">
            <video
              ref={el => { videoRefs.current[index] = el }}
              className="absolute inset-0 w-full h-full object-contain"
              src={char.video_url ? storageService.getPublicUrl(char.video_url) : ''}
              playsInline
              onClick={handleVideoClick}
              onEnded={() => handleVideoEnded(index)}
            />
          </div>
        ))}
      </div>

      {/* 顶部渐变遮罩 */}
      <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none z-10" />

      {/* 底部渐变遮罩 */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-10" />

      {/* 顶部 Header */}
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏰</span>
          <h1 className="text-xl font-bold text-white drop-shadow-lg">
            汉字城堡
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {/* 射箭机会 */}
          {arrowCount > 0 && (
            <button
              onClick={handleArcheryClick}
              className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1 animate-pulse"
            >
              <span>🏹</span>
              <span className="text-white font-bold text-sm">{arrowCount}</span>
            </button>
          )}
          {/* 金币 */}
          <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1">
            <span>🪙</span>
            <span className="text-white font-bold text-sm">{coins}</span>
          </div>
        </div>
      </header>

      {/* 右侧互动按钮 */}
      <div className="absolute right-4 bottom-32 z-20 flex flex-col items-center gap-6">
        <button className="flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <span className="text-2xl">❤️</span>
          </div>
          <span className="text-white text-xs mt-1">喜欢</span>
        </button>

        <button className="flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <span className="text-2xl">📖</span>
          </div>
          <span className="text-white text-xs mt-1">学习</span>
        </button>

        <button className="flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <span className="text-2xl">↗️</span>
          </div>
          <span className="text-white text-xs mt-1">分享</span>
        </button>
      </div>

      {/* 底部信息 */}
      {currentCharacter && (
        <div className="absolute bottom-8 left-4 right-20 z-20">
          <h2 className="text-white text-2xl font-bold drop-shadow-lg">
            {currentCharacter.hanzi}
          </h2>
          <p className="text-white/90 text-sm mt-1 drop-shadow">
            {currentCharacter.pinyin} · {currentCharacter.meaning}
          </p>
          <p className="text-white/70 text-xs mt-2 drop-shadow">
            #汉字学习 #{currentCharacter.hanzi}
          </p>
        </div>
      )}

      {/* 笔画游戏 */}
      {showStrokeGame && currentCharacter && (
        <StrokeGame
          hanzi={currentCharacter.hanzi}
          onComplete={handleGameComplete}
          onClose={handleGameClose}
        />
      )}

      {/* 射箭游戏 */}
      {showArcheryGame && (
        <ArcheryGame
          arrowCount={arrowCount}
          onComplete={handleArcheryComplete}
          onClose={handleArcheryClose}
        />
      )}
    </div>
  )
}
