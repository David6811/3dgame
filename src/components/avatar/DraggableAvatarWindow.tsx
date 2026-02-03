import { useState, useRef, useEffect, type ReactNode } from 'react'

interface Position {
  x: number
  y: number
}

interface DraggableAvatarWindowProps {
  children: ReactNode
  initialPosition?: { x: number; y: number }
}

const MARGIN = 16
const WINDOW_WIDTH = 200
const WINDOW_HEIGHT = 280

export function DraggableAvatarWindow({
  children,
  initialPosition,
}: DraggableAvatarWindowProps) {
  const [position, setPosition] = useState<Position | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })

  const windowRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Initialize position on mount
  useEffect(() => {
    if (position === null && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setPosition(
        initialPosition || {
          x: rect.width - WINDOW_WIDTH - MARGIN,
          y: MARGIN,
        }
      )
    }
  }, [initialPosition, position])

  // Get container rect
  const getContainerRect = () => {
    return containerRef.current?.getBoundingClientRect() ?? null
  }

  // Clamp position within bounds
  const clampPosition = (x: number, y: number, containerRect: DOMRect): Position => {
    const maxX = containerRect.width - WINDOW_WIDTH - MARGIN
    const maxY = containerRect.height - WINDOW_HEIGHT - MARGIN - 64 // 64px for bottom nav
    return {
      x: Math.max(MARGIN, Math.min(x, maxX)),
      y: Math.max(MARGIN, Math.min(y, maxY)),
    }
  }

  // Handle mouse/touch start
  const handleDragStart = (clientX: number, clientY: number) => {
    if (!windowRef.current || !containerRef.current) return

    const containerRect = containerRef.current.getBoundingClientRect()
    const windowRect = windowRef.current.getBoundingClientRect()

    setDragOffset({
      x: clientX - windowRect.left,
      y: clientY - windowRect.top,
    })
    setPosition({
      x: windowRect.left - containerRect.left,
      y: windowRect.top - containerRect.top,
    })
    setIsDragging(true)
  }

  // Handle mouse/touch move
  const handleDragMove = (clientX: number, clientY: number) => {
    if (!isDragging) return

    const containerRect = getContainerRect()
    if (!containerRect) return

    const newX = clientX - containerRect.left - dragOffset.x
    const newY = clientY - containerRect.top - dragOffset.y

    setPosition(clampPosition(newX, newY, containerRect))
  }

  // Handle mouse/touch end
  const handleDragEnd = () => {
    setIsDragging(false)
  }

  // Mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    handleDragStart(e.clientX, e.clientY)
  }

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      handleDragMove(e.clientX, e.clientY)
    }

    const handleMouseUp = () => {
      handleDragEnd()
    }

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, dragOffset])

  // Touch events
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    handleDragStart(touch.clientX, touch.clientY)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    handleDragMove(touch.clientX, touch.clientY)
  }

  const handleTouchEnd = () => {
    handleDragEnd()
  }

  return (
    <div ref={containerRef} className="absolute inset-0 pointer-events-none overflow-hidden">
      <div
        ref={windowRef}
        className={`absolute pointer-events-auto rounded-2xl shadow-2xl overflow-hidden border-2 border-yellow-400/50 ${
          isDragging ? 'cursor-grabbing scale-105 shadow-yellow-500/30' : 'cursor-grab'
        }`}
        style={{
          width: WINDOW_WIDTH,
          height: WINDOW_HEIGHT,
          left: position?.x ?? 0,
          top: position?.y ?? 0,
          zIndex: 50,
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(236, 72, 153, 0.3) 100%)',
          backdropFilter: 'blur(12px)',
          transition: isDragging ? 'transform 0.1s, box-shadow 0.1s' : 'transform 0.2s, box-shadow 0.2s',
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Decorative header */}
        <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-r from-yellow-400/80 to-orange-400/80 flex items-center justify-center">
          <div className="flex items-center gap-1">
            <span className="text-sm">✨</span>
            <span className="text-xs font-bold text-white drop-shadow">魔法老师</span>
            <span className="text-sm">✨</span>
          </div>
          {/* Drag handle */}
          <div className="absolute top-1/2 right-2 -translate-y-1/2 opacity-60">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="white">
              <circle cx="3" cy="3" r="1.5" />
              <circle cx="9" cy="3" r="1.5" />
              <circle cx="3" cy="9" r="1.5" />
              <circle cx="9" cy="9" r="1.5" />
            </svg>
          </div>
        </div>

        {/* Content with top padding for header */}
        <div className="w-full h-full pt-8">{children}</div>

        {/* Decorative corners */}
        <div className="absolute top-8 left-0 w-4 h-4 border-l-2 border-t-2 border-yellow-400/50 rounded-tl-lg" />
        <div className="absolute top-8 right-0 w-4 h-4 border-r-2 border-t-2 border-yellow-400/50 rounded-tr-lg" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-l-2 border-b-2 border-yellow-400/50 rounded-bl-lg" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-r-2 border-b-2 border-yellow-400/50 rounded-br-lg" />
      </div>
    </div>
  )
}
