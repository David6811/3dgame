import { useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Sky, Text, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { TREE_POSITIONS, ROCK_POSITIONS } from '@/pages/game3d/data'
import type { MonsterData, MonsterType } from '@/pages/game3d/types'

function Ground({ onPointerDown }: { onPointerDown: (e: ThreeEvent<PointerEvent>) => void }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} onPointerDown={onPointerDown} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#4a7c4e" />
    </mesh>
  )
}

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.2, 1, 6]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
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

function Rock({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position} castShadow>
      <dodecahedronGeometry args={[0.4, 0]} />
      <meshStandardMaterial color="#808080" flatShading />
    </mesh>
  )
}

function Player({
  position,
  targetPosition,
  cameraAngle,
}: {
  position: THREE.Vector3
  targetPosition: THREE.Vector3 | null
  cameraAngle: number
}) {
  const groupRef = useRef<THREE.Group>(null)
  const { camera } = useThree()

  useFrame(() => {
    if (!groupRef.current) return

    if (targetPosition) {
      const current = groupRef.current.position
      const direction = new THREE.Vector3().subVectors(targetPosition, current)
      const distance = direction.length()

      if (distance > 0.1) {
        direction.normalize()
        const speed = 0.15
        current.add(direction.multiplyScalar(Math.min(speed, distance)))
        groupRef.current.rotation.y = Math.atan2(direction.x, direction.z)
      }
    }

    const playerPos = groupRef.current.position
    const cameraDistance = 6
    const cameraHeight = 3.5
    const cameraX = playerPos.x + Math.sin(cameraAngle) * cameraDistance
    const cameraZ = playerPos.z + Math.cos(cameraAngle) * cameraDistance

    camera.position.lerp(
      new THREE.Vector3(cameraX, playerPos.y + cameraHeight, cameraZ),
      0.08
    )
    camera.lookAt(new THREE.Vector3(playerPos.x, playerPos.y + 1, playerPos.z))

    position.copy(groupRef.current.position)
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <RoundedBox args={[0.5, 0.7, 0.3]} position={[0, 0.9, 0]} radius={0.1} castShadow>
        <meshStandardMaterial color="#4488ff" />
      </RoundedBox>
      <mesh position={[0, 1.5, 0]} castShadow>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial color="#ffdbac" />
      </mesh>
      <mesh position={[0, 1.7, 0]} castShadow>
        <sphereGeometry args={[0.2, 8, 8]} />
        <meshStandardMaterial color="#333333" />
      </mesh>
      <mesh position={[-0.12, 0.3, 0]} castShadow>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color="#4488ff" />
      </mesh>
      <mesh position={[0.12, 0.3, 0]} castShadow>
        <boxGeometry args={[0.15, 0.5, 0.2]} />
        <meshStandardMaterial color="#4488ff" />
      </mesh>
      <Text position={[0, 2.1, 0]} fontSize={0.25} color="white" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#000000">
        小勇士
      </Text>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.4, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

function SlimeBody() {
  return (
    <>
      <mesh castShadow>
        <sphereGeometry args={[0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#44cc44" />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <sphereGeometry args={[0.3, 16, 8]} />
        <meshStandardMaterial color="#66ee66" />
      </mesh>
      <mesh position={[-0.15, 0.3, 0.25]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh position={[0.15, 0.3, 0.25]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </>
  )
}

function GoblinBody() {
  return (
    <>
      <mesh castShadow>
        <capsuleGeometry args={[0.3, 0.4, 4, 8]} />
        <meshStandardMaterial color="#88aa44" />
      </mesh>
      <mesh position={[-0.35, 0.4, 0]} rotation={[0, 0, -0.5]} castShadow>
        <coneGeometry args={[0.1, 0.3, 4]} />
        <meshStandardMaterial color="#88aa44" />
      </mesh>
      <mesh position={[0.35, 0.4, 0]} rotation={[0, 0, 0.5]} castShadow>
        <coneGeometry args={[0.1, 0.3, 4]} />
        <meshStandardMaterial color="#88aa44" />
      </mesh>
      <mesh position={[-0.12, 0.3, 0.25]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial color="#ff0000" />
      </mesh>
      <mesh position={[0.12, 0.3, 0.25]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial color="#ff0000" />
      </mesh>
    </>
  )
}

function Monster({
  position,
  type,
  visible,
  playerPosition,
  onEncounter,
}: {
  position: [number, number, number]
  type: MonsterType
  visible: boolean
  playerPosition: THREE.Vector3
  onEncounter: () => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const [showAlert, setShowAlert] = useState(false)

  useFrame((state) => {
    if (!groupRef.current || !visible) return
    groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.1

    const dist = new THREE.Vector3(...position).distanceTo(playerPosition)
    setShowAlert(dist < 2)
    if (dist < 1.2) onEncounter()
  })

  if (!visible) return null

  return (
    <group ref={groupRef} position={position}>
      {type === 'slime' ? <SlimeBody /> : <GoblinBody />}
      {showAlert && (
        <Text position={[0, 1.2, 0]} fontSize={0.4} color="red" anchorX="center" anchorY="middle" outlineWidth={0.03} outlineColor="#ffffff">
          !
        </Text>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.4, 16]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

type ExploreContentProps = {
  playerPosition: THREE.Vector3
  targetPosition: THREE.Vector3 | null
  cameraAngle: number
  monsters: MonsterData[]
  onGroundClick: (e: ThreeEvent<PointerEvent>) => void
  onMonsterEncounter: (index: number) => void
}

export function ExploreContent({
  playerPosition,
  targetPosition,
  cameraAngle,
  monsters,
  onGroundClick,
  onMonsterEncounter,
}: ExploreContentProps) {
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
      {TREE_POSITIONS.map((pos, i) => <Tree key={`tree-${i}`} position={pos} />)}
      {ROCK_POSITIONS.map((pos, i) => <Rock key={`rock-${i}`} position={pos} />)}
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

export function BattleCanvas({ playerHp, enemyHp }: { playerHp: number; enemyHp: number }) {
  const playerRef = useRef<THREE.Group>(null)
  const enemyRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (playerRef.current) {
      playerRef.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.05
    }
    if (enemyRef.current) {
      enemyRef.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 2.5) * 0.1
      enemyRef.current.rotation.y = Math.sin(state.clock.elapsedTime) * 0.1
    }
  })

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[5, 32]} />
        <meshStandardMaterial color="#3d5c3d" />
      </mesh>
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
        <mesh position={[0.4, 0.5, 0]} rotation={[0, 0, -0.3]} castShadow>
          <boxGeometry args={[0.08, 0.8, 0.04]} />
          <meshStandardMaterial color="#c0c0c0" />
        </mesh>
        <mesh position={[0, 1.8, 0]}>
          <boxGeometry args={[1, 0.15, 0.02]} />
          <meshBasicMaterial color="#333333" />
        </mesh>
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
        <mesh position={[-0.4, 0.8, 0]} rotation={[0, 0, 0.3]} castShadow>
          <coneGeometry args={[0.1, 0.4, 4]} />
          <meshStandardMaterial color="#880000" />
        </mesh>
        <mesh position={[0.4, 0.8, 0]} rotation={[0, 0, -0.3]} castShadow>
          <coneGeometry args={[0.1, 0.4, 4]} />
          <meshStandardMaterial color="#880000" />
        </mesh>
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
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[1, 0.15, 0.02]} />
          <meshBasicMaterial color="#333333" />
        </mesh>
        <mesh position={[(enemyHp / 60 - 1) * 0.5, 1.5, 0.01]}>
          <boxGeometry args={[enemyHp / 60, 0.12, 0.02]} />
          <meshBasicMaterial color="#ff4444" />
        </mesh>
      </group>
    </>
  )
}
