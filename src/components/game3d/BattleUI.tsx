import type { GameState, Question } from '@/pages/game3d/types'

type BattleUIProps = {
  gameState: GameState
  playerHp: number
  enemyHp: number
  combo: number
  message: string
  question: Question
  onAnswer: (index: number) => void
  onContinue: () => void
}

export function BattleUI({
  gameState,
  playerHp,
  enemyHp,
  combo,
  message,
  question,
  onAnswer,
  onContinue,
}: BattleUIProps) {
  return (
    <div className="absolute bottom-0 left-0 right-0 p-2 max-h-[45%] overflow-auto pointer-events-none [&>*]:pointer-events-auto">
      {gameState === 'battle' && (
        <div className="bg-slate-800/90 rounded-xl p-3 border border-slate-600">
          <div className="flex justify-between mb-3 gap-4">
            <div className="flex-1">
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>小勇士</span>
                <span>{playerHp}/100</span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all" style={{ width: `${playerHp}%` }} />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>小妖怪</span>
                <span>{enemyHp}/60</span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-red-500 to-red-400 transition-all" style={{ width: `${(enemyHp / 60) * 100}%` }} />
              </div>
            </div>
          </div>

          {combo > 1 && (
            <div className="text-center mb-2">
              <span className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-3 py-1 rounded-full text-sm font-bold animate-pulse">
                🔥 连击 x{combo}
              </span>
            </div>
          )}

          {message && (
            <div className="text-center text-yellow-400 font-bold mb-2 animate-bounce text-sm">
              {message}
            </div>
          )}

          <div className="space-y-2">
            <div className="text-center">
              <div className="text-slate-400 text-xs mb-1">这个字是什么意思？</div>
              <div className="text-4xl font-bold text-white bg-gradient-to-br from-orange-500 to-red-500 w-16 h-16 rounded-xl flex items-center justify-center mx-auto shadow-lg">
                {question.character}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {question.options.map((option, i) => (
                <button
                  key={i}
                  onClick={() => onAnswer(i)}
                  className="py-2 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white rounded-lg font-bold text-sm shadow-lg active:scale-95 transition-all"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {gameState === 'exploring' && (
        <div className="bg-slate-800/90 rounded-xl p-3 border border-slate-600 text-center">
          <div className="text-white font-bold">3D 探索模式</div>
          <div className="text-slate-400 text-xs mt-1">点击地面移动 | 左右拖拽旋转视角</div>
        </div>
      )}

      {gameState === 'victory' && (
        <div className="bg-slate-800/90 rounded-xl p-4 border border-slate-600 text-center">
          <div className="text-4xl mb-2">🎉</div>
          <div className="text-white font-bold text-lg mb-1">战斗胜利！</div>
          <div className="text-yellow-400 font-bold text-sm mb-3">{message}</div>
          <button
            onClick={onContinue}
            className="px-6 py-2 bg-gradient-to-r from-green-500 to-green-400 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform"
          >
            继续探索 →
          </button>
        </div>
      )}

      {gameState === 'defeat' && (
        <div className="bg-slate-800/90 rounded-xl p-4 border border-slate-600 text-center">
          <div className="text-4xl mb-2">😢</div>
          <div className="text-white font-bold text-lg mb-1">战斗失败</div>
          <div className="text-slate-400 text-sm mb-3">没关系，再试一次！</div>
          <button
            onClick={onContinue}
            className="px-6 py-2 bg-gradient-to-r from-purple-500 to-purple-400 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform"
          >
            重新开始
          </button>
        </div>
      )}
    </div>
  )
}
