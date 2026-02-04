import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'
import { questions, type GameState, type BattlePhase, type MapType } from './types'
import { CityScene, WildernessScene, DragonLandScene, BattleScene, BuildingInteriorScene } from './scenes'

// ==================== React 组件 ====================
export function GamePage() {
  const gameRef = useRef<HTMLDivElement>(null)
  const phaserGame = useRef<Phaser.Game | null>(null)
  const citySceneRef = useRef<CityScene | null>(null)
  const wildernessSceneRef = useRef<WildernessScene | null>(null)
  const dragonLandSceneRef = useRef<DragonLandScene | null>(null)
  const battleSceneRef = useRef<BattleScene | null>(null)
  const interiorSceneRef = useRef<BuildingInteriorScene | null>(null)
  const currentMapRef = useRef<MapType>('city')

  const [gameState, setGameState] = useState<GameState>('city')
  const [currentMap, setCurrentMap] = useState<MapType>('city')
  const [battlePhase, setBattlePhase] = useState<BattlePhase>('question')
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [playerHp, setPlayerHp] = useState(100)
  const [enemyHp, setEnemyHp] = useState(60)
  const [maxEnemyHp, setMaxEnemyHp] = useState(60)
  const [gold, setGold] = useState(100)
  const [exp, setExp] = useState(0)
  const [gems, setGems] = useState(0)  // 宝石
  const [message, setMessage] = useState('')
  const [combo, setCombo] = useState(0)
  const [npcDialogue, setNpcDialogue] = useState<{ name: string; text: string } | null>(null)
  const [currentEnemyType, setCurrentEnemyType] = useState('slime')
  const [currentBuilding, setCurrentBuilding] = useState('')

  useEffect(() => {
    if (!gameRef.current || phaserGame.current) return

    const cityScene = new CityScene()
    const wildernessScene = new WildernessScene()
    const dragonLandScene = new DragonLandScene()
    const battleScene = new BattleScene()
    const interiorScene = new BuildingInteriorScene()

    citySceneRef.current = cityScene
    wildernessSceneRef.current = wildernessScene
    dragonLandSceneRef.current = dragonLandScene
    battleSceneRef.current = battleScene
    interiorSceneRef.current = interiorScene

    cityScene.onExitCity = () => {
      currentMapRef.current = 'wilderness'
      setCurrentMap('wilderness')
      setGameState('wilderness')
      setNpcDialogue(null)
      phaserGame.current?.scene.stop('CityScene')
      phaserGame.current?.scene.start('WildernessScene')
      wildernessSceneRef.current?.setPlayerPosition(15, 3)
    }

    cityScene.onTalkToNpc = (name, dialogue) => {
      setNpcDialogue({ name, text: dialogue })
      setGameState('talking')
    }

    cityScene.onEnterBuilding = (buildingName) => {
      setCurrentBuilding(buildingName)
      setGameState('interior')
      phaserGame.current?.scene.stop('CityScene')
      phaserGame.current?.scene.start('BuildingInteriorScene', { buildingName })
    }

    interiorScene.onExitBuilding = () => {
      setGameState('city')
      setCurrentBuilding('')
      phaserGame.current?.scene.stop('BuildingInteriorScene')
      phaserGame.current?.scene.start('CityScene')
    }

    wildernessScene.onEnterCity = () => {
      currentMapRef.current = 'city'
      setCurrentMap('city')
      setGameState('city')
      phaserGame.current?.scene.stop('WildernessScene')
      phaserGame.current?.scene.start('CityScene')
      citySceneRef.current?.setPlayerPosition(30, 55)
    }

    wildernessScene.onEnterDragonLand = () => {
      currentMapRef.current = 'dragonland'
      setCurrentMap('dragonland')
      setGameState('dragonland')
      phaserGame.current?.scene.stop('WildernessScene')
      phaserGame.current?.scene.start('DragonLandScene')
      dragonLandSceneRef.current?.setPlayerPosition(30, 5)
    }

    wildernessScene.onBattleStart = (monsterType) => {
      setCurrentEnemyType(monsterType)
      setGameState('battle')
      setCurrentQuestion(Math.floor(Math.random() * questions.length))
      setCombo(0)
      phaserGame.current?.scene.stop('WildernessScene')
      phaserGame.current?.scene.start('BattleScene', { enemyType: monsterType })
    }

    dragonLandScene.onExitToWilderness = () => {
      currentMapRef.current = 'wilderness'
      setCurrentMap('wilderness')
      setGameState('wilderness')
      phaserGame.current?.scene.stop('DragonLandScene')
      phaserGame.current?.scene.start('WildernessScene')
      wildernessSceneRef.current?.setPlayerPosition(15, 21)
    }

    dragonLandScene.onBattleStart = (monsterType) => {
      setCurrentEnemyType(monsterType)
      setGameState('battle')
      setCurrentQuestion(Math.floor(Math.random() * questions.length))
      setCombo(0)
      phaserGame.current?.scene.stop('DragonLandScene')
      phaserGame.current?.scene.start('BattleScene', { enemyType: monsterType })
    }

    battleScene.onHealthChange = (pHp, eHp) => {
      setPlayerHp(pHp)
      setEnemyHp(eHp)
      setMaxEnemyHp(battleSceneRef.current?.getMaxEnemyHp() || 60)
    }

    battleScene.onPhaseChange = setBattlePhase
    // 胜利后自动返回地图，怪物不重生
    battleScene.onVictory = () => {
      setTimeout(() => {
        phaserGame.current?.scene.stop('BattleScene')
        // 根据当前地图返回
        if (currentMapRef.current === 'dragonland') {
          setGameState('dragonland')
          phaserGame.current?.scene.start('DragonLandScene')
          dragonLandSceneRef.current?.setBattleCooldown()  // 设置冷却防止立刻再战
        } else {
          setGameState('wilderness')
          phaserGame.current?.scene.start('WildernessScene')
          wildernessSceneRef.current?.setBattleCooldown()  // 设置冷却防止立刻再战
        }
        setCombo(0)
        setPlayerHp(100)
        battleSceneRef.current?.reset()
      }, 1500)  // 1.5秒后返回，让玩家看到胜利动画
    }
    // 失败后自动返回长安城，怪物重生（玩家可以再挑战）
    battleScene.onDefeat = () => {
      setTimeout(() => {
        phaserGame.current?.scene.stop('BattleScene')
        currentMapRef.current = 'city'
        setCurrentMap('city')
        setGameState('city')
        phaserGame.current?.scene.start('CityScene')
        citySceneRef.current?.setPlayerPosition(30, 30)
        setCombo(0)
        setPlayerHp(100)
        battleSceneRef.current?.reset()
        // 失败后怪物重生，玩家可以再挑战
        wildernessSceneRef.current?.respawnMonster()
        dragonLandSceneRef.current?.respawnMonster()
      }, 1500)  // 1.5秒后返回
    }

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: gameRef.current,
      width: gameRef.current.clientWidth,
      height: gameRef.current.clientHeight - 64,
      backgroundColor: '#1a1a2e',
      scene: [cityScene, wildernessScene, dragonLandScene, battleScene, interiorScene],
      physics: {
        default: 'arcade',
        arcade: { debug: false }
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    }

    phaserGame.current = new Phaser.Game(config)

    return () => {
      phaserGame.current?.destroy(true)
      phaserGame.current = null
    }
  }, [])

  const handleAnswer = (optionIndex: number) => {
    const question = questions[currentQuestion]
    const isCorrect = optionIndex === question.answer

    // 根据敌人类型计算伤害
    const damageTable: Record<string, { base: number; enemy: number }> = {
      'slime': { base: 20, enemy: 12 },
      'goblin': { base: 20, enemy: 18 },
      'demon': { base: 25, enemy: 25 },
      'fire_spirit': { base: 22, enemy: 15 },
      'lava_giant': { base: 25, enemy: 22 },
      'dragon_guard': { base: 28, enemy: 28 },
      'dragon': { base: 35, enemy: 40 },  // 龙的攻击很高
    }
    const damages = damageTable[currentEnemyType] || { base: 20, enemy: 15 }

    if (isCorrect) {
      const newCombo = combo + 1
      setCombo(newCombo)
      const damage = damages.base + (newCombo > 1 ? newCombo * 5 : 0)
      setMessage(`正确！${newCombo > 1 ? `连击x${newCombo}！` : ''} -${damage}`)
      setBattlePhase('attack')

      // 设置攻击完成回调
      if (battleSceneRef.current) {
        battleSceneRef.current.onAttackComplete = () => {
          const currentEnemyHp = battleSceneRef.current?.getEnemyHp() ?? 0
          if (currentEnemyHp <= 0) {
            battleSceneRef.current?.victory()
            // 根据敌人类型计算奖励
            const rewardTable: Record<string, { gold: number; exp: number; gems: number }> = {
              'slime': { gold: 10, exp: 20, gems: 0 },
              'goblin': { gold: 20, exp: 40, gems: 0 },
              'demon': { gold: 50, exp: 100, gems: 0 },
              'fire_spirit': { gold: 30, exp: 50, gems: 1 },
              'lava_giant': { gold: 50, exp: 80, gems: 2 },
              'dragon_guard': { gold: 80, exp: 120, gems: 5 },
              'dragon': { gold: 500, exp: 1000, gems: 50 },
            }
            const rewards = rewardTable[currentEnemyType] || { gold: 10, exp: 20, gems: 0 }
            const totalGold = rewards.gold + newCombo * 2
            const totalExp = rewards.exp + newCombo * 5
            const totalGems = rewards.gems + (currentEnemyType === 'dragon' ? newCombo * 2 : 0)

            setGold(g => g + totalGold)
            setExp(e => e + totalExp)
            if (totalGems > 0) {
              setGems(ge => ge + totalGems)
            }

            if (currentEnemyType === 'dragon') {
              setMessage(`🎉 史诗胜利！击败远古巨龙！+${totalGold}💰 +${totalExp}⭐ +${totalGems}💎`)
            } else if (totalGems > 0) {
              setMessage(`胜利！+${totalGold}💰 +${totalExp}⭐ +${totalGems}💎`)
            } else {
              setMessage(`胜利！+${totalGold}金币 +${totalExp}经验`)
            }
          } else {
            setBattlePhase('question')
            setCurrentQuestion(Math.floor(Math.random() * questions.length))
            setMessage('')
          }
        }
      }

      setTimeout(() => {
        battleSceneRef.current?.playerAttack(damage)
      }, 300)
    } else {
      setCombo(0)
      setMessage(`答错了！敌人反击！-${damages.enemy}`)
      setBattlePhase('enemy-turn')

      // 设置攻击完成回调
      if (battleSceneRef.current) {
        battleSceneRef.current.onAttackComplete = () => {
          const currentPlayerHp = battleSceneRef.current?.getPlayerHp() ?? 0
          if (currentPlayerHp <= 0) {
            battleSceneRef.current?.defeat()
            setMessage('战斗失败...')
          } else {
            setBattlePhase('question')
            setCurrentQuestion(Math.floor(Math.random() * questions.length))
            setMessage('')
          }
        }
      }

      setTimeout(() => {
        battleSceneRef.current?.enemyAttack(damages.enemy)
      }, 300)
    }
  }

  // 胜利后继续探索当前地图
  const handleVictoryContinue = () => {
    phaserGame.current?.scene.stop('BattleScene')
    if (currentMap === 'dragonland') {
      setGameState('dragonland')
      phaserGame.current?.scene.start('DragonLandScene')
      dragonLandSceneRef.current?.respawnMonster()
    } else {
      setGameState('wilderness')
      phaserGame.current?.scene.start('WildernessScene')
      wildernessSceneRef.current?.respawnMonster()
    }
    setMessage('')
    setCombo(0)
    setPlayerHp(100)
    battleSceneRef.current?.reset()
  }

  // 失败后回到长安城
  const handleDefeatContinue = () => {
    phaserGame.current?.scene.stop('BattleScene')
    setCurrentMap('city')
    setGameState('city')
    phaserGame.current?.scene.start('CityScene')
    citySceneRef.current?.setPlayerPosition(30, 30)  // 回到城中心
    setMessage('')
    setCombo(0)
    setPlayerHp(100)
    battleSceneRef.current?.reset()
    // 怪物会自动重生
    wildernessSceneRef.current?.respawnMonster()
    dragonLandSceneRef.current?.respawnMonster()
  }

  const handleCloseDialogue = () => {
    setNpcDialogue(null)
    setGameState('city')
  }

  // 使用浏览器原生 Web Speech API 发音
  const playPronunciation = (text: string) => {
    // 取消之前的发音
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'  // 中文
    utterance.rate = 0.8      // 语速稍慢，适合小朋友
    utterance.pitch = 1.1     // 音调稍高

    // 尝试找中文语音
    const voices = window.speechSynthesis.getVoices()
    const chineseVoice = voices.find(v => v.lang.includes('zh'))
    if (chineseVoice) {
      utterance.voice = chineseVoice
    }

    window.speechSynthesis.speak(utterance)
  }

  const question = questions[currentQuestion]

  return (
    <div className="h-full relative overflow-hidden">
      {/* 全屏游戏画面 */}
      <div ref={gameRef} className="absolute inset-0 pb-16" />

      {/* 顶部状态栏 - 战斗时移到血条下方 */}
      <div className={`absolute left-0 right-0 z-10 flex justify-between items-start ${gameState === 'battle' ? 'top-12' : 'top-0'}`}>
        {/* 左侧资源面板 */}
        <div className="bg-gradient-to-b from-amber-900 to-amber-950 border-r-2 border-b-2 border-amber-600 rounded-br-xl shadow-xl p-3 min-w-[140px]">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center text-lg shadow-inner border-2 border-yellow-300">💰</div>
              <div className="text-yellow-300 font-bold text-lg">{gold}</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-lg shadow-inner border-2 border-purple-300">⭐</div>
              <div className="text-purple-300 font-bold text-lg">{exp}</div>
            </div>
            {gems > 0 && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center text-lg shadow-inner border-2 border-cyan-300">💎</div>
                <div className="text-cyan-300 font-bold text-lg">{gems}</div>
              </div>
            )}
          </div>
        </div>
        {/* 右侧地图面板 */}
        <div className="bg-gradient-to-b from-slate-800 to-slate-900 border-l-2 border-b-2 border-slate-500 rounded-bl-xl shadow-xl p-3 min-w-[120px]">
          <div className="text-slate-400 text-xs mb-1">当前位置</div>
          <div className="text-white font-bold text-base">
            {gameState === 'interior' ? `🏠 ${currentBuilding}` :
             gameState === 'battle' ? '⚔️ 战斗中' :
             currentMap === 'city' ? '🏯 长安城' : currentMap === 'wilderness' ? '🌲 城外野林' : '🐲 龙域秘境'}
          </div>
        </div>
      </div>

      {/* NPC 对话 */}
      {gameState === 'talking' && npcDialogue && (
        <div className="absolute bottom-20 left-2 right-2 z-20">
          <div className="bg-amber-900/95 backdrop-blur rounded-xl p-3 border-2 border-amber-600 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="text-3xl">👤</div>
              <div className="flex-1">
                <div className="text-amber-400 font-bold text-sm mb-1">{npcDialogue.name}</div>
                <div className="text-white text-sm">{npcDialogue.text}</div>
              </div>
            </div>
            <button
              onClick={handleCloseDialogue}
              className="mt-3 w-full py-2 bg-amber-700 hover:bg-amber-600 text-white rounded-lg text-sm font-bold"
            >
              离开
            </button>
          </div>
        </div>
      )}

      {/* 战斗 UI */}
      {gameState === 'battle' && (
        <div className="absolute inset-0 z-20 pointer-events-none pb-16">
          {/* 血量条 - 怪物在左，玩家在右 */}
          <div className="absolute top-0 left-0 right-0 pointer-events-auto">
            <div className="bg-black/70 backdrop-blur p-2 flex gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs text-white/80 mb-1">
                  <span>{
                    {
                      'slime': '妖怪',
                      'goblin': '山贼',
                      'demon': '魔王',
                      'fire_spirit': '火焰精灵',
                      'lava_giant': '熔岩巨人',
                      'dragon_guard': '龙穴守卫',
                      'dragon': '🐲远古巨龙',
                    }[currentEnemyType] || '怪物'
                  }</span>
                  <span>{enemyHp}/{maxEnemyHp}</span>
                </div>
                <div className="h-3 bg-black/50 overflow-hidden">
                  <div className={`h-full transition-all ${currentEnemyType === 'dragon' ? 'bg-gradient-to-r from-red-600 to-orange-500' : 'bg-gradient-to-r from-red-500 to-red-400'}`} style={{ width: `${(enemyHp / maxEnemyHp) * 100}%` }} />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-xs text-white/80 mb-1">
                  <span>Livia</span>
                  <span>{playerHp}/100</span>
                </div>
                <div className="h-3 bg-black/50 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all" style={{ width: `${playerHp}%` }} />
                </div>
              </div>
            </div>
          </div>

          {combo > 1 && (
            <div className="absolute top-28 left-1/2 -translate-x-1/2">
              <span className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-1 rounded-full text-sm font-bold animate-pulse shadow-lg">
                🔥 连击 x{combo}
              </span>
            </div>
          )}

          {message && (
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2">
              <div className="text-yellow-400 font-bold text-lg drop-shadow-lg animate-bounce">{message}</div>
            </div>
          )}

          {battlePhase === 'question' && (
            <div className="absolute bottom-0 right-0 pointer-events-auto">
              <div className="bg-gradient-to-b from-amber-900/95 to-amber-950/95 border-2 border-amber-500 shadow-2xl px-6 py-4">
                {/* 顶部装饰 */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-600 px-4 py-1 border border-amber-400">
                  <span className="text-amber-100 text-xs font-bold">识字挑战</span>
                </div>
                {/* 汉字显示 - 点击发音 */}
                <div className="flex flex-col items-center mb-4 mt-2">
                  <button
                    onClick={() => playPronunciation(question.character)}
                    className="text-5xl font-bold text-white bg-gradient-to-br from-red-700 to-red-900 w-18 h-18 flex items-center justify-center shadow-lg border-2 border-amber-400 p-3 hover:from-red-600 hover:to-red-800 active:scale-95 transition-all cursor-pointer"
                    title="点击听发音"
                  >
                    {question.character}
                    <span className="absolute -top-1 -right-1 text-xs">🔊</span>
                  </button>
                  <div className="text-amber-300 text-lg font-bold mt-2">{question.pinyin}</div>
                </div>
                {/* 选项 1列 - 唐代风格 */}
                <div className="grid grid-cols-1 gap-2 w-48">
                  {question.options.map((option, i) => (
                    <button
                      key={i}
                      onClick={() => handleAnswer(i)}
                      className="relative py-4 px-3 bg-gradient-to-b from-red-800 via-red-900 to-red-950 hover:from-red-700 hover:via-red-800 hover:to-red-900 text-white font-bold active:scale-95 transition-all flex flex-col items-center group"
                      style={{
                        border: '3px solid #b8860b',
                        boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5), 0 4px 8px rgba(0,0,0,0.4)',
                        borderImage: 'linear-gradient(135deg, #ffd700, #b8860b, #8b6914, #b8860b, #ffd700) 1',
                      }}
                    >
                      {/* 角落装饰 */}
                      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-yellow-400"></div>
                      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-yellow-400"></div>
                      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-yellow-400"></div>
                      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-yellow-400"></div>
                      {/* 文字 */}
                      <span className="text-lg font-bold text-yellow-100 drop-shadow-lg" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>{option.text}</span>
                      <span className="text-base text-yellow-300/90 mt-1" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>{option.pinyin}</span>
                      {/* hover光效 */}
                      <div className="absolute inset-0 bg-gradient-to-t from-transparent via-yellow-500/0 to-yellow-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(battlePhase === 'attack' || battlePhase === 'enemy-turn') && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="text-6xl animate-bounce drop-shadow-2xl">⚔️</div>
            </div>
          )}
        </div>
      )}

      {/* 胜利 */}
      {gameState === 'victory' && (
        <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-sm flex items-center justify-center pb-16">
          <div className={`backdrop-blur rounded-2xl p-6 border-2 text-center shadow-2xl mx-4 ${
            currentEnemyType === 'dragon'
              ? 'bg-gradient-to-b from-red-900/95 to-amber-900/95 border-yellow-400'
              : 'bg-amber-900/95 border-amber-500'
          }`}>
            <div className="text-5xl mb-2">{currentEnemyType === 'dragon' ? '🐲🎉🐲' : '🎉'}</div>
            <div className={`font-bold text-xl mb-2 ${currentEnemyType === 'dragon' ? 'text-yellow-300' : 'text-amber-300'}`}>
              {currentEnemyType === 'dragon' ? '史诗胜利！屠龙成功！' : '战斗胜利！'}
            </div>
            <div className="text-yellow-400 font-bold mb-4">{message}</div>
            {currentEnemyType === 'dragon' && (
              <div className="text-cyan-300 text-sm mb-4">
                💎 获得大量珍贵宝石！
              </div>
            )}
            <button
              onClick={handleVictoryContinue}
              className={`px-8 py-3 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform text-lg ${
                currentEnemyType === 'dragon'
                  ? 'bg-gradient-to-r from-yellow-600 to-orange-500'
                  : 'bg-gradient-to-r from-green-600 to-green-500'
              }`}
            >
              继续探索 →
            </button>
          </div>
        </div>
      )}

      {/* 失败 */}
      {gameState === 'defeat' && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center pb-16">
          <div className="bg-slate-900/95 backdrop-blur rounded-2xl p-6 border border-red-500 text-center shadow-2xl mx-4">
            <div className="text-5xl mb-2">😢</div>
            <div className="text-white font-bold text-xl mb-2">战斗失败</div>
            <div className="text-slate-400 mb-4">没关系，回城休息一下再来！</div>
            <button
              onClick={handleDefeatContinue}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform text-lg"
            >
              🏯 返回长安城
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
