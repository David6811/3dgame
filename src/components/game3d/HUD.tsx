import type { GameState } from '@/pages/game3d/types'

const STATE_LABEL: Record<GameState, string> = {
  exploring: '🗺️ 3D探索 - 点击地面移动',
  battle: '⚔️ 战斗！',
  victory: '🎉 胜利！',
  defeat: '💔 失败',
}

type HUDProps = {
  gold: number
  exp: number
  gameState: GameState
}

export function HUD({ gold, exp, gameState }: HUDProps) {
  return (
    <div className="absolute top-0 left-0 right-0 p-2 flex justify-between items-center pointer-events-none">
      <div className="flex gap-2">
        <div className="bg-yellow-500/90 backdrop-blur-sm rounded-lg px-3 py-1 text-white font-bold text-sm flex items-center gap-1">
          💰 {gold}
        </div>
        <div className="bg-purple-500/90 backdrop-blur-sm rounded-lg px-3 py-1 text-white font-bold text-sm flex items-center gap-1">
          ⭐ {exp}
        </div>
      </div>
      <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-1 text-white text-sm">
        {STATE_LABEL[gameState]}
      </div>
    </div>
  )
}
