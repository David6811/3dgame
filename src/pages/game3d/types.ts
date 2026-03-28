export type GameState = 'exploring' | 'battle' | 'victory' | 'defeat'

export type Question = {
  character: string
  options: string[]
  answer: number
}

export type MonsterType = 'slime' | 'goblin'

export type MonsterData = {
  position: [number, number, number]
  type: MonsterType
  visible: boolean
}
