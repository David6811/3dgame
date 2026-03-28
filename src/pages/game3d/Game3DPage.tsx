import { useRef, useState, useCallback } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls, Sky, Text, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

// 题目数据
const questions = [
  { character: '日', options: ['太阳', '月亮', '星星', '云朵'], answer: 0 },
  { character: '月', options: ['太阳', '月亮', '星星', '云朵'], answer: 1 },
  { character: '水', options: ['火焰', '土地', '水滴', '空气'], answer: 2 },
  { character: '火', options: ['火焰', '水滴', '土地', '空气'], answer: 0 },
  { character: '山', options: ['河流', '高山', '大海', '森林'], answer: 1 },
  { character: '木', options: ['石头', '大树', '河水', '火焰'], answer: 1 },
  { character: '土', options: ['天空', '大海', '土地', '森林'], answer: 2 },
]

type GameState = 'exploring' | 'battle' | 'victory' | 'defeat'

// ==================== 3D 组件 ====================

// 地面
function Ground({ onPointerDown }: { onPointerDown: (e: ThreeEvent<PointerEvent>) => void }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} onPointerDown={onPointerDown} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#4a7c4e" />
    </mesh>
  )
}

// 低多边形树
function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 树干 */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.2, 1, 6]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
      {/* 树冠 - 多层锥形 */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <coneGeometry args={[0.8, 1.2, 6]} />
        <meshStandardMaterial color="#228B22" />
      </mesh>
      <mesh position={[0, 2.2, 0]} castShadow>
        <coneGeometry args={[0.6, 1, 6]} />
        <meshStandardMaterial color="#2E8B2E" />
      </mesh>
      <mesh position={[0, 2.8, 0]} castShadow>
        <coneGeometry args={[0.4, 0.8, 6]} />
        <meshStandardMaterial color="#32CD32" />
      </mesh>
    </group>
  )
}

// 石头
function Rock({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position} castShadow>
      <dodecahedronGeometry args={[0.4, 0]} />
      <meshStandardMaterial color="#808080" flatShading />
    </mesh>
  )
}

