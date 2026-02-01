import { useState, useRef, useEffect } from 'react'
import HanziWriter from 'hanzi-writer'
import { ttsService } from '@/services'

type StrokePoint = { x: number; y: number }

type StrokeGameProps = {
  hanzi: string
  onComplete: () => void
  onClose: () => void
}

export function StrokeGame({ hanzi, onComplete, onClose }: StrokeGameProps) {
  const [currentStroke, setCurrentStroke] = useState(0)
  const [totalStrokes, setTotalStrokes] = useState(0)
  const [completedStrokes, setCompletedStrokes] = useState<number[]>([])
  const [showSuccess, setShowSuccess] = useState(false)
  const [isDrawing, setIsDrawing] = useState(false)
  const [userPath, setUserPath] = useState<StrokePoint[]>([])
  const [medians, setMedians] = useState<number[][][]>([])
  const [loading, setLoading] = useState(true)

  const containerRef = useRef<HTMLDivElement>(null)
  const hanziRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const writerRef = useRef<HanziWriter | null>(null)

  const size = 280

  // 初始化 HanziWriter 显示字的轮廓
  useEffect(() => {
    if (!hanziRef.current) return

    hanziRef.current.innerHTML = ''
    setLoading(true)
    setCurrentStroke(0)
    setCompletedStrokes([])
    setShowSuccess(false)

    let isMounted = true

    // 添加超时处理
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        console.error('Loading timeout for character:', hanzi)
        setLoading(false)
      }
    }, 10000)

    // 先加载数据，再创建 writer
    HanziWriter.loadCharacterData(hanzi).then(data => {
      if (!isMounted || !hanziRef.current) return
      clearTimeout(timeoutId)

      console.log('Loaded character data for:', hanzi, data)

      if (data && data.medians) {
        setMedians(data.medians)
        setTotalStrokes(data.medians.length)

        const writer = HanziWriter.create(hanziRef.current, hanzi, {
          width: size,
          height: size,
          padding: 10,
          strokeColor: '#FBBF24',
          outlineColor: 'rgba(255, 255, 255, 0.2)',
          drawingColor: '#F472B6',
          showOutline: true,
          showCharacter: false,
          strokeAnimationSpeed: 1,
          charDataLoader: () => Promise.resolve(data),
        })

        writerRef.current = writer
        setLoading(false)

        // 播放汉字发音
        const voice = (localStorage.getItem('tts_voice') as 'child' | 'female' | 'male') || 'child'
        ttsService.speak(hanzi, voice)
      } else {
        console.error('Invalid character data:', data)
        setLoading(false)
      }
    }).catch(err => {
      if (!isMounted) return
      clearTimeout(timeoutId)
      console.error('Failed to load character data:', err)
      // 即使加载失败也关闭 loading，让用户可以关闭
      setLoading(false)
    })

    return () => {
      isMounted = false
      clearTimeout(timeoutId)
      writerRef.current = null
    }
  }, [hanzi])

  // 转换 HanziWriter 坐标到 canvas 坐标
  const convertPoint = (point: number[]): StrokePoint => {
    // HanziWriter: x 0-1024, y 0-900 (y向上)
    // Canvas: x 0-280, y 0-280 (y向下)
    const scale = (size - 20) / 1024
    const padding = 10
    return {
      x: point[0] * scale + padding,
      y: (900 - point[1]) * scale + padding
    }
  }

  // 绘制虚线引导和用户路径
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || loading) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, size, size)

    // 绘制已完成的笔画（用 HanziWriter 已经显示了）

    // 绘制当前笔画的虚线引导
    if (currentStroke < medians.length && !completedStrokes.includes(currentStroke)) {
      const median = medians[currentStroke]
      const points = median.map(convertPoint)

      // 绘制虚线
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.setLineDash([8, 8])
      ctx.moveTo(points[0].x, points[0].y)
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y)
      }
      ctx.stroke()
      ctx.setLineDash([])

      // 绘制起点圆圈
      ctx.beginPath()
      ctx.arc(points[0].x, points[0].y, 14, 0, Math.PI * 2)
      ctx.fillStyle = '#FBBF24'
      ctx.fill()
      ctx.fillStyle = '#000'
      ctx.font = 'bold 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(currentStroke + 1), points[0].x, points[0].y)

      // 绘制终点小圆圈
      const endPoint = points[points.length - 1]
      ctx.beginPath()
      ctx.arc(endPoint.x, endPoint.y, 8, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
      ctx.fill()
    }

    // 绘制用户正在画的路径
    if (userPath.length > 1) {
      ctx.beginPath()
      ctx.strokeStyle = '#F472B6'
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.moveTo(userPath[0].x, userPath[0].y)
      userPath.forEach(point => ctx.lineTo(point.x, point.y))
      ctx.stroke()
    }
  }, [currentStroke, completedStrokes, userPath, medians, loading])

  const getPosition = (e: React.TouchEvent | React.MouseEvent): StrokePoint => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    return {
      x: (clientX - rect.left) * (size / rect.width),
      y: (clientY - rect.top) * (size / rect.height)
    }
  }

  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    if (loading || currentStroke >= medians.length) return
    const pos = getPosition(e)
    const median = medians[currentStroke]
    const startPoint = convertPoint(median[0])
    const dist = Math.hypot(pos.x - startPoint.x, pos.y - startPoint.y)
    if (dist < 30) {
      setIsDrawing(true)
      setUserPath([pos])
    }
  }

  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawing) return
    e.preventDefault()
    const pos = getPosition(e)
    setUserPath(prev => [...prev, pos])
  }

  const handleEnd = () => {
    if (!isDrawing || userPath.length < 2) {
      setIsDrawing(false)
      setUserPath([])
      return
    }

    const median = medians[currentStroke]
    const endPoint = convertPoint(median[median.length - 1])
    const lastPoint = userPath[userPath.length - 1]
    const dist = Math.hypot(lastPoint.x - endPoint.x, lastPoint.y - endPoint.y)

    if (dist < 40) {
      // 笔画完成 - 让 HanziWriter 显示这一笔
      if (writerRef.current) {
        writerRef.current.animateStroke(currentStroke)
      }

      setCompletedStrokes(prev => [...prev, currentStroke])

      if (currentStroke + 1 >= totalStrokes) {
        // 所有笔画完成
        setShowSuccess(true)
        const voice = (localStorage.getItem('tts_voice') as 'child' | 'female' | 'male') || 'child'
        ttsService.speak(hanzi, voice)  // 再次播放发音
        setTimeout(() => {
          onComplete()
        }, 1500)
      } else {
        setCurrentStroke(prev => prev + 1)
      }
    }

    setIsDrawing(false)
    setUserPath([])
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-40 bg-black/70 flex flex-col items-center justify-center"
    >
      {/* 关闭按钮 */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white text-xl"
      >
        ✕
      </button>

      {/* 加载中提示 */}
      {loading && (
        <div className="text-white text-xl">
          <ruby>加载<rp>(</rp><rt>jiā zài</rt><rp>)</rp></ruby>
          「{hanzi}」
          <ruby>中<rp>(</rp><rt>zhōng</rt><rp>)</rp></ruby>...
        </div>
      )}

      {/* 游戏内容 - 加载中时隐藏但保留在DOM中 */}
      <div className={loading ? 'hidden' : ''}>
        {/* 标题 */}
        <div className="text-white text-xl mb-4 text-center">
          <ruby>按<rp>(</rp><rt>àn</rt><rp>)</rp></ruby>
          <ruby>笔画<rp>(</rp><rt>bǐ huà</rt><rp>)</rp></ruby>
          <ruby>顺序<rp>(</rp><rt>shùn xù</rt><rp>)</rp></ruby>
          <ruby>写<rp>(</rp><rt>xiě</rt><rp>)</rp></ruby>
          「{hanzi}」
        </div>

        {/* 进度 */}
        <div className="flex gap-2 mb-4 justify-center">
          {Array.from({ length: totalStrokes }).map((_, index) => (
            <div
              key={index}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                completedStrokes.includes(index)
                  ? 'bg-yellow-400 text-black'
                  : index === currentStroke
                  ? 'bg-yellow-400 text-black'
                  : 'bg-white/20 text-white/50'
              }`}
            >
              {index + 1}
            </div>
          ))}
        </div>

        {/* 画布区域 */}
        <div className="relative mx-auto" style={{ width: size, height: size }}>
          {/* HanziWriter 渲染的字 */}
          <div
            ref={hanziRef}
            className="absolute inset-0 rounded-2xl bg-white/10"
          />
          {/* 我们的虚线引导层 */}
          <canvas
            ref={canvasRef}
            width={size}
            height={size}
            className="absolute inset-0 rounded-2xl touch-none"
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
          />

          {/* 成功提示 */}
          {showSuccess && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 rounded-2xl z-10">
              <div className="text-6xl mb-2">🎉</div>
              <div className="text-white text-xl font-bold">
                <ruby>太<rp>(</rp><rt>tài</rt><rp>)</rp></ruby>
                <ruby>棒<rp>(</rp><rt>bàng</rt><rp>)</rp></ruby>
                <ruby>了<rp>(</rp><rt>le</rt><rp>)</rp></ruby>！
              </div>
              <div className="text-yellow-400 text-sm mt-2">
                <ruby>获得<rp>(</rp><rt>huò dé</rt><rp>)</rp></ruby>
                <ruby>一次<rp>(</rp><rt>yī cì</rt><rp>)</rp></ruby>
                <ruby>射箭<rp>(</rp><rt>shè jiàn</rt><rp>)</rp></ruby>
                <ruby>机会<rp>(</rp><rt>jī huì</rt><rp>)</rp></ruby>！🏹
              </div>
            </div>
          )}
        </div>

        {/* 提示 */}
        <div className="text-white/60 text-sm mt-4 text-center">
          <ruby>从<rp>(</rp><rt>cóng</rt><rp>)</rp></ruby>
          <ruby>黄色<rp>(</rp><rt>huáng sè</rt><rp>)</rp></ruby>
          <ruby>圆点<rp>(</rp><rt>yuán diǎn</rt><rp>)</rp></ruby>
          <ruby>开始<rp>(</rp><rt>kāi shǐ</rt><rp>)</rp></ruby>，
          <ruby>沿着<rp>(</rp><rt>yán zhe</rt><rp>)</rp></ruby>
          <ruby>虚线<rp>(</rp><rt>xū xiàn</rt><rp>)</rp></ruby>
          <ruby>画<rp>(</rp><rt>huà</rt><rp>)</rp></ruby>
        </div>
      </div>
    </div>
  )
}
