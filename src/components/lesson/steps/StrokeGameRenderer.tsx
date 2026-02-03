import type { GameStep } from '@/types/lesson'
import { StrokeGame } from '@/components/game/stroke'

interface StrokeGameRendererProps {
  step: GameStep
  character: string
  onComplete: () => void
}

export function StrokeGameRenderer({
  step: _step,
  character,
  onComplete,
}: StrokeGameRendererProps) {
  return (
    <div className="flex-1 flex items-center justify-center relative">
      <StrokeGame
        hanzi={character}
        onComplete={onComplete}
        onClose={onComplete}
      />
    </div>
  )
}
