import { useState, useRef, useEffect, useCallback } from 'react'

type ArcheryGameProps = {
  arrowCount: number
  onComplete: (coins: number) => void
  onClose: () => void
}

type Arrow = {
  id: number
  x: number
  y: number
  targetX: number
  targetY: number
  flying: boolean
  score: number
  result: 'hit' | 'short' | 'far'
  showScore: boolean
}

type Phase = 'idle' | 'aiming' | 'ready' | 'pulling'

export function ArcheryGame({ arrowCount, onComplete, onClose }: ArcheryGameProps) {
  const [arrows, setArrows] = useState<Arrow[]>([])
  const [remainingArrows, setRemainingArrows] = useState(arrowCount)
  const [totalCoins, setTotalCoins] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [aimAngle, setAimAngle] = useState(-Math.PI / 2) // 默认向上
  const [pullDistance, setPullDistance] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [targetHit, setTargetHit] = useState(false)
  const [targetExploding, setTargetExploding] = useState(false)
  const [targetPos, setTargetPos] = useState({ x: 50, y: 70 }) // x百分比, y是从50%往下的像素
  const containerRef = useRef<HTMLDivElement>(null)
  const bowRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  // 靶子大小
  const targetSize = 3 // vw

  // 计算弓的位置
  useEffect(() => {
    const updateBowPosition = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        bowRef.current = {
          x: rect.width / 2,
          y: rect.height * 0.85
        }
      }
    }
    updateBowPosition()
    window.addEventListener('resize', updateBowPosition)
    return () => window.removeEventListener('resize', updateBowPosition)
  }, [])

  const getPosition = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    }
  }

  const handleStart = () => {
    if (remainingArrows <= 0) return

    if (phase === 'idle') {
      // 第一阶段：开始瞄准，保持默认向上方向
      setPhase('aiming')
    } else if (phase === 'ready') {
      // 第二阶段：开始拉弓
      setPhase('pulling')
      setPullDistance(0)
    }
  }

  const updateAimAngle = (pos: { x: number; y: number }) => {
    const bow = bowRef.current
    const dx = pos.x - bow.x
    const dy = pos.y - bow.y
    let angle = Math.atan2(dy, dx)
    // 限制角度只能朝上射击（-π 到 0 之间）
    if (angle > 0) {
      angle = angle < Math.PI / 2 ? 0 : -Math.PI
    }
    setAimAngle(angle)
  }

  const updatePullDistance = (pos: { x: number; y: number }) => {
    const bow = bowRef.current
    const dx = pos.x - bow.x
    const dy = pos.y - bow.y
    // 计算沿瞄准反方向的拉动距离（向后拉）
    // 拉弓方向应该是 aimAngle + π（箭头反方向）
    const backAngle = aimAngle + Math.PI
    // 投影到拉弓方向
    const pullAmount = dx * Math.cos(backAngle) + dy * Math.sin(backAngle)
    if (pullAmount > 0) {
      const distance = Math.min(pullAmount, 150)
      setPullDistance(distance)
    } else {
      setPullDistance(0)
    }
  }

  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (phase === 'idle') return
    e.preventDefault()
    const pos = getPosition(e)

    if (phase === 'aiming') {
      updateAimAngle(pos)
    } else if (phase === 'pulling') {
      updatePullDistance(pos)
    }
  }

  const handleEnd = () => {
    if (phase === 'aiming') {
      // 瞄准阶段松开，锁定方向，进入等待拉弓状态
      setPhase('ready')
      return
    }

    if (phase !== 'pulling' || pullDistance < 30) {
      if (phase === 'pulling') {
        // 拉弓力度不够，回到等待拉弓状态
        setPhase('ready')
      }
      setPullDistance(0)
      return
    }

    // 发射箭矢
    const bow = bowRef.current
    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()

    // 计算箭的目标位置（基于拉弓角度和力度）
    const power = pullDistance * 3
    const targetPosX = bow.x + Math.cos(aimAngle) * power
    const targetPosY = bow.y + Math.sin(aimAngle) * power

    // 计算射击结果
    const targetCenterX = rect.width * (targetPos.x / 100)
    const targetCenterY = rect.height * 0.5 + targetPos.y
    const targetRadiusPx = rect.width * (targetSize / 100) * 3 // 放大命中范围
    const hitDistance = Math.hypot(targetPosX - targetCenterX, targetPosY - targetCenterY)
    const bowToTarget = Math.hypot(targetCenterX - bow.x, targetCenterY - bow.y)
    const bowToArrow = Math.hypot(targetPosX - bow.x, targetPosY - bow.y)

    let score = 0
    let resultType: 'hit' | 'short' | 'far' = 'short'

    // 必须碰到靶子才算射中
    if (hitDistance < targetRadiusPx) {
      score = 10
      resultType = 'hit'
    } else if (bowToArrow < bowToTarget * 0.8) {
      resultType = 'short'
    } else {
      resultType = 'far'
    }

    const newArrow: Arrow = {
      id: Date.now(),
      x: bow.x,
      y: bow.y,
      targetX: targetPosX,
      targetY: targetPosY,
      flying: true,
      score,
      result: resultType,
      showScore: true
    }

    setArrows(prev => [...prev, newArrow])
    setRemainingArrows(prev => prev - 1)
    setTotalCoins(prev => prev + score)
    setPhase('idle')
    setPullDistance(0)

    // 箭飞行动画结束
    setTimeout(() => {
      setArrows(prev => prev.map(a =>
        a.id === newArrow.id ? { ...a, flying: false } : a
      ))
      // 如果射中，触发爆炸
      if (resultType === 'hit' && !targetHit) {
        setTargetExploding(true)
        setTimeout(() => {
          setTargetHit(true)
          setTargetExploding(false)
          // 1秒后靶子在随机位置重新出现
          setTimeout(() => {
            setTargetPos({
              x: 20 + Math.random() * 60, // 20% - 80%
              y: 40 + Math.random() * 60  // 40px - 100px from center
            })
            setTargetHit(false)
          }, 1000)
        }, 500)
      }
      // 2秒后隐藏分数提示并移除箭
      setTimeout(() => {
        setArrows(prev => prev.filter(a => a.id !== newArrow.id))
      }, 2000)
    }, 500)
  }

  // 检查游戏结束
  useEffect(() => {
    if (remainingArrows === 0 && arrows.length > 0 && arrows.every(a => !a.flying)) {
      setTimeout(() => setShowResult(true), 800)
    }
  }, [remainingArrows, arrows])

  const handleComplete = useCallback(() => {
    onComplete(totalCoins)
  }, [onComplete, totalCoins])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 touch-none select-none"
      onMouseDown={handleStart}
      onMouseMove={handleMove}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={handleStart}
      onTouchMove={handleMove}
      onTouchEnd={handleEnd}
    >
      <style>{`
        @keyframes breathe {
          0%, 100% { transform: translate(-50%, -50%) scale(1); }
          50% { transform: translate(-50%, -50%) scale(1.1); }
        }
        @keyframes explode {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
          50% { transform: translate(-50%, -50%) scale(2); opacity: 0.8; }
          100% { transform: translate(-50%, -50%) scale(3); opacity: 0; }
        }
        ruby {
          letter-spacing: 0.3em;
          margin: 0 0.1em;
        }
        rt {
          font-size: 0.6em;
          letter-spacing: 0.1em;
        }
      `}</style>
      {/* 背景图 */}
      <img
        src="/images/target.jpg"
        alt="射箭场"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* 顶部UI */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-sm rounded-full px-4 py-2">
          <span className="text-2xl">🏹</span>
          <span className="text-white font-bold">{remainingArrows}</span>
        </div>
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-sm rounded-full px-4 py-2">
          <span className="text-2xl">🪙</span>
          <span className="text-white font-bold">{totalCoins}</span>
        </div>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white text-xl"
        >
          ✕
        </button>
      </div>

      {/* 靶子 */}
      {!targetHit && (
        <div
          className="absolute"
          style={{
            left: `${targetPos.x}%`,
            top: `calc(50% + ${targetPos.y}px)`,
            transform: 'translate(-50%, -50%)',
            width: `${targetSize * 2}vw`,
            height: `${targetSize * 2}vw`,
            animation: targetExploding
              ? 'explode 0.5s ease-out forwards'
              : 'breathe 2s ease-in-out infinite',
          }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg">
            {/* 三环靶子 - 半透明 */}
            <circle cx="50" cy="50" r="48" fill="rgba(255,255,255,0.7)" stroke="rgba(50,50,50,0.5)" strokeWidth="2" />
            <circle cx="50" cy="50" r="30" fill="rgba(78,205,196,0.7)" />
            <circle cx="50" cy="50" r="12" fill="rgba(255,107,107,0.7)" />
          </svg>
          {/* 爆炸光效 */}
          {targetExploding && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full h-full bg-yellow-400 rounded-full animate-ping opacity-75" />
            </div>
          )}
        </div>
      )}

      {/* 弓 */}
      <div
        className="absolute"
        style={{
          left: '50%',
          top: '85%',
          transform: 'translate(-50%, -50%)',
        }}
      >
        <svg
          width="160"
          height="160"
          viewBox="-80 -80 160 160"
          className="drop-shadow-lg"
          style={{
            transform: `rotate(${aimAngle}rad)`,
          }}
        >
          {/* 弓身 - 加粗，弧形向右凸 */}
          <path
            d="M -40 -40 Q -20 0 -40 40"
            fill="none"
            stroke="#8B4513"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* 弓身装饰 */}
          <path
            d="M -40 -40 Q -20 0 -40 40"
            fill="none"
            stroke="#A0522D"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* 弓弦 - 加粗 */}
          <line
            x1="-40"
            y1="-40"
            x2={phase === 'pulling' ? -40 - pullDistance * 0.4 : -40}
            y2="0"
            stroke="#654321"
            strokeWidth="4"
          />
          <line
            x1={phase === 'pulling' ? -40 - pullDistance * 0.4 : -40}
            y1="0"
            x2="-40"
            y2="40"
            stroke="#654321"
            strokeWidth="4"
          />
          {/* 待发射的箭 - 指向右边 */}
          {(phase === 'aiming' || phase === 'ready' || phase === 'pulling') && remainingArrows > 0 && (
            <g transform={`translate(${phase === 'pulling' ? -40 - pullDistance * 0.4 : -40}, 0)`}>
              <line x1="0" y1="0" x2="60" y2="0" stroke="#8B4513" strokeWidth="6" />
              <polygon points="60,0 48,-6 48,6" fill="#4A4A4A" />
              <line x1="-5" y1="-5" x2="-15" y2="-10" stroke="#CD853F" strokeWidth="4" />
              <line x1="-5" y1="5" x2="-15" y2="10" stroke="#CD853F" strokeWidth="4" />
              <line x1="-5" y1="0" x2="-15" y2="0" stroke="#CD853F" strokeWidth="4" />
            </g>
          )}
        </svg>
      </div>

      {/* 飞行的箭 - 加粗 */}
      {arrows.map(arrow => (
        <div
          key={arrow.id}
          className={`absolute transition-all ${arrow.flying ? 'duration-500' : ''}`}
          style={{
            left: arrow.flying ? arrow.x : arrow.targetX,
            top: arrow.flying ? arrow.y : arrow.targetY,
            transform: `translate(-50%, -50%) rotate(${Math.atan2(arrow.targetY - arrow.y, arrow.targetX - arrow.x)}rad)`,
          }}
        >
          <svg width="60" height="20" viewBox="0 0 60 20">
            <line x1="0" y1="10" x2="45" y2="10" stroke="#8B4513" strokeWidth="6" />
            <polygon points="45,10 58,4 58,16" fill="#4A4A4A" />
            <line x1="0" y1="5" x2="-8" y2="0" stroke="#CD853F" strokeWidth="4" />
            <line x1="0" y1="15" x2="-8" y2="20" stroke="#CD853F" strokeWidth="4" />
            <line x1="0" y1="10" x2="-8" y2="10" stroke="#CD853F" strokeWidth="4" />
          </svg>
          {/* 结果提示 */}
          {!arrow.flying && arrow.showScore && (
            <div className={`absolute -top-10 left-1/2 -translate-x-1/2 font-bold text-2xl animate-bounce whitespace-nowrap ${
              arrow.result === 'hit' ? 'text-yellow-400' : 'text-white/80'
            }`}>
              {arrow.result === 'hit' && `+${arrow.score}`}
              {arrow.result === 'short' && <ruby>近了<rp>(</rp><rt>jìn le</rt><rp>)</rp></ruby>}
              {arrow.result === 'far' && <ruby>远了<rp>(</rp><rt>yuǎn le</rt><rp>)</rp></ruby>}
            </div>
          )}
        </div>
      ))}

      {/* 瞄准线 */}
      {(phase === 'aiming' || phase === 'ready' || phase === 'pulling') && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <line
            x1={bowRef.current.x}
            y1={bowRef.current.y}
            x2={bowRef.current.x + Math.cos(aimAngle) * 300}
            y2={bowRef.current.y + Math.sin(aimAngle) * 300}
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="3"
            strokeDasharray="12,8"
          />
        </svg>
      )}

      {/* 提示 */}
      {remainingArrows > 0 && (
        <div className="absolute top-[68%] left-0 right-0 text-center text-white text-3xl font-medium drop-shadow-lg">
          {phase === 'idle' && (
            <span>
              <ruby>点击<rp>(</rp><rt>diǎn jī</rt><rp>)</rp></ruby>
              <ruby>并<rp>(</rp><rt>bìng</rt><rp>)</rp></ruby>
              <ruby>拖动<rp>(</rp><rt>tuō dòng</rt><rp>)</rp></ruby>
              <ruby>调整<rp>(</rp><rt>tiáo zhěng</rt><rp>)</rp></ruby>
              <ruby>方向<rp>(</rp><rt>fāng xiàng</rt><rp>)</rp></ruby>
            </span>
          )}
          {phase === 'aiming' && (
            <span>
              <ruby>拖动<rp>(</rp><rt>tuō dòng</rt><rp>)</rp></ruby>
              <ruby>调整<rp>(</rp><rt>tiáo zhěng</rt><rp>)</rp></ruby>
              <ruby>方向<rp>(</rp><rt>fāng xiàng</rt><rp>)</rp></ruby>，
              <ruby>松开<rp>(</rp><rt>sōng kāi</rt><rp>)</rp></ruby>
              <ruby>确定<rp>(</rp><rt>què dìng</rt><rp>)</rp></ruby>
            </span>
          )}
          {phase === 'ready' && (
            <span>
              <ruby>点击<rp>(</rp><rt>diǎn jī</rt><rp>)</rp></ruby>
              <ruby>并<rp>(</rp><rt>bìng</rt><rp>)</rp></ruby>
              <ruby>向后<rp>(</rp><rt>xiàng hòu</rt><rp>)</rp></ruby>
              <ruby>拖动<rp>(</rp><rt>tuō dòng</rt><rp>)</rp></ruby>
              <ruby>拉弓<rp>(</rp><rt>lā gōng</rt><rp>)</rp></ruby>
            </span>
          )}
          {phase === 'pulling' && (
            <span>
              <ruby>向后<rp>(</rp><rt>xiàng hòu</rt><rp>)</rp></ruby>
              <ruby>拉弓<rp>(</rp><rt>lā gōng</rt><rp>)</rp></ruby>，
              <ruby>松开<rp>(</rp><rt>sōng kāi</rt><rp>)</rp></ruby>
              <ruby>射箭<rp>(</rp><rt>shè jiàn</rt><rp>)</rp></ruby>！
            </span>
          )}
        </div>
      )}

      {/* 结果弹窗 */}
      {showResult && (
        <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-20">
          <div className="bg-gradient-to-b from-amber-500 to-amber-700 rounded-3xl p-8 text-center shadow-2xl">
            <div className="text-5xl mb-4">🎯</div>
            <div className="text-white text-2xl font-bold mb-2">
              <ruby>射箭<rp>(</rp><rt>shè jiàn</rt><rp>)</rp></ruby>
              <ruby>完成<rp>(</rp><rt>wán chéng</rt><rp>)</rp></ruby>！
            </div>
            <div className="flex items-center justify-center gap-2 text-3xl mb-6">
              <span>🪙</span>
              <span className="text-yellow-200 font-bold">+{totalCoins}</span>
            </div>
            <button
              onClick={handleComplete}
              className="bg-white text-amber-600 font-bold px-8 py-3 rounded-full text-lg shadow-lg active:scale-95 transition-transform"
            >
              <ruby>领取<rp>(</rp><rt>lǐng qǔ</rt><rp>)</rp></ruby>
              <ruby>奖励<rp>(</rp><rt>jiǎng lì</rt><rp>)</rp></ruby>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
