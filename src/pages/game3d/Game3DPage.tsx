import { useRef, useState, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { questions, INITIAL_MONSTERS } from './data'
import { ExploreContent, BattleCanvas } from '@/components/game3d/World3D'
import { HUD } from '@/components/game3d/HUD'
import { BattleUI } from '@/components/game3d/BattleUI'
import type { GameState, MonsterData } from './types'
import type { ThreeEvent } from '@react-three/fiber'

export function Game3DPage() {
  const [gameState, setGameState] = useState<GameState>('exploring')
  const [playerHp, setPlayerHp] = useState(100)
  const [enemyHp, setEnemyHp] = useState(60)
  const [gold, setGold] = useState(0)
  const [exp, setExp] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [combo, setCombo] = useState(0)
  const [message, setMessage] = useState('')
  const [currentMonsterIndex, setCurrentMonsterIndex] = useState<number | null>(null)
  const [monsters, setMonsters] = useState<MonsterData[]>(INITIAL_MONSTERS)
  const [targetPosition, setTargetPosition] = useState<THREE.Vector3 | null>(null)
  const [cameraAngle, setCameraAngle] = useState(0)

  const playerPosition = useRef(new THREE.Vector3(0, 0, 0))
  const isDragging = useRef(false)
  const lastPointerX = useRef(0)

  const handleGroundClick = useCallback((e: ThreeEvent<PointerEvent>) => {
    if (gameState !== 'exploring') return
    e.stopPropagation()
    const point = e.point.clone()
    point.y = 0
    setTargetPosition(point)
  }, [gameState])

  const handleMonsterEncounter = useCallback((index: number) => {
    if (gameState !== 'exploring') return
    setCurrentMonsterIndex(index)
    setGameState('battle')
    setCurrentQuestion(Math.floor(Math.random() * questions.length))
    setCombo(0)
    setPlayerHp(100)
    setEnemyHp(60)
    setMessage('')
    setTargetPosition(null)
    setMonsters(prev => prev.map((m, i) => i === index ? { ...m, visible: false } : m))
  }, [gameState])

  const handleAnswer = (optionIndex: number) => {
    const question = questions[currentQuestion]
    const isCorrect = optionIndex === question.answer

    if (isCorrect) {
      const newCombo = combo + 1
      setCombo(newCombo)
      const damage = 20 + (newCombo > 1 ? newCombo * 5 : 0)
      const newEnemyHp = Math.max(0, enemyHp - damage)
      setEnemyHp(newEnemyHp)
      setMessage(`正确！${newCombo > 1 ? `连击x${newCombo}！` : ''} -${damage}`)

      if (newEnemyHp <= 0) {
        const bonusGold = 10 + combo * 2
        const bonusExp = 20 + combo * 5
        setGold(g => g + bonusGold)
        setExp(e => e + bonusExp)
        setMessage(`胜利！+${bonusGold}金币 +${bonusExp}经验`)
        setGameState('victory')
      } else {
        setTimeout(() => { setCurrentQuestion(Math.floor(Math.random() * questions.length)); setMessage('') }, 800)
      }
    } else {
      setCombo(0)
      const newPlayerHp = Math.max(0, playerHp - 15)
      setPlayerHp(newPlayerHp)
      setMessage('答错了！-15 HP')

      if (newPlayerHp <= 0) {
        setMessage('战斗失败...')
        setGameState('defeat')
      } else {
        setTimeout(() => { setCurrentQuestion(Math.floor(Math.random() * questions.length)); setMessage('') }, 800)
      }
    }
  }

  const handleContinue = () => {
    setGameState('exploring')
    setMessage('')
    setCombo(0)
    if (currentMonsterIndex !== null) {
      setTimeout(() => {
        setMonsters(prev => prev.map((m, i) => i === currentMonsterIndex ? { ...m, visible: true } : m))
      }, 5000)
    }
    setCurrentMonsterIndex(null)
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true
    lastPointerX.current = e.clientX
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    setCameraAngle(prev => prev - (e.clientX - lastPointerX.current) * 0.01)
    lastPointerX.current = e.clientX
  }

  const handlePointerUp = () => { isDragging.current = false }

  return (
    <div className="fixed inset-0">
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <Canvas shadows camera={{ position: [0, 3, 5], fov: 60, near: 0.1, far: 500 }} style={{ touchAction: 'none' }}>
          {gameState === 'exploring' ? (
            <ExploreContent
              playerPosition={playerPosition.current}
              targetPosition={targetPosition}
              cameraAngle={cameraAngle}
              monsters={monsters}
              onGroundClick={handleGroundClick}
              onMonsterEncounter={handleMonsterEncounter}
            />
          ) : (
            <>
              <color attach="background" args={['#1a1a2e']} />
              <ambientLight intensity={0.6} />
              <directionalLight position={[5, 10, 5]} intensity={1} castShadow />
              <BattleCanvas playerHp={playerHp} enemyHp={enemyHp} />
              <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 3} target={[0, 0.5, 0]} />
            </>
          )}
        </Canvas>
      </div>

      <HUD gold={gold} exp={exp} gameState={gameState} />

      <BattleUI
        gameState={gameState}
        playerHp={playerHp}
        enemyHp={enemyHp}
        combo={combo}
        message={message}
        question={questions[currentQuestion]}
        onAnswer={handleAnswer}
        onContinue={handleContinue}
      />
    </div>
  )
}
