import { useState, useRef } from 'react'
import { useCharacters } from '@/hooks'
import { AiAvatar, DraggableAvatarWindow } from '@/components/avatar'

type LayoutMode = 'fixed' | 'floating'

export function TeachPage() {
  const { characters, loading } = useCharacters()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [avatarState, setAvatarState] = useState<'idle' | 'speaking'>('idle')
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('fixed')
  const [isPlaying, setIsPlaying] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const currentCharacter = characters[currentIndex]

  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1)
    }
  }

  const goToNext = () => {
    if (currentIndex < characters.length - 1) {
      setCurrentIndex(prev => prev + 1)
    }
  }

  const toggleLayoutMode = () => {
    setLayoutMode(prev => prev === 'fixed' ? 'floating' : 'fixed')
  }

  const handlePlayVideo = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleVideoEnded = () => {
    setIsPlaying(false)
    setAvatarState('idle')
  }

  const handleVideoPlay = () => {
    setIsPlaying(true)
    setAvatarState('speaking')
  }

  const handleVideoPause = () => {
    setIsPlaying(false)
    setAvatarState('idle')
  }

  if (loading) {
    return (
      <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 flex items-center justify-center">
        <div className="text-center">
          <span className="text-6xl animate-bounce">🏰</span>
          <div className="text-white text-xl mt-4">
            <ruby>魔法加载中<rp>(</rp><rt>mó fǎ jiā zài zhōng</rt><rp>)</rp></ruby>...
          </div>
        </div>
      </div>
    )
  }

  if (characters.length === 0) {
    return (
      <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 flex items-center justify-center">
        <div className="text-center">
          <span className="text-6xl">🏰</span>
          <div className="text-white text-xl mt-4">
            <ruby>暂无<rp>(</rp><rt>zàn wú</rt><rp>)</rp></ruby>
            <ruby>内容<rp>(</rp><rt>nèi róng</rt><rp>)</rp></ruby>
          </div>
        </div>
      </div>
    )
  }

  // AI 主播内容（两种模式共用）
  const avatarContent = (
    <div className="h-full flex flex-col">
      {/* 视频区域 */}
      <div className="flex-1 relative">
        <AiAvatar state={avatarState} className="w-full h-full" />

        {/* 状态指示器 */}
        {avatarState === 'speaking' && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/50 rounded-full px-2 py-1">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-white text-xs">讲解中</span>
          </div>
        )}
      </div>

      {/* 控制按钮 */}
      <div className="p-2 bg-gradient-to-t from-purple-900/80 to-transparent">
        <button
          onClick={() => setAvatarState(avatarState === 'idle' ? 'speaking' : 'idle')}
          className={`w-full py-2 rounded-full text-white text-sm font-bold transition-all ${
            avatarState === 'speaking'
              ? 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600'
              : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600'
          }`}
        >
          {avatarState === 'speaking' ? '⏹ 停止' : '▶ 讲解'}
        </button>
      </div>
    </div>
  )

  // 视频播放区组件
  const videoPlayer = (
    <div className="flex-1 rounded-2xl overflow-hidden relative border-4 border-yellow-400/30 shadow-2xl shadow-purple-500/20">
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
        src="/video/ri.mp4"
        className="absolute inset-0 w-full h-full object-contain bg-gradient-to-br from-indigo-950 to-purple-950"
        onEnded={handleVideoEnded}
        onPlay={handleVideoPlay}
        onPause={handleVideoPause}
        playsInline
      />

      {/* 播放按钮覆盖层 */}
      {!isPlaying && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer transition-all hover:bg-black/30"
          onClick={handlePlayVideo}
        >
          <div className="w-28 h-28 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/50 hover:scale-110 transition-transform">
            <span className="text-5xl ml-2 text-white">▶</span>
          </div>
          <div className="absolute bottom-8 text-white text-lg font-bold">
            ✨ 点击开始魔法课堂 ✨
          </div>
        </div>
      )}

      {/* 底部信息栏 */}
      {currentCharacter && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent p-4">
          <div className="flex items-end justify-between">
            <div className="flex items-center gap-4">
              {/* 汉字卡片 */}
              <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg">
                <span className="text-4xl font-bold text-white drop-shadow-lg">
                  {currentCharacter.hanzi}
                </span>
              </div>
              <div>
                <div className="text-2xl text-white font-bold">
                  {currentCharacter.pinyin}
                </div>
                <div className="text-lg text-white/80">
                  {currentCharacter.meaning}
                </div>
              </div>
            </div>

            {/* 导航按钮 */}
            <div className="flex gap-2">
              <button
                onClick={goToPrev}
                disabled={currentIndex === 0}
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-full text-white font-bold transition-all"
              >
                ← 上一个
              </button>
              <div className="px-3 py-2 bg-white/20 rounded-full text-white font-bold">
                {currentIndex + 1} / {characters.length}
              </div>
              <button
                onClick={goToNext}
                disabled={currentIndex === characters.length - 1}
                className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-full text-white font-bold transition-all"
              >
                下一个 →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  // 固定布局模式
  if (layoutMode === 'fixed') {
    return (
      <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 flex relative overflow-hidden">
        {/* 背景装饰 - 星星 */}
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

        {/* 左侧讲解区 */}
        <div className="flex-1 flex flex-col p-4 relative z-10">
          {/* 顶部标题栏 */}
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-white text-2xl font-bold flex items-center gap-2 drop-shadow-lg">
              <span className="text-3xl">🏰</span>
              <span className="bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                汉字魔法城堡
              </span>
            </h1>
          </div>

          {/* 视频播放区 */}
          {videoPlayer}
        </div>

        {/* 右侧区域 */}
        <div className="w-72 flex flex-col p-4 gap-3 relative z-10">
          {/* AI 主播区 */}
          <div className="flex-1 rounded-2xl overflow-hidden border-2 border-yellow-400/50 shadow-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.4) 0%, rgba(236, 72, 153, 0.4) 100%)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <div className="p-2 flex items-center justify-between bg-gradient-to-r from-yellow-400/80 to-orange-400/80">
              <h2 className="text-white font-bold flex items-center gap-1 text-sm drop-shadow">
                <span>✨</span>
                魔法老师
                <span>✨</span>
              </h2>
              {/* 切换按钮 */}
              <button
                onClick={toggleLayoutMode}
                className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
                title="切换为浮动模式"
              >
                <span className="text-sm">📌</span>
              </button>
            </div>
            <div className="flex-1 h-[calc(100%-40px)]">
              {avatarContent}
            </div>
          </div>

          {/* 字词信息区 */}
          <div className="rounded-2xl p-3 border-2 border-yellow-400/30"
            style={{
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(236, 72, 153, 0.3) 100%)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <h2 className="text-white font-bold mb-2 flex items-center gap-2 text-sm">
              <span>📜</span>
              魔法卷轴
            </h2>
            {currentCharacter && (
              <div className="text-white/90 text-sm space-y-1.5">
                <div className="flex justify-between items-center bg-white/10 rounded-lg px-2 py-1">
                  <span className="text-yellow-300">笔画数</span>
                  <span className="font-bold">{currentCharacter.stroke_count ?? '-'}</span>
                </div>
                <div className="flex justify-between items-center bg-white/10 rounded-lg px-2 py-1">
                  <span className="text-yellow-300">拼音</span>
                  <span className="font-bold">{currentCharacter.pinyin}</span>
                </div>
                <div className="flex justify-between items-center bg-white/10 rounded-lg px-2 py-1">
                  <span className="text-yellow-300">释义</span>
                  <span className="font-bold">{currentCharacter.meaning}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // 浮动布局模式
  return (
    <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 relative overflow-hidden">
      {/* 背景装饰 - 星星 */}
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

      {/* 主讲解区 - 全屏 */}
      <div className="h-full w-full flex flex-col p-4 relative z-10">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-white text-2xl font-bold flex items-center gap-2 drop-shadow-lg">
            <span className="text-3xl">🏰</span>
            <span className="bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
              汉字魔法城堡
            </span>
          </h1>

          {/* 字词信息 + 切换按钮 */}
          <div className="flex items-center gap-3">
            {currentCharacter && (
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 border border-yellow-400/30">
                <span className="text-yellow-300 font-bold">{currentCharacter.hanzi}</span>
                <span className="text-white/60">|</span>
                <span className="text-white/80">{currentCharacter.pinyin}</span>
                <span className="text-white/60">|</span>
                <span className="text-white/80">{currentCharacter.meaning}</span>
              </div>
            )}
            {/* 切换按钮 */}
            <button
              onClick={toggleLayoutMode}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-yellow-400/30 transition-colors"
              title="切换为固定模式"
            >
              <span className="text-lg">🔓</span>
            </button>
          </div>
        </div>

        {/* 视频播放区 */}
        {videoPlayer}
      </div>

      {/* 可拖动的 AI 主播窗口 */}
      <DraggableAvatarWindow>
        {avatarContent}
      </DraggableAvatarWindow>
    </div>
  )
}