// 玩家角色
function Player({
  position,
  targetPosition,
  cameraAngle
}: {
  position: THREE.Vector3
  targetPosition: THREE.Vector3 | null
  cameraAngle: number
}) {
  const groupRef = useRef<THREE.Group>(null)
  const { camera } = useThree()

  useFrame(() => {
    if (!groupRef.current) return

    // 移动到目标位置
    if (targetPosition) {
      const current = groupRef.current.position
      const direction = new THREE.Vector3().subVectors(targetPosition, current)
      const distance = direction.length()

      if (distance > 0.1) {
        direction.normalize()
        const speed = 0.15  // 更快的移动速度
        current.add(direction.multiplyScalar(Math.min(speed, distance)))

        // 面向移动方向
        const angle = Math.atan2(direction.x, direction.z)
        groupRef.current.rotation.y = angle
      }
    }

    // 相机跟随 - 可旋转的第三人称视角
    const playerPos = groupRef.current.position
    const cameraDistance = 6
    const cameraHeight = 3.5

    // 根据旋转角度计算相机位置
    const cameraX = playerPos.x + Math.sin(cameraAngle) * cameraDistance
    const cameraZ = playerPos.z + Math.cos(cameraAngle) * cameraDistance

    camera.position.lerp(
      new THREE.Vector3(cameraX, playerPos.y + cameraHeight, cameraZ),
      0.08
    )
    camera.lookAt(new THREE.Vector3(playerPos.x, playerPos.y + 1, playerPos.z))

    // 更新 position 引用
    position.copy(groupRef.current.position)
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* 身体 */}
      <RoundedBox args={[0.5, 0.7, 0.3]} position={[0, 0.9, 0]} radius={0.1} castShadow>
        <meshStandardMaterial color="#4488ff" />
      </RoundedBox>
      {/* 头 */}
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial color="#ffdbac" />
      </mesh>
      {/* 头发 */}
      <mesh position={[0, 1.7, 0]} castShadow>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshStandardMaterial color="#333333" />
      </mesh>
      {/* 腿 */}
      <mesh position={[-0.12, 0.3, 0]} castShadow>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color="#4488ff" />
      </mesh>
      <mesh position={[0.12, 0.3, 0]} castShadow>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color="#4488ff" />
      </mesh>
      {/* 名字标签 */}
      <Text
        position={[0, 2.1, 0]}
        fontSize={0.25}
        color="white"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#000000"
      >
        小勇士
      </Text>
      {/* 阴影 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.4, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

// 怪物
function Monster({
  position,
  type,
  visible,
  playerPosition,
  onEncounter
}: {
  position: [number, number, number]
  type: 'slime' | 'goblin'
  visible: boolean
  playerPosition: THREE.Vector3
  onEncounter: () => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const [showAlert, setShowAlert] = useState(false)

  useFrame((state) => {
    if (!groupRef.current || !visible) return

    // 漂浮动画
    groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.1

    // 检测与玩家的距离
    const dist = new THREE.Vector3(...position).distanceTo(playerPosition)

    if (dist < 2) {
      setShowAlert(true)
      if (dist < 1.2) {
        onEncounter()
      }
    } else {
      setShowAlert(false)
    }
  })

  if (!visible) return null

  return (
    <group ref={groupRef} position={position}>
      {type === 'slime' ? (
        // 史莱姆 - 扁圆形
        <>
          <mesh castShadow>
            <sphereGeometry args={[0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#44cc44" />
          </mesh>
          <mesh position={[0, 0.3, 0]} castShadow>
            <sphereGeometry args={[0.3, 16, 8]} />
            <meshStandardMaterial color="#66ee66" />
          </mesh>
          {/* 眼睛 */}
          <mesh position={[-0.15, 0.3, 0.25]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
          <mesh position={[0.15, 0.3, 0.25]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
        </>
      ) : (
        // 哥布林 - 小恶魔造型
        <>
          <mesh castShadow>
            <capsuleGeometry args={[0.3, 0.4, 4, 8]} />
            <meshStandardMaterial color="#88aa44" />
          </mesh>
          {/* 耳朵 */}
          <mesh position={[-0.35, 0.4, 0]} rotation={[0, 0, -0.5]} castShadow>
            <coneGeometry args={[0.1, 0.3, 4]} />
            <meshStandardMaterial color="#88aa44" />
          </mesh>
          <mesh position={[0.35, 0.4, 0]} rotation={[0, 0, 0.5]} castShadow>
            <coneGeometry args={[0.1, 0.3, 4]} />
            <meshStandardMaterial color="#88aa44" />
          </mesh>
          {/* 眼睛 */}
          <mesh position={[-0.12, 0.3, 0.25]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#ff0000" />
          </mesh>
          <mesh position={[0.12, 0.3, 0.25]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial color="#ff0000" />
          </mesh>
        </>
      )}

      {/* 警告标志 */}
      {showAlert && (
        <Text
          position={[0, 1.2, 0]}
          fontSize={0.4}
          color="red"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.03}
          outlineColor="#ffffff"
        >
          !
        </Text>
      )}

      {/* 阴影 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.4, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

// 战斗场景 3D 部分
function BattleScene3D({ playerHp, enemyHp }: { playerHp: number; enemyHp: number }) {
  const playerRef = useRef<THREE.Group>(null)
  const enemyRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    // 玩家待机动画
    if (playerRef.current) {
      playerRef.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.05
    }
    // 敌人待机动画
    if (enemyRef.current) {
      enemyRef.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2.5) * 0.1
      enemyRef.current.rotation.y = Math.sin(state.clock.elapsedTime) * 0.1
    }
  })

  return (
    <>
      {/* 战斗地面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[5, 32]} />
        <meshStandardMaterial color="#3d5c3d" />
      </mesh>

      {/* 竞技场边缘 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[4.8, 5, 32]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>

      {/* 玩家 */}
      <group ref={playerRef} position={[-2, 0.5, 0]}>
        <RoundedBox args={[0.6, 0.8, 0.35]} position={[0, 0.4, 0]} radius={0.1} castShadow>
          <meshStandardMaterial color="#4488ff" />
        </RoundedBox>
        <mesh position={[0, 1, 0]} castShadow>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshStandardMaterial color="#ffdbac" />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <sphereGeometry args={[0.22, 8, 8]} />
          <meshStandardMaterial color="#333333" />
        </mesh>
        {/* 剑 */}
        <mesh position={[0.4, 0.5, 0]} rotation={[0, 0, -0.3]} castShadow>
          <boxGeometry args={[0.08, 0.8, 0.04]} />
          <meshStandardMaterial color="#c0c0c0" />
        </mesh>
        {/* 血量条背景 */}
        <mesh position={[0, 1.8, 0]}>
          <boxGeometry args={[1, 0.15, 0.02]} />
          <meshBasicMaterial color="#333333" />
        </mesh>
        {/* 血量条 */}
        <mesh position={[(playerHp / 100 - 1) * 0.5, 1.8, 0.01]}>
          <boxGeometry args={[playerHp / 100, 0.12, 0.02]} />
          <meshBasicMaterial color="#44ff44" />
        </mesh>
      </group>

      {/* 敌人 */}
      <group ref={enemyRef} position={[2, 0.5, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.7, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#ff4444" />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow>
          <sphereGeometry args={[0.5, 16, 8]} />
          <meshStandardMaterial color="#ffaaaa" />
        </mesh>
        {/* 角 */}
        <mesh position={[-0.4, 0.8, 0]} rotation={[0, 0, 0.3]} castShadow>
          <coneGeometry args={[0.1, 0.4, 4]} />
          <meshStandardMaterial color="#880000" />
        </mesh>
        <mesh position={[0.4, 0.8, 0]} rotation={[0, 0, -0.3]} castShadow>
          <coneGeometry args={[0.1, 0.4, 4]} />
          <meshStandardMaterial color="#880000" />
        </mesh>
        {/* 眼睛 */}
        <mesh position={[-0.2, 0.5, 0.4]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshBasicMaterial color="#ffff00" />
        </mesh>
        <mesh position={[0.2, 0.5, 0.4]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshBasicMaterial color="#ffff00" />
        </mesh>
        <mesh position={[-0.2, 0.5, 0.5]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
        <mesh position={[0.2, 0.5, 0.5]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
        {/* 血量条背景 */}
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[1, 0.15, 0.02]} />
          <meshBasicMaterial color="#333333" />
        </mesh>
        {/* 血量条 */}
        <mesh position={[(enemyHp / 60 - 1) * 0.5, 1.5, 0.01]}>
          <boxGeometry args={[enemyHp / 60, 0.12, 0.02]} />
          <meshBasicMaterial color="#ff4444" />
        </mesh>
      </group>
    </>
  )
}

// 探索场景内容
function ExploreContent({
  playerPosition,
  targetPosition,
  cameraAngle,
  monsters,
  onGroundClick,
  onMonsterEncounter
}: {
  playerPosition: THREE.Vector3
  targetPosition: THREE.Vector3 | null
  cameraAngle: number
  monsters: { position: [number, number, number]; type: 'slime' | 'goblin'; visible: boolean }[]
  onGroundClick: (e: ThreeEvent<PointerEvent>) => void
  onMonsterEncounter: (index: number) => void
}) {
  // 树木位置 - 大地图分布
  const trees = [
    // 近处
    [-5, 0, -5], [-8, 0, -3], [-6, 0, 2], [-10, 0, 5],
    [5, 0, -8], [8, 0, -4], [10, 0, 0], [7, 0, 6],
    [-3, 0, 8], [0, 0, 10], [4, 0, 9], [-7, 0, 7],
    [12, 0, -8], [-12, 0, -6], [9, 0, 10], [-9, 0, 10],
    // 中距离
    [-20, 0, -15], [-25, 0, -8], [-18, 0, 12], [-22, 0, 20],
    [20, 0, -18], [25, 0, -10], [18, 0, 8], [22, 0, 15],
    [-15, 0, 25], [0, 0, 28], [12, 0, 22], [-8, 0, 30],
    [30, 0, -5], [-30, 0, 0], [28, 0, 12], [-28, 0, -12],
    // 远处
    [-40, 0, -30], [-45, 0, -15], [-38, 0, 10], [-42, 0, 35],
    [40, 0, -35], [45, 0, -20], [38, 0, 5], [42, 0, 28],
    [-35, 0, 45], [0, 0, 50], [25, 0, 42], [-20, 0, 48],
    [50, 0, 0], [-50, 0, 15], [48, 0, 25], [-48, 0, -25],
    // 更远
    [-60, 0, -45], [-55, 0, 30], [60, 0, -40], [55, 0, 35],
    [-50, 0, 55], [50, 0, 50], [-45, 0, -55], [45, 0, -50],
    [0, 0, -55], [0, 0, 60], [-65, 0, 0], [65, 0, 0],
  ] as [number, number, number][]

  // 石头位置 - 大地图分布
  const rocks = [
    [-2, 0.2, -3], [3, 0.2, -5], [-4, 0.2, 4], [6, 0.2, 3],
    [0, 0.2, -8], [-8, 0.2, 0], [8, 0.2, -2],
    [-15, 0.2, -12], [18, 0.2, -15], [-20, 0.2, 8], [22, 0.2, 10],
    [0, 0.2, 20], [-25, 0.2, 25], [30, 0.2, -8], [-35, 0.2, 0],
    [40, 0.2, 15], [-40, 0.2, -20], [25, 0.2, 35], [-30, 0.2, 40],
    [0, 0.2, -40], [50, 0.2, 0], [-50, 0.2, 25], [45, 0.2, -30],
  ] as [number, number, number][]

  return (
    <>
      <Sky sunPosition={[100, 50, 100]} />
      <fog attach="fog" args={['#87ceeb', 30, 150]} />
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[30, 50, 30]}
        intensity={1.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={100}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
      />

      <Ground onPointerDown={onGroundClick} />

      {trees.map((pos, i) => (
        <Tree key={`tree-${i}`} position={pos} />
      ))}

      {rocks.map((pos, i) => (
        <Rock key={`rock-${i}`} position={pos} />
      ))}

      <Player position={playerPosition} targetPosition={targetPosition} cameraAngle={cameraAngle} />

      {monsters.map((monster, i) => (
        <Monster
          key={`monster-${i}`}
          position={monster.position}
          type={monster.type}
          visible={monster.visible}
          playerPosition={playerPosition}
          onEncounter={() => onMonsterEncounter(i)}
        />
      ))}
    </>
  )
}

// ==================== 主组件 ====================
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

  const playerPosition = useRef(new THREE.Vector3(0, 0, 0))
  const [targetPosition, setTargetPosition] = useState<THREE.Vector3 | null>(null)
  const [cameraAngle, setCameraAngle] = useState(0)
  const isDragging = useRef(false)
  const lastPointerX = useRef(0)

  const [monsters, setMonsters] = useState([
    // 近处
    { position: [-4, 0.5, -2] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [5, 0.5, -3] as [number, number, number], type: 'goblin' as const, visible: true },
    { position: [-6, 0.5, 5] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [7, 0.5, 4] as [number, number, number], type: 'goblin' as const, visible: true },
    // 中距离
    { position: [-15, 0.5, -10] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [18, 0.5, -12] as [number, number, number], type: 'goblin' as const, visible: true },
    { position: [-12, 0.5, 15] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [20, 0.5, 18] as [number, number, number], type: 'goblin' as const, visible: true },
    { position: [0, 0.5, 22] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [-22, 0.5, 0] as [number, number, number], type: 'goblin' as const, visible: true },
    // 远处
    { position: [-35, 0.5, -25] as [number, number, number], type: 'goblin' as const, visible: true },
    { position: [38, 0.5, -30] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [-30, 0.5, 35] as [number, number, number], type: 'goblin' as const, visible: true },
    { position: [35, 0.5, 32] as [number, number, number], type: 'slime' as const, visible: true },
    { position: [0, 0.5, 45] as [number, number, number], type: 'goblin' as const, visible: true },
    { position: [0, 0.5, -42] as [number, number, number], type: 'slime' as const, visible: true },
  ])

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

    // 隐藏怪物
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
        setTimeout(() => {
          setCurrentQuestion(Math.floor(Math.random() * questions.length))
          setMessage('')
        }, 800)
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
        setTimeout(() => {
          setCurrentQuestion(Math.floor(Math.random() * questions.length))
          setMessage('')
        }, 800)
      }
    }
  }

  const handleContinue = () => {
    setGameState('exploring')
    setMessage('')
    setCombo(0)

    // 一段时间后重新显示怪物
    if (currentMonsterIndex !== null) {
      setTimeout(() => {
        setMonsters(prev => prev.map((m, i) =>
          i === currentMonsterIndex ? { ...m, visible: true } : m
        ))
      }, 5000)
    }
    setCurrentMonsterIndex(null)
  }

  // 拖拽旋转相机
  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true
    lastPointerX.current = e.clientX
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    const deltaX = e.clientX - lastPointerX.current
    setCameraAngle(prev => prev - deltaX * 0.01)
    lastPointerX.current = e.clientX
  }

  const handlePointerUp = () => {
    isDragging.current = false
  }

  const question = questions[currentQuestion]

  return (
    <div className="fixed inset-0">
      {/* 3D 画布 - 全屏 */}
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
              <BattleScene3D playerHp={playerHp} enemyHp={enemyHp} />
              <OrbitControls
                enablePan={false}
                enableZoom={false}
                minPolarAngle={Math.PI / 4}
                maxPolarAngle={Math.PI / 3}
                target={[0, 0.5, 0]}
              />
            </>
          )}
        </Canvas>
      </div>

      {/* 顶部状态栏 */}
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
          {gameState === 'exploring' && '🗺️ 3D探索 - 点击地面移动'}
          {gameState === 'battle' && '⚔️ 战斗！'}
          {gameState === 'victory' && '🎉 胜利！'}
          {gameState === 'defeat' && '💔 失败'}
        </div>
      </div>

      {/* UI 面板 - 底部覆盖层 */}
      <div className="absolute bottom-0 left-0 right-0 p-2 max-h-[45%] overflow-auto pointer-events-none [&>*]:pointer-events-auto">
        {gameState === 'battle' && (
          <div className="bg-slate-800/90 rounded-xl p-3 border border-slate-600">
            {/* 血量条 */}
            <div className="flex justify-between mb-3 gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>小勇士</span>
                  <span>{playerHp}/100</span>
                </div>
                <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all"
                    style={{ width: `${playerHp}%` }}
                  />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>小妖怪</span>
                  <span>{enemyHp}/60</span>
                </div>
                <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-500 to-red-400 transition-all"
                    style={{ width: `${(enemyHp / 60) * 100}%` }}
                  />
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

            {gameState === 'battle' && (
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
                      onClick={() => handleAnswer(i)}
                      className="py-2 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white rounded-lg font-bold text-sm shadow-lg active:scale-95 transition-all"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
              onClick={handleContinue}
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
              onClick={handleContinue}
              className="px-6 py-2 bg-gradient-to-r from-purple-500 to-purple-400 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform"
            >
              重新开始
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
